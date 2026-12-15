import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {change,project} from '../supabase/functions/valentia-room/room-model.js';
import {deck,recipes} from '../supabase/functions/valentia-room/catalog.js';
import {settlePresentation,chooseRecipient} from './presentation-helpers.mjs';

const live=false,out='automatic-delivery-captures',base='http://127.0.0.1:8000/';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true}),results=[],errors=[];
async function run(n){
 let room=null;
 const contexts=[],pages=[],tag=(live?'real':'fixture')+'-'+n,record=false;
 try{
  for(let i=0;i<n;i++){
   const viewport=i%2===0?{width:1200,height:800}:{width:390,height:844};
   const ctx=await browser.newContext({viewport,...(record?{recordVideo:{dir:out+'/raw',size:viewport}}:{})});
   contexts.push(ctx);const p=await ctx.newPage();pages.push(p);
   p.on('pageerror',e=>errors.push({tag,seat:i,message:e.message}));
   await p.addInitScript(()=>{
    window.__valentiaFlights={};
    new MutationObserver(records=>{
     for(const rec of records)for(const node of rec.addedNodes){
      if(!(node instanceof Element)||!node.matches('.mt-motion-card[data-event-seq]'))continue;
      const seq=node.dataset.eventSeq;
      const entry={at:performance.timeOrigin+performance.now(),src:node.getAttribute('src'),sources:[node.getAttribute('src')],owner:node.dataset.owner,kind:node.dataset.eventKind,visibility:document.visibilityState};(window.__valentiaFlights[seq]??=[]).push(entry);
      new MutationObserver(()=>{const src=node.getAttribute('src');if(entry.sources.at(-1)!==src)entry.sources.push(src);}).observe(node,{attributes:true,attributeFilter:['src']});
     }
    }).observe(document,{childList:true,subtree:true});
   });
   if(!live){
    const uid='client-'+i;
    await p.route('**/auth/v1/signup',r=>r.fulfill({json:{access_token:uid,expires_in:3600}}));
    await p.route('**/functions/v1/valentia-room',async r=>{
     try{const {action,payload,revision}=r.request().postDataJSON();
      if(action==='create')room={code:'AB12345678',revision:0,members:[{uid,name:payload.name}],state:null};
      else if(action!=='read'){if(action!=='join'&&revision!==room.revision)return r.fulfill({status:409,json:{error:'Revisão desatualizada'}});if(change(room,uid,action,payload,deck,recipes))room.revision++;}
      return r.fulfill({json:project(room,uid)});
     }catch(e){return r.fulfill({status:400,json:{error:e.message}});}
    });
   }
  }
  async function action(i,name,selector){
   const p=pages[i];
   const [res]=await Promise.all([p.waitForResponse(r=>r.url().includes('/functions/v1/valentia-room')&&r.request().method()==='POST'&&r.request().postDataJSON()?.action===name,{timeout:30000}),p.locator(selector).click()]);
   const data=await res.json();assert.equal(res.status(),200,JSON.stringify(data.error));return data;
  }
  async function synchronize(s){await Promise.all(pages.map(async(p,i)=>{
   await p.locator('#app[data-room-revision="'+s.revision+'"]').waitFor({timeout:30000});
   await settlePresentation(p);
   if(s.state){assert.equal(await p.locator('.mt-seat[data-self=true]').getAttribute('data-seat'),String(i));
   if((p.viewportSize()?.width??1440)<=800)assert.equal(await p.locator('.mt-seat[data-self=true]').getAttribute('data-portrait-seat'),'bottom');assert.equal(await p.locator('.mt-table .mt-player').count(),0);}
  }));}
  await pages[0].goto(base+'online.html');await pages[0].locator('#name').fill('CI Auto 1');
  let s=await action(0,'create','#entry-submit');const code=s.code;
  for(let i=1;i<n;i++){await pages[i].goto(base+'online.html#sala='+code);await pages[i].locator('#name').fill('CI Auto '+(i+1));s=await action(i,'join','#entry-submit');}
  await synchronize(s);
  s=await action(0,'start','#begin');await synchronize(s);
  assert.equal(s.state.presentationVersion,1);
  assert.equal(s.state.rulesVersion,'limited-v1');assert.equal(s.state.remaining,({2:99,3:105,4:111,5:120,6:156})[n]-1);
  assert.equal(s.state.privateCard,undefined);
  assert.equal(await pages[0].locator('#mt-pile-dialog img').getAttribute('src'),s.state.hint.backUrl);
  for(let i=1;i<n;i++){
   assert.equal(await pages[i].locator('dialog[open]').count(),0,'Observador não precisa fechar modal');
   assert.equal(await pages[i].locator('.mt-deck img').getAttribute('src'),s.state.hint.backUrl);
  }
  async function verifyEvent(s,kind){
   const e=s.state.motions.filter(x=>x.kind===kind).at(-1);assert.ok(e);
   const data=await Promise.all(pages.map(async(p,i)=>{
    await p.waitForFunction(seq=>window.__valentiaFlights?.[seq]?.length>0,String(e.seq),{timeout:30000});
    const leg=e.legs[0],closed=leg.from.kind==='hidden';
    await p.waitForFunction(({seq,src})=>window.__valentiaFlights?.[seq]?.[0]?.sources.includes(src),{seq:String(e.seq),src:leg.frontUrl},{timeout:30000});
    const f=await p.evaluate(seq=>window.__valentiaFlights[seq][0],String(e.seq));
    assert.equal(f.src,closed?leg.backUrl:leg.frontUrl);assert.equal(f.sources.at(-1),leg.frontUrl);assert.equal(f.kind,kind);assert.equal(f.owner,String(e.legs[0].to.owner??''));
    assert.equal(await p.locator('[data-action=ack-review]').count(),0);
    await p.screenshot({path:out+'/'+tag+'-evento-'+e.seq+'-j'+(i+1)+'.png'});
    return {seat:i,...f};
   }));
   const skew=Math.max(...data.map(d=>d.at))-Math.min(...data.map(d=>d.at));
   results.push({tag,players:n,kind,seq:e.seq,skewMs:skew,clients:data});
   assert.ok(skew<=3000,'Diferença de início superior a 3 s: '+skew);
   console.log(tag+' '+kind+' '+e.seq+' diferença '+Math.round(skew)+' ms');
   await synchronize(s);
  }
  for(const owner of [n-1,0]){
   s=await action(0,'arena-give',await chooseRecipient(pages[0],owner));await verifyEvent(s,'give');
   if(s.state.phase==='recipient'){
    if(s.state.options.length)s=await action(owner,'arena-place','[data-action=place][data-type="'+s.state.options[0]+'"]');
    else s=await action(owner,'arena-return','[data-action=return]');
    await synchronize(s);
   }
   while(s.state.phase==='claim'){s=await action(s.state.claimReview.owner,'arena-claim','[data-action=claim] >> nth=0');await synchronize(s);}
  }
  s=await action(0,'arena-reveal','[data-action=reveal]');await verifyEvent(s,'reveal');
  assert.equal(s.state.active,1);assert.equal(s.state.turn,2);
  for(let i=0;i<n;i++)await pages[i].screenshot({path:out+'/'+tag+'-mesa-j'+(i+1)+'.png',fullPage:true});
  if(record)await pages[0].waitForTimeout(1000);
 }finally{
  const videos=pages.map(p=>p.video());await Promise.all(contexts.map(c=>c.close()));
  if(record)await Promise.all(videos.map((v,i)=>v?.saveAs(out+'/'+tag+'-jogador-'+(i+1)+'.webm')));
 }
}
try{for(const n of live?[6]:[2,3,4,5,6])await run(n);assert.deepEqual(errors,[]);}
finally{await fs.writeFile(out+'/relatorio.json',JSON.stringify({live,results,errors},null,2));await browser.close();}
