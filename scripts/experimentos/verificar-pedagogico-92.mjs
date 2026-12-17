import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { officialStock } from '../../supabase/functions/valentia-room/stock-156.js';
import { MODELS, matchPositionedModels } from '../../src/domain/formation-matcher.js';
import { match } from '../../src/domain/mesa-teste.js';
const audit=JSON.parse(await fs.readFile('comparativo-92/auditoria.json','utf8'));
const byUid=uid=>{const c=officialStock.find(c=>c.uid===uid);assert.ok(c,uid);return c;};
for(const m of MODELS){
 const w=audit.witnesses[m.id];
 if(audit.mode==='92-remodelado-integral'&&!w)continue;
 assert.ok(w,m.id);
 assert.equal(matchPositionedModels(m.type,w.map(byUid))?.modelId,m.id,'Encaixe posicional '+m.id);
}
for(const [symbol,c] of Object.entries(audit.coverage)){
 for(const w of c.metallic){
  const cards=w.map(byUid);assert.ok(cards.some(c=>c.simbolo===symbol));assert.ok(match('metalica',cards),symbol);
 }
 if(c.metallic.length===2)assert.notEqual(c.metallic[0].map(byUid).map(c=>c.simbolo).sort().join(','),c.metallic[1].map(byUid).map(c=>c.simbolo).sort().join(','));
}
console.log('Encaixes e testemunhos metálicos validados: '+audit.mode);
