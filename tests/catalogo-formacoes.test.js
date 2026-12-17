import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';
import {RECIPES} from '../src/domain/mesa-teste.js';
const data=JSON.parse(fs.readFileSync(new URL('../tests/fixtures/catalogo-formacoes-v1.json',import.meta.url),'utf8'));
const cards=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
const byId=new Map(cards.map(c=>[c.id,c]));
const plain=s=>s.replace(/[₀₁₂₃₄₅₆₇₈₉]/g,c=>String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c)));
test('catálogo de triagem: IDs, estequiometria e limites',()=>{
 const unique=new Set();
 for(const r of data.entradas){
  assert.ok(!unique.has(r.id));unique.add(r.id);assert.equal(r.homologado,false);assert.ok(r.cartas>=2&&r.cartas<=5);assert.equal(r.nos.length,r.cartas);
  const expected={};for(const [,s,n] of r.formula.matchAll(/([A-Z][a-z]?)(\d*)/g))expected[s]=(expected[s]??0)+Number(n||1);
  const actual={};for(const n of r.nos){actual[n.simbolo]=(actual[n.simbolo]??0)+1;assert.ok(n.ids_candidatos.length);for(const id of n.ids_candidatos){const c=byId.get(id);assert.equal(c.simbolo,n.simbolo);assert.ok(c.abordagens.includes(r.categoria));}}
  assert.deepEqual(actual,expected);
  if(r.categoria==='ionica'){assert.equal(r.nos.reduce((s,n)=>s+n.carga,0),0);for(const n of r.nos){let net=0;for(const e of r.transferencias_modelo){if(e.de===n.posicao_estrutura)net+=e.eletrons;if(e.para===n.posicao_estrutura)net-=e.eletrons;}assert.equal(net,n.carga);}}
  else for(const e of r.conexoes){assert.ok(e.de>=1&&e.de<=r.cartas&&e.para>=1&&e.para<=r.cartas&&e.de!==e.para);assert.ok([1,2,3].includes(e.ordem));}
 }
});
test('somente receitas existentes marcadas como experimentais',()=>{
 const enabled=data.entradas.filter(r=>r.estado==='motor_experimental');assert.equal(enabled.length,RECIPES.length);
 for(const [kind,label,slots] of RECIPES){const r=enabled.find(x=>x.categoria===kind&&x.formula===plain(label));assert.ok(r,label);assert.deepEqual(r.nos.map(n=>n.ids_motor_experimental),slots);}
});
