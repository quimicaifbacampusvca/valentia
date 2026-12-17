import { project, change, cleanName } from './room-model.js';
import { deck, recipes } from './catalog.js';
const url = Deno.env.get('SUPABASE_URL')!;
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
const respond = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
const db = async (path: string, init: RequestInit = {}) => {
  const r = await fetch(url + '/rest/v1/valentia_rooms' + path, {
    ...init,
    headers: {
      apikey: service,
      Authorization: 'Bearer ' + service,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...init.headers,
    },
  });
  if (!r.ok) throw Error('Falha de armazenamento.');
  return r.json();
};
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return respond({ error: 'Método inválido' }, 405);
  try {
    const auth = req.headers.get('Authorization');
    if (!auth?.startsWith('Bearer ')) return respond({ error: 'Sessão necessária' }, 401);
    const u = await fetch(url + '/auth/v1/user', {
      headers: { apikey: service, Authorization: auth },
    });
    if (!u.ok) return respond({ error: 'Sessão inválida' }, 401);
    const uid = (await u.json()).id;
    if (!uid) return respond({ error: 'Sessão inválida' }, 401);
    const { action, code, revision, payload = {} } = await req.json();
    if (action === 'create') {
      const existing = await db(
        '?select=code&host_id=eq.' +
          encodeURIComponent(uid) +
          '&expires_at=gt.' +
          encodeURIComponent(new Date().toISOString()),
      );
      if (existing.length >= 5) return respond({ error: 'Limite de salas ativas atingido.' }, 429);
      const room = {
        code: crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase(),
        host_id: uid,
        members: [{ uid, name: cleanName(payload.name) }],
        state: null,
        revision: 0,
      };
      await db('', { method: 'POST', body: JSON.stringify(room) });
      return respond(project(room, uid));
    }
    if (typeof code !== 'string' || !/^[A-F0-9]{10}$/.test(code))
      return respond({ error: 'Código inválido' }, 400);
    const rows = await db(
      '?select=*&code=eq.' +
        code +
        '&expires_at=gt.' +
        encodeURIComponent(new Date().toISOString()),
    );
    const room = rows[0];
    if (!room) return respond({ error: 'Sala não encontrada ou expirada' }, 404);
    if (action === 'read') return respond(project(room, uid));
    if (action !== 'join' && (!Number.isInteger(revision) || revision !== room.revision))
      return respond({ error: 'Partida atualizada; sincronize e tente novamente.' }, 409);
    const old = room.revision;
    if (!change(room, uid, action, payload, deck, recipes)) return respond(project(room, uid));
    room.revision++;
    const saved = await db('?code=eq.' + code + '&revision=eq.' + old, {
      method: 'PATCH',
      body: JSON.stringify({ members: room.members, state: room.state, revision: room.revision }),
    });
    if (saved.length !== 1)
      return respond({ error: 'Jogada simultânea; sincronize e tente novamente.' }, 409);
    return respond(project(saved[0], uid));
  } catch (e) {
    return respond({ error: e instanceof Error ? e.message : 'Erro de partida' }, 400);
  }
});
