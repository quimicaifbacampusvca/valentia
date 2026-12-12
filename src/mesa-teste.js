import {loadCatalog} from './catalog-library.js';
import {escapeHtml as esc} from './ui/escape-html.js';
import {TYPES,LABELS,start,begin,give,place,reveal,move,destinations,returnPending} from './domain/mesa-teste.js';
import {groupLayout,seatPositions} from './ui/mesa-layout.js';

const root=document.querySelector('#mesa');
let catalog,state,selected=null,inspected=null,target=null;
const img=(c,back=false)=>c?'<img src="'+esc(back?c.backUrl:c.frontUrl)+'" alt="'+esc(back?'Verso da carta':c.nome)+'">':'<span class="mt-empty">—</span>';
const scores=p=>TYPES.filter(t=>p.wins[t]).length;
function stack(cards,owner,type,locked=false){
  if(!cards.length) return locked?'':'<span class="mt-empty-group" aria-label="'+LABELS[type]+' sem cartas">·</span>';
  return '<button class="mt-stack '+(locked?'mt-won':'')+'" data-action="inspect" data-owner="'+owner+'" data-type="'+type+'" data-locked="'+locked+'" aria-label="Consultar '+LABELS[type]+' de '+esc(state.players[owner].name)+(locked?', conquista':'')+'" style="--n:'+cards.length+'"><span class="mt-fan">'+cards.map((c,i)=>'<span class="mt-fan-card" style="--i:'+i+'">'+img(c)+'</span>').join('')+'</span><span class="mt-count">'+(locked?'1 ponto':cards.length)+'</span></button>';
}
function seat(p,i,position){
  const active=i===state.active, choosing=['hidden','open'].includes(state.phase);
  return '<section class="mt-seat mt-'+position+'" data-seat="'+i+'" aria-label="'+esc(p.name)+'"><div class="mt-build">'+TYPES.map(t=>'<div class="mt-group" data-type="'+t+'">'+stack(p.zones[t],i,t)+'<small>'+LABELS[t]+'</small></div>').join('')+'</div><div class="mt-conquests">'+TYPES.map(t=>stack(p.wins[t]?.cards??[],i,t,true)).join('')+'</div><button class="mt-player '+(target===i?'mt-target':'')+'" data-action="target" data-owner="'+i+'" '+(!choosing?'disabled':'')+' aria-label="Destinatário: '+esc(p.name)+'" aria-pressed="'+(target===i)+'"><span class="mt-avatar" aria-hidden="true">'+(i+1)+'</span><span>'+esc(p.name)+(active?' · Você':'')+'</span><b>'+scores(p)+'/3</b></button></section>';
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

function detail(){
  if(!inspected)return '';
  const {owner,type,locked}=inspected,p=state.players[owner];
  const cards=locked?(p.wins[type]?.cards??[]):p.zones[type];
  const data=groupLayout(type,cards);
  const editable=!locked&&owner===state.active&&state.phase!=='finished';
  const xs=data.items.map(i=>i.x),ys=data.items.map(i=>i.y);
  const minX=Math.min(0,...xs),maxX=Math.max(0,...xs),minY=Math.min(0,...ys),maxY=Math.max(0,...ys);
  const cols=maxX-minX+1,rows=maxY-minY+1;
  return '<dialog class="mt-detail" id="mt-detail" aria-label="Consulta superior"><div class="mt-detail-head"><div><h2>'+LABELS[type]+' · '+esc(p.name)+'</h2><small>'+esc(data.label)+(locked?' · conquista bloqueada':'')+'</small></div><button data-action="close" aria-label="Fechar consulta">×</button></div><div class="mt-overhead" style="--cols:'+cols+';--rows:'+rows+'">'+data.items.map(({card,x,y,angle})=>'<button class="mt-detail-card" '+(editable?'data-card="'+esc(card.uid)+'" data-type="'+type+'"':'disabled')+' aria-label="'+esc(card.nome)+'" style="grid-column:'+(x-minX+1)+';grid-row:'+(y-minY+1)+';--angle:'+angle+'deg" aria-pressed="'+(selected?.uid===card.uid)+'">'+img(card)+'</button>').join('')+'</div><p class="mt-note">'+(data.formed?'Encaixe didático das variantes; não representa geometria molecular.':'Cartas disponíveis. Conexões ainda não homologadas.')+'</p>'+movement()+'</dialog>';
}
function render(){
  if(!state)return setup();
  if(state.phase==='handoff'){root.innerHTML='<section class="panel mt-handoff"><h1>'+esc(state.players[state.active].name)+'</h1><p>Turno '+state.turn+' · Passe o dispositivo.</p><button class="primary" data-action="begin">Sou '+esc(state.players[state.active].name)+' — iniciar turno</button></section>';return;}
  if(target===null)target=state.active;
  const positions=seatPositions(state.players.length);
  const seats=positions.map((pos,k)=>{const i=(state.active+k)%state.players.length;return seat(state.players[i],i,pos);}).join('');
  root.innerHTML='<div class="mt-toolbar"><strong>Turno '+state.turn+'</strong><span role="status">'+esc(state.message)+'</span><small>'+state.deck.length+' no monte</small></div><div class="mt-table" data-players="'+state.players.length+'"><div class="mt-surface" aria-hidden="true"></div>'+seats+'<section class="mt-center"><div class="mt-piles"><div class="mt-pile">'+img(state.deck.at(-1),true)+'<small>Fechada</small></div><div class="mt-pile">'+img(state.open)+'<small>Aberta</small></div><div class="mt-pile">'+img(state.discard.at(-1))+'<small>Descarte '+state.discard.length+'</small></div></div><div class="mt-action">'+controls()+'</div></section></div>'+detail();
  const dialog=root.querySelector('#mt-detail');
  if(dialog){dialog.showModal();dialog.addEventListener('cancel',e=>{e.preventDefault();inspected=null;selected=null;render();});}
}
root.addEventListener('change',e=>{if(e.target.id==='mt-target'){target=Number(e.target.value);root.querySelectorAll('.mt-player').forEach(b=>{const on=Number(b.dataset.owner)===target;b.classList.toggle('mt-target',on);b.setAttribute('aria-pressed',String(on));});}});
root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  try{
    if(b.dataset.card){selected={type:b.dataset.type,uid:b.dataset.card};render();return;}
    const a=b.dataset.action;
    if(a==='inspect'){inspected={owner:Number(b.dataset.owner),type:b.dataset.type,locked:b.dataset.locked==='true'};selected=null;render();return;}
    if(a==='close'){inspected=null;selected=null;render();return;}
    if(a==='target'){target=Number(b.dataset.owner);render();return;}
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
