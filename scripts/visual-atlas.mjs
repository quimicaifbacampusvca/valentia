import {chromium} from 'playwright';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const out='atlas-capturas';await fs.mkdir(out,{recursive:true});const browser=await chromium.launch();const report=[];
for(const [name,width,height] of [['fullhd',1920,1080],['notebook',1366,768],['desktop',1440,900],['mobile',390,844],['compacto',320,568],['horizontal',844,390]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto('http://127.0.0.1:8000/formacoes.html');await page.locator('#formation-results[data-ready=true]').waitFor({state:'attached'});await page.locator('#atlas-detail').waitFor({state:'visible'});
  for(const [kind,query] of [['covalente','H2O'],['ionica','NaCl'],['metalica','']]){
   await page.locator('#formation-type').selectOption(kind);await page.locator('#formation-search').fill(query);
   await page.locator('#atlas-view-bench').click();await page.locator('.atlas-card').first().waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);
   const bench=await page.locator('.atlas-card').evaluateAll(cards=>cards.map(c=>({id:c.dataset.cardId,angle:c.dataset.angle,y:c.getBoundingClientRect().y})));
   assert.ok(bench.every(c=>c.angle==='0'&&Math.abs(c.y-bench[0].y)<1));assert.equal(await page.locator('.atlas-bond').count(),0);
   const pageBefore=await page.locator('#formation-page').textContent(),variantBefore=await page.locator('#variant-page').textContent();
   await page.screenshot({path:out+'/'+name+'-'+kind+'-bancada.png',fullPage:true});
   await page.locator('#atlas-view-point').click();assert.equal(await page.locator('#atlas-view-point').getAttribute('aria-pressed'),'true');
   const point=await page.locator('.atlas-card').evaluateAll(cards=>cards.map(c=>c.dataset.cardId));
   assert.deepEqual(point,bench.map(c=>c.id));assert.equal(await page.locator('#formation-page').textContent(),pageBefore);assert.equal(await page.locator('#variant-page').textContent(),variantBefore);
   if(kind!=='metalica')assert.ok(await page.locator('.atlas-bond').count()>0);else {assert.ok(await page.locator('.atlas-delocalized').count()>0);assert.equal(point.length,5);assert.equal(await page.locator('#formation-page').textContent(),'1 / 30');assert.equal(await page.locator('#atlas-name').textContent(),'Solda estanho-chumbo');}
   await page.waitForTimeout(300);
   await page.screenshot({path:out+'/'+name+'-'+kind+'-ponto.png',fullPage:true});
   const geometry=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,list:getComputedStyle(document.querySelector('#formation-results')).display,assets:[...document.querySelectorAll('.atlas-card image')].map(e=>e.getAttribute('href')),name:document.querySelector('#atlas-name').textContent}));
   assert.equal(geometry.overflow,false);assert.equal(geometry.list==='none',width<=800||(width<=950&&height<=500));assert.ok(geometry.assets.length);assert.ok(geometry.name);if(kind==='ionica'||kind==='metalica')assert.equal(await page.locator('.atlas-variants').isVisible(),false);for(const path of geometry.assets)assert.ok((await page.request.get('http://127.0.0.1:8000/'+path)).ok());
   await page.locator('#atlas-view-stock').click();assert.equal(await page.locator('#atlas-view-stock').getAttribute('aria-pressed'),'true');
   const stock=await page.locator('.atlas-stock-tile').evaluateAll(tiles=>tiles.map(t=>({symbol:t.dataset.symbol,required:Number(t.dataset.required),available:Number(t.dataset.available)})));
   assert.equal(stock.reduce((sum,g)=>sum+g.required,0),bench.length);assert.ok(stock.every(g=>g.available>=g.required));
   if(kind==='covalente'){const h=stock.find(g=>g.symbol==='H');assert.equal(h.required,2);assert.equal(h.available,3);}
   assert.equal(await page.locator('#formation-page').textContent(),pageBefore);assert.equal(await page.locator('#variant-page').textContent(),variantBefore);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   await page.locator('.atlas-stock-card img').first().evaluate(i=>i.decode());await page.screenshot({path:out+'/'+name+'-'+kind+'-cartas-eletrons.png',fullPage:true});
   await page.locator('#atlas-view-bench').click();assert.deepEqual(await page.locator('.atlas-card').evaluateAll(cards=>cards.map(c=>c.dataset.cardId)),bench.map(c=>c.id));
  }
  await page.locator('#formation-type').selectOption('metalica');await page.locator('#formation-search').fill('Magnésio — rede uniforme');await page.locator('#atlas-view-bench').click();assert.equal(await page.locator('.atlas-card').count(),3);assert.match(await page.locator('#atlas-metal-note').textContent(),/não completa/);await page.screenshot({path:out+'/'+name+'-metal-puro-bancada.png',fullPage:true});await page.locator('#atlas-view-point').click();assert.equal(await page.locator('#atlas-view-point').textContent(),'Rede conceitual');assert.ok(await page.locator('.atlas-delocalized').count()>0);await page.screenshot({path:out+'/'+name+'-metal-puro-rede.png',fullPage:true});
  await page.locator('#atlas-view-stock').click();assert.equal(await page.locator('.atlas-stock-tile').evaluateAll(tiles=>tiles.reduce((s,t)=>s+Number(t.dataset.required),0)),3);await page.screenshot({path:out+'/'+name+'-metal-puro-cartas-eletrons.png',fullPage:true});await page.locator('#atlas-view-point').click();
  await page.locator('#formation-type').selectOption('covalente');await page.locator('#formation-search').fill('H2O');assert.equal(await page.locator('#atlas-name').textContent(),'Água');
  if(await page.locator('#variant-next').isVisible()&&await page.locator('#variant-next').isEnabled()){const before=await page.locator('#variant-page').textContent();await page.locator('#variant-next').click();assert.notEqual(await page.locator('#variant-page').textContent(),before);}
  await page.locator('.atlas-card').first().click();await page.locator('#atlas-zoom[open]').waitFor();assert.ok(await page.locator('#atlas-zoom-image').evaluate(async i=>{await i.decode();return i.naturalWidth>0;}));await page.screenshot({path:out+'/'+name+'-zoom.png',fullPage:true});await page.locator('#atlas-zoom-close').click();
  await page.locator('#formation-search').fill('');const before=await page.locator('#atlas-name').textContent();await page.locator('#formation-next').click();assert.notEqual(await page.locator('#atlas-name').textContent(),before);assert.deepEqual(errors,[]);report.push({name,width,height,ok:true});
 }catch(e){report.push({name,width,height,ok:false,error:String(e),errors});await page.screenshot({path:out+'/'+name+'-falha.png',fullPage:true});}finally{await page.close();}
}
await browser.close();console.log(JSON.stringify(report,null,2));await fs.writeFile(out+'/relatorio.json',JSON.stringify(report,null,2));if(report.some(r=>!r.ok))process.exitCode=1;
