import {selectOfficialDeck} from '../src/domain/baralho-progressivo.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {loadCatalog,loadOfficialStock} from '../src/catalog-library.js';
import {expandedStock} from '../scripts/baralho-156.mjs';
import * as engine from '../src/domain/mesa-teste.js';
import {buildAtlas} from '../src/domain/atlas.js';
import {buildRules} from '../src/domain/regras.js';
import {trainingGoals,newTraining,allCards} from '../src/domain/laboratorio.js';
import {officialStock} from '../supabase/functions/valentia-room/stock-156.js';
import {change,project} from '../supabase/functions/valentia-room/room-model.js';
const fetcher=async path=>({ok:true,json:async()=>JSON.parse(await readFile(path,'utf8'))});
const stock=await loadOfficialStock(fetcher);
const legacy=await loadCatalog(fetcher);
const raw=await (await fetcher('assets/cartas/variantes-aprovadas.json')).json();
const total=s=>[...s.deck,...s.discard,...(s.open?[s.open]:[]),...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>engine.TYPES.flatMap(t=>[...p.zones[t],...(p.wins[t]?.cards??[])]))];
const ids=stock.map(c=>c.uid).sort();
function conserved(s){const expected=s.deckComposition==='fixo-92'?selectOfficialDeck(stock,s.players.length).map(c=>c.uid).sort():ids;assert.deepEqual(total(s).map(c=>c.uid).sort(),expected);}
function take(s,id){const i=s.deck.findIndex(c=>c.id===id);assert.ok(i>=0,id);return s.deck.splice(i,1)[0];}
function fixture(n=3){const s=engine.start(stock,n,()=>.999999,{manualClaims:true});s.deck.push(s.open);s.open=take(s,'001-02');const c=take(s,'012-01');s.deck.push(c);s.players[n-1].zones.ionica.push(take(s,'020-01'),take(s,'012-01'));s.players[n-1].zones.metalica.push(take(s,'013-01'));engine.begin(s);conserved(s);return s;}
test('156 instâncias: exatamente o estoque do ensaio V1, paridade servidor, artes e pistas',()=>{
 assert.deepEqual(stock,expandedStock(legacy,raw).stock);assert.deepEqual(stock,officialStock);
 assert.equal(stock.length,156);assert.equal(new Set(stock.map(c=>c.uid)).size,156);assert.equal(new Set(stock.map(c=>c.id)).size,100);
 for(const k of ['simples','duplo','enigmatico'])assert.equal(stock.filter(c=>c.classe===k).length,52);
 for(const c of stock){assert.ok(existsSync(c.frontUrl),c.frontUrl);assert.ok(existsSync(c.backUrl),c.backUrl);assert.ok(c.familias_possiveis.includes(c.familia));}
 for(let n=2;n<=6;n++){const s=engine.start(stock,n,Math.random,{manualClaims:true});assert.equal(s.rulesVersion,'limited-v1');assert.equal(s.deck.length,155);conserved(s);assert.throws(()=>engine.makeDeck(stock,n,Math.random,{deckSize:'double'}));}
});
test('realocação V1: somente destinatário da aberta, uma transferência no fim, sem trocas',()=>{
 const s=fixture();engine.give(s,1);assert.equal(s.pending.next,'open');assert.equal(engine.canMove(s,1),false);engine.place(s,'ionica');assert.equal(engine.canMove(s,1),false);
 engine.give(s,2);const p=s.players[2],c=p.zones.ionica[0],d=p.zones.metalica[0];assert.equal(engine.canMove(s,2),true);assert.equal(engine.canMove(s,1),false);
 assert.throws(()=>engine.move(s,2,'ionica',c.uid,'ionica',null,1));
 assert.throws(()=>engine.move(s,2,'ionica',c.uid,'metalica',d.uid,0));
 assert.throws(()=>engine.move(s,2,'ionica',c.uid,'metalica',null,0));
 assert.equal(s.relocationUsedTurn,null);engine.move(s,2,'ionica',c.uid,'metalica',null,1);assert.deepEqual(p.zones.metalica.map(c=>c.uid),[d.uid,c.uid]);assert.equal(s.relocationUsedTurn,s.turn);assert.equal(engine.canMove(s,2),false);
 assert.throws(()=>engine.move(s,2,'ionica',p.zones.ionica[0].uid,'metalica'));engine.place(s,'covalente');assert.equal(s.phase,'reveal');assert.equal(engine.canMove(s,2),false);conserved(s);
 engine.reveal(s);engine.begin(s);assert.equal(engine.canMove(s,2),false);
});
test('servidor: só revela a fechada ao ativo, destinatário próprio pode realocar, limite público e autoritativo',()=>{
 const room={code:'AB12345678',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 change(room,'a','start',{protocol:'arena-v2',manualClaims:false,deckSize:'double'},[],[]);assert.equal(room.state.manualClaims,true);conserved(room.state);
 for(const uid of ['a','b']){const v=project(room,uid).state;assert.equal(v.privateCard,uid==='a'?room.state.deck.at(-1):undefined);assert.equal(v.deck,undefined);assert.deepEqual(Object.keys(v.hint),['backUrl']);assert.equal(v.rulesVersion,'limited-v1');}
 const s=fixture(2);s.protocol='arena-v2';room.state=s;
 change(room,'a','arena-give',{target:0},[],[]);change(room,'a','arena-place',{type:'ionica'},[],[]);assert.throws(()=>change(room,'a','arena-move',{from:'ionica',uid:s.players[0].zones.ionica[0].uid,to:'metalica'},[],[]));
 change(room,'a','arena-give',{target:0,lockedType:'covalente'},[],[]);const c=s.players[0].zones.ionica[0];assert.equal(engine.canMove(s,0),true);
 assert.throws(()=>change(room,'b','arena-move',{owner:0,from:'ionica',uid:c.uid,to:'metalica'},[],[]));
 change(room,'a','arena-move',{from:'ionica',uid:c.uid,to:'metalica'},[],[]);assert.equal(project(room,'a').state.relocationUsedTurn,s.turn);assert.equal(engine.canMove(project(room,'a').state,0),false);
 change(room,'a','arena-place',{type:'covalente'},[],[]);conserved(s);
});
test('Atlas, Laboratório e Manual usam estoque homologado, inclusive metano',()=>{
 const active=selectOfficialDeck(stock,2),rows=buildAtlas(active);assert.equal(rows.filter(r=>r.model.type!=='metalica').length,143);
 const goals=trainingGoals(active);assert.equal(goals.length,147);assert.ok(goals.every(g=>g.deckSize==='single'));
 assert.equal(allCards(newTraining(active,'challenge','C-CH4')).length,92);
 const modules=buildRules(stock);assert.equal(modules.length,8);let frames=0;for(const m of modules)for(const d of m.demos)for(const f of d.frames){frames++;if(f.state)conserved(f.state);}assert.equal(frames,60);
});
