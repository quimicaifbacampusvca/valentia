import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';
import {start,begin,give,place,reveal,move,match,makeDeck,destinations} from '../src/domain/mesa-teste.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
const card=(id,n)=>({...catalog.find(c=>c.id===id),uid:id+'@'+n});
test('baralho proporcional e instâncias únicas',()=>{
 for(let n=2;n<=6;n++){const d=makeDeck(catalog,n);assert.equal(d.length,100*n);assert.equal(new Set(d.map(c=>c.uid)).size,d.length);assert.equal(d.filter(c=>c.simbolo==='H').length,4*n);}
});
test('turno: fechada, aberta, revelação, passagem',()=>{
 const s=start(catalog,2);s.deck.push(card('001-02',999));s.open=card('001-03',999);
 begin(s);give(s,1);assert.equal(s.phase,'open');give(s,1);assert.equal(s.phase,'reveal');assert.equal(s.players[1].wins.covalente.label,'H₂');reveal(s);assert.equal(s.active,1);assert.equal(s.phase,'handoff');
});
test('cinco metais, bloqueio e duplicidade',()=>{
 const s=start(catalog,2);begin(s);const p=s.players[0];p.zones.metalica=Array.from({length:4},(_,i)=>card('003-02',i));p.zones.ionica=[card('012-01',1)];move(s,0,'ionica','012-01@1','metalica');assert.equal(p.wins.metalica.cards.length,5);
 assert.throws(()=>move(s,0,'metalica','012-01@1','ionica'));
 p.zones.metalica=Array.from({length:4},(_,i)=>card('003-02',i+10));p.zones.ionica=[card('012-01',2)];move(s,0,'ionica','012-01@2','metalica');assert.equal(p.wins.metalica,null);assert.equal(s.discard.length,10);
});
test('troca atômica e restrição de espaço',()=>{
 const s=start(catalog,2);begin(s);const p=s.players[0];p.zones.ionica=[card('012-01',1)];p.zones.metalica=[card('013-01',1),...Array.from({length:4},(_,i)=>card('003-02',i))];
 assert.throws(()=>move(s,0,'ionica','012-01@1','metalica'));
 move(s,0,'ionica','012-01@1','metalica','013-01@1');assert.equal(p.zones.ionica[0].id,'013-01');assert.equal(p.wins.metalica.cards.length,5);
});
test('recebedor escolhe categoria; receita exige variantes',()=>{
 const s=start(catalog,2);begin(s);s.deck.push(card('013-01',99));give(s,1);assert.deepEqual(new Set(destinations(s)),new Set(['metalica','ionica','covalente']));place(s,'ionica');assert.equal(s.players[1].zones.ionica.length,1);
 assert.equal(match('covalente',[card('007-01',1),card('007-04',1)]),null);
 assert.equal(match('covalente',[card('007-04',1),card('007-04',2)]).label,'N₂');
});
