import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,reveal} from '../src/domain/mesa-teste.js';
import {recyclingResult,cohesionOf} from '../src/domain/reciclagem-limite.js';
import {MODELS} from '../src/domain/formation-models.js';
const formation=(label,modelId)=>({label,modelId});
const p=(wins={})=>({name:'Jogador',wins:{metalica:null,ionica:null,covalente:null,...wins},zones:{metalica:[],ionica:[],covalente:[]}});
const water=formation('H₂O','C-H2O'),carbon=formation('CO₂','C-CO2'),salt=formation('NaCl','I-NaCl'),metal=formation('Rede metálica');
const card={uid:'sentinela',nome:'Carta'};
function state(players,recycles=1,phase='handoff',enabled=true){return {players,recycles,phase,endAfterTwoRecycles:enabled,deck:[],discard:[card],open:null,active:0,turn:1,pending:null,winner:null,motions:[],motionSeq:0};}
test('classifica todos os modelos covalentes homologados; sem confundir ligação polar e molécula polar',()=>{
 for(const m of MODELS.filter(m=>m.type==='covalente'))assert.ok(cohesionOf('covalente',{label:m.label,modelId:m.id}).value>=1);
 assert.equal(cohesionOf('covalente',carbon).kind,'london');
 assert.equal(cohesionOf('covalente',water).kind,'hidrogenio');
 assert.equal(cohesionOf('covalente',formation('HCl','C-HCl')).kind,'dipolo');
 assert.throws(()=>cohesionOf('covalente',formation('X','C-X')));
});
test('pontuação por coesão: H₂O supera CO₂ com conquista iônica equivalente',()=>{
 const r=recyclingResult([p({ionica:salt,covalente:carbon}),p({ionica:salt,covalente:water})]);
 assert.equal(r.winner,1);assert.deepEqual(r.rows.map(x=>x.score),[5,7]);
});
test('não há prioridade separada pela quantidade de pontos: empate por soma',()=>{
 const r=recyclingResult([p({metalica:metal}),p({covalente:water,ionica:null}),p({covalente:carbon})]);
 assert.equal(r.winner,0);
 const tie=recyclingResult([p({metalica:metal}),p({ionica:salt})]);assert.equal(tie.reason,'empate-reciclagem');assert.equal(tie.winner,null);
});
test('pontos não confirmados ou perdidos não pontuam e zero pontos pode empatar',()=>{
 const a=p();a.zones.covalente=[card];const r=recyclingResult([a,p()]);assert.equal(r.winner,null);assert.deepEqual(r.rows.map(x=>x.score),[0,0]);
});
test('vitória convencional de três pontos tem prioridade',()=>{
 const r=recyclingResult([p({ionica:salt,metalica:metal}),p({ionica:salt,metalica:metal,covalente:carbon})]);assert.equal(r.winner,1);assert.equal(r.reason,'vitoria');
});
test('primeira reciclagem não encerra; segunda encerra antes de distribuir',()=>{
 const first=state([p({ionica:salt}),p()],0);begin(first,()=>.5);assert.equal(first.recycles,1);assert.equal(first.phase,'hidden');
 const second=state([p({ionica:salt}),p()],1);begin(second,()=>.5);assert.equal(second.recycles,2);assert.equal(second.phase,'finished');assert.equal(second.winner,0);assert.equal(second.deck.length,1);assert.equal(second.finishReason,'vitoria-reciclagem');
});
test('segunda reciclagem ao revelar encerra na fronteira do turno e conserva a carta',()=>{
 const s=state([p({ionica:salt}),p({covalente:water})],1,'reveal');reveal(s,()=>.5);
 assert.equal(s.phase,'finished');assert.equal(s.recycles,2);assert.equal(s.open.uid,card.uid);assert.equal(s.winner,0);assert.equal(s.active,1);
});
test('regra desativada preserva o motor anterior; empate não escolhe assento',()=>{
 const old=state([p(),p()],1,'handoff',false);begin(old,()=>.5);assert.equal(old.phase,'hidden');
 const s=state([p({ionica:salt}),p({metalica:metal})]);begin(s,()=>.5);assert.equal(s.phase,'finished');assert.equal(s.winner,null);assert.equal(s.finishReason,'empate-reciclagem');assert.deepEqual(s.recyclingResult.leaders,[0,1]);
});
