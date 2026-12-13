import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const out='home-captures';
await fs.mkdir(out,{recursive:true});
const findings=[];
const sizes=[['desktop',1440,900],['mobile',390,844],['compacto',320,568],['tablet',768,1024],['mobile-horizontal',844,390],['mobile-360',360,640],['mobile-412',412,915],['notebook',1366,768],['desktop-fullhd',1920,1080]];
const previewShots=new Set(['desktop','mobile','compacto','tablet','mobile-horizontal']);
// Menu aprovado: manter a verificação, guardar imagem apenas em caso de falha.
const menuShots=new Set();
for(const [name,width,height] of sizes){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const capture=async(label,save)=>{
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getClientRects().length).map(i=>i.decode().catch(()=>{})));});
  const result=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,scrollWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,broken:[...document.images].filter(i=>i.getClientRects().length&&(!i.complete||!i.naturalWidth)).map(i=>i.src)}));
  const saved=save||result.overflow||result.broken.length>0||errors.length>0;
  if(saved)await page.screenshot({path:out+'/'+name+'-'+label+'.png',fullPage:true,animations:'disabled'});
  findings.push({viewport:name,screen:label,saved,...result,errors:[...errors]});
 };
 try{
  await page.goto('http://127.0.0.1:8000/index.html');
  await page.locator('.lobby-play').waitFor();
  assert.equal(await page.locator('.lobby-play').getAttribute('href'),'jogar.html');
  assert.equal(await page.locator('.lobby-shortcuts a').getAttribute('href'),'regras.html');
  assert.equal(await page.locator('.deck-preview-card').count(),5);
  assert.equal(await page.locator('.hero-card-fan img').count(),3);
  const toggle=page.locator('#preview-toggle'),preview=page.locator('#deck-preview');
  const compact=await toggle.isVisible();
  if(compact){
   assert.equal(await preview.isVisible(),false);
   assert.equal(await page.locator('.mobile-deck-row a').getAttribute('href'),'baralho.html');
  }else assert.equal(await preview.isVisible(),true);
  await capture('01-inicio',true);
  if(compact){await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');assert.equal(await page.locator('#deck-preview .deck-entry').isVisible(),false);}
  const card=page.locator('.deck-preview-card[data-slot="0"]');
  await card.focus();await page.keyboard.press('Enter');
  assert.equal(await card.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#preview-inspect').getAttribute('href'),'baralho.html?carta=001-02');
  await capture('02a-leque-interativo',previewShots.has(name));
  if(compact){await toggle.click();assert.equal(await preview.isVisible(),false);assert.equal(await toggle.getAttribute('aria-expanded'),'false');}
  await page.locator('#menu-open').click();
  const dialog=page.locator('#game-menu[open]');await dialog.waitFor();
  await dialog.evaluate(async el=>{await Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{})));});
  await capture('02-menu',menuShots.has(name));
  // O evento close do diálogo nativo é despachado após seu fechamento.
  // Aguardar a atualização semântica, sem dispensar a verificação.
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  await page.waitForFunction(()=>document.querySelector('#menu-open')?.getAttribute('aria-expanded')==='false',{},{timeout:5000});
  assert.equal(await page.locator('#menu-open').getAttribute('aria-expanded'),'false','Menu fechado por Escape');
  await page.waitForFunction(()=>document.activeElement===document.querySelector('#menu-open'),{},{timeout:5000});
  // Conferir também o botão explícito de fechamento.
  await page.locator('#menu-open').click();
  await dialog.waitFor();
  await page.locator('#menu-close').click();
  await dialog.waitFor({state:'hidden'});
  await page.waitForFunction(()=>document.querySelector('#menu-open')?.getAttribute('aria-expanded')==='false',{},{timeout:5000});
  assert.equal(await page.locator('#menu-open').getAttribute('aria-expanded'),'false','Menu fechado pelo botão');
 }catch(e){findings.push({viewport:name,error:e.message});await page.screenshot({path:out+'/'+name+'-falha.png',fullPage:true});}
 await context.close();
}
await browser.close();
await fs.writeFile(out+'/relatorio.json',JSON.stringify(findings,null,2));
console.log(JSON.stringify(findings));
if(findings.some(f=>f.error||f.overflow||f.broken?.length||f.errors?.length))process.exitCode=1;
