import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {change,project} from '../supabase/functions/valentia-room/room-model.js';
import {arenaCatalog} from '../supabase/functions/valentia-room/arena-catalog.js';
import {loadCatalog} from '../src/catalog-library.js';
test('motor idêntico cliente e servidor',()=>assert.equal(fs.readFileSync(new URL('../src/domain/mesa-teste.js',import.meta.url),'utf8'),fs.readFileSync(new URL('../supabase/functions/valentia-room/arena-engine.js',import.meta.url),'utf8')));
test('catálogo servidor tem IDs e artes oficiais',async()=>{const cat=await loadCatalog(async path=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+path,import.meta.url),'utf8'))}));assert.deepEqual(arenaCatalog.map(c=>[c.id,c.frontUrl,c.backUrl,c.abordagens]),cat.map(c=>[c.id,c.frontUrl,c.backUrl,c.abordagens]));});
test('arena online: distribuição, dono fora do turno, sigilo e autorização',()=>{
 const room={code:'AABBCCDDEE',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 change(room,'a','start',{protocol:'arena-v2'},[],[]);
 const s=room.state;assert.equal(s.phase,'hidden');assert.equal(s.deck.length,199);
 const idx=s.deck.findIndex(c=>c.id==='012-01');const [c]=s.deck.splice(idx,1);s.deck.push(c);
 assert.throws(()=>change(room,'b','arena-give',{target:0},[],[]));
 change(room,'a','arena-give',{target:1},[],[]);
 assert.throws(()=>change(room,'a','arena-place',{type:'ionica'},[],[]));
 change(room,'b','arena-place',{type:'ionica'},[],[]);
 assert.throws(()=>change(room,'a','arena-move',{owner:1,from:'ionica',uid:c.uid,to:'metalica'},[],[]));
 change(room,'b','arena-move',{owner:0,from:'ionica',uid:c.uid,to:'metalica'},[],[]);
 assert.equal(s.players[1].zones.metalica[0].uid,c.uid);
 const view=project(room,'b');assert.equal(view.state.deck,undefined);assert.deepEqual(Object.keys(view.state.hint),['backUrl']);assert.equal(view.state.protocol,'arena-v2');
});

test('realocação fora do turno durante reveal não altera fase ou vez; dono da vez pode revelar',()=>{
 const room={code:'AABBCCDDEE',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 change(room,'a','start',{protocol:'arena-v2'},[],[]);
 const s=room.state;s.active=1;s.turn=2;s.phase='reveal';s.open=null;
 const idx=s.deck.findIndex(c=>c.id==='012-01');const [c]=s.deck.splice(idx,1);s.players[0].zones.ionica.push(c);
 change(room,'a','arena-move',{from:'ionica',uid:c.uid,to:'metalica',position:0},[],[]);
 assert.equal(s.active,1);assert.equal(s.phase,'reveal');assert.equal(s.turn,2);
 assert.throws(()=>change(room,'a','arena-reveal',{},[],[]));
 change(room,'b','arena-reveal',{},[],[]);
 assert.equal(s.active,0);assert.equal(s.phase,'hidden');assert.equal(s.turn,3);
 assert.equal(project(room,'a').state.turn,project(room,'b').state.turn);
});
