import {chromium} from 'playwright';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const out='regras-capturas';await fs.mkdir(out,{recursive:true});const browser=await chromium.launch(),report=[];
for(const [name,width,height] of [['fullhd',1920,1080],['desktop',1440,900],['notebook',1366,768],['mobile',390,844],['compacto',320,568],['horizontal',844,390]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));let count=0;
 try{await page.goto('http://127.0.0.1:8000/index.html');await page.locator('.lobby-shortcuts a[href="regras.html"]').click();await page.locator('#rules[data-ready=true]').waitFor({timeout:30000});
 const mobile=width<=800||(width<=950&&height<=500);
 async function shot(label){await page.locator('.rules-scene img').evaluateAll(xs=>Promise.all(xs.map(async i=>{await i.decode();const r=i.getBoundingClientRect();if(r.width<20||r.height<20)throw Error('Carta invisível');})));const geom=await page.evaluate(()=>{const bounds=n=>{const r=n.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom}};const stage=bounds(document.querySelector('.rules-stage')),groups=[...document.querySelectorAll('.rules-group')].map(bounds);return {scroll:document.documentElement.scrollWidth,groups:groups.every(g=>g.l>=stage.l-1&&g.r<=stage.r+1&&g.t>=stage.t-1&&g.b<=stage.b+1)};});assert.ok(geom.scroll<=width+1&&geom.groups,label+' overflow: '+JSON.stringify(geom));await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:out+'/'+name+'-'+label+'.png',fullPage:true});count++;}
 for(let m=0;m<8;m++){
  if(m){if(mobile)await page.locator('[data-module-next]').click();else await page.locator('[data-topic="'+m+'"]').click();}
  const module=await page.locator('.rules-detail').getAttribute('data-module');if(module==='preparacao')assert.equal(await page.locator('.rules-seat').count(),2);const n=Math.max(1,await page.locator('[data-example]').count());
  for(let j=0;j<n;j++){if(j)await page.locator('[data-example="'+j+'"]').click();const demo=await page.locator('.rules-scene').getAttribute('data-demo');await shot(String(m+1).padStart(2,'0')+'-'+module+'-'+demo+'-01');let k=1;while(await page.locator('[data-step-next]').isEnabled()){await page.locator('[data-step-next]').click();await shot(String(m+1).padStart(2,'0')+'-'+module+'-'+demo+'-'+String(++k).padStart(2,'0'));}
   if(k>1){await page.locator('[data-replay]').click();assert.equal(await page.locator('.rules-scene').getAttribute('data-step'),'0');}
  }
 }
 assert.deepEqual(errors,[]);report.push({name,ok:true,count});
 }catch(e){report.push({name,ok:false,error:String(e),errors,count});await page.screenshot({path:out+'/'+name+'-falha.png',fullPage:true});}finally{await page.close();}
}
await browser.close();await fs.writeFile(out+'/relatorio.json',JSON.stringify(report,null,2));console.log(report);if(report.some(r=>!r.ok))process.exitCode=1;
