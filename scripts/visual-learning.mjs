import {chromium} from 'playwright';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const out='aprendizagem-capturas';await fs.mkdir(out,{recursive:true});const browser=await chromium.launch();const report=[];
for(const [name,width,height] of [['fullhd',1920,1080],['notebook',1366,768],['desktop',1440,900],['mobile',390,844],['compacto',320,568],['horizontal',844,390]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto('http://127.0.0.1:8000/aprendizagem.html');await page.locator('#lesson-list[data-ready=true]').waitFor({state:'attached'});
  async function shot(label){await page.evaluate(()=>document.fonts.ready);await page.locator('#lesson-visual img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await page.screenshot({path:out+'/'+name+'-'+label+'.png',fullPage:true});}
  assert.equal(await page.locator('.chem-element').count(),38);assert.equal(await page.locator('#lesson-list').isVisible(),!(width<=800||(width<=950&&height<=500)));
  await shot('01-propriedades');await page.locator('[data-option=valence]').click();await page.locator('[data-symbol=O]').click();assert.match(await page.locator('.periodic-card').textContent(),/Oxigênio/);await shot('01-valencia');
  await page.locator('#lesson-next').click();await shot('02-dueto');await page.locator('[data-option="8"]').click();await shot('02-octeto');await page.locator('[data-option=ex]').click();await shot('02-excecoes');
  await page.locator('#lesson-next').click();await shot('03-atomos');await page.locator('[data-option="1"]').click();await shot('03-transferencia');await page.locator('[data-option="2"]').click();await shot('03-ions');
  await page.locator('#lesson-next').click();await shot('04-simples');await page.locator('[data-option="2"]').click();await shot('04-dupla');await page.locator('[data-option="3"]').click();await shot('04-tripla');
  await page.locator('#lesson-next').click();await shot('05-metal');await page.locator('[data-option=mixed]').click();await shot('05-liga');
  await page.locator('#lesson-next').click();assert.equal(await page.locator('.chemistry-example-cards img').count(),3);assert.equal(await page.locator('#lesson-next').isDisabled(),true);await shot('06-aplicacao');
  await page.locator('#lesson-prev').click();assert.equal(await page.locator('#lesson-title').textContent(),'Ligação metálica');if(await page.locator('#lesson-select').isVisible())await page.locator('#lesson-select').selectOption('0');else await page.locator('[data-topic="0"]').click();assert.equal(await page.locator('#lesson-page').textContent(),'1 / 6');assert.deepEqual(errors,[]);report.push({name,width,height,ok:true});
 }catch(e){report.push({name,width,height,ok:false,error:String(e),errors});await page.screenshot({path:out+'/'+name+'-falha.png',fullPage:true});}finally{await page.close();}
}
await browser.close();await fs.writeFile(out+'/relatorio.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(report.some(r=>!r.ok))process.exitCode=1;
