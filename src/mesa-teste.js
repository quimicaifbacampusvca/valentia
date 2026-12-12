import {mountVictory} from './ui/victory-view.js';
import {loadCatalog} from './catalog-library.js';
import {escapeHtml as esc} from './ui/escape-html.js';
import {TYPES,LABELS,start,begin,give,place,reveal,move,destinations,returnPending} from './domain/mesa-teste.js';
import {groupLayout,groupScene,seatPositions} from './ui/mesa-layout.js';

const root=document.querySelector('#mesa');
let catalog,state,selected=null,inspected=null,target=null;
const img=(c,back=false)=>c?'<img src="'+esc(back?c.backUrl:c.frontUrl)+'" alt="'+esc(back?'Verso da carta':c.nome)+'">':'<span class="mt-empty">—</span>';
const scores=p=>TYPES.filter(t=>p.wins[t]).length;
function stack(cards,owner,type,locked=false){
  if(!cards.length) return locked?'':'<span class="mt-empty-group" aria-label="'+LABELS[type]+' sem cartas">·</span>';
  return '<button class="mt-stack '+(locked?'mt-won':'')+'" data-action="inspect" data-owner="'+owner+'" data-type="'+type+'" data-locked="'+locked+'" aria-label="Consultar '+LABELS[type]+' de '+esc(state.players[owner].name)+(locked?', conquista':'')+'" style="--n:'+cards.length+'"><span class="mt-fan">'+cards.map((c,i)=>'<span class="mt-fan-card" data-card-uid="'+esc(c.uid)+'" data-card-index="'+i+'" style="--i:'+i+'">'+img(c)+'</span>').join('')+'</span><span class="mt-count">'+(locked?'1 ponto':cards.length)+'</span></button>';
}
function seat(p,i,position){
  const active=i===state.active;
  const total=TYPES.reduce((n,t)=>n+p.zones[t].length+(p.wins[t]?.cards.length??0),0);
  return '<section class="mt-seat mt-'+position+(active?' mt-active':'')+'" data-seat="'+i+'" aria-label="'+esc(p.name)+'"><div class="mt-mat"><div class="mt-build">'+TYPES.map(t=>'<div class="mt-group" data-type="'+t+'">'+stack(p.zones[t],i,t)+(p.zones[t].length?'<small>'+LABELS[t]+'</small>':'')+'</div>').join('')+'</div><div class="mt-conquests">'+TYPES.map(t=>'<div class="mt-conquest" data-type="'+t+'">'+stack(p.wins[t]?.cards??[],i,t,true)+'</div>').join('')+'</div></div><button class="mt-player '+(target===i?'mt-target':'')+'" data-action="inspect-player" data-owner="'+i+'" aria-label="Consultar cartas de '+esc(p.name)+'" '+(active?'aria-current="true"':'')+'><span class="mt-avatar" aria-hidden="true">'+(i+1)+'</span><span class="mt-player-name">'+esc(p.name)+'</span><span class="mt-player-stats">'+total+' cartas · '+scores(p)+'/3</span></button></section>';
}
function setup(){state=null;selected=null;inspected=null;target=null;root.innerHTML='<section class="panel mt-setup"><h1>Primeiro teste de mesa</h1><p>Partida local experimental. Artes oficiais; catálogo químico reduzido; baralho provisório.</p><label for="mt-count">Jogadores</label> <select id="mt-count">'+[2,3,4,5,6].map(n=>'<option'+(n===4?' selected':'')+'>'+n+'</option>').join('')+'</select> <button class="primary" data-action="start">Iniciar</button></section>';}

function controls(){
  if(state.phase==='recipient'){
    const opts=destinations(state);
    return '<div class="mt-pending">'+img(state.pending.card)+'</div><strong>'+esc(state.players[state.pending.target].name)+'</strong><small>Escolha a categoria da carta recebida.</small>'+opts.map(t=>'<button data-action="place" data-type="'+t+'">'+LABELS[t]+'</button>').join('')+(!opts.length?'<button data-action="return">Devolver ao monte (teste)</button>':'');
  }
  if(state.phase==='reveal')return '<button class="primary" data-action="reveal">Revelar próxima e passar vez</button>';
  if(state.phase==='finished')return '<strong>'+esc(state.players[state.winner].name)+' venceu!</strong>';
  return '<label for="mt-target">Destinatário</label><select id="mt-target">'+state.players.map((p,i)=>'<option value="'+i+'"'+(i===(target??state.active)?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select><button class="primary" data-action="give">'+(state.phase==='hidden'?'1 · Distribuir fechada':'2 · Distribuir aberta')+'</button>';
}
function movement(){
  if(!selected||state.phase==='finished')return '';
  const p=state.players[state.active],c=p.zones[selected.type].find(x=>x.uid===selected.uid);
  if(!c)return '';
  return '<div class="mt-move"><strong>'+esc(c.nome)+':</strong>'+c.abordagens.filter(t=>t!==selected.type).map(t=>(p.zones[t].length<5?'<button data-action="move" data-type="'+t+'">Mover → '+LABELS[t]+'</button>':'')+p.zones[t].filter(x=>x.abordagens.includes(selected.type)).map(x=>'<button data-action="swap" data-type="'+t+'" data-swap="'+esc(x.uid)+'">Trocar com '+esc(x.simbolo)+' ('+LABELS[t]+')</button>').join('')).join('')+'<button data-action="cancel">Cancelar</button></div>';
}

function playerDetail(owner){
  const p=state.players[owner],choosing=['hidden','open'].includes(state.phase);
  const groups=TYPES.map(t=>{
    const cards=p.zones[t],win=p.wins[t];
    const row=(items,locked)=>items.length?'<button class="mt-public-row" data-action="inspect" data-owner="'+owner+'" data-type="'+t+'" data-locked="'+locked+'"><span class="mt-public-cards">'+items.map(c=>img(c)).join('')+'</span><span>'+(locked?esc(win.label)+' · 1 ponto':'Em formação · '+items.length+'/5')+' <span aria-hidden="true">↗</span></span></button>':'';
    return !cards.length&&!win?'':'<section class="mt-public-group"><h3>'+LABELS[t]+'</h3>'+row(cards,false)+row(win?.cards??[],true)+'</section>';
  }).join('');
  return '<dialog class="mt-detail mt-player-detail" id="mt-detail" aria-label="Cartas do jogador"><div class="mt-detail-head"><div><h2>'+esc(p.name)+'</h2><small>'+scores(p)+'/3 pontos · cartas públicas</small></div><button data-action="close" aria-label="Fechar consulta">×</button></div><div class="mt-public-groups">'+(groups||'<p>Nenhuma carta disponível.</p>')+'</div>'+(choosing?'<button class="primary mt-choose" data-action="target" data-owner="'+owner+'">Selecionar destinatário</button>':'')+'</dialog>';
}
function detail(){
  if(!inspected)return '';
  const {owner,type,locked}=inspected,p=state.players[owner];
  if(!type)return playerDetail(owner);
  const cards=locked?(p.wins[type]?.cards??[]):p.zones[type];
  const data=groupLayout(type,cards),scene=groupScene(data);
  const editable=!locked&&owner===state.active&&state.phase!=='finished';
  const lines=scene.edges.map(([i,j,order])=>{
    const from=scene.items[i],to=scene.items[j],dx=to.cx-from.cx,dy=to.cy-from.cy,len=Math.hypot(dx,dy);
    const nx=-dy/len,ny=dx/len;
    return Array.from({length:order},(_,k)=>{
      const shift=(k-(order-1)/2)*.09;
      return '<line x1="'+(from.cx+nx*shift)+'" y1="'+(from.cy+ny*shift)+'" x2="'+(to.cx+nx*shift)+'" y2="'+(to.cy+ny*shift)+'" class="mt-bond"/>';
    }).join('');
  }).join('');
  const note=data.formed?'Conexões ilustrativas, não geometria molecular.':data.suggested?'Montagem possível, ainda sem ponto.':'Cartas disponíveis; sem conexão reconhecida.';
  return '<dialog class="mt-detail" id="mt-detail" aria-label="Consulta superior"><div class="mt-detail-head"><button data-action="inspect-player" data-owner="'+owner+'" aria-label="Voltar às cartas do jogador">←</button><div><h2>'+LABELS[type]+' · '+esc(p.name)+'</h2><small>'+esc(data.label)+(locked?' · conquista bloqueada':'')+'</small></div><button data-action="close" aria-label="Fechar consulta">×</button></div><div class="mt-overhead mt-'+type+(data.suggested?' mt-suggested':'')+'" style="--scene-w:'+scene.width+';--scene-h:'+scene.height+'"><svg class="mt-links" viewBox="0 0 '+scene.width+' '+scene.height+'" aria-hidden="true">'+lines+'</svg>'+scene.items.map(({card,cx,cy,angle})=>'<button class="mt-detail-card" '+(editable?'data-card="'+esc(card.uid)+'" data-type="'+type+'"':'disabled')+' aria-label="'+esc(card.nome)+'" style="left:'+(cx/scene.width*100)+'%;top:'+(cy/scene.height*100)+'%;width:'+(100/scene.width)+'%;--angle:'+angle+'deg" aria-pressed="'+(selected?.uid===card.uid)+'">'+img(card)+'</button>').join('')+'</div><p class="mt-note">'+note+'</p>'+movement()+'</dialog>';
}
function activeDock(){
  const p=state.players[state.active];
  const groups=TYPES.map(t=>{
    const cards=p.zones[t],win=p.wins[t];
    const show=(list,locked)=>list.length?'<button class="mt-dock-group" data-action="inspect" data-owner="'+state.active+'" data-type="'+t+'" data-locked="'+locked+'"><span>'+LABELS[t]+(locked?' · 1 ponto':'')+'</span><span class="mt-dock-cards">'+list.map(c=>img(c)).join('')+'</span></button>':'';
    return show(cards,false)+show(win?.cards??[],true);
  }).join('');
  return '<section class="mt-dock" aria-label="Cartas do jogador da vez"><div class="mt-dock-head"><strong>'+esc(p.name)+' · '+scores(p)+'/3</strong><button data-action="inspect-player" data-owner="'+state.active+'">Consultar cartas</button></div>'+(groups?'<div class="mt-dock-groups">'+groups+'</div>':'<small>Nenhuma carta nesta bancada.</small>')+'</section>';
}
function render(){
  if(!state)return setup();
  if(state.phase==='handoff'){root.innerHTML='<section class="panel mt-handoff"><h1>'+esc(state.players[state.active].name)+'</h1><p>Turno '+state.turn+' · Passe o dispositivo.</p><button class="primary" data-action="begin">Sou '+esc(state.players[state.active].name)+' — iniciar turno</button></section>';return;}
  if(target===null)target=state.active;
  const positions=seatPositions(state.players.length);
  const seats=positions.map((pos,k)=>{const i=k;return seat(state.players[i],i,pos);}).join('');
  root.innerHTML='<div class="mt-toolbar"><strong>Turno '+state.turn+'</strong><span role="status">'+esc(state.message)+'</span><small>'+state.deck.length+' no monte</small></div><div class="mt-table" data-players="'+state.players.length+'"><div class="mt-plane"><div class="mt-surface" aria-hidden="true"><img class="mt-texture" src="assets/arena/mesa-valentia.webp" alt=""></div>'+seats+'<section class="mt-center"><div class="mt-piles"><div class="mt-pile mt-deck">'+img(state.deck.at(-1),true)+'<small>Fechada</small></div><div class="mt-pile">'+img(state.open)+'<small>Aberta</small></div><div class="mt-pile">'+img(state.discard.at(-1))+'<small>Descarte '+state.discard.length+'</small></div></div></section></div></div><div class="mt-action">'+controls()+'</div>'+activeDock()+detail();
  if(state.phase==='finished')mountVictory(root,state,undefined,{mode:'mesa-local'});
  const dialog=root.querySelector('#mt-detail');
  if(dialog){dialog.showModal();dialog.addEventListener('cancel',e=>{e.preventDefault();inspected=null;selected=null;render();});}
}
root.addEventListener('change',e=>{if(e.target.id==='mt-target'){target=Number(e.target.value);root.querySelectorAll('.mt-player').forEach(b=>b.classList.toggle('mt-target',Number(b.dataset.owner)===target));}});
root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b){const seat=e.target.closest('.mt-seat');if(seat){inspected={owner:Number(seat.dataset.seat)};selected=null;render();}return;}
  try{
    if(b.dataset.card){selected={type:b.dataset.type,uid:b.dataset.card};render();return;}
    const a=b.dataset.action;
    if(a==='inspect-player'){inspected={owner:Number(b.dataset.owner)};selected=null;render();return;}
    if(a==='inspect'){inspected={owner:Number(b.dataset.owner),type:b.dataset.type,locked:b.dataset.locked==='true'};selected=null;render();return;}
    if(a==='close'){inspected=null;selected=null;render();return;}
    if(a==='target'){target=Number(b.dataset.owner);inspected=null;selected=null;render();return;}
    if(a==='start'){state=start(catalog,Number(root.querySelector('#mt-count').value));target=state.active;}
    else if(a==='begin')begin(state);
    else if(a==='give')give(state,Number(root.querySelector('#mt-target').value));
    else if(a==='place')place(state,b.dataset.type);
    else if(a==='return')returnPending(state);
    else if(a==='reveal'){reveal(state);target=state.active;}
    else if(a==='move'||a==='swap'){move(state,state.active,selected.type,selected.uid,b.dataset.type,a==='swap'?b.dataset.swap:null);inspected=null;}
    else if(a!=='cancel')return;
    selected=null;render();
  }catch(err){if(state){state.message=err.message;render();}else root.textContent=err.message;}
});
document.querySelector('#restart').addEventListener('click',()=>{if(catalog&&(!state||confirm('Reiniciar este teste?')))setup();});
try{catalog=await loadCatalog(fetch);setup();}catch(e){root.textContent=e.message;}
