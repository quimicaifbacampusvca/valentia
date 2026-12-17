import {chromium} from 'playwright';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const out='regras-capturas';await fs.mkdir(out,{recursive:true});const browser=await chromium.launch(),report=[];
for(const [name,width,height] of [['fullhd',1920,1080],['desktop',1440,900],['notebook',1366,768],['mobile',390,844],['compacto',320,568],['horizontal',844,390]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});const errors=[],measurements=[];page.on('pageerror',e=>errors.push(e.message));let count=0,failedLabel=null;
 try{await page.goto('http://127.0.0.1:8000/index.html');await page.locator('.lobby-shortcuts a[href="regras.html"]').click();await page.locator('#rules[data-ready=true]').waitFor({timeout:30000});
 const mobile=width<=800||(width<=950&&height<=500);
 async function shot(label){failedLabel=label;await page.locator('.rules-scene img').evaluateAll(xs=>Promise.all(xs.map(async i=>{await i.decode();const r=i.getBoundingClientRect();if(r.width<20||r.height<20)throw Error('Carta invisível '+i.alt+' '+r.width+'×'+r.height);})));const geom=await page.evaluate(()=>{const bounds=n=>{const r=n.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom}};const stage=bounds(document.querySelector('.rules-stage')),groups=[...document.querySelectorAll('.rules-group')].map(bounds);return {scroll:document.documentElement.scrollWidth,groups:groups.every(g=>g.l>=stage.l-1&&g.r<=stage.r+1&&g.t>=stage.t-1&&g.b<=stage.b+1)};});assert.ok(geom.scroll<=width+1&&geom.groups,label+' overflow: '+JSON.stringify(geom));
 const fit=await page.evaluate(()=>{
  const rect=n=>{const r=n.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height};};
  const scene=document.querySelector('.rules-scene'),inner=scene.querySelector('.rules-scene-inner'),box=rect(scene),cards=[...inner.querySelectorAll('.rules-card,.rules-empty')].map(rect);
  const groups=[...inner.querySelectorAll('.rules-group')].map(rect),player=rect(document.querySelector('.rules-player')),practice=rect(document.querySelector('.rules-practice'));
  const within=q=>q.l>=box.l-1&&q.r<=box.r+1&&q.t>=box.t-1&&q.b<=box.b+1;
  const groupInside=[...inner.querySelectorAll('.rules-group')].every(g=>{const b=rect(g);return [...g.querySelectorAll('.rules-card,.rules-empty')].every(el=>{const c=rect(el);return c.l>=b.l-1&&c.r<=b.r+1&&c.t>=b.t-1&&c.b<=b.b+1;});});
  const overlap=xs=>xs.some((a,i)=>xs.slice(i+1).some(b=>a.l<b.r-1&&a.r>b.l+1&&a.t<b.b-1&&a.b>b.t+1));
  return {groupInside,benchSlots:inner.querySelectorAll('.rules-bank-slot').length,benchWins:inner.querySelectorAll('.rules-bank-win').length,labels:[...inner.querySelectorAll('figcaption')].map(e=>({text:e.textContent,w:e.clientWidth,scroll:e.scrollWidth,h:e.clientHeight,line:parseFloat(getComputedStyle(e).lineHeight)})),layout:inner.dataset.layout,categoryMode:inner.dataset.categoryMode,categoryCards:[...inner.querySelectorAll('.rules-group')].map(g=>[...g.querySelectorAll('.rules-card')].map(rect)),unit:Number(scene.dataset.unit),height:document.documentElement.scrollHeight,player,practice,scene:box,groups,cards,inside:cards.every(within)&&groups.every(within),overlap:overlap(cards)||overlap(groups)};
 });
 assert.ok(fit.inside&&fit.groupInside&&!fit.overlap,label+' geometria das cartas: '+JSON.stringify(fit));
 assert.ok(fit.player.b<=height+1&&fit.practice.b<=height+1&&fit.height<=height+2,label+' controles fora da viewport: '+JSON.stringify(fit));
 assert.ok(fit.unit>=20,label+' escala inválida');
 if(fit.layout==='categories'){
  assert.equal(fit.groups.length,3);
  assert.ok(fit.groups.every(g=>Math.abs(g.w-fit.groups[0].w)<2),label+' categorias com largura desigual');
  assert.ok(fit.unit>=(fit.categoryMode==='stacked'?32:20),label+' conquista pequena: '+fit.unit);
  if(fit.categoryMode==='stacked'&&fit.categoryCards[0].length===5){
   const rows=new Set(fit.categoryCards[0].map(c=>Math.round(c.t)));
   assert.equal(rows.size,2,label+' conquista metálica deve ocupar duas fileiras');
  }
 }
 if(['categories','bench'].includes(fit.layout)){
  assert.ok(fit.labels.every(l=>l.scroll<=l.w+1&&(!Number.isFinite(l.line)||l.h<=l.line+2)),label+' rótulo cortado ou quebrado');
 }
 if(fit.layout==='bench'){
  assert.equal(fit.groups.length,3);
  assert.equal(fit.benchSlots,15,label+' cinco posições por categoria');
  assert.equal(fit.benchWins,3,label+' três espaços de conquista');
  assert.ok(fit.groups.every(g=>Math.abs(g.w-fit.groups[0].w)<2),label+' bancadas desiguais');
  assert.ok(fit.unit>=(width===320?32:20),label+' posições pequenas: '+fit.unit);
 }
 if(fit.layout==='piles'){
  assert.equal(fit.groups.length,3);
  assert.ok(fit.groups.every(g=>Math.abs(g.w-fit.groups[0].w)<2),label+' montes desiguais');
  assert.ok(fit.cards.every(c=>Math.abs(c.w-fit.cards[0].w)<2&&Math.abs(c.h-fit.cards[0].h)<2),label+' cartas dos montes desiguais');
  assert.ok(fit.unit>=(width>=1000?90:width===320?45:width===390?60:40),label+' montes pequenos: '+fit.unit);
 }
 measurements.push({label,layout:fit.layout,unit:fit.unit,scene:fit.scene,cardWidths:fit.cards.map(c=>c.w),categoryMode:fit.categoryMode,groupRects:fit.groups});
await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:out+'/'+name+'-'+label+'.png',fullPage:true});count++;}
 for(let m=0;m<8;m++){
  if(m){if(mobile)await page.locator('[data-module-next]').click();else await page.locator('[data-topic="'+m+'"]').click();}
  const module=await page.locator('.rules-detail').getAttribute('data-module');if(module==='preparacao')assert.equal(await page.locator('.rules-seat').count(),2);const n=Math.max(1,await page.locator('[data-example]').count());
  for(let j=0;j<n;j++){if(j)await page.locator('[data-example="'+j+'"]').click();const demo=await page.locator('.rules-scene').getAttribute('data-demo');await shot(String(m+1).padStart(2,'0')+'-'+module+'-'+demo+'-01');let k=1;while(await page.locator('[data-step-next]').isEnabled()){await page.locator('[data-step-next]').click();await shot(String(m+1).padStart(2,'0')+'-'+module+'-'+demo+'-'+String(++k).padStart(2,'0'));}
   if(k>1){await page.locator('[data-replay]').click();assert.equal(await page.locator('.rules-scene').getAttribute('data-step'),'0');}
  }
 }
 assert.deepEqual(errors,[]);assert.equal(count,60,'Total de estados');report.push({name,ok:true,count,measurements});
 }catch(e){report.push({name,ok:false,error:String(e),failedLabel,errors,count,measurements});await page.screenshot({path:out+'/'+name+'-falha.png',fullPage:true});}finally{await page.close();}
}
await browser.close();await fs.writeFile(out+'/relatorio.json',JSON.stringify(report,null,2));console.log(report);if(report.some(r=>!r.ok))process.exitCode=1;
