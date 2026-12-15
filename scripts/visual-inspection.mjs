import {settlePresentation,chooseRecipient,confirmAvailable} from './presentation-helpers.mjs';
import {assertHorizontal} from './assert-horizontal.mjs';
import { chromium } from 'playwright';
import {change,project} from '../supabase/functions/valentia-room/room-model.js';
import {deck,recipes} from '../supabase/functions/valentia-room/catalog.js';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ headless: true });
const base = 'http://127.0.0.1:8000/';
const out = 'visual-captures';
await fs.mkdir(out, { recursive: true });
const findings = [];
// 24 evidências finais: seis jogadores e leque nas nove resoluções,
// mais mesa de dois jogadores e passagem de turno em três formatos.
const coreShots=new Set(['21-mesa-seis-preenchida','23-mesa-leque-quatro-cartas']);
const extraShots=new Set(['20-mesa-2-jogadores','14-mesa-passagem']);
const shouldSave=(viewport,label)=>process.env.VALENTIA_FULL_CAPTURES==='1'||coreShots.has(label)||(['desktop','mobile','mobile-horizontal'].includes(viewport)&&extraShots.has(label));
for (const [name, width, height] of [
  ['desktop', 1440, 900],
  ['mobile', 390, 844],
  ['compacto', 320, 568],
  ['tablet', 768, 1024],
  ['mobile-horizontal', 844, 390],
  ['mobile-360',360,640],
  ['mobile-412',412,915],
  ['notebook',1366,768],
  ['desktop-fullhd',1920,1080],
]) {
  const mobilePerspective=width<=800||(width<=950&&width>height&&height<=500);
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  let errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let fixture = null;
  await page.route('**/auth/v1/signup', (r) =>
    r.fulfill({ json: { access_token: 'visual-fixture', expires_in: 3600 } }),
  );
  await page.route('**/functions/v1/valentia-room', async (r) => {
    const b = r.request().postDataJSON();
    if(b.action==='create')fixture={code:'AB12345678',revision:0,members:[{uid:'visual',name:b.payload.name},{uid:'other',name:'Jogador 2'}],state:null};
    else if(b.action!=='read'){if(change(fixture,'visual',b.action,b.payload,deck,recipes))fixture.revision++;}
    await r.fulfill({json:project(fixture,'visual')});
  });
  const capture = async (label) => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      const images = [...document.images].filter((i) => !i.closest('dialog:not([open])'));
      for (const i of images) {
        i.loading = 'eager';
      }
      await Promise.all(images.map((i) => i.decode().catch(() => {})));
    });
    const result = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      viewportWidth: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      overflowElements: document.documentElement.scrollWidth > innerWidth + 1
        ? [...document.querySelectorAll('body *')].filter(el=>!el.closest('dialog:not([open])')).map(el=>({selector:el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(typeof el.className==='string'&&el.className?' .'+el.className.trim().replace(/\s+/g,'.'):''),right:Math.round(el.getBoundingClientRect().right)})).filter(el=>el.right>innerWidth+1).sort((a,b)=>b.right-a.right).slice(0,12)
        : [],
      broken: [...document.images]
        .filter((i) => !i.closest('dialog:not([open])'))
        .filter((i) => !i.getAttribute('src') || !i.complete || i.naturalWidth === 0)
        .map((i) => i.getAttribute('src') || i.id || '(imagem sem src)'),
    }));
    const saved=shouldSave(name,label)||result.overflow||result.broken.length>0||errors.length>0;
    if(saved)await page.screenshot({ path: out + '/' + name + '-' + label + '.png', fullPage: true, animations:'disabled' });
    findings.push({ viewport: name, screen: label, saved, ...result, errors: [...errors] });
    errors = [];
  };
  const go = async (path) => {
    await page.goto(base + path);
  };
  try {
    await go('index.html');
    await capture('01-inicio');
    await page.locator('#menu-open').click();
    await page.locator('#game-menu[open]').waitFor();
    await page.locator('#game-menu').evaluate(async el=>{await Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{})));});
    await capture('02-menu');
    await page.keyboard.press('Escape');
    await page.locator('#game-menu').waitFor({ state: 'hidden' });
    if (await page.locator('#preview-toggle').isVisible()) await page.locator('#preview-toggle').click();
    await page.locator('.deck-preview-card[data-slot="0"]').click();
    assert.equal(
      await page.locator('.deck-preview-card[data-slot="0"]').getAttribute('aria-pressed'),
      'true',
    );
    await capture('02a-leque-interativo');
    await page.locator('.lobby-play').click();
    await page.locator('.play-portals').waitFor();
    await capture('02b-jogar');
    await page.locator('.play-portal[href="local.html"]').click();
    await page.locator('#mt-count').waitFor();
    await page.locator('#mt-count').selectOption('4');
    await page.locator('#mt-names input').nth(0).fill('Ana');
    await page.locator('#mt-count').selectOption('2');await page.locator('#mt-count').selectOption('4');
    assert.equal(await page.locator('#mt-names input').nth(0).inputValue(),'Ana');
    await capture('03-preparacao-local');
    await page.locator('[data-action=start]').click();
    await settlePresentation(page);await page.locator('[data-action=begin]').click();
    if(await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').count())await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').click();
    await page.locator('.mt-table').waitFor();
    assert.equal(await page.locator('.mt-seat[data-seat="0"]').getAttribute('aria-label'),'Ana');
    await capture('04-arena-local');
    if (width <= 800) {
      await page.locator('.mt-player').first().click();
      await capture('04b-jogadores');await page.locator('[data-action=close]').click();
    }
    await page.locator(await chooseRecipient(page,Number(await page.locator('.mt-seat.mt-active').getAttribute('data-seat')))).click();await settlePresentation(page);
    if(await page.locator('[data-action=place]').count())await page.locator('[data-action=place]').first().click(); await settlePresentation(page);await confirmAvailable(page);
    await capture('05-turno-local');
    await go('online.html');
    await page.locator('#create-mode').waitFor();
    await capture('06-criar-sala');
    await page.locator('#name').fill('Ana');await page.locator('#join-mode').click();
    await page.locator('#code').fill('AB12345678');
    await page.locator('#create-mode').click();await page.locator('#join-mode').click();
    assert.equal(await page.locator('#name').inputValue(),'Ana');assert.equal(await page.locator('#code').inputValue(),'AB12345678');
    assert.equal(await page.locator('.vp-preview').count(),0);
    await capture('07-entrar-sala');
    await go('online.html#sala=AB12345678');
    await page.reload();
    await page.locator('#code').waitFor();
    assert.equal(await page.locator('#code').inputValue(), 'AB12345678');
    await capture('08-convite');
    await page.locator('#create-mode').click();
    await page.locator('#name').fill('Jogador 1');
    await page.locator('#entry-submit').click();
    await page.locator('#begin').waitFor();
    assert.equal(await page.locator('.vp-seat[data-occupied="true"]').count(),2);assert.equal(await page.locator('.vp-seat[data-occupied="false"]').count(),4);
    assert.equal(new URL(page.url()).searchParams.has('modo'),false);
    await page.reload();await page.locator('#begin').waitFor();assert.equal(await page.locator('.vp-seat[data-occupied="true"]').count(),2);
    await capture('09-lobby-fixture');
    await page.locator('#begin').click();
    await page.locator('.mt-table').waitFor();
    await capture('10-arena-online-fixture');
    await go('baralho.html');
    await page.locator('.library-item').first().waitFor();assert.equal(await page.locator('.library-item').count(),156);
    await page.locator('#family').selectOption('1A');
    await capture('11-biblioteca');
    await page.locator('.library-item').first().click();
    await page.locator('#inspect[open]').waitFor();
    await capture('12-carta-ampliada');
    await page.locator('#detail-next').click();
    assert.equal(await page.locator('#detail-position').textContent(), '2 / 29');
    await capture('12b-proxima-carta');
    await go('regras.html');
    await capture('13-regras');
    await go('mesa-teste.html');
    await page.locator('#mt-count').selectOption('4');
    await page.locator('[data-action=start]').click();
    await capture('14-mesa-passagem');
    await settlePresentation(page);await page.locator('[data-action=begin]').click();
    if(await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').count())await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').click();
    const projection=await page.locator('.mt-plane').evaluate(el=>{
      const style=getComputedStyle(el),m=new DOMMatrixReadOnly(style.transform);
      return {is2D:m.is2D,angle:Number.parseFloat(style.getPropertyValue('--mt-camera-x')),scaleX:m.a,scaleY:m.d};
    });
    const notebookCompact=width>=1100&&width<=1500&&height>=650&&height<=820;
    assert.equal(projection.angle,mobilePerspective?0:notebookCompact?34:45,'Inclinação aprovada para a resolução');
    assert.equal(projection.is2D,mobilePerspective,'Vista superior 2D no mobile; projeção 3D apenas no desktop');
    if(mobilePerspective){assert.equal(projection.scaleX,1);assert.equal(projection.scaleY,1);}
    assert.ok(await page.locator('.mt-texture').evaluate(async el=>{await el.decode();return el.naturalWidth===640;}));
    await capture('15-mesa-experimental');
    await page.locator(await chooseRecipient(page,Number(await page.locator('.mt-seat.mt-active').getAttribute('data-seat')))).click();await settlePresentation(page);
    if(await page.locator('[data-action=place]').count()) await page.locator('[data-action=place]').first().click(); await settlePresentation(page);
    await capture('16-mesa-distribuicao');
    await page.locator('.mt-bottom-left .mt-stack:not(.mt-won)').first().click();
    await page.locator('.mt-organizer').waitFor();
    const side=await page.locator('.mt-organizer').boundingBox(),board=await page.locator('.mt-board-area').boundingBox();assert.ok(width>800?side.x>=board.x+board.width-2:side.y>=board.y+board.height-2);
    await capture('17-mesa-consulta-superior');
    await page.locator('[data-action=close]').click();
    assert.equal(await page.locator('#mt-detail').count(),0);
    // Baralho determinístico via RNG: cartas reais e ações do usuário, sem fixture de estado.
    const {loadOfficialStock}=await import('../src/catalog-library.js');
    const {makeDeck}=await import('../src/domain/mesa-teste.js');
    const cat=await loadOfficialStock(async path=>({ok:true,json:async()=>JSON.parse(await fs.readFile(path,'utf8'))}));
    const unshuffled=makeDeck(cat,4,()=>.999999,{deckSize:'progressive-v2'});assert.equal(unshuffled.length,111);
    const wanted=['001-03@1','001-02@1','001-04@1','008-01@1','011-02@1','017-01@1'];
    const a=[...unshuffled], rng=[];
    for(let i=a.length-1;i>0;i--){
      const uid=wanted[a.length-1-i];
      const j=uid?a.findIndex((c,k)=>k<=i&&c.uid===uid):i;
      assert.ok(j>=0);rng.push((j+.25)/(i+1));[a[i],a[j]]=[a[j],a[i]];
    }
    await go('mesa-teste.html');
    await page.locator('#mt-count').selectOption('4');
    await page.evaluate(values=>{let i=0;Math.random=()=>values[i++]??.999999;},rng);
    await page.locator('[data-action=start]').click();
    let buildingWater=true,checkedDefer=false;
    async function distribute(target,type){
      await page.locator(await chooseRecipient(page,target)).click();await settlePresentation(page);
      if(await page.locator('[data-action=place]').count())await page.locator('[data-action=place][data-type="'+type+'"]').click();await settlePresentation(page);
      if(buildingWater&&target===0&&type==='covalente'&&await page.locator('[data-action=claim]').count()){
        const water=page.locator('[data-action=claim]').filter({hasText:'H₂O'});
        if(await water.count()){
          assert.equal(await page.locator('.mt-seat[data-seat="0"] .mt-conquest[data-type="covalente"] .mt-won').count(),0,'Não atribuir ponto sem confirmação');
          await capture('17c-validar-agua');
          await water.click();await settlePresentation(page);buildingWater=false;
        }else{
          assert.ok(await page.locator('[data-action=defer]').isEnabled());
          if(!checkedDefer){await capture('17b-adiar-ligacao');checkedDefer=true;}
          await page.locator('[data-action=defer]').click();await settlePresentation(page);
        }
      }else await confirmAvailable(page);
    }
    await settlePresentation(page);await page.locator('[data-action=begin]').click();
    if(await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').count())await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').click();
    await distribute(0,'covalente');await distribute(0,'covalente');
    await page.locator('.mt-seat[data-seat="0"] .mt-stack:not(.mt-won)').click();
    await page.locator('[data-action=geometry]').click();
    // H₂ é um encaixe completo em construção, ainda não confirmado.
    await page.locator('#mt-detail[open] .mt-overhead').waitFor();
    assert.equal(await page.locator('#mt-detail .mt-detail-card').count(),2);
    assert.equal(await page.locator('.mt-seat[data-seat="0"] .mt-won').count(),0,'A consulta não atribui ponto');
    assert.equal(await page.locator('.mt-bond').count(),1);
    await capture('17a-mesa-montagem-parcial');
    await page.locator('[data-action=close]').click();
    await page.locator('[data-action=reveal]').click();await settlePresentation(page);
    await settlePresentation(page);await page.locator('[data-action=begin]').click();
    if(await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').count())await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').click();
    await distribute(0,'covalente');await distribute(0,'covalente');
    await page.locator('[data-action=reveal]').click();await settlePresentation(page);
    await settlePresentation(page);await page.locator('[data-action=begin]').click();
    if(await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').count())await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').click();
    await distribute(2,'ionica');await distribute(2,'ionica');
    await page.locator('.mt-seat[data-seat="0"] .mt-won').waitFor();
    const activeOwner=await page.locator('.mt-seat.mt-active').getAttribute('data-seat');
    assert.equal(await page.locator('.mt-seat.mt-bottom-left').getAttribute('data-seat'),'0','Assento físico fixo em todos os dispositivos');
    assert.equal(await page.locator('.mt-seat[data-seat="2"]').getAttribute('aria-label'),'Jogador 3');
    assert.equal(await page.locator('.mt-seat[data-seat="0"] .mt-conquest[data-type="covalente"] .mt-won').count(),1);
    await assertHorizontal(page,0,'covalente',3);
    await capture('18-mesa-conquista-horizontal');
    await page.locator('.mt-marker[data-marker-owner="0"] .mt-player').click();
    await page.locator('.mt-player-detail[open]').waitFor();
    assert.equal(await page.locator('.mt-public-cards img').count(),4);
    await capture('18a-mesa-cartas-adversario');
    await page.locator('[data-action=close]').click();
    await page.locator('.mt-seat[data-seat="0"] .mt-won').click();
    assert.equal(await page.locator('#mt-detail .mt-detail-card').count(),3);
    assert.equal(await page.locator('#mt-detail .mt-detail-card[data-action="zoom-card"]:enabled').count(),3);
    assert.equal(await page.locator('#mt-detail [data-action="slot"], #mt-detail [data-card]').count(),0,'Conquista permite consulta, não edição');
    assert.equal(await page.locator('.mt-bond').count(),2);
    await capture('19-mesa-H2O-superior');
    await page.locator('#mt-detail .mt-detail-card').first().click();
    await page.locator('.mt-card-zoom[open] img').waitFor();
    assert.ok(await page.locator('.mt-card-zoom img').evaluate(async img=>{await img.decode();return img.naturalWidth>0&&getComputedStyle(img).transform==='none';}));
    await capture('19a-carta-conquistada-ampliada');
    await page.locator('[data-action=zoom-back]').click();
    assert.equal(await page.locator('#mt-detail .mt-detail-card').count(),3);
    await page.locator('[data-action=close]').click();
    const stableWin=await assertHorizontal(page,0,'covalente',3);
    assert.equal(await stableWin.evaluate(el=>el.classList.contains('mt-new-win')),false,'Consulta não reanima conquista');
    for(const count of [2,3,4,5,6]){
      await go('mesa-teste.html');
      await page.locator('#mt-count').selectOption(String(count));
      await page.locator('[data-action=start]').click();
      await settlePresentation(page);await page.locator('[data-action=begin]').click();
    if(await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').count())await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').click();
      assert.equal(await page.locator('.mt-seat').count(),count);
      assert.equal(await page.locator('.mt-marker .mt-player').count(),count);
      assert.equal(await page.locator('.mt-table .mt-player,.mt-table .mt-player-stats,.mt-table .mt-count,.mt-table .mt-pile small,.mt-table .mt-group small').count(),0,'Mesa exclusivamente de cartas');
      assert.ok(await page.locator('.mt-board-shell').evaluate(el=>{const t=el.querySelector('.mt-table').getBoundingClientRect(),surface=el.querySelector('.mt-surface').getBoundingClientRect();return [...el.querySelectorAll('.mt-marker .mt-player')].every(b=>{const r=b.getBoundingClientRect(),topMarker=b.closest('.mt-marker').matches('.mt-marker-top,.mt-marker-top-left,.mt-marker-top-right');return r.bottom<=(topMarker?surface.top:t.top)+1||r.top>=t.bottom-1||r.right<=t.left+1||r.left>=t.right-1;});}),'Marcadores fora da mesa');
      const ratio=await page.locator('.mt-table').evaluate(el=>el.clientWidth/el.clientHeight);
      assert.ok(width<=800&&height>width?ratio>=.65&&ratio<=.67:ratio>=1.6&&ratio<=2.12,'Proporção da mesa: '+ratio);
      assert.ok(await page.locator('.mt-fixed-table .mt-surface').evaluate(el=>{const r=getComputedStyle(el).borderTopLeftRadius;return r.endsWith('px')&&parseFloat(r)>0&&parseFloat(r)<=22;}),'Mesa retangular com cantos arredondados');
      await capture('20-mesa-'+count+'-jogadores');
    }
    // Seis assentos preenchidos por ações reais, com três categorias por pessoa.
    const used=new Set();
    const plan=Array.from({length:6},(_,owner)=>['metalica','ionica','covalente'].map(type=>{
      const card=cat.find(c=>c.abordagens.includes(type)&&!used.has(c.id));
      assert.ok(card,'Carta única disponível: '+type);used.add(card.id);
      return {owner,type,uid:card.uid};
    })).flat();
    const sequence=plan.flatMap((x,i)=>i%2===0?[plan[i+1].uid,x.uid]:[]);
    const pile=makeDeck(cat,6,()=>.999999,{deckSize:'progressive-v2'}),rolls=[];
    for(let i=pile.length-1;i>0;i--){
      const uid=sequence[pile.length-1-i],j=uid?pile.findIndex((c,k)=>k<=i&&c.uid===uid):i;
      assert.ok(j>=0);rolls.push((j+.25)/(i+1));[pile[i],pile[j]]=[pile[j],pile[i]];
    }
    await go('mesa-teste.html');
    await page.locator('#mt-count').selectOption('6');
    await page.evaluate(values=>{let i=0;Math.random=()=>values[i++]??.999999;},rolls);
    await page.locator('[data-action=start]').click();
    for(let i=0;i<plan.length;i+=2){
      await settlePresentation(page);await page.locator('[data-action=begin]').click();
    if(await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').count())await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').click();
      await distribute(plan[i].owner,plan[i].type);
      await distribute(plan[i+1].owner,plan[i+1].type);
      if(i+2<plan.length)await page.locator('[data-action=reveal]').click();await settlePresentation(page);
    }
    assert.equal(await page.locator('.mt-seat .mt-build .mt-stack').count(),18);
    assert.equal(await page.locator('.mt-seat.mt-bottom-left').getAttribute('data-seat'),'0');
    assert.equal(await page.locator('.mt-seat.mt-bottom-left').getAttribute('data-seat'),await page.locator('.mt-marker-bottom-left').getAttribute('data-marker-owner'));
    await capture('21-mesa-seis-preenchida');
    await page.locator('.mt-marker[data-marker-owner="5"] .mt-player').click();
    assert.equal(await page.locator('.mt-public-cards img').count(),3);
    await capture('22-mesa-seis-consulta');
    await page.locator('[data-action=close]').click();
    // Cinco cartas iônicas sem combinação, distribuídas por ações reais.
    // Testar o leque antes da futura implementação da saturação.
    const fanPlan=[
      ['017-01@1',0],['017-02@1',0],
      ['009-01@1',0],['035-01@1',0],
      ['053-01@2',0],['017-03@1',1]
    ];
    const fanSequence=fanPlan.flatMap((x,i)=>i%2===0?[fanPlan[i+1][0],x[0]]:[]);
    const fanPile=makeDeck(cat,2,()=>.999999,{deckSize:'progressive-v2'}),fanRng=[];
    for(let i=fanPile.length-1;i>0;i--){
      const uid=fanSequence[fanPile.length-1-i],j=uid?fanPile.findIndex((c,k)=>k<=i&&c.uid===uid):i;
      assert.ok(j>=0,'ID do leque: '+uid);fanRng.push((j+.25)/(i+1));[fanPile[i],fanPile[j]]=[fanPile[j],fanPile[i]];
    }
    await go('mesa-teste.html');
    await page.locator('#mt-count').selectOption('2');
    await page.evaluate(values=>{let i=0;Math.random=()=>values[i++]??.999999;},fanRng);
    await page.locator('[data-action=start]').click();
    for(let i=0;i<4;i+=2){
      await settlePresentation(page);await page.locator('[data-action=begin]').click();
    if(await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').count())await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').click();
      for(const [,owner] of fanPlan.slice(i,Math.min(i+2,4)))await distribute(owner,'ionica');
      if(i+2<4){await page.locator('[data-action=reveal]').click();await settlePresentation(page);}
    }
    const fan=page.locator('.mt-seat[data-seat="0"] .mt-group[data-type="ionica"] .mt-fan');
    assert.equal(await fan.locator('.mt-fan-card').count(),4);
    await capture('23-mesa-leque-quatro-cartas');
    await page.locator('[data-action=reveal]').click();await settlePresentation(page);
    await page.locator('[data-action=begin]').click();
    if(await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').count())await page.locator('#mt-pile-dialog[open] [data-action=close-pile]').click();
    await distribute(0,'ionica');await settlePresentation(page);
    assert.equal(await fan.count(),0,'Saturação remove cinco cartas incompatíveis da formação');
    const discard=page.locator('[data-action="pile"][data-pile="discard"]');
    const discardImg=discard.locator('img');
    const expectedBack=cat.find(c=>c.uid===fanPlan[4][0]).backUrl;
    assert.equal(await discardImg.getAttribute('src'),expectedBack,'Monte de descarte com o verso');
    assert.equal(await discardImg.getAttribute('alt'),'Verso da carta');
    await capture('24-mesa-saturacao');
    await discard.click();
    assert.equal(await page.locator('#mt-pile-dialog .mt-pile-enlarged img').getAttribute('src'),expectedBack,'Consulta do descarte não revela a frente');
    await page.locator('[data-action=close-pile]').click();

  } catch (e) {
    findings.push({ viewport: name, error: e.message });
    await page.screenshot({ path: out + '/' + name + '-falha.png', fullPage: true });
  }
  await context.close();
}
await browser.close();
await fs.writeFile(out + '/relatorio.json', JSON.stringify(findings, null, 2));
console.log(JSON.stringify(findings));
if (findings.some((f) => f.error || f.overflow || f.broken?.length || f.errors?.length))
  process.exitCode = 1;
