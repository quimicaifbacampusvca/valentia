import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';
import {classifyFormation,start,begin,give,place,move,reveal,match,destinations} from '../src/domain/mesa-teste.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
const cards=ids=>ids.map((id,i)=>({...catalog.find(c=>c.id===id),uid:id+'@fixture'+i}));
const fixture=(t,ids)=>{const s=start(catalog,2);begin(s);const group=cards(ids),p=s.players[0];p.zones[t]=group.slice(0,-1);s.phase='open';s.open=group.at(-1);return {s,p,group};};
test('excesso de proporção iônica comprovado antes da saturação, sem destruir conquista bloqueada',()=>{
 const {s,p,group}=fixture('ionica',['019-01','019-02','009-01']);
 const old=cards(['011-02','017-01']);p.wins.ionica={label:'NaCl',cards:old};
 assert.equal(classifyFormation('ionica',group).kind,'excess-electronic');
 give(s,0);place(s,'ionica');assert.equal(p.zones.ionica.length,0);
 assert.deepEqual(s.discard.map(c=>c.uid).sort(),group.map(c=>c.uid).sort());assert.deepEqual(p.wins.ionica.cards,old);
 assert.equal(s.motions.at(-1).kind,'excess-electronic');
});
test('dueto e octeto: excesso demonstrável não é mera falta de ligação',()=>{
 assert.equal(classifyFormation('covalente',cards(['001-02','001-03','001-04'])).kind,'incomplete','Três H ainda podem integrar NH3 e outras formações');
 assert.equal(classifyFormation('covalente',cards(['001-02','017-01','009-01'])).kind,'excess-electronic','H, Cl e F não podem formar uma única estrutura conectada respeitando suas capacidades');
 assert.equal(classifyFormation('covalente',cards(['008-01','001-02','001-03'])).kind,'conquest');
 assert.equal(classifyFormation('covalente',cards(['008-01','001-02'])).kind,'incomplete');
 assert.equal(classifyFormation('ionica',cards(['017-01','009-01','035-01'])).kind,'incomplete');
 assert.equal(classifyFormation('covalente',cards(['005-01','009-01','009-02','009-03'])).kind,'conquest');
 assert.equal(classifyFormation('covalente',cards(['016-02','008-02','008-03'])).kind,'conquest');
});
test('metálica: cinco metais fecham ponto; seis em uma zona legada excedem limite',()=>{
 const ids=['003-01','012-01','020-01','013-01','019-01','038-01'];
 assert.equal(classifyFormation('metalica',cards(ids.slice(0,4))).kind,'incomplete');
 assert.equal(classifyFormation('metalica',cards(ids.slice(0,5))).kind,'conquest');
 assert.equal(classifyFormation('metalica',cards(ids)).kind,'excess-metallic');
 const {s,p,group}=fixture('metalica',ids);give(s,0);assert.ok(destinations(s).includes('metalica'));place(s,'metalica');
 assert.equal(p.wins.metalica,null);assert.equal(p.zones.metalica.length,0);assert.equal(s.discard.length,6);assert.equal(s.motions.at(-1).kind,'excess-metallic');
});
test('estouro voluntário por duplicidade: as duas montagens saem, sem descarte livre',()=>{
 const {s,p}=fixture('metalica',['003-01','012-01','020-01','013-01','019-01']);
 p.wins.metalica={label:'Rede metálica',cards:cards(['038-01','056-01','031-01','003-02','012-02'])};
 const expected=[...p.wins.metalica.cards,...p.zones.metalica,s.open].map(c=>c.uid).sort();
 give(s,0);place(s,'metalica');assert.equal(p.wins.metalica,null);assert.deepEqual(s.discard.map(c=>c.uid).sort(),expected);
 assert.equal(s.motions.at(-1).kind,'burst');assert.equal(s.motions.at(-1).legs.filter(l=>l.from.kind==='conquest').length,5);
});
test('reciclagem antes da consulta privada, sem usar cartas públicas ou conquistadas',()=>{
 const s=start(catalog,2),p=s.players[0],pool=cards(['003-01','012-01','020-01']);
 s.deck=[];s.discard=pool.slice(0,2);s.open=pool[2];
 const before=s.open.uid;begin(s,()=>.5);assert.equal(s.phase,'hidden');assert.equal(s.deck.length,2);assert.equal(s.discard.length,0);assert.equal(s.recycles,1);assert.equal(s.open.uid,before);
 const t=start(catalog,2);t.deck=[];t.discard=[];begin(t);assert.equal(t.phase,'open');
 const u=start(catalog,2);u.deck=[];u.discard=[];u.open=null;begin(u);assert.equal(u.phase,'finished');assert.equal(u.winner,null);
});

test('vitória em qualquer uma das seis ordens de conquista, somente na terceira categoria',()=>{
 const sequences=[['metalica','ionica','covalente'],['metalica','covalente','ionica'],['ionica','metalica','covalente'],['ionica','covalente','metalica'],['covalente','metalica','ionica'],['covalente','ionica','metalica']];
 const formations={metalica:['003-01','012-01','020-01','013-01','019-01'],ionica:['011-02','017-01'],covalente:['001-02','009-01']};
 for(const sequence of sequences){
  const s=start(catalog,2);begin(s);const p=s.players[0];
  for(let i=0;i<sequence.length;i++){
   const t=sequence[i],group=cards(formations[t]);p.zones[t]=group.slice(0,-1);s.phase='open';s.open=group.at(-1);
   give(s,0);place(s,t);assert.equal(Object.values(p.wins).filter(Boolean).length,i+1);
   assert.equal(s.phase==='finished',i===2);assert.equal(s.winner,i===2?0:null);
  }
 }
});
