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
  const links=page.locator('.lobby-shortcuts a');
  const targets=['aprendizagem.html#quimica','formacoes.html','aprendizagem.html#laboratorio','regras.html'];
  assert.deepEqual(await links.evaluateAll(els=>els.map(e=>e.getAttribute('href'))),targets);
  const columns=await page.locator('.lobby-shortcuts').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(/\s+/).length);
  const horizontal=width>=600&&width<=1050&&width>height&&height<=550;
  assert.equal(columns,width>1050||horizontal?4:width>800?2:1,'Colunas de atalhos por resolução');
  for(const link of await links.all()){await link.scrollIntoViewIfNeeded();assert.ok(await link.isVisible());const b=await link.boundingBox();assert.ok(b.width>=44&&b.height>=44,'Área de toque adequada');}
  await page.evaluate(()=>window.scrollTo(0,0));
  assert.equal(await page.locator('.deck-preview-card').count(),5);
  assert.equal(await page.locator('.hero-card-fan img').count(),3);
  const hero=page.locator('.lobby-play');
  const heroInfo=await hero.evaluate(async el=>{
   const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
   const bg=getComputedStyle(el).backgroundImage,match=bg.match(/url\(["']?([^"')]+)["']?\)/);
   let texture=false;
   if(match){const im=new Image();im.src=match[1];try{await im.decode();texture=im.naturalWidth===1254&&im.naturalHeight===1254;}catch{}}
   const cards=await Promise.all([...el.querySelectorAll('.hero-card')].map(async im=>{
    try{await im.decode();}catch{}
    const r=rect(im),c=getComputedStyle(im),parent=rect(el);
    return {loaded:im.complete&&im.naturalWidth>0,visible:c.visibility==='visible'&&c.display!=='none'&&Number(c.opacity)>0&&r.w>=20&&r.h>=35,inside:r.x>=parent.x-1&&r.right<=parent.right+1&&r.y>=parent.y-1&&r.bottom<=parent.bottom+1};
   }));
   return {texture,bg,rect:rect(el),cards,stray:[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).filter(Boolean)};
  });
  assert.ok(heroInfo.texture,'Textura WebP aprovada não carregada: '+heroInfo.bg);
  assert.deepEqual(heroInfo.stray,[],'Texto solto no painel Jogar');
  assert.ok(heroInfo.cards.every(c=>c.loaded&&c.visible&&c.inside),'Cartas do painel invisíveis, quebradas ou fora do contorno: '+JSON.stringify(heroInfo.cards));
  const cardsLayout=await links.evaluateAll(els=>els.map(e=>{const a=e.querySelector('.shortcut-art').getBoundingClientRect(),c=e.querySelector('.shortcut-copy').getBoundingClientRect(),r=e.getBoundingClientRect();return {bg:getComputedStyle(e).backgroundImage,align:getComputedStyle(e.querySelector('.shortcut-copy')).textAlign,artHeight:a.height,height:r.height,gap:c.top-a.bottom};}));
  assert.ok(cardsLayout.every(c=>c.bg.includes('atalho-')&&c.align==='left'),'Textura e alinhamento dos atalhos');
  if(width>1050)assert.ok(cardsLayout.every(c=>c.artHeight>=c.height*.45&&c.gap<20),'Área ilustrativa deve preencher a altura disponível');
  const heroHeight=heroInfo.rect.h;
  const toggle=page.locator('#preview-toggle'),preview=page.locator('#deck-preview');
  const compact=await toggle.isVisible();
  if(compact){
   assert.equal(await preview.isVisible(),false);
   const link=page.locator('.mobile-deck-row a');
   assert.equal(await link.getAttribute('href'),'baralho.html');
   const style=await link.evaluate(el=>({decoration:getComputedStyle(el).textDecorationLine,layout:getComputedStyle(el.querySelector('span')).flexDirection}));
   assert.equal(style.decoration,'none','Faixa sem sublinhado');
   assert.equal(style.layout,'column','Título e descrição empilhados');
  }else assert.equal(await preview.isVisible(),true);
  await capture('01-inicio',true);
  if(compact){await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');assert.equal(await page.locator('#deck-preview .deck-entry').isVisible(),false);if(name==='mobile-horizontal'){const b=await hero.boundingBox();assert.ok(Math.abs(b.height-heroHeight)<=1,'Painel Jogar cresceu com a expansão do baralho');}}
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
  // Testar os destinos reais dos quatro cards, incluindo a âncora e a
  // exploração guiada, sem criar uma partida ou alterar o baralho.
  for(const target of targets){
   await page.goto('http://127.0.0.1:8000/index.html');
   await page.locator('.lobby-shortcuts a[href="'+target+'"]').click();
   await page.waitForURL('**/'+target);
   if(target.includes('#')){const section=page.locator('#'+target.split('#')[1]);await section.waitFor();
    if(target.endsWith('#laboratorio')){await section.locator('summary').first().click();assert.ok(await section.locator('details').first().getAttribute('open')!==null);}
   }else if(target==='formacoes.html'){
    await page.locator('#formation-results[data-ready=true]').waitFor({timeout:30000});
    await page.locator('#formation-search').fill('H2O');
    const exactFormula=f=>page.locator('.formation-entry').filter({has:page.getByText(f,{exact:true,selector:'summary strong'})});
    const row=exactFormula('H₂O');await row.waitFor();assert.equal(await row.count(),1);await row.locator('summary').click();
    assert.equal(await row.locator('.formation-cards img').count(),3);
    await page.locator('#formation-search').fill('CH4');
    const methane=exactFormula('CH₄');await methane.waitFor();assert.equal(await methane.count(),1);assert.ok((await methane.innerText()).includes('cópias adicionais'));
    await page.locator('#formation-available').check();assert.equal(await methane.count(),0,'CH4 não pode aparecer no filtro de baralho único');await page.locator('#formation-available').uncheck();
    await page.locator('#formation-search').fill('H2O');await row.locator('summary').click();
   }else await page.locator('h1').waitFor();
   const stray=await page.locator('body').evaluate(el=>[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).filter(Boolean));
   assert.deepEqual(stray,[],'Texto solto no corpo da página');
   await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
   await capture('03-'+(target.split('#')[1]||target.replace('.html','')),name==='desktop'||name==='mobile');
  }
 }catch(e){findings.push({viewport:name,error:e.message});await page.screenshot({path:out+'/'+name+'-falha.png',fullPage:true});}
 await context.close();
}
await browser.close();
await fs.writeFile(out+'/relatorio.json',JSON.stringify(findings,null,2));
console.log(JSON.stringify(findings));
if(findings.some(f=>f.error||f.overflow||f.broken?.length||f.errors?.length))process.exitCode=1;
