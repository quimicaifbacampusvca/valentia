import {escapeHtml as esc} from './escape-html.js';
import {victorySnapshot,electronPlan,symbol} from '../domain/victory.js';
import {groupLayout,groupScene} from './mesa-layout.js';

const LABEL={metalica:'Metálica',ionica:'Iônica',covalente:'Covalente'};
const DESC={metalica:'Deslocalização eletrônica',ionica:'Transferência eletrônica',covalente:'Compartilhamento eletrônico'};
function scene(group){
  const {cards,type}=group;
  // A mesa nova utiliza a própria disposição espacial das variantes reais.
  if(cards.every(c=>c.frontUrl&&c.abordagens)){
    const layout=groupLayout(type,cards);
    if(layout.formed)return groupScene(layout);
  }
  const center=type==='covalente'&&cards.length>=3?cards.findIndex(c=>['C','N','O','S','B','P'].includes(symbol(c))):-1;
  const items=cards.map((card,i)=>{
    if(center>=0&&cards.length<=5){
      const others=cards.map((_,j)=>j).filter(j=>j!==center),offset=others.indexOf(i);
      const [x,y]=i===center?[0,0]:[[1,0],[-1,0],[0,-1],[0,1]][offset];
      return {card,x,y,angle:0};
    }
    return {card,x:i%3,y:Math.floor(i/3),angle:0};
  });
  return groupScene({items,edges:[]});
}
const coord=(v)=>Number(v.toFixed(4));
function anchor(a,b){
  const dx=b.cx-a.cx,dy=b.cy-a.cy;
  const f=.78/Math.max(Math.abs(dx)/(a.w/2),Math.abs(dy)/(a.h/2),.0001);
  return [coord(a.cx+dx*f),coord(a.cy+dy*f)];
}
function electron(from,to,delay,mode){
  const path='M '+from.join(' ')+' L '+to.join(' ');
  return '<circle class="ve-electron ve-moving" r=".055" opacity="0"><animateMotion path="'+path+'" dur="'+(mode==='metalica'?'1.5':'1.25')+'s" begin="'+delay+'s" '+(mode==='metalica'?'repeatCount="indefinite"':'fill="freeze"')+'/><animate attributeName="opacity" from="0" to="1" dur=".15s" begin="'+delay+'s" fill="freeze"/></circle>';
}
function overlay(group,layout){
  const plan=electronPlan(group);
  const lookup=group.cards.map(c=>layout.items.find(n=>(n.card.uid??n.card.id)===(c.uid??c.id)));
  let lines='',dots='',staticDots='';
  for(const e of plan.edges){
    const a=lookup[e.from],b=lookup[e.to];if(!a||!b)continue;
    const start=anchor(a,b),end=anchor(b,a);
    const dx=end[0]-start[0],dy=end[1]-start[1],len=Math.hypot(dx,dy)||1;
    for(let i=0;i<e.count;i++){
      const shift=(i-(e.count-1)/2)*.15,nx=-dy/len*shift,ny=dx/len*shift;
      const u=[coord(start[0]+nx),coord(start[1]+ny)],v=[coord(end[0]+nx),coord(end[1]+ny)];
      const mid=[coord((u[0]+v[0])/2),coord((u[1]+v[1])/2)];
      lines+='<line class="ve-bond" x1="'+u[0]+'" y1="'+u[1]+'" x2="'+v[0]+'" y2="'+v[1]+'"/>';
      if(group.type==='covalente'){
        const aEnd=[coord(mid[0]-dx/len*.075),coord(mid[1]-dy/len*.075)],bEnd=[coord(mid[0]+dx/len*.075),coord(mid[1]+dy/len*.075)];
        dots+=electron(u,aEnd,.5+i*.18,group.type)+electron(v,bEnd,.5+i*.18,group.type);
        staticDots+=[aEnd,bEnd].map(z=>'<circle class="ve-electron ve-static" cx="'+z[0]+'" cy="'+z[1]+'" r=".055"/>').join('');
      }else{
        dots+=electron(u,v,.4+i*.18,group.type);
        const z=group.type==='metalica'?mid:v;
        staticDots+='<circle class="ve-electron ve-static" cx="'+z[0]+'" cy="'+z[1]+'" r=".055"/>';
      }
    }
  }
  const charges=plan.charges.map((q,i)=>{
    const a=lookup[i];return '<g class="ve-charge" transform="translate('+coord(a.cx+a.w*.37)+' '+coord(a.cy-a.h*.39)+')"><circle r=".16"/><text y=".047" text-anchor="middle">'+(Math.abs(q)===1?'':Math.abs(q))+(q>0?'+':'−')+'</text></g>';
  }).join('');
  return {lines,dots:dots+staticDots+charges,known:plan.edges.length>0};
}
export function victoryGroup(group,legacyCard){
  const layout=scene(group),effects=overlay(group,layout);
  return '<section class="ve-group ve-'+group.type+'" data-victory-type="'+group.type+'"><header><span>✓ '+LABEL[group.type]+'</span><strong>'+esc(group.label)+'</strong></header><div class="ve-scene" style="--w:'+layout.width+';--h:'+layout.height+'"><svg class="ve-lines" viewBox="0 0 '+layout.width+' '+layout.height+'" aria-hidden="true">'+effects.lines+'</svg>'+layout.items.map(({card,cx,cy,angle})=>'<div class="ve-card" data-victory-card="'+esc(card.uid??card.id)+'" style="left:'+(cx/layout.width*100)+'%;top:'+(cy/layout.height*100)+'%;width:'+(100/layout.width)+'%;--angle:'+angle+'deg">'+(card.frontUrl?'<img src="'+esc(card.frontUrl)+'" alt="'+esc(card.nome)+'">':legacyCard(card))+'</div>').join('')+'<svg class="ve-effects" viewBox="0 0 '+layout.width+' '+layout.height+'" aria-hidden="true">'+effects.dots+'</svg></div><small>'+ (effects.known?DESC[group.type]:'Formação registrada · animação específica indisponível')+'</small></section>';
}
export function mountVictory(root,state,legacyCard=()=>'',{mode='local'}={}){
  const snapshot=victorySnapshot(state);if(!snapshot)return;
  const button=document.createElement('button');button.className='ve-reopen';button.textContent='Rever vitória';
  const dialog=document.createElement('dialog');dialog.className='ve-dialog';dialog.setAttribute('aria-labelledby','ve-title');
  dialog.dataset.victoryMode=mode;
  const content=()=>'<div class="ve-shell"><header class="ve-heading"><img src="assets/brand/valentia.svg" alt="Valentia"><p>Tríade das ligações</p><h1 id="ve-title">'+esc(snapshot.name)+' venceu!</h1><span class="ve-score">3 / 3</span></header><div class="ve-groups">'+snapshot.groups.map(g=>victoryGroup(g,legacyCard)).join('')+'</div><p class="ve-note">Modelo didático de comportamento eletrônico · não representa trajetórias reais nem geometria molecular.</p><footer><button data-ve="replay">↻ Rever animação</button><button class="primary" data-ve="close">Ver resultado</button></footer></div>';
  const replay=()=>{dialog.innerHTML=content();if(!dialog.open)dialog.showModal();};
  root.append(button,dialog);button.onclick=replay;
  dialog.addEventListener('click',e=>{const a=e.target.closest('[data-ve]')?.dataset.ve;if(a==='close')dialog.close();if(a==='replay')replay();});
  replay();
}
