import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';
import {start,begin,give,place,availableClaims,confirmClaim,deferClaim,canDeferClaim,move} from '../src/domain/mesa-teste.js';
import {suggestModels} from '../src/domain/formation-matcher.js';
import {change,project} from '../supabase/functions/valentia-room/room-model.js';
const cat=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
const cards=ids=>ids.map((id,i)=>({...cat.find(c=>c.id===id),uid:id+'@manual'+i}));
function setup(type,ids){const s=start(cat,2,Math.random,{manualClaims:true}),p=s.players[0],group=cards(ids);begin(s);s.phase='open';p.zones[type]=group.slice(0,-1);s.open=group.at(-1);give(s,0);place(s,type);return {s,p,group};}
test('H-H-O-H: nenhuma conquista antes da confirmação, jogador escolhe água e preserva H',()=>{
 const {s,p,group}=setup('covalente',['001-02','001-03','008-01','001-04']);
 assert.equal(s.phase,'claim');assert.equal(p.wins.covalente,null);assert.equal(p.zones.covalente.length,4);
 const choices=availableClaims(s,0),water=choices.find(c=>c.formed.label==='H₂O');assert.deepEqual(water.uids,group.slice(1).map(c=>c.uid));
 assert.ok(choices.some(c=>c.formed.label==='H₂'));
 assert.throws(()=>confirmClaim(s,1,'covalente',water.uids));assert.throws(()=>confirmClaim(s,0,'covalente',group.slice(0,3).map(c=>c.uid)));
 confirmClaim(s,0,'covalente',water.uids);assert.equal(p.wins.covalente.label,'H₂O');assert.deepEqual(p.zones.covalente,[group[0]]);assert.equal(s.phase,'reveal');assert.equal(s.discard.length,0);
});
test('adiar H2 preserva cartas para montagem futura',()=>{
 const {s,p}=setup('covalente',['001-02','001-03']);assert.ok(canDeferClaim(s,0));deferClaim(s,0);assert.equal(s.phase,'reveal');assert.equal(p.wins.covalente,null);assert.equal(p.zones.covalente.length,2);
});
test('cinco metais exigem decisão; duplicidade elimina ponto somente após confirmação',()=>{
 const {s,p}=setup('metalica',['003-01','012-01','020-01','013-01','019-01']);assert.equal(p.wins.metalica,null);assert.equal(canDeferClaim(s,0),false);assert.throws(()=>deferClaim(s,0));
 p.wins.metalica={label:'Rede metálica',cards:cards(['038-01','056-01','031-01','003-02','012-02'])};confirmClaim(s,0,'metalica',availableClaims(s,0)[0].uids);
 assert.equal(p.wins.metalica,null);assert.equal(s.discard.length,10);
});
test('sugestão mostra elementos que faltam sem pontuar ou alterar estado',()=>{
 const group=cards(['006-01','001-02']),suggest=suggestModels('covalente',group,136),ch4=suggest.find(c=>c.label==='CH₄');assert.equal(ch4.matched,2);assert.deepEqual(ch4.missing,['H','H','H']);
});
test('servidor autoriza confirmação apenas ao proprietário, usa posições reais',()=>{
 const room={code:'AB12345678',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 change(room,'a','start',{protocol:'arena-v2',manualClaims:true},[],[]);
 const s=room.state,p=s.players[1];s.deck.push(s.open);const take=id=>s.deck.splice(s.deck.findIndex(c=>c.id===id),1)[0];p.zones.covalente=[take('001-02')];s.open=take('001-03');s.phase='open';change(room,'a','arena-give',{target:1,lockedType:'covalente'},[],[]);change(room,'b','arena-place',{type:'covalente'},[],[]);
 assert.equal(s.phase,'claim');const uids=p.zones.covalente.map(c=>c.uid);assert.equal(project(room,'a').state.claimReview.owner,1);
 assert.throws(()=>change(room,'a','arena-claim',{type:'covalente',uids},[],[]));assert.throws(()=>change(room,'b','arena-claim',{type:'covalente',uids:[uids[0],uids[0]]},[],[]));
 change(room,'b','arena-claim',{type:'covalente',uids},[],[]);assert.equal(p.wins.covalente.label,'H₂');assert.equal(s.phase,'reveal');
});
