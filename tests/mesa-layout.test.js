import test from 'node:test';
import assert from 'node:assert/strict';
import {groupLayout,seatPositions,seatAngles} from '../src/ui/mesa-layout.js';
test('lugares únicos, perspectiva inferior fixa para 2 a 6',()=>{
 for(let n=2;n<=6;n++){const a=seatPositions(n);assert.equal(a.length,n);assert.equal(a[0],'bottom');assert.equal(new Set(a).size,n);}
});
test('CH4: quatro direções e instâncias preservadas',()=>{
 const cards=['006-01','001-02','001-02','001-03','001-04'].map((id,i)=>({id,uid:String(i),abordagens:['covalente']}));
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
