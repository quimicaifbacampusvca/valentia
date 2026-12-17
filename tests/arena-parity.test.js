import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {change,project} from '../supabase/functions/valentia-room/room-model.js';
import {arenaCatalog} from '../supabase/functions/valentia-room/arena-catalog.js';
import * as arena from '../supabase/functions/valentia-room/arena-engine.js';
import {loadCatalog} from '../src/catalog-library.js';
// Fixtures do protocolo anterior: mantêm cobertura de salas já iniciadas.
function startLegacy(room){room.state=arena.start(arenaCatalog,room.members.length);room.state.protocol='arena-v2';arena.begin(room.state);}
test('motor idêntico cliente e servidor',()=>assert.equal(fs.readFileSync(new URL('../src/domain/mesa-teste.js',import.meta.url),'utf8'),fs.readFileSync(new URL('../supabase/functions/valentia-room/arena-engine.js',import.meta.url),'utf8')));
test('catálogo servidor tem IDs e artes oficiais',async()=>{const cat=await loadCatalog(async path=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+path,import.meta.url),'utf8'))}));assert.deepEqual(arenaCatalog.map(c=>[c.id,c.frontUrl,c.backUrl,c.abordagens]),cat.map(c=>[c.id,c.frontUrl,c.backUrl,c.abordagens]));});
test('arena online: distribuição, dono fora do turno, sigilo e autorização',()=>{
 const room={code:'AABBCCDDEE',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 startLegacy(room);
 const s=room.state;assert.equal(s.phase,'hidden');assert.equal(s.deck.length,97);
 if(s.open.id==='012-01'){const c=s.open;s.open=s.deck.pop();s.deck.push(c);}
 const idx=s.deck.findIndex(c=>c.id==='012-01');assert.ok(idx>=0);const [c]=s.deck.splice(idx,1);s.deck.push(c);
 assert.throws(()=>change(room,'b','arena-give',{target:0},[],[]));
 change(room,'a','arena-give',{target:1},[],[]);
 assert.throws(()=>change(room,'a','arena-place',{type:'ionica'},[],[]));
 change(room,'b','arena-place',{type:'ionica'},[],[]);
 assert.throws(()=>change(room,'a','arena-move',{owner:1,from:'ionica',uid:c.uid,to:'metalica'},[],[]));
 change(room,'b','arena-move',{owner:0,from:'ionica',uid:c.uid,to:'metalica'},[],[]);
 assert.equal(s.players[1].zones.metalica[0].uid,c.uid);
 const view=project(room,'b');assert.equal(view.state.deck,undefined);assert.deepEqual(Object.keys(view.state.hint),['backUrl']);assert.equal(view.state.protocol,'arena-v2');
});

test('servidor restringe realocação aos destinatários e fecha janela antes de revelar',()=>{
 const room={code:'AABBCCDDEE',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'},{uid:'c',name:'Caio'}],state:null};
 startLegacy(room);
 const s=room.state;
 // Devolver a carta aberta inicial antes de preparar as duas compras.
 // A fechada precisa ficar no topo por último, pois give usa deck.pop().
 s.deck.push(s.open);s.open=null;
 const extract=id=>{const i=s.deck.findIndex(c=>c.id===id);assert.ok(i>=0,'Carta da fixture ausente: '+id);return s.deck.splice(i,1)[0];};
 const c=extract('012-01'),d=extract('020-01'),open=extract('001-02');
 assert.notEqual(c.uid,d.uid);
 s.players[2].zones.ionica.push(d);s.open=open;s.deck.push(c);
 assert.equal(s.deck.at(-1).uid,c.uid);assert.equal(s.open.uid,open.uid);
 const all=()=>[...s.deck,s.open,s.pending?.card,...s.discard,...s.players.flatMap(p=>[...Object.values(p.zones).flat(),...Object.values(p.wins).flatMap(w=>w?.cards??[])])].filter(Boolean);
 const initialIds=all().map(x=>x.uid).sort();
 assert.equal(initialIds.length,98);assert.equal(new Set(initialIds).size,98);
 change(room,'a','arena-give',{target:1},[],[]);
 assert.equal(s.pending.card.uid,c.uid);assert.equal(s.pending.target,1);
 change(room,'b','arena-place',{type:'ionica'},[],[]);
 assert.equal(s.players[1].zones.ionica[0].uid,c.uid);
 assert.equal(project(room,'b').state.closedRecipient,1);
 assert.throws(()=>change(room,'c','arena-move',{from:'ionica',uid:d.uid,to:'metalica'},[],[]),/Realocação disponível apenas/);
 change(room,'b','arena-move',{from:'ionica',uid:c.uid,to:'metalica'},[],[]);
 change(room,'a','arena-give',{target:2},[],[]);assert.equal(s.phase,'recipient');assert.equal(s.pending.card.uid,open.uid);assert.equal(s.pending.target,2);
 change(room,'c','arena-move',{from:'ionica',uid:d.uid,to:'metalica'},[],[]);
 change(room,'c','arena-place',{type:'covalente'},[],[]);assert.equal(s.phase,'reveal');
 assert.throws(()=>change(room,'b','arena-move',{from:'metalica',uid:c.uid,to:'ionica'},[],[]),/Realocação disponível apenas/);
 assert.throws(()=>change(room,'c','arena-move',{from:'metalica',uid:d.uid,to:'ionica'},[],[]),/Realocação disponível apenas/);
 change(room,'a','arena-reveal',{},[],[]);assert.equal(s.turn,2);assert.equal(s.active,1);assert.equal(s.phase,'hidden');assert.equal(s.closedRecipient,null);
 assert.deepEqual(all().map(x=>x.uid).sort(),initialIds,'Nenhuma carta criada, perdida ou duplicada durante a rodada');
});

test('eventos públicos numerados registram entrega, alocação, realocação e revelação',()=>{
 const room={code:'AABBCCDDEE',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 startLegacy(room);
 const s=room.state;s.deck.push(s.open);const extract=id=>s.deck.splice(s.deck.findIndex(c=>c.id===id),1)[0];const c=extract('012-01');s.open=extract('001-02');s.deck.push(c);
 assert.deepEqual(project(room,'b').state.motions,[]);
 change(room,'a','arena-give',{target:1},[],[]);
 change(room,'b','arena-place',{type:'ionica'},[],[]);
 const before=s.motionSeq;
 assert.throws(()=>change(room,'a','arena-move',{from:'ionica',uid:c.uid,to:'metalica'},[],[]));
 assert.equal(s.motionSeq,before);
 change(room,'b','arena-move',{from:'ionica',uid:c.uid,to:'metalica'},[],[]);
 change(room,'a','arena-give',{target:0},[],[]);change(room,'a','arena-place',{type:'covalente'},[],[]);change(room,'a','arena-reveal',{},[],[]);
 const a=project(room,'a').state,b=project(room,'b').state;
 assert.deepEqual(a.motions,b.motions);
 assert.deepEqual(a.motions.map(e=>e.kind),['give','place','move','give','place','reveal']);
 assert.deepEqual(a.motions.map(e=>e.seq),[1,2,3,4,5,6]);
 assert.equal(a.motions[0].legs[0].from.kind,'hidden');assert.equal(a.motions[0].legs[0].to.owner,1);
 assert.equal(a.motions[2].legs[0].uid,c.uid);assert.equal(a.motions[2].legs[0].from.type,'ionica');assert.equal(a.motions[2].legs[0].to.type,'metalica');
 assert.deepEqual(Object.keys(b.hint),['backUrl']);assert.equal(b.deck,undefined);
});

test('primeiro lance: frente privada apenas ao jogador da vez, revelação pública após entrega e troca de rodada',()=>{
 const room={code:'AB12345678',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 startLegacy(room);
 const top=room.state.deck.at(-1),a=project(room,'a').state,b=project(room,'b').state;
 assert.equal(a.privateCard.uid,top.uid);assert.equal(b.privateCard,undefined);assert.deepEqual(b.hint,{backUrl:top.backUrl});assert.equal(b.deck,undefined);
 change(room,'a','arena-give',{target:1},[],[]);
 for(const uid of ['a','b']){const v=project(room,uid).state;assert.equal(v.privateCard,undefined);assert.equal(v.motions[0].legs[0].uid,top.uid);assert.equal(v.motions[0].legs[0].to.owner,1);}
});

test('duas rodadas completas: alternância 0,1,0,1 e entregas cruzadas com propriedade real',()=>{
 const room={code:'AB12345678',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 startLegacy(room);
 const s=room.state;s.deck.push(s.open);
 const take=id=>{const i=s.deck.findIndex(c=>c.id===id);assert.ok(i>=0);return s.deck.splice(i,1)[0];};
 const cards=['003-01','012-01','020-01','013-01','019-01','038-01','056-01','031-01'].map(take);
 // Open primeiro; cada par futuro entra na ordem LIFO.
 s.open=cards[1];s.deck.push(cards[6],cards[7],cards[4],cards[5],cards[2],cards[3],cards[0]);
 const uids=['a','b'],deliveries=[0,0];
 for(let turn=1;turn<=4;turn++){
  const actor=(turn-1)%2;assert.equal(s.active,actor);assert.equal(s.turn,turn);
  const hidden=turn<=2?1-actor:actor;
  for(const owner of [hidden,1-hidden]){
   const phase=s.phase,c=phase==='hidden'?s.deck.at(-1):s.open;
   assert.throws(()=>change(room,uids[1-actor],'arena-give',{target:owner},[],[]));
   change(room,uids[actor],'arena-give',{target:owner},[],[]);
   if(s.phase==='recipient')change(room,uids[owner],'arena-place',{type:'metalica'},[],[]);
   assert.ok(s.players[owner].zones.metalica.some(x=>x.uid===c.uid));assert.ok(!s.players[1-owner].zones.metalica.some(x=>x.uid===c.uid));deliveries[owner]++;
  }
  change(room,uids[actor],'arena-reveal',{},[],[]);
 }
 assert.deepEqual(deliveries,[4,4]);assert.equal(s.turn,5);assert.equal(s.active,0);
 assert.deepEqual(s.players.map(p=>p.zones.metalica.length),[4,4]);
 for(const uid of uids)assert.deepEqual(project(room,uid).state.players,s.players);
});

test('modelos e encaixes idênticos cliente/servidor',()=>{for(const f of ['formation-models.js','formation-matcher.js'])assert.equal(fs.readFileSync(new URL('../src/domain/'+f,import.meta.url),'utf8'),fs.readFileSync(new URL('../supabase/functions/valentia-room/'+f,import.meta.url),'utf8'));});

test('online: ligações por posição, sobra preservada e duplicidade sem reutilizar cartas',()=>{
 const room={code:'AB12345678',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 startLegacy(room);
 const s=room.state,p=s.players[1],extract=id=>{
   if(s.open?.id===id){const c=s.open;s.open=null;return c;}
   const i=s.deck.findIndex(c=>c.id===id);assert.ok(i>=0,id);return s.deck.splice(i,1)[0];
 };
 s.deck.push(s.open);s.open=null;
 const old=[extract('008-02'),extract('008-03')];p.wins.covalente={label:'O₂',cards:old};
 const group=['001-02','001-03','008-01','001-04'].map(extract);
 p.zones.covalente=group.slice(0,-1);s.open=group.at(-1);s.phase='open';
 const all=()=>[...s.deck,...s.discard,...(s.open?[s.open]:[]),...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>[...Object.values(p.zones).flat(),...Object.values(p.wins).flatMap(w=>w?.cards??[])])].map(c=>c.uid).sort();
 const before=all();change(room,'a','arena-give',{target:1},[],[]);
 assert.throws(()=>change(room,'a','arena-place',{type:'covalente'},[],[]));
 change(room,'b','arena-place',{type:'covalente'},[],[]);
 assert.equal(p.wins.covalente,null);assert.deepEqual(p.zones.covalente,[group[0]]);assert.deepEqual(s.discard.map(c=>c.uid).sort(),[...old,...group.slice(1)].map(c=>c.uid).sort());
 assert.deepEqual(all(),before);assert.deepEqual(project(room,'a').state.players,project(room,'b').state.players);
 assert.equal(project(room,'a').state.motions.at(-1).kind,'burst');
});

test('variantes eletrônicas 1A normalizadas e antigas são equivalentes nos dois motores',()=>{
 const raw=arenaCatalog.find(c=>c.id==='001-02'),other=arenaCatalog.find(c=>c.id==='001-03');
 const group=[{...raw,uid:'a'},{...other,uid:'b'}];
 assert.equal(group[0].posicao_eletron,'direita');
 assert.deepEqual(group.map(c=>c.posicoes_eletrons??[c.posicao_eletron]),[['direita'],['direita']]);
 const room={code:'AB12345678',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 startLegacy(room);
 const s=room.state,p=s.players[0];s.phase='open';p.zones.covalente=[group[0]];s.open=group[1];
 change(room,'a','arena-give',{target:0},[],[]);change(room,'a','arena-place',{type:'covalente'},[],[]);
 assert.equal(p.wins.covalente.label,'H₂');
});

test('salas novas: baralho progressivo V2 autoritativo, mesmo com pedido de reforço pelo cliente',()=>{
 for(let n=2;n<=6;n++){
  const room={code:'AB12345678',revision:0,members:Array.from({length:n},(_,i)=>({uid:String(i),name:'Jogador '+(i+1)})),state:null};
  change(room,'0','start',{protocol:'arena-v2',manualClaims:true,deckSize:'double'},[],[]);
  const s=room.state,all=[...s.deck,s.open],size=({2:99,3:105,4:111,5:120,6:156})[n];assert.equal(all.length,size);assert.equal(new Set(all.map(c=>c.simbolo)).size,38);assert.equal(new Set(all.map(c=>c.uid)).size,size);assert.equal(project(room,'0').state.remaining,size-1);assert.equal(project(room,'0').state.initialCardCount,size);assert.equal(s.deckComposition,'progressive-v2');assert.equal(project(room,'0').state.privateCard,undefined);assert.equal(s.rulesVersion,'limited-v1');assert.equal(project(room,String(n-1)).state.privateCard,undefined);assert.deepEqual(all.find(c=>c.id==='087-01').abordagens,['ionica','metalica']);
 }
});

test('descarte online expõe apenas o verso e a quantidade do monte',()=>{
 const room={code:'AB12345678',revision:0,members:[{uid:'a',name:'Ana'},{uid:'b',name:'Bia'}],state:null};
 startLegacy(room);
 const card=room.state.deck.pop();room.state.discard.push(card);
 for(const uid of ['a','b']){const s=project(room,uid).state;assert.deepEqual(s.discardTop,{backUrl:card.backUrl});assert.equal(s.discardCount,1);}
});
