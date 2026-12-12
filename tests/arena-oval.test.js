import test from 'node:test';
import assert from 'node:assert/strict';
import {ovalSeat,viewerSeats} from '../src/ui/mesa-layout.js';
test('oval: 2 a 6, todos os observadores, ordem, ângulos e extremos',()=>{
 for(let n=2;n<=6;n++)for(let v=0;v<n;v++)for(const mobile of [false,true]){
  const seats=viewerSeats(n,v),points=seats.map(s=>ovalSeat(n,s.position,mobile));
  assert.equal(seats[0].owner,v);assert.equal(points[0].x,50);assert.equal(points[0].angle,0);
  assert.equal(points[0].y,Math.max(...points.map(p=>p.y)));
  assert.equal(new Set(points.map(p=>p.x+','+p.y)).size,n);
  for(const p of points)assert.ok(p.x>0&&p.x<100&&p.y>0&&p.y<100&&Math.abs(p.angle)<=180);
 }
});
