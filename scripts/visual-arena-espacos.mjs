import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {start,match,classifyFormation} from '../src/domain/mesa-teste.js';
import {officialStock as catalog} from '../supabase/functions/valentia-room/stock-156.js';
import {project} from '../supabase/functions/valentia-room/room-model.js';
const out='arena-espacos-capturas';await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true}),results=[];
const sizes=[['desktop',1440,900],['mobile',390,844],['compacto',320,568],['tablet',768,1024],['horizontal',844,390],['mobile-360',360,640],['mobile-412',412,915],['notebook',1366,768],['fullhd',1920,1080]];
const kinds=['hidden','open','discard'];
// Estado de teste visual construído com as 156 instâncias homologadas; conquistas
// passam pelo motor, sem criar cópias. Não é uma simulação de partidas.
function fixture(n,mode,viewer=0){
 const s=start(catalog,n,()=>.999999,{manualClaims:true});s.deck.push(s.open);s.open=null;
 const take=predicate=>{const i=s.deck.findIndex(predicate);assert.ok(i>=0,'Estoque insuficiente: '+mode);return s.deck.splice(i,1)[0];};
 const winners=mode==='formacoes'?0:mode==='uma-conquista'?1:mode==='duas-conquistas'?2:n;
 for(let i=0;i<n;i++){
  const p=s.players[i];p.name='Jogador '+(i+1);
  if(i<winners){const cards=Array.from({length:5},()=>take(c=>c.abordagens.includes('metalica')));const formed=match('metalica',cards);assert.ok(formed);p.wins.metalica=formed;}
 }
 for(const p of s.players){
  for(const type of ['ionica','covalente']){
   const group=p.zones[type],limit=mode==='mesa-cheia'?3:2;
   for(let j=0;j<limit;j++){
    const k=s.deck.findIndex(c=>c.abordagens.includes(type)&&classifyFormation(type,[...group,c]).kind==='incomplete');
    if(k<0)break;group.push(s.deck.splice(k,1)[0]);
   }
   assert.ok(group.length>0,'Formação de teste ausente');
  }
  if(!p.wins.metalica){const k=s.deck.findIndex(c=>c.abordagens.includes('metalica'));if(k>=0)p.zones.metalica.push(s.deck.splice(k,1)[0]);}
 }
 s.open=take(()=>true);s.discard=[take(()=>true),take(()=>true)];
 s.protocol='arena-v2';s.phase='open';s.turn=3;s.active=0;
 const all=[...s.deck,s.open,...s.discard,...s.players.flatMap(p=>[...Object.values(p.zones).flat(),...Object.values(p.wins).flatMap(w=>w?.cards??[])])];
 assert.equal(all.length,156);assert.equal(new Set(all.map(c=>c.uid)).size,156);
 return project({code:'AB12345678',revision:1,members:s.players.map((p,i)=>({uid:String(i),name:p.name})),state:s},String(viewer)).state;
}
// Medir os cartões efetivamente projetados, inclusive a orientação horizontal
// da conquista. Sobreposição dentro do mesmo leque é intencional.
async function measure(page){
 return page.evaluate(async()=>{
  const {projectedQuads,polygonGap}=await import('/src/ui/arena-spacing.js');
  const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
  const slots=[...document.querySelectorAll('.mt-center .mt-pile-button')];
  const cards=[...document.querySelectorAll('.mt-seat .mt-fan-card')];
  const quads=projectedQuads([...slots,...cards]);
  const piles=slots.map((e,i)=>({kind:e.dataset.pile,empty:e.disabled,visible:getComputedStyle(e).visibility==='visible'&&(!e.disabled||getComputedStyle(e.querySelector('.mt-empty')).visibility==='visible'),...rect(e),quad:quads[i]}));
  const groups=cards.map((e,i)=>({owner:e.closest('.mt-seat').dataset.seat,group:e.closest('.mt-stack'),quad:quads[slots.length+i]}));
  const gap=(a,b)=>polygonGap(a.quad,b.quad),min=xs=>xs.length?Math.min(...xs):null;
  const seats=[...document.querySelectorAll('.mt-seat,.mt-reserved')].map(e=>({slot:Number(e.dataset.fixedSlot),owner:e.dataset.seat??null,portrait:e.dataset.portraitSeat,...rect(e)})).sort((a,b)=>a.slot-b.slot);
  const cardSizes=quads.slice(slots.length).map(q=>Math.min(...q.map((p,i)=>Math.hypot(p.x-q[(i+1)%q.length].x,p.y-q[(i+1)%q.length].y))));
  const markers=[...document.querySelectorAll('.mt-fixed-shell .mt-marker')].map(e=>{const score=e.querySelector('.mt-score'),r=score?.getBoundingClientRect();return {owner:Number(e.dataset.markerOwner),score:Number(score?.dataset.score),visible:!!r&&r.width>0&&r.height>0&&getComputedStyle(score).visibility==='visible',font:score?parseFloat(getComputedStyle(score).fontSize):0};});
  const cardsLoaded=cards.every(e=>{const im=e.querySelector('img'),r=im?.getBoundingClientRect();return !!r&&r.width>0&&r.height>0&&im.complete&&im.naturalWidth>0});
  const summaries=[...document.querySelectorAll('.mt-fixed-table .mt-stack-symbols')].map(e=>({font:parseFloat(getComputedStyle(e).fontSize),visible:e.getBoundingClientRect().height>0,clipped:e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1}));
  const allQuads=quads.every(q=>q.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))&&Math.abs(q.reduce((sum,p,i)=>{const next=q[(i+1)%q.length];return sum+p.x*next.y-next.x*p.y;},0))>1);
  return {piles,seats,allQuads,cardCount:cards.length,cardsLoaded,minCardEdge:min(cardSizes),markers,summaries,groups:new Set(groups.map(g=>g.group)).size,minPileGap:min(piles.flatMap((a,i)=>piles.slice(i+1).map(b=>gap(a,b)))),minCenterGap:min(piles.flatMap(a=>groups.map(b=>gap(a,b)))),minGroupGap:min(groups.flatMap((a,i)=>groups.slice(i+1).filter(b=>a.owner===b.owner&&a.group!==b.group).map(b=>gap(a,b)))),minNeighborGap:min(groups.flatMap((a,i)=>groups.slice(i+1).filter(b=>a.owner!==b.owner).map(b=>gap(a,b)))),fitMinimum:Number(document.querySelector('.mt-table').dataset.fitMinimum??1),overflow:document.documentElement.scrollWidth>innerWidth+1};
 });
}
const modes=['formacoes','uma-conquista','duas-conquistas','mesa-cheia'];
for(const [name,width,height] of sizes){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
 const page=await ctx.newPage();
 for(let n=2;n<=6;n++)for(const mode of modes){
  const key=name+'-'+n+'j-'+mode;
  try{
   const s=fixture(n,mode);
   await page.goto('http://127.0.0.1:8000/mesa-teste.html');
   await page.evaluate(async state=>{
    const old=document.querySelector('#mesa');const root=document.createElement('main');root.id='mesa';old.replaceWith(root);
    const {mountArena}=await import('/src/arena.js');window.__geometryArena=mountArena(root,{online:true,seat:0,initial:state,send:async()=>false});
   },s);
   await page.locator('.mt-table').waitFor();
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});
   const base=await measure(page);
   // A legenda externa nunca pode ocupar o cartão de identificação inferior.
   if(width<=360&&height>=width){
    const clearance=await page.evaluate(()=>{
     const legend=document.querySelector('.mt-pile-legend');
     const bottom=document.querySelector('.mt-fixed-shell .mt-marker[data-portrait-seat="bottom"] .mt-player');
     if(!legend||!bottom)return null;
     return legend.getBoundingClientRect().top-bottom.getBoundingClientRect().bottom;
    });
    assert.ok(clearance!==null&&clearance>=4,'Marcador inferior sobre a legenda: '+clearance+'px');
    if(mode==='mesa-cheia'&&n===6)await page.screenshot({path:out+'/'+key+'-legenda.png',fullPage:true});
   }

   const expected={2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,4,5],6:[1,2,3,4,5,6]}[n];
   assert.deepEqual(base.seats.filter(p=>p.owner!==null).map(p=>p.slot),expected);
   for(let i=0;i<n;i++)assert.equal(base.seats.find(p=>p.slot===expected[i]).owner,String(i));
   const planned=mode==='mesa-cheia'&&['desktop','mobile','horizontal'].includes(name);
   const scoreOK=base.markers.length===n&&base.markers.every(m=>m.visible&&m.font>=12&&m.score===Object.values(s.players[m.owner].wins).filter(Boolean).length);
   const expectedCards=s.players.reduce((sum,p)=>sum+Object.values(p.zones).flat().length+Object.values(p.wins).flatMap(w=>w?.cards??[]).length,0);
   const compact=width<=800||(width<=950&&height<=500);
   const minEdge=compact?12:24; // piso de miniatura; leitura integral exige ampliação.
   const portrait=width<=800&&height>=width;const compactLabels=portrait||(width<=950&&height<=500&&width>height);
   const legible=base.cardsLoaded&&base.cardCount===expectedCards&&base.minCardEdge>=minEdge&&base.summaries.every(m=>compactLabels?!m.visible:m.visible&&m.font>=11&&!m.clipped)&&scoreOK;
   if(portrait){assert.equal(base.seats.find(p=>p.owner==='0').portrait,'bottom');assert.equal(new Set(base.seats.map(p=>p.portrait)).size,6);}
   const geomOK=legible&&base.allQuads&&base.seats.length===6&&base.piles.length===3&&base.piles.every(p=>p.visible&&p.width>0&&p.height>0)&&base.minPileGap>=2&&base.minCenterGap>=3&&(base.minGroupGap===null||base.minGroupGap>=2)&&(base.minNeighborGap===null||base.minNeighborGap>=2)&&!base.overflow;
   if(planned||(!geomOK&&mode==='mesa-cheia'))await page.screenshot({path:out+'/'+key+'-completa.png',fullPage:true});
   let stable=true;const occupancy=[];let savedOccupancyFailure=false;
   // Verificar todas as combinações de ocupação, na mesma mesa, sem alterar
   // as posições dos jogadores. Apenas a projeção visual é modificada.
   for(let mask=0;mask<8;mask++){
    const next=structuredClone(s);
    if(!(mask&1)){next.hint=null;next.remaining=0;}
    if(!(mask&2))next.open=null;
    if(!(mask&4)){next.discardTop=null;next.discardCount=0;}
    await page.evaluate(state=>window.__geometryArena.update(state),next);
    const d=await measure(page);
    const seatOK=d.seats.length===6&&d.seats.every((p,i)=>p.slot===base.seats[i].slot&&p.owner===base.seats[i].owner&&['left','top','width','height'].every(k=>Math.abs(p[k]-base.seats[i][k])<1));
    const slotOK=seatOK&&d.piles.length===3&&d.piles.every(p=>p.width>0&&p.height>0)&&d.piles.every((p,i)=>p.kind===kinds[i]&&p.visible&&p.empty===!(mask&(1<<i))&&['left','top','width','height'].every(k=>Math.abs(p[k]-base.piles[i][k])<1));
    occupancy.push({mask,ok:slotOK,...(!slotOK?{slots:d.piles.map(p=>({kind:p.kind,empty:p.empty,visible:p.visible,left:p.left,top:p.top,width:p.width,height:p.height}))}:{})});stable=stable&&slotOK;
    if((mask===5&&planned)||(!slotOK&&!savedOccupancyFailure&&mode==='mesa-cheia')){await page.screenshot({path:out+'/'+key+'-ocupacao-'+mask+'.png',fullPage:true});if(!slotOK)savedOccupancyFailure=true;}
   }
   let zoomOK=true;
   if(mode==='mesa-cheia'&&n===6){
    await page.locator('.mt-seat .mt-won').first().click();
    await page.locator('#mt-detail[open] .mt-detail-card').first().click();
    const zoom=page.locator('.mt-zoom-art img');await zoom.waitFor();await zoom.evaluate(i=>i.decode());
    const z=await zoom.boundingBox();zoomOK=!!z&&z.width>=Math.min(150,width*.45)&&z.height>=180;
    if(!zoomOK)await page.screenshot({path:out+'/'+key+'-zoom-falha.png',fullPage:true});
   }
   results.push({name,n,mode,legible,scoreOK,zoomOK,cardCount:base.cardCount,expectedCards,minCardEdge:base.minCardEdge,clippedSummaries:base.summaries.filter(m=>m.clipped).length,groups:base.groups,fitMinimum:base.fitMinimum,minPileGap:base.minPileGap,minCenterGap:base.minCenterGap,minGroupGap:base.minGroupGap,minNeighborGap:base.minNeighborGap,overflow:base.overflow,stable,occupancy,geometry:geomOK,ok:geomOK&&stable&&zoomOK});
  }catch(e){results.push({name,n,mode,ok:false,error:e.message});await page.screenshot({path:out+'/'+key+'-falha.png',fullPage:true});}
 }
 await ctx.close();
}
// Conferir todos os observadores reais no celular, não só o jogador 1.
const portraitChecks=[];
const portraitCtx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'reduce'});
const portraitPage=await portraitCtx.newPage();
for(let n=2;n<=6;n++)for(let viewer=0;viewer<n;viewer++){
 try{
  const state=fixture(n,'mesa-cheia',viewer);
  await portraitPage.goto('http://127.0.0.1:8000/mesa-teste.html');
  await portraitPage.evaluate(async ({state,viewer})=>{const old=document.querySelector('#mesa'),root=document.createElement('main');root.id='mesa';old.replaceWith(root);const {mountArena}=await import('/src/arena.js');window.__geometryArena=mountArena(root,{online:true,seat:viewer,initial:state,send:async()=>false});},{state,viewer});
  await portraitPage.locator('.mt-table').waitFor();
  const actual=await portraitPage.evaluate(()=>{const slots=[...document.querySelectorAll('.mt-seat,.mt-reserved')],seats=slots.map(e=>{const r=e.getBoundingClientRect();const mat=e.querySelector('.mt-mat');const m=mat?new DOMMatrixReadOnly(getComputedStyle(mat).transform):null;return {slot:Number(e.dataset.fixedSlot),owner:e.dataset.seat??null,position:e.dataset.portraitSeat,x:r.x+r.width/2,y:r.y+r.height/2,angle:m?Math.round(Math.atan2(m.b,m.a)*180/Math.PI):null};});return {seats,table:document.querySelector('.mt-plane').getBoundingClientRect().toJSON()};});
  const mine=actual.seats.find(s=>s.owner===String(viewer));assert.equal(mine.position,'bottom');assert.equal(mine.angle,0);assert.equal(new Set(actual.seats.map(s=>s.position)).size,6);
  const t=actual.table;assert.ok(mine.y>t.top+t.height*.75&&Math.abs(mine.x-(t.left+t.width/2))<3,'Ponta curta inferior');
  const angles={bottom:0,'right-lower':-90,'right-upper':-90,top:180,'left-upper':90,'left-lower':90};
  for(const s of actual.seats.filter(s=>s.owner!==null)){assert.equal(Math.abs(s.angle),Math.abs(angles[s.position]));if(s.position!=='top')assert.equal(s.angle,angles[s.position]);}
  assert.equal(await portraitPage.locator('.mt-dock').getAttribute('data-dock-owner'),String(viewer));
  await portraitPage.locator('[data-action="dock-next"]').click();
  const next=(viewer+1)%n;assert.equal(await portraitPage.locator('.mt-dock').getAttribute('data-dock-owner'),String(next));
  assert.equal(await portraitPage.locator('.mt-dock-expanded .mt-dock-cards img').count(),Object.values(state.players[next].zones).flat().length+Object.values(state.players[next].wins).flatMap(w=>w?.cards??[]).length);
  await portraitPage.locator('[data-action="dock-prev"]').click();assert.equal(await portraitPage.locator('.mt-dock').getAttribute('data-dock-owner'),String(viewer));
  assert.equal(await portraitPage.locator('.mt-seat[data-portrait-seat="bottom"]').getAttribute('data-seat'),String(viewer));
  if(n===6){await portraitPage.locator('[data-action="toggle-dock"]').click();await portraitPage.screenshot({path:out+'/mobile-6j-observador-'+(viewer+1)+'.png',fullPage:true});}
  portraitChecks.push({n,viewer,ok:true});
 }catch(e){portraitChecks.push({n,viewer,ok:false,error:e.message});}
}
await portraitCtx.close();await fs.writeFile(out+'/relatorio-mobile-observadores.json',JSON.stringify(portraitChecks,null,2));console.log(JSON.stringify({portraitChecks:portraitChecks.length,portraitPassed:portraitChecks.filter(r=>r.ok).length,portraitFailures:portraitChecks.filter(r=>!r.ok)}));
await browser.close();await fs.writeFile(out+'/relatorio.json',JSON.stringify(results,null,2));console.log(JSON.stringify({cases:results.length,passed:results.filter(r=>r.ok).length,slotChecks:results.reduce((n,r)=>n+(r.occupancy?.length??0),0),failures:results.filter(r=>!r.ok).map(({occupancy,...r})=>({...r,failedMasks:occupancy?.filter(x=>!x.ok).map(x=>x.mask)}))}));if(results.some(r=>!r.ok)||portraitChecks.some(r=>!r.ok))process.exitCode=1;
