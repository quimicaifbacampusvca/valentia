import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {start} from '../src/domain/mesa-teste.js';
import {arenaCatalog as catalog} from '../supabase/functions/valentia-room/arena-catalog.js';
import {project} from '../supabase/functions/valentia-room/room-model.js';
const out='arena-espacos-capturas';await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true}),results=[];
const sizes=[['desktop',1440,900],['mobile',390,844],['compacto',320,568],['tablet',768,1024],['horizontal',844,390],['mobile-360',360,640],['mobile-412',412,915],['notebook',1366,768],['fullhd',1920,1080]];
// Estado determinístico: cartas únicas reais, não ampliar estoque ou inventar conquistas.
function fixture(mode){
 const s=start(catalog,2,()=>.999999,{manualClaims:true});s.deck.push(s.open);s.open=null;
 const take=id=>{const i=s.deck.findIndex(c=>c.id===id);assert.ok(i>=0,id);return s.deck.splice(i,1)[0];};
 const takeMany=ids=>ids.map(take);
 const a=s.players[0],b=s.players[1];a.name='Jogador 1';b.name='Jogador 2';
 a.wins.metalica={label:'Rede metálica',cards:takeMany(['003-01','012-01','020-01','013-01','019-01'])};
 b.zones.covalente=takeMany(['001-02','008-01']);
 b.zones.ionica=takeMany(['009-01','017-01','035-01','053-01']);
 if(mode==='duas-filas'){
  a.zones.ionica=takeMany(['011-02','017-02']);
  a.zones.covalente=takeMany(['001-03','001-04']);
  b.wins.metalica={label:'Rede metálica',cards:takeMany(['038-01','056-01','031-01','003-02','012-02'])};
 }
 s.open=take('006-01');s.discard=takeMany(['009-02','035-02']);
 s.protocol='arena-v2';s.phase='open';s.turn=3;
 const room={code:'AB12345678',revision:1,members:[{uid:'a',name:a.name},{uid:'b',name:b.name}],state:s};
 return project(room,'a').state;
}
for(const [name,width,height] of sizes){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
 const page=await ctx.newPage();
 for(const mode of ['conquista','duas-filas']){
  try{
   await page.goto('http://127.0.0.1:8000/mesa-teste.html');
   await page.evaluate(async s=>{
    const old=document.querySelector('#mesa');const root=document.createElement('main');root.id='mesa';old.replaceWith(root);
    const {mountArena}=await import('/src/arena.js');mountArena(root,{online:true,seat:0,initial:s,send:async()=>false});
   },fixture(mode));
   await page.locator('.mt-table').waitFor();
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});
   const data=await page.evaluate(()=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
    const piles=[...document.querySelectorAll('.mt-pile-button:not(:disabled)')].map(rect);
    const groups=[...document.querySelectorAll('.mt-seat .mt-stack .mt-fan')].map(e=>({owner:e.closest('.mt-seat').dataset.seat,type:e.closest('.mt-conquest')?'conquista':'formacao',...rect(e)}));
    const gap=(a,b)=>Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom);
    return {piles:piles.length,minPileGap:Math.min(...piles.flatMap((a,i)=>piles.slice(i+1).map(b=>gap(a,b)))),minCenterGap:Math.min(...piles.flatMap(a=>groups.map(b=>gap(a,b)))),minGroupGap:Math.min(...groups.flatMap((a,i)=>groups.slice(i+1).filter(b=>a.owner===b.owner&&a.type!==b.type).map(b=>gap(a,b)))),overflow:document.documentElement.scrollWidth>innerWidth+1};
   });
   await page.screenshot({path:out+'/'+name+'-'+mode+'.png',fullPage:true});
   const ok=data.piles===3&&data.minPileGap>=2&&data.minCenterGap>=3&&data.minGroupGap>=2&&!data.overflow;
   results.push({name,mode,...data,ok});
  }catch(e){results.push({name,mode,ok:false,error:e.message});await page.screenshot({path:out+'/'+name+'-'+mode+'-falha.png',fullPage:true});}
 }
 await ctx.close();
}
await browser.close();await fs.writeFile(out+'/relatorio.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));if(results.some(r=>!r.ok))process.exitCode=1;
