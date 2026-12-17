import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { officialStock } from '../../supabase/functions/valentia-room/stock-156.js';
import { MODELS, matchPositionedModels } from '../../src/domain/formation-matcher.js';
const audit=JSON.parse(await fs.readFile('compact-study/auditoria.json','utf8'));
if(audit.mode!=='controle')for(const m of MODELS){
 const cards=audit.witnesses[m.id].map(uid=>officialStock.find(c=>c.uid===uid));
 assert.ok(cards.every(Boolean));
 assert.equal(matchPositionedModels(m.type,cards)?.modelId,m.id,'Encaixe posicional: '+m.id);
}
console.log('Validação posicional concluída: '+audit.mode);
