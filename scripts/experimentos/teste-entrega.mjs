import test from 'node:test';
import assert from 'node:assert/strict';
import {officialStock} from '../../supabase/functions/valentia-room/stock-156.js';
import {start,give,place,move,destinations,canMove,senderDestinations} from '../../src/domain/mesa-teste.js';
const card=id=>officialStock.find(c=>c.uid===id);
function state(){
 const s=start(officialStock,2,()=>.5,{manualClaims:true,endAfterTwoRecycles:true});
 s.senderCategoryExperiment=true;s.phase='open';s.open=card('003-01@1');return s;
}
test('remetente fixa destino e impede redirecionamento',()=>{
 const s=state();assert.throws(()=>give(s,1,()=>.5));give(s,1,()=>.5,'metalica');
 assert.deepEqual(destinations(s),['metalica']);assert.throws(()=>place(s,'ionica'));assert.equal(canMove(s,0),false);
 place(s,'metalica');assert.equal(s.players[1].zones.metalica.at(-1).uid,'003-01@1');
});
test('realocação defensiva retira carta da categoria fixada sem mover a pendente',()=>{
 const s=state(),p=s.players[1];
 p.zones.metalica=[card('019-01@2'),card('012-01@2'),card('020-03@1'),card('013-01@1')];
 p.wins.metalica={label:'Rede metálica',cards:['037-01@1','055-01@1','087-01@1','031-01@1','049-01@1'].map(card)};
 give(s,1,()=>.5,'metalica');assert.throws(()=>move(s,1,'metalica',s.pending.card.uid,'ionica'));
 move(s,1,'metalica','019-01@2','ionica');assert.equal(canMove(s,1),false);
 place(s,'metalica');assert.equal(p.zones.metalica.length,4);assert.ok(p.wins.metalica);assert.equal(p.zones.ionica[0].uid,'019-01@2');
});
test('categoria não fixada continua controlada pelo destinatário da fechada',()=>{
 const s=state();s.phase='hidden';s.deck.push(card('003-01@1'));give(s,1,()=>.5);assert.deepEqual(destinations(s).sort(),['ionica','metalica']);place(s,'ionica');assert.equal(s.players[1].zones.ionica.length,1);
});
test('bancada sem espaço só é oferecida quando existe saída legal',()=>{
 const s=state(),p=s.players[1];p.zones.ionica=['019-01@2','012-01@2','020-03@1','013-01@1','037-01@1'].map(card);
 assert.ok(senderDestinations(p,s.open).includes('ionica'));
 give(s,1,()=>.5,'ionica');assert.deepEqual(destinations(s),[]);
 assert.throws(()=>move(s,1,'ionica','019-01@2','ionica'));
 move(s,1,'ionica','019-01@2','metalica');assert.ok(destinations(s).includes('ionica')||s.phase==='claim');
});
