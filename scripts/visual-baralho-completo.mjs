import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const browser=await chromium.launch({headless:true});
const out='baralho-completo-capturas';
await mkdir(out,{recursive:true});
try {
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  await page.goto('http://127.0.0.1:8000/baralho.html');
  const items=page.locator('#cards .library-item');
  await items.nth(155).waitFor({state:'attached'});
  assert.equal(await items.count(),156);
  const stock=await page.evaluate(async()=> (await import('/src/catalog-library.js')).loadOfficialStock(fetch));
  assert.equal(stock.length,156);
  await items.first().click();
  const checked=[];
  for(let i=0;i<stock.length;i++){
    const c=stock[i];
    const actual=await page.evaluate(async()=>{
      const images=['#detail-front','#detail-back'].map(s=>document.querySelector(s));
      await Promise.all(images.map(img=>img.decode()));
      return {position:document.querySelector('#detail-position').textContent,images:images.map(img=>({path:img.getAttribute('src'),width:img.naturalWidth,height:img.naturalHeight}))};
    });
    assert.equal(actual.position,(i+1)+' / 156');
    assert.deepEqual(actual.images.map(x=>x.path),[c.frontUrl,c.backUrl],c.uid);
    assert.ok(actual.images.every(x=>x.width>0&&x.height>0),c.uid);
    checked.push({uid:c.uid,...actual});
    if(c.uid==='035-02@1')await page.screenshot({path:out+'/bromo.png'});
    if(i<155)await page.locator('#detail-next').click();
  }
  await page.locator('#inspect form button').click();
  for(const back of ['simples','duplo','enigmatico']){
    await page.locator('#back-type').selectOption(back);
    assert.equal(await items.count(),52,back);
  }
  await page.locator('#back-type').selectOption('');
  await page.locator('#family').selectOption('7A');
  assert.equal(await items.count(),stock.filter(c=>c.familia==='7A').length);
  await page.screenshot({path:out+'/familia-7A.png'});
  await writeFile(out+'/relatorio.json',JSON.stringify(checked,null,2));
  console.log('156/156 cartas: frente e verso decodificados no navegador.');
} finally {await browser.close();}
