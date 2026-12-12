import {loadCatalog} from './catalog-library.js';
import {escapeHtml as esc} from './ui/escape-html.js';
import {TYPES,LABELS,start,begin,give,place,reveal,move,destinations,returnPending} from './domain/mesa-teste.js';
const root=document.querySelector('#mesa');
let catalog,state,selected=null;
const img=(c,back=false)=>c?'<img src="'+esc(back?c.backUrl:c.frontUrl)+'" alt="'+esc(back?'Verso da carta':c.nome)+'">':'<span>—</span>';
function slots(cards,owner,type,locked=false){
  return '<div class="mt-slots">'+Array.from({length:5},(_,i)=>{
    const c=cards[i],editable=c&&!locked&&owner===state.active&&state.phase!=='finished';
    return editable?'<button class="mt-slot" data-card="'+esc(c.uid)+'" data-type="'+type+'" aria-label="Selecionar '+esc(c.nome)+'" aria-pressed="'+(selected?.uid===c.uid)+'">'+img(c)+'</button>':'<div class="mt-slot">'+img(c)+'</div>';
  }).join('')+'</div>';
}
function seat(p,i){
  return '<section class="mt-seat"><div class="mt-line"><h2>'+esc(p.name)+'</h2><span class="mt-score">'+TYPES.filter(t=>p.wins[t]).length+'/3</span></div><div class="mt-zones">'+TYPES.map(t=>'<section class="mt-zone" data-type="'+t+'"><div class="mt-line"><h3>'+LABELS[t]+'</h3><small>'+p.zones[t].length+'/5</small></div>'+slots(p.zones[t],i,t)+(p.wins[t]?'<div class="mt-locked"><small class="mt-score">🔒 '+esc(p.wins[t].label)+' · 1 ponto</small>'+slots(p.wins[t].cards,i,t,true)+'</div>':'')+'</section>').join('')+'</div></section>';
}
function setup(){state=null;selected=null;root.innerHTML='<section class="panel mt-setup"><h1>Primeiro teste de mesa</h1><p>Partida local experimental. Artes oficiais; catálogo químico reduzido; baralho provisório.</p><label for="mt-count">Jogadores</label> <select id="mt-count">'+[2,3,4,5,6].map(n=>'<option'+(n===4?' selected':'')+'>'+n+'</option>').join('')+'</select> <button class="primary" data-action="start">Iniciar</button></section>';}
function controls(){
  if(state.phase==='recipient'){
    const opts=destinations(state);
    return '<div class="mt-pending">'+img(state.pending.card)+'</div><strong>'+esc(state.players[state.pending.target].name)+'</strong><small>Escolha a categoria da carta recebida.</small>'+opts.map(t=>'<button data-action="place" data-type="'+t+'">'+LABELS[t]+'</button>').join('')+(!opts.length?'<button data-action="return">Devolver ao monte (teste)</button>':'');
  }
  if(state.phase==='reveal')return '<button class="primary" data-action="reveal">Revelar próxima e passar vez</button>';
  if(state.phase==='finished')return '<strong>'+esc(state.players[state.winner].name)+' venceu!</strong>';
  return '<label for="mt-target">Destinatário</label><select id="mt-target">'+state.players.map((p,i)=>'<option value="'+i+'"'+(i===state.active?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select><button class="primary" data-action="give">'+(state.phase==='hidden'?'1 · Distribuir fechada':'2 · Distribuir aberta')+'</button>';
}
function movement(){
  if(!selected||state.phase==='finished')return '';
  const p=state.players[state.active],c=p.zones[selected.type].find(x=>x.uid===selected.uid);
  if(!c)return '';
  return '<div class="mt-move"><strong>'+esc(c.nome)+':</strong>'+c.abordagens.filter(t=>t!==selected.type).map(t=>(p.zones[t].length<5?'<button data-action="move" data-type="'+t+'">Mover → '+LABELS[t]+'</button>':'')+p.zones[t].filter(x=>x.abordagens.includes(selected.type)).map(x=>'<button data-action="swap" data-type="'+t+'" data-swap="'+esc(x.uid)+'">Trocar com '+esc(x.simbolo)+' ('+LABELS[t]+')</button>').join('')).join('')+'<button data-action="cancel">Cancelar</button></div>';
}
function render(){
  if(!state)return setup();
  if(state.phase==='handoff'){root.innerHTML='<section class="panel mt-handoff"><h1>'+esc(state.players[state.active].name)+'</h1><p>Turno '+state.turn+' · Passe o dispositivo.</p><button class="primary" data-action="begin">Sou '+esc(state.players[state.active].name)+' — iniciar turno</button></section>';return;}
  const rivals=state.players.map((p,i)=>i===state.active?'':seat(p,i)).join('');
  root.innerHTML='<div class="mt-table"><aside class="mt-side"><div><div class="mt-line"><strong>Turno '+state.turn+'</strong><small>'+state.deck.length+' no monte</small></div><div class="mt-piles"><div class="mt-pile">'+img(state.deck.at(-1),true)+'<small>Fechada</small></div><div class="mt-pile">'+img(state.open)+'<small>Aberta</small></div></div><small>Descarte: '+state.discard.length+'</small></div><div class="mt-action">'+controls()+'</div></aside><div class="mt-board"><section class="mt-center"><div class="mt-line"><strong>Vez de '+esc(state.players[state.active].name)+'</strong><small>Ensaio local</small></div><p class="mt-status" role="status">'+esc(state.message)+'</p>'+seat(state.players[state.active],state.active)+movement()+'</section><details open><summary>Demais jogadores · cartas públicas</summary><div class="mt-rivals">'+rivals+'</div></details></div></div>';
}
root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  try{
    if(b.dataset.card){selected={type:b.dataset.type,uid:b.dataset.card};render();return;}
    const a=b.dataset.action;
    if(a==='start'){state=start(catalog,Number(root.querySelector('#mt-count').value));}
    else if(a==='begin')begin(state);
    else if(a==='give')give(state,Number(root.querySelector('#mt-target').value));
    else if(a==='place')place(state,b.dataset.type);
    else if(a==='return')returnPending(state);
    else if(a==='reveal')reveal(state);
    else if(a==='move'||a==='swap')move(state,state.active,selected.type,selected.uid,b.dataset.type,a==='swap'?b.dataset.swap:null);
    else if(a!=='cancel')return;
    selected=null;render();
  }catch(err){state.message=err.message;render();}
});
document.querySelector('#restart').addEventListener('click',()=>{if(catalog&&(!state||confirm('Reiniciar este teste?')))setup();});
try{catalog=await loadCatalog(fetch);setup();}catch(e){root.textContent=e.message;}
