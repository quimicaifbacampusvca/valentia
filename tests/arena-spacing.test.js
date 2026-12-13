import test from 'node:test';
import assert from 'node:assert/strict';
import {polygonGap} from '../src/ui/arena-spacing.js';
const box=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
test('distância entre caixas separadas e sobrepostas',()=>{assert.equal(polygonGap(box(0,0,10,10),box(14,0,10,10)),4);assert.equal(polygonGap(box(0,0,10,10),box(8,0,10,10)),-2);});
test('retângulos externos podem cruzar sem colisão das cartas diagonais',()=>{
 const diamond=(x,y)=>[{x,y:y-5},{x:x+5,y},{x,y:y+5},{x:x-5,y}];
 assert.ok(polygonGap(diamond(0,0),diamond(6,6))>0);
 assert.ok(polygonGap(diamond(0,0),diamond(3,3))<0);
});
