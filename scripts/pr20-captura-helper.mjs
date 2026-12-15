// PR20: coleta evidências, não substitui testes de regressão.
import strict from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=process.env.VALENTIA_PR20_OUT||'pr20-capturas';
fs.mkdirSync(root,{recursive:true});
const observations=[],captures=[];
export const sizes=[["desktop",1440,900],["notebook",1366,768],["tablet",768,1024],["mobile",390,844],["compacto",320,568],["mobile-horizontal",844,390]];
// Falhas de critérios visuais são registradas; falhas reais de navegação
// continuam interrompendo o cenário e são preservadas no relatório original.
function record(fn,args){
 try{return fn(...args)}catch(e){observations.push({message:e.message,location:e.stack?.split('\n').slice(2,4).join('\n')});}
}
export const assert=new Proxy(strict,{
 apply(target,ctx,args){return record(target,args)},
 get(target,key){const value=Reflect.get(target,key);return typeof value==='function'?(...args)=>record(value.bind(target),args):value}
});
export async function capture(page,opts){
 const name=path.basename(opts.path||'captura.png');
 const dest=path.join(root,name);
 await page.evaluate(async()=>{await document.fonts.ready;const imgs=[...document.images].filter(i=>i.getClientRects().length&&!i.closest('dialog:not([open])'));for(const i of imgs){const r=i.getBoundingClientRect();if(r.bottom>=0&&r.top<=innerHeight)i.loading='eager'}await Promise.all(imgs.filter(i=>{const r=i.getBoundingClientRect();return r.bottom>=0&&r.top<=innerHeight}).map(i=>i.decode().catch(()=>{})));}).catch(()=>{});
 const metrics=await page.evaluate(()=>{
  const root=document.documentElement,visible=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('dialog:not([open])')};
  const controls=[...document.querySelectorAll('button,a,input,select,textarea')].filter(visible).map(e=>{const r=e.getBoundingClientRect();return {label:(e.getAttribute('aria-label')||e.innerText||e.title||e.id||'').trim().slice(0,100),x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}});
  return {width:innerWidth,height:innerHeight,scrollWidth:root.scrollWidth,scrollHeight:root.scrollHeight,scrollX,scrollY,dialogs:[...document.querySelectorAll('dialog[open]')].map(e=>e.id),broken:[...document.images].filter(i=>visible(i)&&i.getBoundingClientRect().top<innerHeight&&i.getBoundingClientRect().bottom>0&&(!i.complete||!i.naturalWidth)).map(i=>i.getAttribute('src')),controls,overflow:root.scrollWidth>innerWidth+1};
 }).catch(e=>({error:e.message}));
 await page.screenshot({...opts,path:dest,fullPage:false,animations:'disabled'});
 let fullPage=null;
 if(opts.fullPage&&metrics.scrollHeight>metrics.height+1&&metrics.scrollHeight<=12000){fullPage=name.replace(/\.png$/,'-pagina.png');await page.screenshot({...opts,path:path.join(root,fullPage),fullPage:true,animations:'disabled'});}
 captures.push({file:name,fullPage,url:page.url(),...metrics,observations:observations.splice(0)});
}
process.on('exit',()=>{fs.writeFileSync(path.join(root,'indice-capturas.json'),JSON.stringify({sizes,captures,observations},null,2));console.log(JSON.stringify({capturas:captures.length,observacoes:captures.reduce((s,c)=>s+c.observations.length,observations.length)}));});
