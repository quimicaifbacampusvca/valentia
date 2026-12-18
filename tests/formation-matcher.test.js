import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';
import {MODELS,solveModel,matchModels} from '../src/domain/formation-matcher.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
const card=(id,i)=>({...catalog.find(c=>c.id===id),uid:id+'@'+i});
test('143 modelos autorizados, oito exclusões preservadas',()=>{assert.equal(MODELS.length,143);for(const f of ['CO','NO','HCO','NO₂','O₃','ClF₃','SF₄','BrF₃'])assert.ok(!MODELS.some(m=>m.type==='covalente'&&m.label===f));});
test('covalente HCl e iônica LiF por variantes, não apenas soma de elétrons',()=>{
 assert.equal(matchModels('covalente',[card('001-02',1),card('017-01',1)])?.label,'HCl');
 assert.equal(matchModels('ionica',[card('003-01',1),card('009-01',1)])?.label,'LiF');
 assert.equal(matchModels('covalente',[card('007-01',1),card('007-04',1)]),null);
 assert.equal(matchModels('ionica',[card('003-01',1),card('003-02',1)]),null);
});
test('quatro casos especiais conservam ordens aprovadas e exigem encaixe',()=>{
 for(const [label,ids,orders] of [['BeCl₂',['004-01','017-01','017-02'],[1,1]],['SO₂',['016-02','008-02','008-03'],[2,2]],['BCl₃',['005-01','017-01','017-02','017-03'],[1,1,1]],['BF₃',['005-01','009-01','009-02','009-03'],[1,1,1]]]){
  const m=MODELS.find(m=>m.label===label);assert.deepEqual(m.edges.map(e=>e[2]),orders);
  const result=solveModel(m,ids.map((id,i)=>card(id,i)));assert.ok(result,label);assert.equal(new Set(result.layout.map(p=>p.x+','+p.y)).size,ids.length);
 }
});
