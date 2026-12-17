import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';
import {start,begin,give,place,reveal,move,match,makeDeck,destinations,canMove,returnPending} from '../src/domain/mesa-teste.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
const card=(id,n)=>({...catalog.find(c=>c.id===id),uid:id+'@'+n});
test('baralho único de 98 cartas para 2 a 6 jogadores, sem variantes duplicadas',()=>{
 for(let n=2;n<=6;n++){
  const d=makeDeck(catalog,n);assert.equal(d.length,98);
  assert.equal(new Set(d.map(c=>c.uid)).size,98);assert.equal(new Set(d.map(c=>c.id)).size,98);
  assert.deepEqual(d.map(c=>c.id).sort(),catalog.map(c=>c.id).sort());
  assert.equal(d.filter(c=>c.simbolo==='H').length,3);
  assert.deepEqual(d.find(c=>c.id==='087-01').abordagens,['ionica','metalica']);
  const s=start(catalog,n,Math.random,{manualClaims:true});
  assert.equal(s.deck.length,97);assert.ok(s.open);assert.equal(new Set([...s.deck,s.open].map(c=>c.uid)).size,98);
  assert.equal(makeDeck(catalog,n,Math.random,{deckSize:'reinforced'}).length,101);
  assert.equal(makeDeck(catalog,n,Math.random,{deckSize:'double'}).length,196);
 }
});
test('turno: fechada, aberta, revelação, passagem',()=>{
 const s=start(catalog,2);s.deck.push(card('001-02',999));s.open=card('001-03',999);
 begin(s);give(s,1);assert.equal(s.phase,'open');give(s,1);assert.equal(s.phase,'recipient');place(s,'covalente');assert.equal(s.phase,'reveal');assert.equal(s.players[1].wins.covalente.label,'H₂');reveal(s);assert.equal(s.active,1);assert.equal(s.phase,'handoff');
});
test('cinco metais, bloqueio e duplicidade',()=>{
 const s=start(catalog,2);begin(s);s.phase='open';s.closedRecipient=0;const p=s.players[0];p.zones.metalica=Array.from({length:4},(_,i)=>card('003-02',i));p.zones.ionica=[card('012-01',1)];move(s,0,'ionica','012-01@1','metalica');assert.equal(p.wins.metalica.cards.length,5);
 assert.throws(()=>move(s,0,'metalica','012-01@1','ionica'));
 p.zones.metalica=Array.from({length:4},(_,i)=>card('003-02',i+10));p.zones.ionica=[card('012-01',2)];move(s,0,'ionica','012-01@2','metalica');assert.equal(p.wins.metalica,null);assert.equal(s.discard.length,10);
});
test('troca atômica e restrição de espaço',()=>{
 const s=start(catalog,2);begin(s);s.phase='open';s.closedRecipient=0;const p=s.players[0];p.zones.ionica=[card('012-01',1)];p.zones.metalica=[card('013-01',1),...Array.from({length:4},(_,i)=>card('003-02',i))];
 assert.throws(()=>move(s,0,'ionica','012-01@1','metalica'));
 move(s,0,'ionica','012-01@1','metalica','013-01@1');assert.equal(p.zones.ionica[0].id,'013-01');assert.equal(p.wins.metalica.cards.length,5);
});
test('recebedor escolhe categoria; receita exige variantes',()=>{
 const s=start(catalog,2);begin(s);s.deck.push(card('013-01',99));give(s,1);assert.deepEqual(new Set(destinations(s)),new Set(['metalica','ionica','covalente']));place(s,'ionica');assert.equal(s.players[1].zones.ionica.length,1);
 assert.equal(match('covalente',[card('007-01',1),card('007-04',1)]),null);
 assert.equal(match('covalente',[card('007-04',1),card('007-04',2)]).label,'N₂');
});

test('janela restrita aos destinatários, aberta exige confirmação e encerra a realocação',()=>{
 const s=start(catalog,3);begin(s);
 s.deck.push(card('012-01',999));s.open=card('001-02',999);
 const p=s.players; p[2].zones.ionica=[card('012-01',998)];
 assert.ok(!canMove(s,0)&&!canMove(s,1)&&!canMove(s,2));
 give(s,1);assert.equal(s.phase,'recipient');assert.ok(!canMove(s,1));
 place(s,'ionica');assert.equal(s.phase,'open');assert.ok(canMove(s,1));assert.ok(!canMove(s,0)&&!canMove(s,2));
 assert.throws(()=>move(s,2,'ionica','012-01@998','metalica'));
 move(s,1,'ionica','012-01@999','metalica');
 give(s,2);assert.equal(s.phase,'recipient');assert.ok(canMove(s,1)&&canMove(s,2)&&!canMove(s,0));
 move(s,2,'ionica','012-01@998','metalica');
 place(s,'covalente');assert.equal(s.phase,'reveal');
 assert.ok(!canMove(s,0)&&!canMove(s,1)&&!canMove(s,2));
 assert.throws(()=>move(s,1,'metalica','012-01@999','ionica'));
 reveal(s);begin(s);assert.equal(s.closedRecipient,null);assert.ok(!canMove(s,1));
});
test('mesmo destinatário nas duas cartas e devolução da fechada',()=>{
 const s=start(catalog,2);begin(s);s.deck.push(card('001-02',999));s.open=card('001-03',999);
 give(s,0);assert.equal(s.phase,'open');assert.ok(canMove(s,0));give(s,0);assert.ok(canMove(s,0)&&!canMove(s,1));place(s,'covalente');assert.equal(s.phase,'reveal');assert.ok(!canMove(s,0));
 const t=start(catalog,2);begin(t);t.deck.push(card('001-02',999));t.players[1].zones.covalente=Array.from({length:5},(_,i)=>card('001-03',i));
 give(t,1);assert.equal(t.phase,'recipient');assert.deepEqual(destinations(t),[]);returnPending(t);assert.equal(t.phase,'open');assert.ok(!canMove(t,1));
});

test('saturação descarta cinco cartas inválidas, preserva conquista e conserva UIDs',()=>{
 const s=start(catalog,2),p=s.players[0];begin(s);
 const previous=[card('011-02',101),card('017-01',101)];p.wins.ionica={label:'NaCl',cards:previous};
 p.zones.ionica=['017-01','017-02','009-01','035-01'].map((id,i)=>card(id,100+i));
 s.deck.push(card('053-01',100));give(s,0);place(s,'ionica');
 assert.equal(p.zones.ionica.length,0);assert.equal(s.discard.length,5);assert.deepEqual(p.wins.ionica.cards,previous);
 assert.ok(s.motions.some(e=>e.kind==='saturation'));assert.equal(new Set(s.discard.map(c=>c.uid)).size,5);
});
