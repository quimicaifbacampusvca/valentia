import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
const card=(id,i)=>({...catalog.find(c=>c.id===id),uid:String(i)});
import {groupLayout,seatPositions,seatAngles,groupScene,viewerSeats} from '../src/ui/mesa-layout.js';
test('lugares únicos, perspectiva inferior fixa para 2 a 6',()=>{
 for(let n=2;n<=6;n++){const a=seatPositions(n);assert.equal(a.length,n);assert.equal(a[0],'bottom');assert.equal(new Set(a).size,n);}
});
test('CH4: quatro direções e instâncias preservadas',()=>{
 const cards=['006-01','001-02','001-02','001-03','001-04'].map(card);
 const l=groupLayout('covalente',cards);
 assert.equal(l.label,'CH₄');assert.equal(l.items.length,5);assert.equal(l.edges.length,4);assert.ok(l.edges.every(e=>e[0]===0&&e[2]===1));
 assert.equal(new Set(l.items.map(a=>a.x+','+a.y)).size,5);
 assert.deepEqual(l.items.map(x=>x.card.uid).sort(),cards.map(x=>x.uid).sort());
});
test('grupo incompleto não inventa uma receita',()=>{
 const c={id:'006-01',uid:'1',abordagens:['covalente']};
 assert.equal(groupLayout('covalente',[c]).formed,false);
});

test('orientação local das cartas e nenhuma ligação presumida',()=>{assert.equal(seatAngles.left,90);assert.equal(seatAngles.right,-90);assert.equal(seatAngles.top,180);assert.equal(seatAngles.bottom,0);assert.deepEqual(groupLayout('covalente',[{id:'006-01',uid:'1',abordagens:['covalente']}]).edges,[]);});

test('montagem parcial sugere posições sem atribuir ponto',()=>{
 const cards=['006-01','001-02','001-03'].map(card);
 const l=groupLayout('covalente',cards);assert.equal(l.formed,false);assert.equal(l.suggested,true);assert.equal(l.items.length,3);assert.equal(l.edges.length,2);
 const unsupported=groupLayout('covalente',[{id:'006-04',uid:'x',abordagens:['covalente']}]);assert.equal(unsupported.suggested,false);assert.deepEqual(unsupported.edges,[]);
});
test('cenas preservam proporção e não sobrepõem cartas rotacionadas',()=>{
 const groups=[['covalente',['006-01','001-02','001-02','001-03','001-04']],['covalente',['001-02','008-01','008-01','001-03']],['ionica',['019-01','008-01','019-02']],['metalica',['003-02','003-02','003-02','003-02','003-02']]];
 for(const [type,ids] of groups){
  const l=groupScene(groupLayout(type,ids.map(card)));
  assert.ok(l.width>0&&l.height>0);
  for(const a of l.items){assert.ok(a.cx-a.w/2>=0&&a.cy-a.h/2>=0);assert.ok(a.cx+a.w/2<=l.width&&a.cy+a.h/2<=l.height);}
  for(let i=0;i<l.items.length;i++)for(let j=i+1;j<l.items.length;j++){const a=l.items[i],b=l.items[j];assert.ok(Math.abs(a.cx-b.cx)>=(a.w+b.w)/2||Math.abs(a.cy-b.cy)>=(a.h+b.h)/2);}
 }
});

test('perspectiva individual de todos os jogadores de 2 a 6 sem trocar IDs',()=>{for(let n=2;n<=6;n++)for(let viewer=0;viewer<n;viewer++){const seats=viewerSeats(n,viewer);assert.deepEqual(seats[0],{position:'bottom',owner:viewer});assert.equal(new Set(seats.map(x=>x.owner)).size,n);assert.deepEqual(seats.map(x=>x.position),seatPositions(n));assert.deepEqual(seats.map(x=>x.owner),Array.from({length:n},(_,i)=>(viewer+i)%n));}});
