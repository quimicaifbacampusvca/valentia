import {chromium,firefox,webkit} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const name=process.env.VALENTIA_BROWSER||'chromium',engine={chromium,firefox,webkit}[name];
assert.ok(engine,'Navegador inválido');
const out='geral-'+name;await fs.mkdir(out,{recursive:true});
const browser=await engine.launch(),report=[];
const sizes=[['fullhd',1920,1080],['desktop',1440,900],['notebook',1366,768],['tablet',768,1024],['mobile',390,844],['mobile-360',360,640],['mobile-412',412,915],['compacto',320,568],['horizontal',844,390]];
const pages=[
 ['01-inicio','index.html','.lobby-play'],
 ['02-jogar','jogar.html','.play-portals'],
 ['03-local','local.html','#mt-count'],
 ['04-online','online.html','#entry-form'],
 ['05-baralho','baralho.html','.library-item'],
 ['06-regras','regras.html','#rules[data-ready=true]'],
 ['07-aprendizagem','aprendizagem.html','#lesson-list[data-ready=true]'],
 ['08-atlas','formacoes.html','#formation-results[data-ready=true]'],
 ['09-arena','mesa-teste.html','#mt-count'],
 ['10-laboratorio','laboratorio.html','#lab[data-ready=true]']
];
const base='http://127.0.0.1:8000/';
for(const [size,width,height] of sizes){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
 // Nunca usar Supabase de produção neste ensaio. Nenhum login real, nenhuma coleta.
 await ctx.route('**/auth/v1/**',r=>r.abort());
 await ctx.route('**/functions/v1/**',r=>r.abort());
 for(const [id,path,ready] of pages){
  const page=await ctx.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)requests.push({status:r.status(),url:r.url()});});
  async function shot(state){
   const label=size+'-'+id+'-'+state,file=label+'.png';
   await page.evaluate(async()=>{await document.fonts.ready;const imgs=[...document.images].filter(i=>i.getClientRects().length&&!i.closest('dialog:not([open])'));const visible=imgs.filter(i=>{const b=i.getBoundingClientRect();return b.bottom>=0&&b.top<=innerHeight;});for(const i of visible)i.loading='eager';await Promise.all(visible.map(async i=>{try{await i.decode();}catch{}}));});
   await page.waitForFunction(()=>[...document.images].filter(i=>{const b=i.getBoundingClientRect();return i.getClientRects().length&&!i.closest('dialog:not([open])')&&b.bottom>=0&&b.top<=innerHeight;}).every(i=>i.complete&&i.naturalWidth>0),null,{timeout:10000}).catch(()=>{});
   const metrics=await page.evaluate(()=>({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,broken:[...document.images].filter(i=>{const b=i.getBoundingClientRect();return i.getClientRects().length&&!i.closest('dialog:not([open])')&&b.bottom>=0&&b.top<=innerHeight&&(!i.complete||!i.naturalWidth);}).map(i=>i.getAttribute('src')),visibleDialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id)}));
   await page.screenshot({path:out+'/'+file,fullPage:false,animations:'disabled'});
   report.push({size,page:path,state,file,...metrics,errors:[...errors],requests:[...requests],ok:metrics.scrollWidth<=width+1&&!metrics.broken.length&&!errors.length&&!requests.length});
  }
  try{
   await page.goto(base+path);await page.locator(ready).first().waitFor({timeout:30000,state:'attached'});await shot('inicial');
   if(await page.locator('#menu-open').isVisible()){await page.locator('#menu-open').click();await page.locator('#game-menu[open]').waitFor();await shot('menu');await page.keyboard.press('Escape');await page.locator('#game-menu').waitFor({state:'hidden'});}
   if(path==='index.html'){if(await page.locator('#preview-toggle').isVisible())await page.locator('#preview-toggle').click();await page.locator('.deck-preview-card').first().click();await shot('leque');}
   if(path==='online.html'){await page.locator('#join-mode').click();await shot('entrar');}
   if(path==='baralho.html'){assert.equal(await page.locator('.library-item').count(),156);await page.locator('#family').selectOption('1A');await shot('familia');await page.locator('.library-item').first().click();await page.locator('#inspect[open]').waitFor();await shot('ampliada');}
   if(path==='local.html'||path==='mesa-teste.html'){for(const n of [2,3,4,5,6]){await page.locator('#mt-count').selectOption(String(n));await shot('preparacao-'+n);}await page.locator('[data-action=start]').click();await page.locator('[data-action=begin]').waitFor();await shot('passagem');await page.locator('[data-action=begin]').click();await page.locator('.mt-table').waitFor();await shot('mesa');}
  }catch(e){report.push({size,page:path,state:'falha',error:e.message,errors:[...errors],requests:[...requests],ok:false});await page.screenshot({path:out+'/'+size+'-'+id+'-falha.png',animations:'disabled'}).catch(()=>{});}
  await page.close();
 }
 await ctx.close();
}
await browser.close();await fs.writeFile(out+'/relatorio.json',JSON.stringify(report,null,2));console.log(JSON.stringify({browser:name,checks:report.length,passed:report.filter(r=>r.ok).length,failures:report.filter(r=>!r.ok)}));if(report.some(r=>!r.ok))process.exitCode=1;
