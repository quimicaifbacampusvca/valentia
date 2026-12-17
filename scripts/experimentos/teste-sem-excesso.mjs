import test from 'node:test';
import assert from 'node:assert/strict';
import {officialStock} from '../../supabase/functions/valentia-room/stock-156.js';
import {electronicExcess} from '../../src/domain/formation-matcher.js';
import {classifyFormation,formationChoices,start,place,confirmClaim} from '../../src/domain/mesa-teste.js';
const card=uid=>{const c=officialStock.find(c=>c.uid===uid);assert.ok(c,uid);return c;};
const h1=card('001-02@2'),h2=card('001-02@3'),at=card('085-02@1'),si=card('014-01@1'),ge=card('032-01@1');
test('H, At, H: diagnóstico antigo não descarta bancada de três cartas',()=>{
 const cards=[h1,at,h2];
 assert.equal(electronicExcess('covalente',cards)?.modelId,'C-H2');
 assert.deepEqual(formationChoices('covalente',cards),[]);
 assert.equal(classifyFormation('covalente',cards).kind,'incomplete');
});
test('bancada inválida permanece incompleta até quatro cartas; cinco sem formação saturam',()=>{
 assert.equal(classifyFormation('covalente',[h1,at,h2,si]).kind,'incomplete');
 const cards=[h1,at,h2,si,ge];
 assert.deepEqual(formationChoices('covalente',cards),[]);
 assert.deepEqual(classifyFormation('covalente',cards),{kind:'saturation',start:0,length:5});
});
test('formações válidas conservam reconhecimento; seleção inválida não dá ponto',()=>{
 const br=card('035-01@2'),cards=[at,br];
 assert.equal(classifyFormation('covalente',cards).formed?.modelId,'C-AtBr');
 const s=start(officialStock,2,()=>.5,{manualClaims:true});
 s.players[1].zones.covalente=cards;
 s.phase='claim';s.claimReview={owner:1,next:'reveal'};
 assert.throws(()=>confirmClaim(s,1,'covalente',[at.uid,at.uid]));
 confirmClaim(s,1,'covalente',cards.map(c=>c.uid));
 assert.equal(s.players[1].wins.covalente.modelId,'C-AtBr');
});
