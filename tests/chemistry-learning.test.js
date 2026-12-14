import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';import {TOPICS,PROPERTIES,period,catalogElements,COVALENT,IONIC_STEPS} from '../src/domain/chemistry-learning.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
test('Aprendizagem: 38 elementos reais, sete famílias e estoque total de 98',()=>{const e=catalogElements(catalog);assert.equal(e.length,38);assert.equal(e.reduce((n,x)=>n+x.count,0),98);assert.equal(e.find(x=>x.symbol==='H').period,1);assert.equal(e.find(x=>x.symbol==='Fr').period,7);assert.equal(period(17),3);assert.ok(e.every(x=>x.family===x.card.eletrons_valencia));});
test('Aprendizagem: seis conteúdos, tendências e exemplos de pares eletrônicos',()=>{assert.equal(TOPICS.length,6);assert.equal(Object.keys(PROPERTIES).length,5);assert.equal(IONIC_STEPS.length,3);assert.equal(COVALENT[1].pairs,1);assert.equal(COVALENT[2].pairs*2+COVALENT[2].lone*2,8);assert.equal(COVALENT[3].pairs*2+COVALENT[3].lone*2,8);});

import {APPLICATIONS} from '../src/domain/chemistry-learning.js';
import {buildAtlas} from '../src/domain/atlas.js';
test('Aplicação: água, sal e solda usam formações reais disponíveis no baralho',()=>{const rows=buildAtlas(catalog);for(const [example,n] of APPLICATIONS.map((e,i)=>[e,[3,2,5][i]])){const result=rows.find(r=>r.model.id===example.id)?.at(0);assert.ok(result,example.id);assert.equal(result.cards.length,n);assert.equal(new Set(result.cards.map(c=>c.uid)).size,n);}});
