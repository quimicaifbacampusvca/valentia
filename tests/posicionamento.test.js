import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';
import {match,findPositionedFormation,classifyFormation,start,begin,give,place,move,TYPES} from '../src/domain/mesa-teste.js';
import {matchPositionedModels,positionedContinuation} from '../src/domain/formation-matcher.js';
import {groupLayout} from '../src/ui/mesa-layout.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
const cards=ids=>ids.map((id,i)=>({...catalog.find(c=>c.id===id),uid:id+'@position'+i}));
function fixture(type,ids,previous=null){
 const s=start(catalog,2),p=s.players[0],group=cards(ids);begin(s);s.phase='open';p.zones[type]=group.slice(0,-1);s.open=group.at(-1);p.wins[type]=previous;return {s,p,group};
}
const all=s=>[...s.deck,...s.discard,...(s.open?[s.open]:[]),...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>TYPES.flatMap(t=>[...p.zones[t],...(p.wins[t]?.cards??[])]))].map(c=>c.uid).sort();
test('H-H-O-H: maior ligação contígua H-O-H, sem permutar ou descartar H excedente',()=>{
 const {s,p,group}=fixture('covalente',['001-02','001-03','008-01','001-04']);
 const before=all(s);const hit=findPositionedFormation('covalente',group);assert.equal(hit.start,1);assert.equal(hit.formed.label,'H₂O');
 assert.deepEqual(hit.formed.cards.map(c=>c.uid),group.slice(1).map(c=>c.uid));
 give(s,0);place(s,'covalente');assert.equal(p.wins.covalente.label,'H₂O');assert.deepEqual(p.zones.covalente,[group[0]]);assert.equal(s.discard.length,0);assert.deepEqual(all(s),before);
 assert.deepEqual(groupLayout('covalente',p.wins.covalente.cards,p.wins.covalente).items.map(x=>x.card.uid),group.slice(1).map(c=>c.uid));
});
test('H-H-O não é H2O; não unir cartas separadas por uma posição ocupada',()=>{
 const group=cards(['001-02','001-03','008-01']);assert.equal(match('covalente',group),null);
 assert.equal(findPositionedFormation('covalente',group).formed.label,'H₂');
 const separated=cards(['011-02','012-01','017-01']);assert.notEqual(findPositionedFormation('ionica',separated)?.formed.label,'NaCl');
});
test('duas ligações contíguas distintas: NaCl e MgO geram duplicidade, sobra permanece',()=>{
 const {s,p,group}=fixture('ionica',['017-01','011-02','012-02','008-02','035-01']);
 const before=all(s);give(s,0);place(s,'ionica');assert.equal(p.wins.ionica,null);assert.deepEqual(p.zones.ionica,[group[4]]);
 assert.deepEqual(s.discard.map(c=>c.uid).sort(),group.slice(0,4).map(c=>c.uid).sort());assert.deepEqual(all(s),before);
 assert.ok(s.motions.some(e=>e.kind==='burst'));
});
test('duplicidade covalente só descarta a conquista e o novo trecho válido',()=>{
 const old=cards(['001-02','009-01']).map(c=>({...c,uid:c.uid+'@old'}));
 const {s,p,group}=fixture('covalente',['001-02','001-03','008-01','001-04'],{label:'HF',cards:old});
 const before=all(s);give(s,0);place(s,'covalente');assert.equal(p.wins.covalente,null);
 assert.deepEqual(p.zones.covalente,[group[0]]);assert.deepEqual(s.discard.map(c=>c.uid).sort(),[...old,...group.slice(1)].map(c=>c.uid).sort());assert.deepEqual(all(s),before);
});
test('CH4: preservar prefixo C-H-H-H sem pontuar H2 prematuramente; cinco cartas fecham',()=>{
 const group=cards(['006-01','001-02','001-03','001-04','001-02']);
 for(let i=2;i<5;i++){assert.ok(positionedContinuation('covalente',group.slice(0,i)));assert.equal(classifyFormation('covalente',group.slice(0,i)).kind,'incomplete');}
 assert.equal(matchPositionedModels('covalente',group).label,'CH₄');
});
test('reorganização na janela de realocação reavalia imediatamente, sem mexer nas conquistas',()=>{
 const {s,p,group}=fixture('covalente',['001-02','001-03','008-01','001-04']);
 p.zones.covalente=group.slice(0,3);s.closedRecipient=0;
 move(s,0,'covalente',group[1].uid,'covalente',null,2);
 assert.equal(p.wins.covalente.label,'H₂O');assert.equal(p.zones.covalente.length,0);
 assert.throws(()=>move(s,0,'covalente',group[0].uid,'covalente',null,0),/bloqueada/);
});
test('cinco metais novos perdem ponto anterior, nunca saturam; nenhuma outra categoria é afetada',()=>{
 const old=cards(['038-01','056-01','031-01','003-02','012-02']).map(c=>({...c,uid:c.uid+'@old'}));
 const {s,p,group}=fixture('metalica',['003-01','012-01','020-01','013-01','019-01'],{label:'Rede metálica',cards:old});
 const ionic=cards(['011-02','017-01']);p.wins.ionica={label:'NaCl',cards:ionic};const before=all(s);
 give(s,0);place(s,'metalica');assert.equal(p.wins.metalica,null);assert.equal(s.discard.length,10);assert.deepEqual(p.wins.ionica.cards,ionic);assert.equal(s.motions.at(-1).kind,'burst');assert.deepEqual(all(s),before);
});
