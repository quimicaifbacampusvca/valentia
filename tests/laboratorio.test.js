import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {loadCatalog} from '../src/catalog-library.js';import {newTraining,chooseCard,selectable,act,claims,trainingScore,goalReached,allCards,trainingGoals} from '../src/domain/laboratorio.js';import {destinations,match} from '../src/domain/mesa-teste.js';import {buildAtlas} from '../src/domain/atlas.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));const rows=buildAtlas(catalog);
function receive(t,id,type){if(t.state.phase==='reveal')act(t,'next');const s=t.state;if(s.phase==='claim')act(t,'defer');const c=selectable(t).find(c=>c.id===id);assert.ok(c,id);chooseCard(t,c.uid);act(t,'draw');if(s.phase==='recipient'){assert.ok(destinations(s).includes(type));act(t,'place',{type});}}
function conserved(t){const c=allCards(t);assert.equal(c.length,98);assert.equal(new Set(c.map(c=>c.uid)).size,98);assert.equal(t.state.players[1].zones.covalente.length,0);assert.equal(t.state.active,0);}
test('treino usa baralho único, sorteio não permite escolher carta',()=>{const t=newTraining(catalog,'random');assert.equal(selectable(t).length,0);assert.throws(()=>chooseCard(t,t.state.deck[0].uid));conserved(t);});
test('desafio água usa formação e confirmação oficiais',()=>{const t=newTraining(catalog,'challenge');const r=rows.find(r=>r.model.id==='C-H2O').at(0);for(const c of r.cards){receive(t,c.id,'covalente');conserved(t);}const hit=claims(t).find(c=>c.formed.modelId==='C-H2O');assert.ok(hit);act(t,'claim',hit);assert.equal(trainingScore(t),1);assert.ok(goalReached(t));assert.equal(t.state.players[0].wins.covalente.cards.length,3);assert.throws(()=>act(t,'move',{from:'covalente',uid:hit.uids[0],to:'ionica'}));conserved(t);});
test('cinco metais e duplicidade usam a mesma penalidade',()=>{const t=newTraining(catalog,'free','metal');const pool=allCards(t).filter(c=>c.abordagens.includes('metalica'));for(let n=0;n<2;n++){for(const c of pool.slice(n*5,n*5+5))receive(t,c.id,'metalica');const hit=claims(t).find(c=>c.type==='metalica');assert.ok(hit);act(t,'claim',hit);conserved(t);}assert.equal(trainingScore(t),0);assert.equal(t.state.discard.length,10);});

test('seleção da carta aberta durante etapa fechada conserva estoque',()=>{const t=newTraining(catalog);const uid=t.state.open.uid;chooseCard(t,uid);assert.equal(t.state.deck.at(-1).uid,uid);conserved(t);});

test('todos os modelos homologados aparecem nos desafios, sem duplicar estoque',()=>{
 const goals=trainingGoals(catalog);
 assert.equal(new Set(goals.map(g=>g.id)).size,goals.length);
 for(const r of rows.filter(r=>!r.conceptual)){const g=goals.find(g=>g.id===r.model.id);assert.ok(g,r.model.id);assert.equal(g.deckSize,'single');}
 for(const g of goals.filter(g=>g.example)){const r=match(g.type,g.example.cards);assert.ok(r,g.id);if(g.type!=='metalica')assert.equal(r.modelId,g.id);}
 const ch4=goals.find(g=>g.id==='C-CH4');assert.equal(ch4.deckSize,'double');
 const t=newTraining(catalog,'challenge',ch4.id);assert.equal(allCards(t).length,196);assert.equal(new Set(allCards(t).map(c=>c.uid)).size,196);
 assert.equal(allCards(newTraining(catalog,'free',ch4.id)).length,98);
});
test('liga metálica exige composição do desafio, não qualquer cinco metais',()=>{
 const g=trainingGoals(catalog).find(g=>g.id==='metal-sn-pb');const t=newTraining(catalog,'challenge',g.id);
 const wrong=allCards(t).filter(c=>c.abordagens.includes('metalica')&&!['Sn','Pb'].includes(c.simbolo)).slice(0,5);
 t.state.players[0].wins.metalica=match('metalica',wrong);assert.equal(goalReached(t),false);
 t.state.players[0].wins.metalica=match('metalica',g.example.cards);assert.equal(goalReached(t),true);
});
