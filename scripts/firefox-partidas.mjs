import {assertHorizontal} from './assert-horizontal.mjs';
import {firefox} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadCatalog} from '../src/catalog-library.js';
import {makeDeck} from '../src/domain/mesa-teste.js';
import {change,project} from '../supabase/functions/valentia-room/room-model.js';
import {arenaCatalog} from '../supabase/functions/valentia-room/arena-catalog.js';
import {deck,recipes} from '../supabase/functions/valentia-room/catalog.js';

const base='http://127.0.0.1:8000/',out='firefox-captures';
await fs.mkdir(out,{recursive:true});
const browser=await firefox.launch({headless:true});
const failures=[];
const errors=[];
function rngFor(cards,ids,key){
 const a=[...cards],rng=[];
 for(let i=a.length-1;i>0;i--){
  const id=ids[a.length-1-i],j=id?a.findIndex((c,k)=>k<=i&&key(c)===id):i;
  assert.ok(j>=0,'Carta não localizada: '+id);
  rng.push((j+.25)/(i+1));[a[i],a[j]]=[a[j],a[i]];
 }
 return rng;
}
async function open(name,viewport){
 const context=await browser.newContext({viewport,recordVideo:{dir:out+'/raw',size:viewport},reducedMotion:'no-preference'});
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(name+': '+e.message));
 return {name,context,page,video:page.video()};
}
async function close(rec){
 await rec.context.close();
 await rec.video.saveAs(out+'/'+rec.name+'.webm');
}
const pause=(page,ms=650)=>page.waitForTimeout(ms);
async function victory(rec,count,expected){
 const page=rec.page,dialog=page.locator('.ve-dialog[open]');
 await dialog.waitFor();
 assert.match(await dialog.locator('h1').textContent(),expected);
 assert.equal(await dialog.locator('[data-victory-type]').count(),3);
 assert.equal(await dialog.locator('[data-victory-card]').count(),count);
 assert.equal(await dialog.locator('.ve-ionica .ve-moving').count(),1);
 assert.equal(await dialog.locator('.ve-covalente .ve-moving').count(),2);
 assert.ok(await dialog.locator('.ve-metalica .ve-moving').count()>0);
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));});
 await pause(page,3200);
 await page.screenshot({path:out+'/'+rec.name+'-vitoria.png'});
 await dialog.locator('[data-ve=replay]').click();
 const frames=out+'/'+rec.name+'-vitoria-frames';await fs.mkdir(frames,{recursive:true});
 // Screenshot da página captura o dialog mesmo quando o gravador nativo omite a camada superior.
 for(let i=0;i<24;i++){await page.screenshot({path:frames+'/'+String(i).padStart(3,'0')+'.png'});await pause(page,125);}
 await dialog.locator('[data-ve=close]').click();
 await dialog.waitFor({state:'hidden'});
 await page.locator('.ve-reopen').click();
 await dialog.waitFor();
 await pause(page,1700);
}
async function local(viewport,name){
 const rec=await open(name,viewport),page=rec.page;
 try{
  const cat=await loadCatalog(async path=>({ok:true,json:async()=>JSON.parse(await fs.readFile(path,'utf8'))}));
  const plan=[
   ['003-01@1',0,'metalica'],['012-01@1',0,'metalica'],
   ['020-01@1',0,'metalica'],['013-01@1',0,'metalica'],
   ['019-01@1',0,'metalica'],['011-02@1',0,'ionica'],
   ['017-01@1',0,'ionica'],['001-02@1',0,'covalente'],
   ['005-01@1',1,'covalente'],['001-02@2',0,'covalente']
  ];
  const sequence=plan.flatMap((x,i)=>i%2===0?[plan[i+1][0],x[0]]:[]);
  const rng=rngFor(makeDeck(cat,2,()=>.999999),sequence,c=>c.uid);
  await page.goto(base+'local.html');
  await page.locator('#mt-count').selectOption('2');
  await page.evaluate(values=>{let i=0;Math.random=()=>values[i++]??.999999;},rng);
  await page.locator('[data-action=start]').click();
  for(let i=0;i<plan.length;i+=2){
   await page.locator('[data-action=begin]').click();
   for(const [,owner,type] of plan.slice(i,i+2)){
    await page.locator('#mt-target').selectOption(String(owner));
    await page.locator('[data-action=give]').click();
    if(await page.locator('[data-action=place]').count())await page.locator('[data-action=place][data-type="'+type+'"]').click();
    await pause(page);
    if(i===2){
      const count=await page.locator('.mt-seat[data-seat="0"] .mt-group[data-type="metalica"] .mt-fan-card').count();
      if(count===3)await organize(page);
      if(count===4)await page.screenshot({path:out+'/'+name+'-leque-quatro.png'});
    }
   }
   if(i+2<plan.length){
    await page.locator('[data-action=reveal]').click();
    await pause(page,220);
   }
  }
  for(const [type,count] of [['metalica',5],['ionica',2],['covalente',2]])await assertHorizontal(page,0,type,count);
  await victory(rec,9,/Jogador 1 venceu/);
 }finally{await close(rec);}
}
async function organize(page){
 const stack=page.locator('.mt-seat[data-seat="0"] .mt-group[data-type="metalica"] .mt-stack');
 const count=await stack.locator('.mt-fan-card').count();
 assert.ok(count>=2);
 await stack.click();await page.locator('.mt-organizer').waitFor();
 await page.locator('.mt-slot').nth(1).click();
 await page.locator('[data-action=dock-type][data-type=ionica]').click();
 await page.locator('.mt-slot').first().click();
 await page.locator('.mt-seat[data-seat="0"] .mt-group[data-type="ionica"] .mt-fan-card').waitFor();
 await pause(page,850);
 await page.locator('.mt-slot').first().click();
 await page.locator('[data-action=dock-type][data-type=metalica]').click();
 await page.locator('.mt-slot').nth(count-1).click();
 await page.locator('.mt-seat[data-seat="0"] .mt-group[data-type="metalica"] .mt-fan-card').nth(count-1).waitFor();
 await pause(page,850);await page.locator('[data-action=close]').click();
}
async function online(){
 const a=await open('online-servidor-teste-anfitriao',{width:1200,height:800});
 const b=await open('online-servidor-teste-convidado',{width:390,height:844});
 let room=null;
 const trace=[];
 const plan=[
  ['003-01@1',0,'metalica'],['012-01@1',0,'metalica'],
  ['020-01@1',0,'metalica'],['013-01@1',0,'metalica'],
  ['019-01@1',0,'metalica'],['011-02@1',0,'ionica'],
  ['017-01@1',0,'ionica'],['001-02@1',0,'covalente'],
  ['005-01@1',1,'covalente'],['001-02@2',0,'covalente']
 ];
 const sequence=plan.flatMap((x,i)=>i%2===0?[plan[i+1][0],x[0]]:[]);
 const rng=rngFor(makeDeck(arenaCatalog,2,()=>.999999),sequence,c=>c.uid);
 async function routes(rec,uid){
  await rec.page.route('**/auth/v1/signup',r=>r.fulfill({json:{access_token:uid,expires_in:3600}}));
  await rec.page.route('**/functions/v1/valentia-room',async r=>{
   const {action,payload,revision}=r.request().postDataJSON();
   if(action!=='read')trace.push({uid,action,revision,serverRevision:room?.revision,phase:room?.state?.phase,turn:room?.state?.turn});
   try{
    if(action==='create'){room={code:'FF12345678',revision:0,members:[{uid,name:payload.name}],state:null};}
    else if(action!=='read'){
     if(action!=='join'&&revision!==room.revision)return r.fulfill({status:409,json:{error:'Revisão desatualizada'}});
     const original=Math.random;let i=0;
     if(action==='start')Math.random=()=>rng[i++]??.999999;
     try{if(change(room,uid,action,payload,deck,recipes))room.revision++;}finally{Math.random=original;}
    }
    await r.fulfill({json:project(room,uid)});
   }catch(e){await r.fulfill({status:400,json:{error:e.message}});}
  });
 }
 async function sync(rec){
  await rec.page.bringToFront();
  const revision=room.revision,phase=room.state?.phase??'lobby';
  await rec.page.locator('#app[data-room-revision="'+revision+'"][data-room-phase="'+phase+'"]').waitFor({timeout:20000});
 }
 async function clickAction(rec,action,selector){
  await sync(rec);
  const rev=room.revision,turn=room.state?.turn;
  const response=rec.page.waitForResponse(r=>r.url().includes('/functions/v1/valentia-room')&&r.request().method()==='POST'&&r.request().postDataJSON()?.action===action,{timeout:15000});
  await rec.page.locator(selector).click();
  const res=await response,body=await res.json();
  assert.equal(res.status(),200,action+' HTTP '+res.status()+': '+JSON.stringify(body));
  assert.equal(body.revision,rev+1,action+' deve avançar exatamente uma revisão');
  await rec.page.locator('#app[data-room-revision="'+body.revision+'"]').waitFor({timeout:15000});
  assert.equal(room.revision,body.revision);
  if(action==='arena-reveal'){assert.equal(room.state.phase,'hidden');assert.equal(room.state.turn,turn+1);}
  console.log(action+' confirmado: revisão '+body.revision+' · turno '+room.state?.turn+' · fase '+room.state?.phase);
 }
 try{
  await routes(a,'test-a');await routes(b,'test-b');
  await a.page.goto(base+'online.html');await a.page.locator('#name').fill('Anfitrião');await a.page.locator('#entry-submit').click();
  await a.page.locator('#begin').waitFor();
  await b.page.goto(base+'online.html#sala=FF12345678');await b.page.locator('#name').fill('Convidado');await b.page.locator('#entry-submit').click();
  await b.page.getByText('Aguardando o anfitrião.').waitFor();
  await sync(a);await clickAction(a,'start','#begin');
  await a.page.locator('.mt-table').waitFor();
  for(let i=0;i<plan.length;i+=2){
   const actor=i%4===0?a:b;
   for(const [uid,owner,type] of plan.slice(i,i+2)){
    await sync(actor);
    await actor.page.locator('#mt-target').selectOption(String(owner));
    await clickAction(actor,'arena-give','[data-action=give]');
    if(room.state.phase==='recipient'){
     const receiver=owner===0?a:b;
     await clickAction(receiver,'arena-place','[data-action=place][data-type="'+type+'"]');
    }
    if(i===2&&room.state.phase==='open'){
      await sync(a);assert.equal(room.state.closedRecipient,0);
      const rev=room.revision;await organize(a.page);assert.equal(room.revision,rev+2,'Duas realocações do destinatário fora do turno');await sync(actor);const last=room.state.motionSeq;assert.ok(room.state.motions.some(e=>e.kind==='move'));for(const rec of [a,b]){await sync(rec);await rec.page.waitForFunction(seq=>Number(document.querySelector('#mesa')?.dataset.motionPlayed)>=seq,last,{timeout:20000});await rec.page.screenshot({path:out+'/'+rec.name+'-realocacoes-confirmadas.png'});}
    }
    await pause(actor.page,650);
   }

   if(i+2<plan.length){
     if(i===2){
       await sync(a);await a.page.locator('.mt-seat[data-seat="0"] .mt-group[data-type="metalica"] .mt-stack').click();
       assert.equal(await a.page.locator('.mt-slot:not(:disabled)').count(),0,'Doca bloqueada após incorporar aberta');
       await a.page.screenshot({path:out+'/online-doca-bloqueada.png'});
       await a.page.locator('[data-action=close]').click();
     }
     await clickAction(actor,'arena-reveal','[data-action=reveal]');await sync(actor===a?b:a);
   }
  }
  await a.page.bringToFront();await a.page.locator('.ve-dialog[open]').waitFor({timeout:15000});
  for(const [type,count] of [['metalica',5],['ionica',2],['covalente',2]])await assertHorizontal(a.page,0,type,count);
  await victory(a,9,/Anfitrião venceu/);
  await b.page.bringToFront();await b.page.locator('.ve-dialog[open]').waitFor({timeout:15000});for(const [type,count] of [['metalica',5],['ionica',2],['covalente',2]])await assertHorizontal(b.page,0,type,count);await victory(b,9,/Anfitrião venceu/);
  assert.equal(room.state.winner,0);
 }finally{await fs.writeFile(out+'/online-trace.json',JSON.stringify(trace,null,2));await Promise.all([close(a),close(b)]);}
}
// Live smoke separado: navegador real, sem interceptação HTTP, não força vitória.
async function live(){
 const a=await open('online-supabase-real-anfitriao',{width:1000,height:700});
 const b=await open('online-supabase-real-convidado',{width:1000,height:700});
 try{
  await a.page.goto(base+'online.html');await a.page.locator('#name').fill('CI Firefox A');await a.page.locator('#entry-submit').click();
  await a.page.locator('#begin').waitFor({timeout:25000});
  const title=await a.page.locator('#app h2').first().textContent(),code=title.replace('Sala ','').trim();
  assert.match(code,/^[A-Z0-9]{10}$/);
  await b.page.goto(base+'online.html#sala='+code);await b.page.locator('#name').fill('CI Firefox B');await b.page.locator('#entry-submit').click();
  await b.page.getByText('Aguardando o anfitrião.').waitFor({timeout:25000});
  await a.page.bringToFront();await a.page.locator('#begin').click();
  await a.page.locator('.mt-table,#hidden').first().waitFor({timeout:25000});
  if(await a.page.locator('.mt-table').count()){
    for(const actor of [a,b]){
      await actor.page.bringToFront();
      for(let i=0;i<2;i++){
        await actor.page.locator('[data-action=give]').waitFor({timeout:20000});
        await actor.page.locator('#mt-target').selectOption(actor===a?'0':'1');
        await actor.page.locator('[data-action=give]').click();
        await actor.page.locator('[data-action=place], [data-action=give], [data-action=reveal]').first().waitFor({timeout:20000});
        await pause(actor.page,1000);
        if(await actor.page.locator('[data-action=place]').count())await actor.page.locator('[data-action=place]').first().click();
        await pause(actor.page,900);
      }
      await actor.page.locator('[data-action=reveal]').click({timeout:20000});
    }
    await a.page.bringToFront();await a.page.locator('[data-action=give]').waitFor({timeout:20000});
    await a.page.screenshot({path:out+'/online-supabase-real.png'});
    console.log('Supabase real: arena-v2');return;
  }
  console.log('Supabase real: protocolo legado ainda implantado, não confirma paridade v2');
  await a.page.locator('#target').selectOption('1');await a.page.locator('#hidden').click();await a.page.locator('#end').waitFor();
  await pause(a.page,800);await a.page.locator('#end').click();
  await b.page.bringToFront();await b.page.locator('#open').waitFor({timeout:20000});
  await b.page.locator('#target').selectOption('0');await b.page.locator('#open').click();await b.page.locator('#end').waitFor();
  await pause(b.page,1100);await b.page.locator('#end').click();
  await a.page.bringToFront();await a.page.locator('#hidden').waitFor({timeout:20000});
  await pause(a.page,1000);
  await a.page.screenshot({path:out+'/online-supabase-real.png'});
 }finally{await Promise.all([close(a),close(b)]);}
}
try{
 const cases=process.env.VALENTIA_LIVE==='1'?[['supabase-real',live]]:[
  ['mesa-local-desktop',()=>local({width:1200,height:800},'mesa-local-desktop')],
  ['mesa-local-mobile',()=>local({width:390,height:844},'mesa-local-mobile')],
  ['online-servidor-teste',online]
 ];
 for(const [name,fn] of cases){try{await fn();console.log('PASS '+name);}catch(e){failures.push({name,error:String(e.stack??e)});console.error('FAIL '+name,e);}}
}finally{await browser.close();await fs.writeFile(out+'/relatorio.json',JSON.stringify({browser:'Firefox',live:process.env.VALENTIA_LIVE==='1',failures,errors},null,2));}
assert.deepEqual(errors,[]);
assert.deepEqual(failures,[]);
