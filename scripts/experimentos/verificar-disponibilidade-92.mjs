import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {officialStock} from '../../supabase/functions/valentia-room/stock-156.js';
import {compatibleNode,modelSlotOrders,matchPositionedModels,MODELS} from '../../src/domain/formation-matcher.js';
const a=JSON.parse(await fs.readFile('comparativo-92/auditoria.json','utf8'));
const deck=a.deck.map(x=>officialStock.find(c=>c.uid===x.uid));assert.ok(deck.every(Boolean));
const byUid=new Map(deck.map(c=>[c.uid,c]));
for(const [id,w] of Object.entries(a.witnesses))if(w){assert.equal(new Set(w).size,w.length);assert.ok(w.every(uid=>byUid.has(uid)),id);}
const original=JSON.parse(await fs.readFile('scripts/experimentos/baralho-92-remodelado.json','utf8'));
const control=officialStock.filter(c=>original.uids.includes(c.uid));
const list=MODELS;
function combinations(m,stock){
 const slots=m.nodes.map((_,i)=>stock.filter(c=>compatibleNode(m,i,c)));
 if(slots.some(s=>s.length===0))return 0;
 const ordered=modelSlotOrders(m),valid=new Set(),cards=[],used=new Set();
 for(const order of ordered){
  function search(i){
   if(i===order.length){
    const key=cards.map(c=>c.uid).sort().join('|');
    if(!valid.has(key)&&matchPositionedModels(m.type,cards)?.modelId===m.id)valid.add(key);
    return;
   }
   for(const c of slots[order[i]])if(!used.has(c.uid)){
    used.add(c.uid);cards.push(c);search(i+1);cards.pop();used.delete(c.uid);
   }
  }search(0);
 }
 return valid.size;
}
const rows=list.map(m=>({id:m.id,label:m.label,type:m.type,cardCount:m.nodes.length,before:combinations(m,control),after:combinations(m,deck)}));
assert.ok(rows.every(r=>r.after>=r.before),'Retirada tornou alguma receita menos disponível');
if(a.mode==='92-remodelado-integral'){
 const c=rows.find(r=>r.id==='C-C2H2');assert.equal(c.before,0);assert.equal(c.after,15);
}
await fs.writeFile('comparativo-92/disponibilidade-quimica.json',JSON.stringify({mode:a.mode,n:a.n,rows,totals:{availableBefore:rows.filter(r=>r.before>0).length,availableAfter:rows.filter(r=>r.after>0).length,improved:rows.filter(r=>r.after>r.before).length,unchanged:rows.filter(r=>r.after===r.before).length}},null,2));
console.log(JSON.stringify(rows.filter(r=>r.after>r.before)));
