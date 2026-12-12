import assert from 'node:assert/strict';
import { config } from '../src/online-config.js';
async function request(path, body, token, expected = 200) {
  const r = await fetch(config.url + path, {
    method: 'POST',
    headers: {
      apikey: config.key,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (expected === 200) {
    if (!r.ok)
      throw Error(
        path +
          ' HTTP ' +
          r.status +
          ': ' +
          (data.error_description ||
            data.msg ||
            data.message ||
            data.error ||
            data.error_code ||
            'erro'),
      );
  } else assert.equal(r.status, expected);
  return data;
}
const signup = async () => {
  const s = await request('/auth/v1/signup', {});
  assert.ok(s.access_token, 'Token anônimo ausente');
  return s.access_token;
};
const a = await signup(),
  b = await signup(),
  c = await signup();
const fn = '/functions/v1/valentia-room';
const rpc = (token, action, code, payload = {}, revision = null, expected = 200) =>
  request(fn, { action, code, payload, revision }, token, expected);
let r = await rpc(a, 'create', null, { name: 'CI anfitrião' });
const code = r.code;
r = await rpc(b, 'join', code, { name: 'CI jogador' });
assert.equal(r.members.length, 2);
await rpc(c, 'read', code, {}, null, 400);
r = await rpc(a, 'start', code, {}, r.revision);
assert.equal(r.state.remaining, 98);
assert.equal(r.state.deck, undefined);
assert.deepEqual(Object.keys(r.state.hint).sort(), ['color', 'family', 'valence']);
await rpc(b, 'draw', code, { source: 'hidden', target: 1 }, r.revision, 400);
const old = r.revision;
r = await rpc(a, 'draw', code, { source: 'hidden', target: 1 }, old);
assert.equal(r.state.players[1].hand.length, 1);
await rpc(a, 'draw', code, { source: 'open', target: 0 }, old, 409);
const v = await rpc(b, 'read', code);
assert.equal(v.revision, r.revision);
assert.deepEqual(v.state, r.state);
await rpc(a, 'claim', code, { ids: [] }, r.revision, 400);
r = await rpc(a, 'end', code, {}, r.revision);
assert.equal(r.state.active, 1);
r = await rpc(b, 'draw', code, { source: 'open', target: 1 }, r.revision);
assert.equal(r.state.players[1].hand.length, 2);
await rpc(b, 'end', code, {}, r.revision);
console.log(
  'PASS: autenticação anônima, salas, controle de acesso, compra aberta/oculta, oferta, turno, revisão, sincronização e leitura de reconexão.',
);
