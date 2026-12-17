// Reproduz exclusivamente eventos confirmados. O mesmo evento tem coordenadas
// locais a cada observador, sem trocar índices de dono ou executar jogadas.
// Descartes e devoluções viajam com o verso visível, inclusive eventos antigos.
export const motionCardSource=(event,leg)=>leg.to.kind==='discard'||event.kind==='return'?leg.backUrl:leg.frontUrl;
// Apenas a apresentação; nenhuma carta é consumida por esta prévia.
export const motionStartsClosed=(event,leg)=>['give','reveal'].includes(event.kind)&&leg.from.kind==='hidden';
const waitAnimation=(el,frames,duration)=>{
 const a=el.animate(frames,{duration,easing:'ease-in-out',fill:'forwards'});
 return Promise.race([a.finished.catch(()=>{}),new Promise(r=>setTimeout(r,duration+120))]).finally(()=>a.cancel());
};
export async function animatePrivateDraw(dialog,origin,backUrl){
 const image=dialog.querySelector('.mt-pile-enlarged img'),panel=dialog.querySelector('.mt-recipient-panel');
 if(!image||!origin||!backUrl||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const front=image.getAttribute('src'),target=image.getBoundingClientRect();
 if(!target.width||!target.height)return;
 const card=document.createElement('img');
 card.className='mt-private-draw-card';card.alt='';card.setAttribute('aria-hidden','true');card.src=backUrl;
 Object.assign(card.style,{position:'fixed',left:'0',top:'0',width:target.width+'px',height:target.height+'px',objectFit:'contain',pointerEvents:'none',zIndex:'2',filter:'drop-shadow(0 5px 8px #38262666)'});
 const at=(x,y,s,flip=1)=>'translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+s+') scaleX('+flip+')';
 const x=target.left+target.width/2,y=target.top+target.height/2,scale=Math.min(1,origin.width/target.width,origin.height/target.height);
 dialog.dataset.drawAnimating='true';dialog.dataset.drawStage='verso';image.style.visibility='hidden';if(panel)panel.inert=true;
 dialog.append(card);
 try{
  await waitAnimation(card,[{transform:at(origin.left+origin.width/2,origin.top+origin.height/2,scale)},{transform:at(x,y,1.06)},{transform:at(x,y,1)}],540);
  if(!dialog.isConnected||!dialog.open)return;
  await waitAnimation(card,[{transform:at(x,y,1)},{transform:at(x,y,1,.02)}],130);
  if(!dialog.isConnected||!dialog.open)return;
  card.src=front;dialog.dataset.drawStage='frente';
  await waitAnimation(card,[{transform:at(x,y,1,.02)},{transform:at(x,y,1)}],180);
 }finally{
  card.remove();image.style.visibility='';if(panel)panel.inert=false;
  delete dialog.dataset.drawAnimating;delete dialog.dataset.drawStage;
 }
}
export function createMotionPlayer(root,{beforeEvent=()=>true,onEvent=()=>{},onIdle=()=>{}}={}){
 let seen=0,queue=[],running=false,disposed=false,layer=null,generation=0;
 const point=endpoint=>{
  let el;
  if(endpoint.kind==='group'||endpoint.kind==='conquest'){
   const groupClass=endpoint.kind==='conquest'?'.mt-conquest':'.mt-group';
   const g=root.querySelector('.mt-seat[data-seat="'+endpoint.owner+'"] '+groupClass+'[data-type="'+endpoint.type+'"]');
   el=g?.querySelector('[data-card-index="'+endpoint.index+'"]')??g;
  }else if(endpoint.kind==='recipient')el=root.querySelector('.mt-seat[data-seat="'+endpoint.owner+'"] .mt-delivery-anchor');
  else el=root.querySelector('[data-action="pile"][data-pile="'+endpoint.kind+'"]');
  const r=el?.getBoundingClientRect();
  return r?{x:r.left+r.width/2,y:r.top+r.height/2}:null;
 };
 const label=(p,state)=>p.kind==='group'?(state.players[p.owner]?.name??'')+' · '+({metalica:'Metálica',ionica:'Iônica',covalente:'Covalente'}[p.type]):p.kind==='recipient'?state.players[p.owner]?.name:({hidden:'Monte fechado',open:'Carta aberta',discard:'Descarte'}[p.kind]);
 async function play(){
  if(running||disposed)return;running=true;
  const run=generation;
  try{
   while(queue.length&&!disposed&&run===generation){
    // Não tapar uma decisão com outro modal. Ao fechar, a fila retoma.
    if(!root.querySelector('.mt-table')||root.querySelector('dialog[open]:not(.ve-dialog)'))break;
    const {event,state,anchors}=queue[0];
    if(!beforeEvent(event,state))break;
    queue.shift();
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!layer){layer=document.createElement('div');layer.className='mt-motion-layer';layer.setAttribute('aria-hidden','true');document.body.append(layer);}
    const special={saturation:'Saturação · formação descartada','excess-electronic':'Estouro por excesso eletrônico','excess-metallic':'Estouro por excesso de metais',burst:'Estouro por duplicidade · ponto perdido'};
    const message=special[event.kind]??(event.kind==='reorder'?'Ordem reorganizada · '+state.players[event.legs[0].from.owner].name:event.kind==='swap'?'Troca de cartas · '+state.players[event.legs[0].from.owner].name:label(event.legs[0].from,state)+' → '+label(event.legs[0].to,state));
    const status=root.querySelector('.mt-event-status');if(status)status.textContent=message;
    const publicFlight=['give','reveal'].includes(event.kind);
    root.dataset.motionPlaying=String(event.seq);root.dataset.motionKind=event.kind;
    const duration=reduced?60:publicFlight?1850:760;
    const flights=event.legs.map(async leg=>{
     const a=anchors?.get(JSON.stringify(leg.from))??point(leg.from),b=point(leg.to);
     if(!a||!b)return Promise.resolve();
     const image=document.createElement('img');image.className='mt-motion-card';image.alt='';image.dataset.eventSeq=String(event.seq);image.dataset.eventKind=event.kind;image.dataset.owner=String(leg.to.owner??'');const closed=motionStartsClosed(event,leg)&&!reduced;image.src=closed?leg.backUrl:motionCardSource(event,leg);layer.append(image);
     const pos=(p,scale)=>'translate('+p.x+'px,'+p.y+'px) translate(-50%,-50%) scale('+scale+')';
     const table=root.querySelector('.mt-center')?.getBoundingClientRect(),center=table?{x:table.left+table.width/2,y:table.top+table.height/2}:{x:(a.x+b.x)/2,y:(a.y+b.y)/2};
     const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2-16};
     const frames=publicFlight&&!reduced?[{transform:pos(a,.8),offset:0},{transform:pos(center,1.65),offset:.18},{transform:pos(center,1.65),offset:.56},{transform:pos(b,.72),offset:1}]:[{transform:pos(a,.8),opacity:.95},{transform:pos(mid,1.08),opacity:1},{transform:pos(b,.72),opacity:.9}];
     try{
      if(closed){
       // Retirada visível do monte, virada no centro, depois entrega.
       const edge=pos(center,1.65)+' scaleX(.02)';
       await waitAnimation(image,[{transform:pos(a,.8),offset:0},{transform:pos(center,1.65),offset:.65},{transform:edge,offset:1}],duration*.36);
       if(disposed||run!==generation)return;
       image.src=motionCardSource(event,leg);
       await waitAnimation(image,[{transform:edge,offset:0},{transform:pos(center,1.65),offset:.16},{transform:pos(center,1.65),offset:.34},{transform:pos(b,.72),offset:1}],duration*.64);
      }else await waitAnimation(image,frames,duration);
     }finally{image.remove();}
    });
    await Promise.all([new Promise(r=>setTimeout(r,duration)),...flights]);
    if(status)status.textContent='';if(run!==generation||disposed)break;root.dataset.motionPlayed=String(event.seq);delete root.dataset.motionPlaying;onEvent(event,state);
   }
  }finally{running=false;if(layer&&!layer.childElementCount){layer.remove();layer=null;}if(queue.length&&!disposed&&run!==generation)void play();else if(!queue.length&&!disposed)onIdle();}
 }
 return {
  busy(){return running||queue.length>0;},
  capture(state){const result=new Map();if(!state)return result;for(const kind of ['hidden','open','discard']){const e={kind};const p=point(e);if(p)result.set(JSON.stringify(e),p);}for(let owner=0;owner<state.players.length;owner++){const e={kind:'recipient',owner};const p=point(e);if(p)result.set(JSON.stringify(e),p);for(const type of ['metalica','ionica','covalente'])for(let index=0;index<5;index++){for(const kind of ['group','conquest']){const e={kind,owner,type,index};const p=point(e);if(p)result.set(JSON.stringify(e),p);}}}return result;},
  sync(state,anchors){if(!state)return;for(const event of state.motions??[])if(event.seq>seen)queue.push({event,state,anchors});seen=Math.max(seen,state.motionSeq??0);void play();},
  reset(seq=0){generation++;seen=seq;queue=[];delete root.dataset.motionPlaying;root.dataset.motionPlayed=String(seq);layer?.remove();layer=null;},
  dispose(){disposed=true;queue=[];layer?.remove();layer=null;}
 };
}
