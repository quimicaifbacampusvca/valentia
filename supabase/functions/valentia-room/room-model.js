import { start, draw, claim, endTurn } from './engine.js';
export function project(room, uid) {
  const seat = room.members.findIndex((m) => m.uid === uid);
  if (seat < 0) throw Error('Você não participa desta sala.');
  const { state: s } = room;
  const top = s?.deck.at(-1);
  return {
    code: room.code,
    revision: room.revision,
    seat,
    host: room.members[0].uid === uid,
    members: room.members.map((m) => m.name),
    state: s
      ? {
          active: s.active,
          phase: s.phase,
          winner: s.winner,
          players: s.players,
          open: s.open,
          remaining: s.deck.length + (s.open ? 1 : 0),
          hint: top ? { family: top.family, color: top.color, valence: top.valence } : null,
          last: s.last,
        }
      : null,
  };
}
export function change(room, uid, action, payload, deck, recipes) {
  const seat = room.members.findIndex((m) => m.uid === uid);
  if (action === 'join') {
    if (seat >= 0) return false;
    if (room.state || room.members.length >= 6) throw Error('Sala fechada ou cheia.');
    room.members.push({ uid, name: cleanName(payload.name) });
    return true;
  }
  if (seat < 0) throw Error('Você não participa desta sala.');
  if (action === 'start') {
    if (seat !== 0 || room.state || room.members.length < 2)
      throw Error('Somente o anfitrião pode iniciar com 2 a 6 pessoas.');
    room.state = start(deck, room.members.length);
    room.state.players.forEach((p, i) => (p.name = room.members[i].name));
    return true;
  }
  if (!room.state || room.state.active !== seat) throw Error('Não é sua vez.');
  if (action === 'draw') draw(room.state, payload.source, payload.target);
  else if (action === 'claim') claim(room.state, payload.ids, recipes);
  else if (action === 'end') endTurn(room.state);
  else throw Error('Ação desconhecida.');
  return true;
}
export function cleanName(name) {
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 32)
    throw Error('Apelido: 2 a 32 caracteres.');
  return name.trim();
}
