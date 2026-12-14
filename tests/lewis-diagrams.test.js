import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {electronPair,bondLines,shellLewis,diatomicLewis,exceptionLewis,ionicLewis,metalLewis,gameLewis,waterLewis,chlorineLewis,ruleExamples,ruleGameExamples} from '../src/domain/lewis-diagrams.js';
import {loadCatalog} from '../src/catalog-library.js';import {buildAtlas} from '../src/domain/atlas.js';
const count=m=>m.atoms.reduce((s,a)=>s+a.dots.length,0)+m.bonds.reduce((s,b)=>s+2*b.order,0);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7);
test('Lewis: simetria dos pares e das ligações em qualquer direção',()=>{
 for(const d of ['right','left','top','bottom']){const [a,b]=electronPair(0,0,d);near(Math.hypot(a.x,a.y),Math.hypot(b.x,b.y));near(Math.hypot(a.x-b.x,a.y-b.y),12);}
 for(const b of [{x:100,y:0},{x:0,y:100},{x:60,y:80},{x:-60,y:80}])for(let order=1;order<=3;order++){
  const lines=bondLines({x:0,y:0},b,order);assert.equal(lines.length,order);const dx=b.x/100,dy=b.y/100;
  lines.forEach((l,i)=>{near((l.x2-l.x1)*dy-(l.y2-l.y1)*dx,0);near(l.x1*(-dy)+l.y1*dx,(i-(order-1)/2)*8);near((l.x1+l.x2)*dx+(l.y1+l.y2)*dy,100);});
 }
});
test('Lewis: elétrons conservados e octetos incompletos explícitos',()=>{
 assert.equal(count(shellLewis(2)),2);assert.equal(count(shellLewis(8)),8);
 for(const [order,total] of [[1,2],[2,12],[3,10]])assert.equal(count(diatomicLewis(order)),total);
 for(const [s,total,degree] of [['BF3',24,3],['BCl3',24,3],['BeCl2',16,2]])for(const ortho of [false,true]){const m=exceptionLewis(s,ortho);assert.equal(count(m),total);assert.equal(m.bonds.length,degree);assert.equal(m.atoms[0].dots.length,0);assert.ok(m.atoms.slice(1).every(a=>a.dots.length===6));}
});
test('NaCl: seta parte do elétron doador e aponta para posição receptora sem duplicar elétrons',()=>{
 const before=ionicLewis(0),during=ionicLewis(1),after=ionicLewis(2);for(const m of [before,during,after])assert.equal(count(m),8);
 assert.deepEqual(during.transfer.source,during.atoms[0].dots[0]);const target=after.atoms[1].dots.find(p=>p.transferred);assert.equal(during.transfer.target.x,target.x);assert.equal(during.transfer.target.y,target.y);assert.ok(target.x>during.transfer.source.x);assert.equal(after.atoms[0].charge,'+');assert.equal(after.atoms[1].charge,'−');
});
test('Diagramas: elétrons livres e campo metálico não invadem símbolos',()=>{
 for(const m of [shellLewis(2),shellLewis(8),...([1,2,3].map(diatomicLewis)),...(['BF3','BCl3','BeCl2'].map(s=>exceptionLewis(s))),ionicLewis(0),ionicLewis(2),metalLewis(),metalLewis(true)])for(const p of [...m.atoms.flatMap(a=>a.dots),...(m.field??[])])for(const a of m.atoms){assert.ok(Math.hypot(p.x-a.x,p.y-a.y)>=27);assert.ok(p.x>=3&&p.x<=477&&p.y>=3&&p.y<=260);}
});
test('Encaixes didáticos usam as direções homologadas do motor e conservam elétrons',async()=>{
 const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))})),rows=buildAtlas(catalog);
 for(const [id,total] of [['C-BF3',24],['C-BCl3',24],['C-BeCl2',16]]){const row=rows.find(r=>r.model.id===id);assert.ok(row,id);const r=row.at(0),m=gameLewis(r);assert.equal(count(m),total);for(const p of m.atoms.flatMap(a=>a.dots)){assert.ok(p.x>=4&&p.x<=476&&p.y>=4&&p.y<=260);for(const a of m.atoms)assert.ok(Math.hypot(p.x-a.x,p.y-a.y)>=27);}for(const b of m.bonds){const a=m.atoms[b.a],c=m.atoms[b.b];assert.ok(a.x===c.x||a.y===c.y);}}
});

test('Lewis: ligações compactas e distâncias proporcionais sem alterar a ordem',()=>{
 for(const m of [...[1,2,3].map(diatomicLewis),...['BF3','BCl3','BeCl2'].map(s=>exceptionLewis(s))]){
  for(const b of m.bonds){const a=m.atoms[b.a],c=m.atoms[b.b];assert.ok(Math.hypot(c.x-a.x,c.y-a.y)<=120.01);for(const l of bondLines(a,c,b.order))assert.ok(Math.hypot(l.x2-l.x1,l.y2-l.y1)<=76.01);}
 }
});

test('Escala comum: exemplos compactos cabem na largura de referência',()=>{
 for(const m of [shellLewis(2),shellLewis(8),...[1,2,3].map(diatomicLewis),...['BF3','BCl3','BeCl2'].map(s=>exceptionLewis(s)),ionicLewis(0),ionicLewis(1),ionicLewis(2),metalLewis(),metalLewis(true)]){
 const xs=m.atoms.flatMap(a=>[a.x-24,a.x+24,...a.dots.map(p=>p.x)]);if(m.field)xs.push(114,366);assert.ok(Math.max(...xs)-Math.min(...xs)+28<=340);
 }
 for(const m of [1,2,3].map(diatomicLewis))for(const b of m.bonds)for(const l of bondLines(m.atoms[b.a],m.atoms[b.b],b.order))assert.ok(Math.hypot(l.x2-l.x1,l.y2-l.y1)<=40.01);
});

test('Dueto e octeto: exemplos simultâneos, conservação e contagem local de elétrons',()=>{
 const around=(m,i)=>m.atoms[i].dots.length+m.bonds.filter(b=>b.a===i||b.b===i).reduce((n,b)=>n+2*b.order,0);
 for(const [rule,expected,totals] of [[2,[[2],[2,2],[8,2,2]],[2,2,8]],[8,[[8],[8,8],[8,2,2]],[8,14,8]]]){
  const models=ruleExamples(rule);assert.equal(models.length,3);
  models.forEach((m,j)=>{assert.equal(count(m),totals[j]);assert.deepEqual(m.atoms.map((_,i)=>around(m,i)),expected[j]);});
 }
 const a=waterLewis(2),b=waterLewis(8);assert.deepEqual(a.atoms,b.atoms);assert.deepEqual(a.bonds,b.bonds);assert.deepEqual(a.focus,[1,2]);assert.deepEqual(b.focus,[0]);
 const [o,h1,h2]=a.atoms;const u=[h1.x-o.x,h1.y-o.y],v=[h2.x-o.x,h2.y-o.y];near(Math.hypot(...u),Math.hypot(...v));near(Math.acos((u[0]*v[0]+u[1]*v[1])/(84*84))*180/Math.PI,104.5);
 for(const m of [a,chlorineLewis()])for(const p of m.atoms.flatMap(x=>x.dots))for(const x of m.atoms)assert.ok(Math.hypot(p.x-x.x,p.y-x.y)>=27);
});

test('Dueto e octeto: encaixes homologados preservam elétrons e destaque',async()=>{
 const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))})),rows=buildAtlas(catalog);
 for(const rule of [2,8]){
  const models=ruleGameExamples(rule,rows);
  assert.equal(models.length,3);assert.equal(models[0].formationId,undefined);assert.match(models[0].caption,/sem carta/);
  assert.deepEqual(models.slice(1).map(m=>m.formationId),[rule===2?'C-H2':'C-Cl2','C-H2O']);
  for(const m of models.slice(1)){
   for(const b of m.bonds){const a=m.atoms[b.a],c=m.atoms[b.b];assert.ok(a.x===c.x||a.y===c.y);}
   const total=m.formationId==='C-H2'?2:m.formationId==='C-Cl2'?14:8;assert.equal(count(m),total);
   for(const [i,a] of m.atoms.entries()){const around=a.dots.length+m.bonds.filter(b=>b.a===i||b.b===i).reduce((n,b)=>n+2*b.order,0);assert.equal(around,a.symbol==='H'?2:8);}
  }
  assert.deepEqual(models[2].focus.map(i=>models[2].atoms[i].symbol),rule===2?['H','H']:['O']);
 }
});
