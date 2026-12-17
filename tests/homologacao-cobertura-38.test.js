import test from 'node:test';
import assert from 'node:assert/strict';
import {MODELS,matchPositionedModels,modelSlotOrders} from '../src/domain/formation-matcher.js';
import * as server from '../supabase/functions/valentia-room/formation-matcher.js';
import {officialStock} from '../supabase/functions/valentia-room/stock-156.js';
import {cohesionOf} from '../src/domain/reciclagem-limite.js';
import {formationName} from '../src/domain/atlas.js';
const examples={
 'C-AsCl3':['033-01','017-01','017-02','017-03'],
 'C-AsF3':['033-01','009-01','009-02','009-03'],
 'C-SbCl3':['051-01','017-01','017-02','017-03'],
 'C-SbH3':['051-01','001-02','001-03','001-04'],
 'C-GeF4':['032-01','009-01','009-02','009-03','009-01'],
 'C-AtI':['085-01','053-01'],
 'C-AtBr':['085-01','035-01']
};
test('sete novas formações: encaixe, negativas, evidência, paridade e coesão',()=>{
 assert.equal(MODELS.length,143);assert.equal(MODELS.filter(m=>m.type==='covalente').length,60);
 assert.deepEqual(MODELS,server.MODELS);
 for(const [id,ids] of Object.entries(examples)){
  const m=MODELS.find(m=>m.id===id);assert.ok(m?.evidence?.reference,id);assert.ok(formationName(m)!==m.label,id);
  const used=new Set(),cards=ids.map(id=>{const c=officialStock.find(c=>c.id===id&&!used.has(c.uid));assert.ok(c,id);used.add(c.uid);return c;});
  const valid=modelSlotOrders(m).map(order=>order.map(i=>cards[i])).find(cs=>matchPositionedModels('covalente',cs)?.modelId===id);
  assert.ok(valid,id);
  assert.deepEqual(matchPositionedModels('covalente',valid),server.matchPositionedModels('covalente',valid),id);
  assert.notEqual(matchPositionedModels('covalente',valid.slice(0,-1))?.modelId,id);
  assert.equal(cohesionOf('covalente',{label:m.label,modelId:m.id}).kind,id==='C-GeF4'?'london':'dipolo');
 }
});
