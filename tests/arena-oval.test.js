import test from 'node:test';
import assert from 'node:assert/strict';
import {FIXED_SEATS,fixedSeat,viewerSeats} from '../src/ui/mesa-layout.js';
test('seis posições retangulares aprovadas, sequência e ocupação estáveis',()=>{
 assert.deepEqual(FIXED_SEATS.map(s=>s.position),['bottom-left','bottom-right','right','top-right','top-left','left']);
 assert.deepEqual(FIXED_SEATS.map(s=>s.angle),[0,0,-90,180,180,90]);
 const occupancy={2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,4,5],6:[1,2,3,4,5,6]};
 for(let n=2;n<=6;n++)for(let v=0;v<n;v++){const seats=viewerSeats(n,v);assert.deepEqual(seats.map(s=>s.slot),occupancy[n]);assert.deepEqual(seats,viewerSeats(n,0));for(const s of seats)assert.equal(fixedSeat(s.position).slot,s.slot);}
});
