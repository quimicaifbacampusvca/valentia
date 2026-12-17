import {chromium,webkit} from 'playwright';
import {PNG} from 'pngjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const out='artifacts/card-corners';
await mkdir(out,{recursive:true});
const base='http://127.0.0.1:8000/';
const pages=['index','jogar','local','online','baralho','regras','aprendizagem','formacoes','mesa-teste','laboratorio'];
const fronts=['1A/frentes/003-01.webp','2A/frentes/004-Be.webp','3A/frentes/005-B-1-direita.webp','4A/frentes/006-C-1-direita.webp','5A/frentes/007-N-1-direita.webp','6A/frentes/008-O-1-direita.webp','7A/frentes/009-F-1-direita.webp'];
const backs=['1A/versos/simples-1A.webp','1A/versos/duplo-1A-2A.webp','1A/versos/enigmatico.webp'];
const bg=[17,230,139];
function pixel(p,x,y){const i=(y*p.width+x)*4;return [...p.data.subarray(i,i+3)];}
for(const [engine,launcher] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await launcher.launch({headless:true});
 try{
  for(const [label,width,height] of [['desktop',1440,900],['mobile',390,844]]){
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
   for(const route of pages){
    await page.goto(base+route+'.html',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>getComputedStyle(document.documentElement).getPropertyValue('--card-corner-mask').includes('data:image/svg'));
    const wrong=await page.locator('img[src*="assets/cartas/"]').evaluateAll(images=>images.filter(img=>!getComputedStyle(img).maskImage.includes('data:image/svg')&&!getComputedStyle(img).webkitMaskImage?.includes('data:image/svg')).map(img=>img.getAttribute('src')));
    assert.deepEqual(wrong,[],route);
   }
   await page.goto(base+'index.html');
   await page.evaluate(({fronts,backs,bg})=>{
    const fixture=document.createElement('section');
    fixture.id='corner-fixture';
    Object.assign(fixture.style,{position:'fixed',inset:'0',zIndex:'999999',overflow:'auto',background:'rgb('+bg.join(',')+')',padding:'16px',display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(100px,1fr))',gap:'12px',alignContent:'start'});
    for(const path of [...fronts,...backs]){
     const img=document.createElement('img');img.src='assets/cartas/'+path;img.alt=path;
     Object.assign(img.style,{display:'block',width:'108px',height:'192px',margin:'0 auto',boxShadow:'none',filter:'none'});
     fixture.append(img);
    }
    const img=document.createElement('img');img.src='assets/cartas/'+fronts[0];img.alt='letterbox';
    Object.assign(img.style,{display:'block',width:'132px',height:'192px',margin:'0 auto',boxShadow:'none',filter:'none'});
    fixture.append(img);document.body.append(fixture);
   },{fronts,backs,bg});
   const imgs=page.locator('#corner-fixture img');
   await imgs.evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
   for(let i=0;i<await imgs.count();i++){
    const image=imgs.nth(i);
    const p=PNG.sync.read(await image.screenshot({animations:'disabled'}));
    const offset=i===fronts.length+backs.length?12:0;
    assert.deepEqual(pixel(p,offset,0),bg,engine+' '+label+' '+i+' canto superior');
    assert.deepEqual(pixel(p,p.width-offset-1,p.height-1),bg,engine+' '+label+' '+i+' canto inferior');
    assert.notDeepEqual(pixel(p,Math.floor(p.width/2),Math.floor(p.height/2)),bg,engine+' '+label+' '+i+' centro');
   }
   await page.locator('#corner-fixture').evaluate(el=>el.scrollTop=0);
   await page.screenshot({path:out+'/'+engine+'-'+label+'.png',animations:'disabled'});
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Cantos CSS: dez rotas, duas resoluções e dois motores; sete famílias, três versos e object-fit validados.');
