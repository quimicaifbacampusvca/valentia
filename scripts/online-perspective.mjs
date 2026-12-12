import {firefox} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const out='perspective-captures',base='http://127.0.0.1:8000/';
await fs.mkdir(out,{recursive:true});
const browser=await firefox.launch({headless:true});
const trace=[];
try{
 for(const guestDesktop of [true,false]){
  const tag=guestDesktop?'convidado-desktop':'anfitriao-desktop';
  const contexts=await Promise.all([0,1].map(i=>browser.newContext({viewport:(i===1)===guestDesktop?{width:1440,height:900}:{width:390,height:844}})));
  const pages=await Promise.all(contexts.map(c=>c.newPage()));
  let state=null;
  async function sync(i){
   await pages[i].bringToFront();
   const phase=state.state?.phase??'lobby';
   await pages[i].locator('#app[data-room-revision="'+state.revision+'"][data-room-phase="'+phase+'"]').waitFor({timeout:30000});
  }
  async function action(i,name,selector,initial=false){
   if(!initial)await sync(i);
   const p=pages[i],rev=state?.revision;
   const [res]=await Promise.all([p.waitForResponse(r=>r.url().includes('/functions/v1/valentia-room')&&r.request().method()==='POST'&&r.request().postDataJSON()?.action===name,{timeout:30000}),p.locator(selector).click()]);
   const body=await res.json();trace.push({tag,i,name,http:res.status(),revision:body.revision,phase:body.state?.phase,turn:body.state?.turn,error:body.error});
   assert.equal(res.status(),200,JSON.stringify(body.error));assert.equal(body.revision,rev===undefined?0:rev+1);
   state=body;await sync(i);
  }
  async function views(label){
   for(let i=0;i<2;i++){
    await sync(i);const p=pages[i];
    assert.equal(await p.locator('.mt-bottom').getAttribute('data-seat'),String(i));
    assert.equal(await p.locator('.mt-seat[data-self=true]').getAttribute('data-seat'),String(i));
    const deck=p.locator('.mt-deck img');await deck.waitFor();
    assert.ok(await deck.evaluate(async el=>{await el.decode();return el.naturalWidth>0&&el.getBoundingClientRect().width>0;}));
    assert.equal(await deck.getAttribute('src'),state.state.hint.backUrl);
    await p.screenshot({path:out+'/'+tag+'-'+label+'-'+i+'.png',fullPage:true});
   }
  }
  try{
   await pages[0].goto(base+'online.html');await pages[0].locator('#name').fill('CI Perspectiva A');await action(0,'create','#entry-submit',true);
   await pages[1].goto(base+'online.html#sala='+state.code);await pages[1].locator('#name').fill('CI Perspectiva B');await action(1,'join','#entry-submit',true);
   await action(0,'start','#begin');assert.equal(state.state.protocol,'arena-v2');
   await views('inicio');
   for(let turn=1;turn<=2;turn++){
    const actor=state.state.active;
    for(const [phase,next,owner] of [['hidden','open',actor],['open','reveal',1-actor]]){
     assert.equal(state.state.phase,phase);
     const spectator=1-actor;await sync(spectator);
     await pages[spectator].locator('[data-action=pile][data-pile="'+phase+'"]').click();
     assert.equal(await pages[spectator].locator('[data-action=give-pile]').count(),0);
     await pages[spectator].locator('[data-action=close-pile]').click();
     await sync(actor);await pages[actor].locator('[data-action=pile][data-pile="'+phase+'"]').click();
     await pages[actor].locator('[data-action=choose-recipient][data-owner="'+owner+'"]').click();assert.equal(await pages[actor].locator('[data-action=choose-recipient][data-owner="'+owner+'"]').getAttribute('aria-pressed'),'true');
     await pages[actor].screenshot({path:out+'/'+tag+'-turno'+turn+'-'+phase+'-consulta.png'});
     await action(actor,'arena-give','[data-action=give-pile]');
     if(state.state.phase==='recipient'){
      for(let i=0;i<2;i++){
       await sync(i);const pending=pages[i].locator('.mt-pending img');await pending.waitFor();
       assert.ok(await pending.evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
       assert.equal(await pending.getAttribute('src'),state.state.pending.card.frontUrl);
       assert.equal((await pages[i].locator('[data-action=place]').count())>0,i===owner&&state.state.options.length>0);
       await pages[i].screenshot({path:out+'/'+tag+'-turno'+turn+'-'+phase+'-pendente-'+i+'.png'});
      }
      if(state.state.options.length)await action(owner,'arena-place','[data-action=place][data-type="'+state.state.options[0]+'"]');
      else await action(owner,'arena-return','[data-action=return]');
     }
     assert.equal(state.state.phase,next);
    }
    await action(actor,'arena-reveal','[data-action=reveal]');assert.equal(state.state.turn,turn+1);assert.equal(state.state.active,1-actor);
    await views('apos-turno'+turn);
   }
  }finally{await Promise.all(contexts.map(c=>c.close()));}
 }
}finally{await fs.writeFile(out+'/trace.json',JSON.stringify(trace,null,2));await browser.close();}
console.log('PASS perspectiva e montes reais, desktop e mobile com papéis invertidos');
