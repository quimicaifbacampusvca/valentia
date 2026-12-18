import * as arena from './arena-engine.js';
import {officialStock} from './stock-156.js';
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
    state: s?.protocol==='arena-v2'?{protocol:s.protocol,presentationVersion:1,directedOpen:!!s.directedOpen,recyclingResult:s.recyclingResult??null,rulesVersion:s.rulesVersion??null,...(s.deckComposition?{deckComposition:s.deckComposition,initialCardCount:s.initialCardCount}:{}),relocationUsedTurn:s.relocationUsedTurn??null,manualClaims:s.manualClaims===true,claimReview:s.claimReview??null,...(s.phase==='hidden'&&s.active===seat&&top?{privateCard:top}:{}),active:s.active,phase:s.phase,winner:s.winner,turn:s.turn,message:s.message,players:s.players,open:s.open,hint:top?{backUrl:top.backUrl}:null,remaining:s.deck.length,discardTop:s.discard.length?{backUrl:s.discard.at(-1).backUrl}:null,discardCount:s.discard.length,pending:s.pending,closedRecipient:s.closedRecipient??null,motionSeq:s.motionSeq??0,motions:s.motions??[],options:arena.destinations(s)}:s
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
    room.state = payload.protocol==='arena-v2'?arena.startOfficialMatch(officialStock,room.members.length,Math.random,{manualClaims:true}):start(deck,room.members.length);
    if(payload.protocol==='arena-v2'){room.state.protocol='arena-v2';arena.begin(room.state);}
    room.state.players.forEach((p, i) => (p.name = room.members[i].name));
    return true;
  }
  if(room.state?.protocol==='arena-v2'){
    const s=room.state;
    if(s.phase==='finished')throw Error('Partida encerrada.');
    if(action==='arena-claim'){arena.confirmClaim(s,seat,payload.type,payload.uids);return true;}
    if(action==='arena-defer'){arena.deferClaim(s,seat);return true;}
    if(action==='arena-move'){arena.move(s,seat,payload.from,payload.uid,payload.to,payload.swapUid??null,payload.position??null);return true;}
    if(action==='arena-place'||action==='arena-return'){
      if(s.pending?.target!==seat)throw Error('Apenas destinatário.');
      if(action==='arena-place')arena.place(s,payload.type);else arena.returnPending(s);return true;
    }
    if(s.active!==seat)throw Error('Não é sua vez.');
    if(action==='arena-give')arena.give(s,payload.target,Math.random,payload.lockedType??null);
    else if(action==='arena-reveal'){arena.reveal(s);if(s.phase==='handoff')arena.begin(s);}
    else throw Error('Ação desconhecida.');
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
