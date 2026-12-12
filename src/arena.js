import {localPreparation,fillNames} from './ui/preparation-view.js';
import {mountVictory} from './ui/victory-view.js';
import {loadCatalog} from './catalog-library.js';
import {escapeHtml as esc} from './ui/escape-html.js';
import {TYPES,LABELS,start,begin,give,place,reveal,move,destinations,returnPending,canMove} from './domain/mesa-teste.js';
import {groupLayout,groupScene,seatPositions} from './ui/mesa-layout.js';

export function mountArena(root,{online=false,seat:mySeat=0,send=null,initial=null}={}){
let catalog,state=initial,selected=null,inspected=null,target=null,destination=null,geometry=false,disposed=false;
let knownWins=null,newWins=new Set(),victoryTimer=null;
const winKey=(owner,type,cards)=>owner+':'+type+':'+cards.map(c=>c.uid).sort().join(',');
const canEdit=owner=>canMove(state,owner)&&(!online||owner===mySeat);
function update(next){if(disposed)return;state=next;if(selected&&(!canEdit(selected.owner)||!state.players[selected.owner]?.zones[selected.type].some(c=>c.uid===selected.uid)))selected=null;render();}

const img=(c,back=false)=>c?'<img src="'+esc(back?c.backUrl:c.frontUrl)+'" alt="'+esc(back?'Verso da carta':c.nome)+'">':'<span class="mt-empty">—</span>';
const scores=p=>TYPES.filter(t=>p.wins[t]).length;
function stack(cards,owner,type,locked=false){
  if(!cards.length) return locked?'':'<span class="mt-empty-group" aria-label="'+LABELS[type]+' sem cartas">·</span>';
  return '<button class="mt-stack '+(locked?'mt-won'+(newWins.has(winKey(owner,type,cards))?' mt-new-win':''):'')+'" data-action="inspect" data-owner="'+owner+'" data-type="'+type+'" data-locked="'+locked+'" aria-label="Consultar '+LABELS[type]+' de '+esc(state.players[owner].name)+(locked?', conquista':'')+'" style="--n:'+cards.length+'"><span class="mt-fan">'+cards.map((c,i)=>'<span class="mt-fan-card" data-card-uid="'+esc(c.uid)+'" data-card-index="'+i+'" style="--i:'+i+'">'+img(c)+'</span>').join('')+'</span><span class="mt-count">'+(locked?'1 ponto':cards.length)+'</span></button>';
}
function seat(p,i,position){
  const active=i===state.active;
  const total=TYPES.reduce((n,t)=>n+p.zones[t].length+(p.wins[t]?.cards.length??0),0);
  return '<section class="mt-seat mt-'+position+(active?' mt-active':'')+'" data-seat="'+i+'" data-reallocation="'+canEdit(i)+'" aria-label="'+esc(p.name)+'"><div class="mt-mat"><div class="mt-build">'+TYPES.map(t=>'<div class="mt-group" data-type="'+t+'">'+stack(p.zones[t],i,t)+(p.zones[t].length?'<small>'+LABELS[t]+'</small>':'')+'</div>').join('')+'</div><div class="mt-conquests">'+TYPES.map(t=>'<div class="mt-conquest" data-type="'+t+'">'+stack(p.wins[t]?.cards??[],i,t,true)+'</div>').join('')+'</div></div><button class="mt-player '+(target===i?'mt-target':'')+'" data-action="inspect-player" data-owner="'+i+'" aria-label="Consultar cartas de '+esc(p.name)+'" '+(active?'aria-current="true"':'')+'><span class="mt-avatar" aria-hidden="true">'+(i+1)+'</span><span class="mt-player-name">'+esc(p.name)+'</span><span class="mt-player-stats">'+total+' cartas · '+scores(p)+'/3</span></button></section>';
}
let localNames=[];
function setup(){clearTimeout(victoryTimer);knownWins=null;newWins.clear();state=null;selected=null;inspected=null;target=null;destination=null;geometry=false;root.innerHTML=localPreparation();fillNames(root,localNames);}


function controls(){
  if(online&&state.phase==='recipient'&&state.pending.target!==mySeat)return '<strong>Aguardando '+esc(state.players[state.pending.target].name)+' alocar a carta.</strong>';
  if(online&&state.active!==mySeat&&state.phase!=='recipient'&&state.phase!=='finished')return '<strong>Vez de '+esc(state.players[state.active].name)+'</strong>';
  if(state.phase==='recipient'){
    const opts=online?state.options:destinations(state);
    return '<div class="mt-pending">'+img(state.pending.card)+'</div><strong>'+esc(state.players[state.pending.target].name)+'</strong><small>'+(state.pending.next==='reveal'?'Confirme a categoria da carta aberta após organizar suas cartas.':'Escolha a categoria da carta recebida.')+'</small>'+opts.map(t=>'<button data-action="place" data-type="'+t+'">'+LABELS[t]+'</button>').join('')+(!opts.length?'<button data-action="return">Devolver ao monte (teste)</button>':'');
  }
  if(state.phase==='reveal')return '<button class="primary" data-action="reveal">Revelar próxima e passar vez</button>';
  if(state.phase==='finished')return '<strong>'+esc(state.players[state.winner].name)+' venceu!</strong>';
  return '<label for="mt-target">Destinatário</label><select id="mt-target">'+state.players.map((p,i)=>'<option value="'+i+'"'+(i===(target??state.active)?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select><button class="primary" data-action="give">'+(state.phase==='hidden'?'1 · Distribuir fechada':'2 · Distribuir aberta')+'</button>';
}
function movement(){return '';}
function organizer(){
  if(!inspected?.type||inspected.locked||geometry)return '';
  const {owner,type}=inspected,p=state.players[owner],editable=canEdit(owner);
  const chosen=selected&&p.zones[selected.type].find(c=>c.uid===selected.uid);
  const dest=destination??type,slots=p.zones[dest];
  const tabs=TYPES.map(t=>'<button data-action="dock-type" data-type="'+t+'" aria-pressed="'+(dest===t)+'" '+(chosen&&!chosen.abordagens.includes(t)?'disabled':'')+'>'+LABELS[t]+' · '+p.zones[t].length+'/5</button>').join('');
  const positions=Array.from({length:5},(_,i)=>{
    const c=slots[i],valid=editable&&(!chosen?!!c:dest===selected.type?!!c&&c.uid!==chosen.uid:!c?i===slots.length:c.abordagens.includes(selected.type));
    return '<button class="mt-slot" data-action="slot" data-index="'+i+'" '+(valid?'':'disabled')+' aria-pressed="'+(!!c&&c.uid===selected?.uid)+'" aria-label="Posição '+(i+1)+(c?' · '+esc(c.nome):' · livre')+'"><small>'+(i+1)+'</small>'+(c?img(c):'<span>+</span>')+'</button>';
  }).join('');
  return '<aside class="mt-organizer" aria-label="Organizador de formação"><div class="mt-detail-head"><div><h2>'+esc(p.name)+'</h2><small>'+(editable?'Organizar formação':'Somente leitura')+'</small></div><button data-action="close" aria-label="Fechar organizador">×</button></div><div class="mt-dock-tabs">'+tabs+'</div><div class="mt-slots">'+positions+'</div><p class="mt-note">'+(chosen?'Selecione categoria e posição para mover ou trocar '+esc(chosen.simbolo)+'.':editable?'Selecione uma carta para reorganizar ou realocar.':'Realocação disponível aos destinatários durante a decisão da carta aberta.')+'</p><div class="mt-dock-tools">'+(chosen?'<button data-action="cancel">Cancelar seleção</button>':'')+(slots.length?'<button data-action="geometry">Ver formação ↗</button>':'')+'</div></aside>';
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
  if(!locked&&!geometry)return '';
  const cards=locked?(p.wins[type]?.cards??[]):p.zones[type];
  const data=groupLayout(type,cards),scene=groupScene(data);
  const editable=false;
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
  const owner=online?mySeat:state.active,p=state.players[owner];
  const groups=TYPES.map(t=>{
    const cards=p.zones[t],win=p.wins[t];
    const show=(list,locked)=>list.length?'<button class="mt-dock-group" data-action="inspect" data-owner="'+owner+'" data-type="'+t+'" data-locked="'+locked+'"><span>'+LABELS[t]+(locked?' · 1 ponto':'')+'</span><span class="mt-dock-cards">'+list.map(c=>img(c)).join('')+'</span></button>':'';
    return show(cards,false)+show(win?.cards??[],true);
  }).join('');
  return '<section class="mt-dock" aria-label="Cartas do jogador da vez"><div class="mt-dock-head"><strong>'+esc(p.name)+' · '+scores(p)+'/3</strong><button data-action="inspect-player" data-owner="'+owner+'">Consultar cartas</button></div>'+(groups?'<div class="mt-dock-groups">'+groups+'</div>':'<small>Nenhuma carta nesta bancada.</small>')+'</section>';
}
function render(){
  if(!state)return setup();
  if(state.phase==='handoff'&&!online){root.innerHTML='<section class="panel mt-handoff"><h1>'+esc(state.players[state.active].name)+'</h1><p>Turno '+state.turn+' · Passe o dispositivo.</p><button class="primary" data-action="begin">Sou '+esc(state.players[state.active].name)+' — iniciar turno</button></section>';return;}
  if(selected&&!canEdit(selected.owner)){selected=null;destination=null;}
  clearTimeout(victoryTimer);
  const currentWins=new Set(state.players.flatMap((p,i)=>TYPES.flatMap(t=>p.wins[t]?[winKey(i,t,p.wins[t].cards)]:[])));
  newWins=new Set(knownWins===null?[]:[...currentWins].filter(k=>!knownWins.has(k)));
  knownWins=currentWins;
  if(state.phase==='finished'){inspected=null;selected=null;destination=null;geometry=false;}
  if(target===null)target=state.active;
  const positions=seatPositions(state.players.length);
  const seats=positions.map((pos,k)=>{const i=k;return seat(state.players[i],i,pos);}).join('');
  root.innerHTML='<div class="mt-toolbar"><strong>Turno '+state.turn+'</strong><span role="status">'+esc(state.message)+'</span><small>'+(online?state.remaining:state.deck.length)+' no monte</small></div><div class="mt-workspace '+(organizer()?'mt-workspace-open':'')+'"><div class="mt-board-area"><div class="mt-table" data-players="'+state.players.length+'"><div class="mt-plane"><div class="mt-surface" aria-hidden="true"><img class="mt-texture" src="assets/arena/mesa-valentia.webp" alt=""></div>'+seats+'<section class="mt-center"><div class="mt-piles"><div class="mt-pile mt-deck">'+img(online?state.hint:state.deck.at(-1),true)+'<small>Fechada</small></div><div class="mt-pile">'+img(state.open)+'<small>Aberta</small></div><div class="mt-pile">'+img(online?state.discardTop:state.discard.at(-1))+'<small>Descarte '+(online?state.discardCount:state.discard.length)+'</small></div></div></section></div></div><div class="mt-action">'+controls()+'</div></div>'+organizer()+'</div>'+(!organizer()?activeDock():'')+detail();
  if(state.phase==='finished'){
    const show=()=>{if(!disposed&&state.phase==='finished'&&!root.querySelector('.ve-dialog'))mountVictory(root,state,undefined,{mode:online?'online':'mesa-local'});};
    if(newWins.size&&!matchMedia('(prefers-reduced-motion: reduce)').matches)victoryTimer=setTimeout(show,680);
    else show();
  }
  const dialog=root.querySelector('#mt-detail');
  if(dialog){dialog.showModal();dialog.addEventListener('cancel',e=>{e.preventDefault();inspected=null;selected=null;destination=null;geometry=false;render();});}
}
root.addEventListener('change',e=>{if(e.target.id==='mt-count'){fillNames(root,localNames);return;}if(e.target.id==='mt-target'){target=Number(e.target.value);root.querySelectorAll('.mt-player').forEach(b=>b.classList.toggle('mt-target',Number(b.dataset.owner)===target));}});
const handleClick=async e=>{
  const b=e.target.closest('button');if(!b){const seat=e.target.closest('.mt-seat');if(seat){inspected={owner:Number(seat.dataset.seat)};selected=null;render();}return;}
  try{
    
    const a=b.dataset.action;
    if(a==='inspect-player'){inspected={owner:Number(b.dataset.owner)};selected=null;render();return;}
    if(a==='inspect'){inspected={owner:Number(b.dataset.owner),type:b.dataset.type,locked:b.dataset.locked==='true'};selected=null;destination=null;geometry=false;render();return;}
    if(a==='close'){inspected=null;selected=null;destination=null;geometry=false;render();return;}
    if(a==='target'){target=Number(b.dataset.owner);inspected=null;selected=null;destination=null;geometry=false;render();return;}
    if(a==='geometry'){inspected.type=destination??inspected.type;geometry=true;render();return;}
    if(a==='dock-type'){destination=b.dataset.type;if(!selected)inspected.type=destination;render();return;}
    if(a==='slot'){
      const owner=inspected.owner,type=destination??inspected.type,index=Number(b.dataset.index),c=state.players[owner].zones[type][index];
      if(!canEdit(owner))return;
      if(!selected){if(c)selected={owner,type,uid:c.uid};render();return;}
      const payload={owner,from:selected.type,uid:selected.uid,to:type,swapUid:type!==selected.type?c?.uid??null:null,position:index};
      if(online){
        // Atualização autoritativa renderiza uma única vez, sem interromper a animação de conquista.
        const previous=selected;selected=null;inspected.type=type;destination=type;
        if(!await send('arena-move',payload)){
          selected=canEdit(owner)&&state.players[owner]?.zones[previous.type]?.some(c=>c.uid===previous.uid)?previous:null;render();
        }
        return;
      }
      move(state,owner,payload.from,payload.uid,type,payload.swapUid,index);
      selected=null;inspected.type=type;destination=type;render();return;
    }
    if(a==='cancel'){selected=null;destination=null;render();return;}
    if(online&&['give','place','return','reveal'].includes(a)){
      const payload=a==='give'?{target:Number(root.querySelector('#mt-target').value)}:a==='place'?{type:b.dataset.type}:{};
      await send('arena-'+a,payload);return;
    }
    if(a==='start'){const names=[...root.querySelectorAll('#mt-names input')].map((el,i)=>el.value.trim()||'Jogador '+(i+1));localNames=names;state=start(catalog,Number(root.querySelector('#mt-count').value));state.players.forEach((p,i)=>p.name=names[i]);target=state.active;}
    else if(a==='begin')begin(state);
    else if(a==='give')give(state,Number(root.querySelector('#mt-target').value));
    else if(a==='place')place(state,b.dataset.type);
    else if(a==='return')returnPending(state);
    else if(a==='reveal'){reveal(state);target=state.active;inspected=null;destination=null;geometry=false;}
    
    else if(a!=='cancel')return;
    selected=null;render();
  }catch(err){if(state){state.message=err.message;render();}else root.textContent=err.message;}
};
root.addEventListener('click',handleClick);
if(online)render();else loadCatalog(fetch).then(c=>{if(!disposed){catalog=c;setup();}}).catch(e=>{root.textContent=e.message;});
const restart=()=>{if(catalog&&(!state||confirm('Reiniciar partida?')))setup();};
const restartButton=document.querySelector('#restart');if(!online)restartButton?.addEventListener('click',restart);
return {update,dispose(){disposed=true;clearTimeout(victoryTimer);root.removeEventListener('click',handleClick);restartButton?.removeEventListener('click',restart);}};
}
