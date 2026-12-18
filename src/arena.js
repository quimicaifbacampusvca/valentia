import {suggestModels} from './domain/formation-matcher.js';
import {localPreparation,fillNames} from './ui/preparation-view.js';
import {createMotionPlayer,animatePrivateDraw} from './ui/motion-player.js';
import {mountVictory} from './ui/victory-view.js';
import {loadOfficialStock} from './catalog-library.js';
import {escapeHtml as esc} from './ui/escape-html.js';
import {TYPES,LABELS,senderDestinations,isLimited,startOfficialMatch,begin,give,place,reveal,move,destinations,returnPending,canMove,availableClaims,canDeferClaim,confirmClaim,deferClaim} from './domain/mesa-teste.js';
import {groupLayout,groupScene,viewerSeats,fixedSeat,FIXED_SEATS,portraitSeat} from './ui/mesa-layout.js';

export function mountArena(root,{online=false,seat:mySeat=0,send=null,initial=null}={}){
let catalog,state=initial,selected=null,inspected=null,target=null,destination=null,geometry=false,disposed=false,zoomUid=null,dockExpanded=false,dockOwner=null;
let knownWins=null,newWins=new Set(),victoryTimer=null,pileView=null,submitting=false,review=null,firstPromptTurn=0,reviewedSeq=initial?.motionSeq??0,pendingPromptUid=null;
const winKey=(owner,type,cards)=>owner+':'+type+':'+cards.map(c=>c.uid).sort().join(',');
const guided=()=>!online||state?.presentationVersion===1;
const motion=createMotionPlayer(root,{onEvent(event){reviewedSeq=event.seq;syncPresentation();},onIdle(){
 if(disposed||!state)return;
 if(state.phase==='finished'&&!state.recyclingResult&&Number.isInteger(state.winner)&&!review&&!root.querySelector('.ve-dialog')&&!victoryTimer){render();return;}
 if(state.phase==='handoff'&&!online&&!review&&root.querySelector('.mt-table')){render();return;}
 if(review||pileView||inspected)return;
 if(state.phase==='recipient'&&(!online||state.pending.target===mySeat)&&pendingPromptUid!==state.pending.card.uid){pendingPromptUid=state.pending.card.uid;pileView='pending';render();return;}
 if(!guided()||state.phase!=='hidden'||firstPromptTurn===state.turn||(online&&state.active!==mySeat))return;
 firstPromptTurn=state.turn;target=null;pileView='hidden';render();
}});motion.reset(initial?.motionSeq??0);
let previousAnchors=null,drawPreviewTurn=0;
// Perspectiva visual móvel local: muda somente na passagem de dispositivo.
// Manter a vista anterior durante a animação de revelação/encerramento.
const canEdit=owner=>canMove(state,owner)&&(!online||owner===mySeat);
function update(next){if(disposed)return;previousAnchors=motion.capture(state);const changed=state?.phase!==next.phase||state?.turn!==next.turn;const publicEvent=(next.motions??[]).some(e=>e.seq>(state?.motionSeq??0)&&['give','reveal'].includes(e.kind));const newMotion=(next.motionSeq??0)>(state?.motionSeq??0);state=next;if(publicEvent||(newMotion&&root.querySelector('dialog[open]'))){pileView=null;inspected=null;selected=null;destination=null;geometry=false;zoomUid=null;}if(changed){pileView=null;target=null;pendingPromptUid=null;if(inspected&&!inspected.locked&&state.phase==='recipient'&&state.pending?.target===mySeat){inspected=null;geometry=false;destination=null;}}if(selected&&(!canEdit(selected.owner)||!state.players[selected.owner]?.zones[selected.type].some(c=>c.uid===selected.uid)))selected=null;render();}

const img=(c,back=false)=>c?'<img '+(!back&&c.uid?'data-motion-card="'+esc(c.uid)+'" ':'')+'src="'+esc(back?c.backUrl:c.frontUrl)+'" alt="'+esc(back?'Verso da carta':c.nome)+'">':'<span class="mt-empty">—</span>';
const scores=p=>TYPES.filter(t=>p.wins[t]).length;
function stack(cards,owner,type,locked=false){
  if(!cards.length) return locked?'':'<span class="mt-empty-group" aria-label="'+LABELS[type]+' sem cartas">·</span>';
  return '<button class="mt-stack '+(locked?'mt-won'+(newWins.has(winKey(owner,type,cards))?' mt-new-win':''):'')+'" data-action="inspect" data-owner="'+owner+'" data-type="'+type+'" data-locked="'+locked+'" aria-label="Consultar '+LABELS[type]+' de '+esc(state.players[owner].name)+(locked?', conquista':'')+'" style="--n:'+cards.length+'"><span class="mt-fan">'+cards.map((c,i)=>'<span class="mt-fan-card" data-card-uid="'+esc(c.uid)+'" data-card-index="'+i+'" style="--i:'+i+'">'+img(c)+'</span>').join('')+'</span><span class="mt-stack-symbols" aria-hidden="true">'+cards.map(c=>'<span>'+esc(c.simbolo)+'</span>').join('')+'</span></button>';
}
const portraitAnchor=()=>viewerSeats(state.players.length,0)[online?mySeat:state.active].slot;
const portraitCoords=s=>'--portrait-x:'+s.x+'%;--portrait-y:'+s.y+'%;--portrait-angle:'+s.angle+'deg';
function seat(p,i,position){
  const a=fixedSeat(position),m=portraitSeat(a.slot,portraitAnchor());
  const coords='--fixed-x:'+a.x+'%;--fixed-y:'+a.y+'%;--fixed-angle:'+a.angle+'deg;'+portraitCoords(m);
  return '<section class="mt-seat mt-'+position+'" style="'+coords+'" data-seat="'+i+'" data-fixed-slot="'+a.slot+'" data-portrait-seat="'+m.position+'" data-reallocation="'+canEdit(i)+'" data-eligible="'+canMove(state,i)+'" data-recipient="'+(state.phase==='recipient'&&state.pending?.target===i)+'" data-self="'+(online&&i===mySeat)+'" aria-label="'+esc(p.name)+'"><div class="mt-mat"><div class="mt-build">'+TYPES.map(t=>'<div class="mt-group" data-type="'+t+'">'+stack(p.zones[t],i,t) +'</div>').join('')+'</div><div class="mt-conquests">'+TYPES.map(t=>'<div class="mt-conquest" data-type="'+t+'">'+stack(p.wins[t]?.cards??[],i,t,true)+'</div>').join('')+'</div><div class="mt-delivery-anchor">'+(state.pending?.target===i?'<span class="mt-table-pending">'+img(state.pending.card)+'</span>':'')+'</div></div></section>';
}
function playerMarker(p,i,position){
 const active=i===presentation().active;
 const total=TYPES.reduce((n,t)=>n+p.zones[t].length+(p.wins[t]?.cards.length??0),0);
 const pos=position;const slot=fixedSeat(position).slot,m=portraitSeat(slot,portraitAnchor());
 return '<div class="mt-marker mt-marker-'+pos+(active?' mt-active':'')+'" data-marker-owner="'+i+'" data-fixed-slot="'+slot+'" data-portrait-seat="'+m.position+'" data-eligible="'+canMove(state,i)+'" data-recipient="'+(state.phase==='recipient'&&state.pending?.target===i)+'"><button class="mt-player '+(target===i?'mt-target':'')+'" data-action="inspect-player" data-owner="'+i+'" title="'+esc(p.name)+'" aria-label="Consultar cartas de '+esc(p.name)+'" '+(active?'aria-current="true"':'')+'><span class="mt-avatar" aria-hidden="true">'+(i+1)+'</span><span class="mt-player-name">'+esc(p.name)+(online&&i===mySeat?' · Você':'')+'</span><span class="mt-player-name-compact" aria-hidden="true">'+esc(/^Jogador\s+\d+$/i.test(p.name)?'J'+(i+1):p.name.trim().split(/\s+/)[0])+'</span><span class="mt-player-stats" aria-label="'+total+' cartas, '+scores(p)+' de 3 conquistas"><span class="mt-score" data-score="'+scores(p)+'" title="'+scores(p)+' de 3 pontos">'+scores(p)+'/3</span><span class="mt-mini-wins">'+TYPES.map(t=>'<span class="mt-mini-win'+(p.wins[t]?' mt-mini-won':'')+'" title="'+LABELS[t]+(p.wins[t]?' conquistada':' não conquistada')+'" aria-hidden="true">'+LABELS[t][0]+'</span>').join('')+'</span></span></button></div>';
}
let localNames=[];
function setup(){dockOwner=null;dockExpanded=false;motion.reset();drawPreviewTurn=0;pileView=null;review=null;firstPromptTurn=0;reviewedSeq=0;pendingPromptUid=null;clearTimeout(victoryTimer);knownWins=null;newWins.clear();state=null;selected=null;inspected=null;target=null;destination=null;geometry=false;root.innerHTML=localPreparation();fillNames(root,localNames);}

function controls(){
  if(state.phase==='claim')return claimPanel();
  if(state.phase==='recipient'){
    const mine=!online||state.pending.target===mySeat;
    return '<button class="primary mt-distribute" data-action="pile" data-pile="pending">'+(mine?'Alocar carta recebida':'Acompanhar carta de '+esc(state.players[state.pending.target].name))+'</button>';
  }
  if(online&&state.active!==mySeat&&state.phase!=='finished')return '<strong>Vez de '+esc(state.players[state.active].name)+'</strong>';
  if(state.phase==='handoff')return '<button class="primary" data-action="begin">Iniciar próxima jogada</button>';
  if(state.phase==='reveal')return '<button class="primary" data-action="reveal">Revelar próxima e passar vez</button>';
  if(state.phase==='finished')return '<strong>'+(!state.recyclingResult&&Number.isInteger(state.winner)?esc(state.players[state.winner].name)+' venceu!':esc(state.message))+'</strong>';
  return '<button class="primary mt-distribute" data-action="open-distribution">'+(state.phase==='hidden'?'1 · Escolher destinatário':'2 · Escolher destinatário')+'</button>';
}
function claimPanel(){
 const owner=state.claimReview.owner,p=state.players[owner],mine=!online||owner===mySeat;
 if(!mine)return '<strong>Aguardando '+esc(p.name)+' validar formação.</strong>';
 const choices=availableClaims(state,owner);
 return '<section class="mt-claim-panel" aria-label="Validar formação"><strong>'+esc(p.name)+' · validar formação</strong><div class="mt-claim-options">'+choices.map(c=>'<button class="mt-claim-choice" data-action="claim" data-type="'+c.type+'" data-uids="'+esc(JSON.stringify(c.uids))+'"><strong>'+esc(c.formed.label)+'</strong><small>'+LABELS[c.type]+' · posições '+(c.start+1)+'–'+(c.start+c.length)+' · '+(p.wins[c.type]?'duplicidade: −1 ponto':'+1 ponto')+'</small></button>').join('')+'</div><div class="mt-claim-tools">'+(isLimited(state)?'':'<button data-action="organize-claim">Organizar cartas</button>')+'<button data-action="defer" '+(canDeferClaim(state,owner)?'':'disabled')+'>Manter em construção</button></div>'+(!canDeferClaim(state,owner)?'<small>Bancada cheia: valide uma formação.</small>':'')+'</section>';
}
function suggestionPanel(type,cards){
 if(type==='metalica')return '<small>Rede metálica: '+cards.length+'/5 metais.</small>';
 const rows=suggestModels(type,cards);
 return rows.length?'<details class="mt-suggestions"><summary>Catálogo · formações possíveis</summary>'+rows.map(r=>'<div><strong>'+esc(r.label)+'</strong><small>'+r.matched+'/'+r.total+' · '+(r.missing.length?'Faltam: '+esc(r.missing.join(', ')):'Confira ordem e encaixe')+'</small></div>').join('')+'</details>':'';
}
function movement(){return '';}
function organizer(){
  if(!inspected?.type||inspected.locked||geometry)return '';
  const {owner,type}=inspected,p=state.players[owner],editable=canEdit(owner);
  const chosen=selected&&p.zones[selected.type].find(c=>c.uid===selected.uid);
  const dest=destination??type,slots=p.zones[dest];
  const tabs=TYPES.map(t=>'<button data-action="dock-type" data-type="'+t+'" aria-pressed="'+(dest===t)+'" '+(chosen&&(!chosen.abordagens.includes(t)||(isLimited(state)&&(t===state.pending?.lockedType||t===selected.type||p.zones[t].length>=5)))?'disabled':'')+'>'+LABELS[t]+' · '+p.zones[t].length+'/5</button>').join('');
  const positions=Array.from({length:5},(_,i)=>{
    const c=slots[i],valid=editable&&(!chosen?!!c:isLimited(state)?dest!==state.pending?.lockedType&&dest!==selected.type&&!c&&i===slots.length&&chosen.abordagens.includes(dest):dest===selected.type?!!c&&c.uid!==chosen.uid:!c?i===slots.length:c.abordagens.includes(selected.type));
    return '<button class="mt-slot" data-action="slot" data-index="'+i+'" '+(valid?'':'disabled')+' aria-pressed="'+(!!c&&c.uid===selected?.uid)+'" aria-label="Posição '+(i+1)+(c?' · '+esc(c.nome):' · livre')+'"><small>'+(i+1)+'</small>'+(c?img(c):'<span>+</span>')+'</button>';
  }).join('');
  return '<aside class="mt-organizer" aria-label="Organizador de formação"><div class="mt-detail-head"><div><h2>'+esc(p.name)+'</h2><small>'+(editable?'Organizar formação':'Somente leitura')+'</small></div><button data-action="close" aria-label="Fechar organizador">×</button></div><div class="mt-dock-tabs">'+tabs+'</div><div class="mt-slots">'+positions+'</div><p class="mt-note">'+(isLimited(state)?chosen?'Selecione outra categoria compatível com vaga, diferente da reservada. A carta será colocada no fim da fila.':editable?'Somente o destinatário da aberta pode transferir uma carta própria em construção antes de incorporá-la.':'Realocação indisponível nesta etapa.':chosen?'Selecione categoria e posição para mover ou trocar '+esc(chosen.simbolo)+'.':editable?'Selecione uma carta para reorganizar ou realocar. A ordem das posições determina os encaixes.':'Realocação indisponível nesta etapa.')+'</p><div class="mt-dock-tools">'+(chosen?'<button data-action="cancel">Cancelar seleção</button>':'')+(chosen?'<button data-action="zoom-selected" aria-label="Ampliar carta selecionada">Ampliar ↗</button>':'')+(slots.length?'<button data-action="geometry">Ver formação ↗</button>':'')+'</div>'+suggestionPanel(dest,slots)+'</aside>';
}
function playerDetail(owner){
  const p=state.players[owner],choosing=['hidden','open'].includes(state.phase)&&(!online||state.active===mySeat);
  const groups=TYPES.map(t=>{
    const cards=p.zones[t],win=p.wins[t];
    const row=(items,locked)=>items.length?'<button class="mt-public-row" data-action="inspect" data-owner="'+owner+'" data-type="'+t+'" data-locked="'+locked+'"><span class="mt-public-cards">'+items.map(c=>img(c)).join('')+'</span><span>'+(locked?esc(win.label)+' · 1 ponto':'Em formação · '+items.length+'/5')+' <span aria-hidden="true">↗</span></span></button>':'';
    return !cards.length&&!win?'':'<section class="mt-public-group"><h3>'+LABELS[t]+'</h3>'+row(cards,false)+row(win?.cards??[],true)+'</section>';
  }).join('');
  return '<dialog class="mt-detail mt-player-detail" id="mt-detail" aria-label="Cartas do jogador"><div class="mt-detail-head"><div><h2>'+esc(p.name)+'</h2><small>'+scores(p)+'/3 pontos · cartas públicas</small></div><button data-action="close" aria-label="Fechar consulta">×</button></div><div class="mt-public-groups">'+(groups||'<p>Nenhuma carta disponível.</p>')+'</div>'+(choosing?'<button class="primary mt-choose" data-action="target" data-owner="'+owner+'">Selecionar destinatário</button>':'')+'</dialog>';
}
function detail(){
  if(!inspected)return '';
  if(zoomUid){const p=state.players[inspected.owner],cards=inspected.locked?(p.wins[inspected.type]?.cards??[]):(p.zones[inspected.type]??[]),c=cards.find(c=>c.uid===zoomUid);if(c)return '<dialog class="mt-detail mt-card-zoom" id="mt-detail" aria-label="Carta ampliada"><div class="mt-detail-head"><button data-action="zoom-back" aria-label="Voltar à formação">←</button><h2>'+esc(c.nome)+'</h2><button data-action="close" aria-label="Fechar consulta">×</button></div><div class="mt-zoom-art">'+img(c)+'</div></dialog>';zoomUid=null;}
  const {owner,type,locked}=inspected,p=state.players[owner];
  if(!type)return playerDetail(owner);
  if(!locked&&!geometry)return '';
  const cards=locked?(p.wins[type]?.cards??[]):p.zones[type];
  const data=groupLayout(type,cards,locked?p.wins[type]:null),scene=groupScene(data);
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
  return '<dialog class="mt-detail" id="mt-detail" aria-label="Consulta superior"><div class="mt-detail-head"><button data-action="inspect-player" data-owner="'+owner+'" aria-label="Voltar às cartas do jogador">←</button><div><h2>'+LABELS[type]+' · '+esc(p.name)+'</h2><small>'+esc(data.label)+(locked?' · conquista bloqueada':'')+'</small></div><button data-action="close" aria-label="Fechar consulta">×</button></div><div class="mt-overhead mt-'+type+(data.suggested?' mt-suggested':'')+'" style="--scene-w:'+scene.width+';--scene-h:'+scene.height+'"><svg class="mt-links" viewBox="0 0 '+scene.width+' '+scene.height+'" aria-hidden="true">'+lines+'</svg>'+scene.items.map(({card,cx,cy,angle})=>'<button class="mt-detail-card" '+('data-action="zoom-card" data-uid="'+esc(card.uid)+'"')+' aria-label="'+esc(card.nome)+'" style="left:'+(cx/scene.width*100)+'%;top:'+(cy/scene.height*100)+'%;width:'+(100/scene.width)+'%;--angle:'+angle+'deg" aria-pressed="'+(selected?.uid===card.uid)+'">'+img(card)+'</button>').join('')+'</div><p class="mt-note">'+note+'</p>'+movement()+'</dialog>';
}
function activeDock(){
  const self=online?mySeat:state.active,owner=dockOwner??self,p=state.players[owner];
  const groups=TYPES.map(t=>{
    const cards=p.zones[t],win=p.wins[t];
    const show=(list,locked)=>list.length?'<button class="mt-dock-group" data-action="inspect" data-owner="'+owner+'" data-type="'+t+'" data-locked="'+locked+'"><span>'+LABELS[t]+(locked?' · 1 ponto':'')+'</span><span class="mt-dock-cards">'+list.map(c=>img(c)).join('')+'</span></button>':'';
    return show(cards,false)+show(win?.cards??[],true);
  }).join('');
  return '<section class="mt-dock'+(dockExpanded?' mt-dock-expanded':'')+'" data-dock-owner="'+owner+'" aria-label="Cartas do jogador selecionado"><div class="mt-dock-head"><button class="mt-dock-switch" data-action="dock-prev" aria-label="Consultar jogador anterior">‹</button><strong>'+esc(p.name)+(owner===self?' · Você':'')+' · '+scores(p)+'/3</strong><button class="mt-dock-switch" data-action="dock-next" aria-label="Consultar próximo jogador">›</button><button class="mt-dock-toggle" data-action="toggle-dock" aria-expanded="'+dockExpanded+'" aria-label="'+(dockExpanded?'Recolher cartas':'Expandir cartas')+'">'+(dockExpanded?'▾':'▴')+'</button><button data-action="inspect-player" data-owner="'+owner+'" aria-label="Consultar cartas">↗</button></div>'+(groups?'<div class="mt-dock-groups">'+groups+'</div>':'<small>Nenhuma carta nesta bancada.</small>')+'</section>';
}
function pileCard(kind){
 if(kind==='hidden')return online?state.hint:state.deck.at(-1);
 if(kind==='open')return state.open;
 if(kind==='pending')return state.pending?.card;
 return online?state.discardTop:state.discard.at(-1);
}
const pileLabels={hidden:'Monte fechado',open:'Carta da mesa',discard:'Descarte',pending:'Carta em distribuição'};
function pile(kind){
 const c=pileCard(kind),label=pileLabels[kind],count=kind==='discard'?' '+(online?state.discardCount:state.discard.length):'';
 return '<div class="mt-pile '+(kind==='hidden'?'mt-deck':'')+'" data-slot="'+kind+'"><button class="mt-pile-button" data-action="pile" data-pile="'+kind+'" aria-label="'+(c?'Consultar '+label.toLowerCase():label+' — espaço vazio')+'" '+(!c?'disabled':'')+'>'+img(c,kind==='hidden'||kind==='discard')+'</button></div>';
}
function allocationPanel(){
 const p=state.players[state.pending.target],opts=online?state.options:destinations(state);
 return '<div class="mt-recipient-panel"><h3>Formação de '+esc(p.name)+'</h3><div class="mt-allocation-grid">'+TYPES.map(t=>opts.includes(t)?'<button class="mt-allocation-option" data-action="place" data-type="'+t+'"><strong>'+LABELS[t]+'</strong><small>'+p.zones[t].length+'/5 cartas</small></button>':'<button class="mt-allocation-option" disabled><strong>'+LABELS[t]+'</strong><small>Indisponível</small></button>').join('')+'</div>'+(canEdit(state.pending.target)?'<button data-action="organize-pending">Realocar uma carta</button>':'')+(!opts.length&&!state.pending.lockedType?'<button data-action="return">Devolver ao monte</button>':'')+'</div>';
}
function pileDialog(){
 if(!pileView)return '';
 const mayGive=(!online||state.active===mySeat)&&state.phase===pileView&&!!pileCard(pileView);
 const privatePreview=pileView==='hidden'&&mayGive&&(online?state.privateCard:pileCard('hidden'));
 const c=privatePreview||pileCard(pileView),back=pileView==='discard'||(pileView==='hidden'&&!privatePreview);
 const waiting=false;
 const mayPlace=pileView==='pending'&&state.phase==='recipient'&&(!online||state.pending.target===mySeat);
 const owner=target;
 const players=viewerSeats(state.players.length,online?mySeat:state.active).map(({owner:i})=>{
  const p=state.players[i];return '<button class="mt-recipient" data-action="choose-recipient" data-owner="'+i+'" aria-pressed="'+(i===owner)+'"><span class="mt-recipient-name"><span class="mt-avatar">'+(i+1)+'</span><strong>'+esc(p.name)+((online?mySeat:state.active)===i?' · Você':'')+'</strong></span><span class="mt-recipient-stats">'+TYPES.map(t=>'<span title="'+LABELS[t]+'">'+LABELS[t].slice(0,1)+' '+p.zones[t].length+'/5'+(p.wins[t]?' ✓':'')+'</span>').join('')+'</span></button>';
 }).join('');
 const options=mayPlace?(online?state.options:destinations(state)):[];
 const deliveryButtons=mayGive&&pileView==='open'&&state.directedOpen&&owner!==null
  ? senderDestinations(state.players[owner],c).map(t=>'<button class="primary" data-action="give-pile" data-type="'+t+'">Entregar · '+LABELS[t]+'</button>').join('')||'<small>Escolha outro jogador.</small>'
  : mayGive?'<button class="primary" data-action="give-pile" '+(owner===null?'disabled':'')+'>'+(owner===null?'Escolha um jogador':owner===(online?mySeat:state.active)?'Receber carta':'Entregar a '+esc(state.players[owner].name))+'</button>':'';
 return '<dialog class="mt-detail mt-pile-dialog '+(mayGive||mayPlace?'mt-distribution-dialog':'')+'" id="mt-pile-dialog" aria-label="'+pileLabels[pileView]+'"><div class="mt-detail-head"><h2>'+(mayGive?(pileView==='hidden'?'1 · Carta do monte':'2 · Carta da mesa'):pileLabels[pileView])+'</h2>'+(waiting?'':'<button data-action="close-pile" aria-label="Fechar carta">×</button>')+'</div><div class="mt-distribution-layout"><div class="mt-pile-enlarged">'+img(c,back)+'</div>'+(mayGive?'<div class="mt-recipient-panel"><h3>Destinatário</h3><div class="mt-recipient-grid">'+players+'</div>'+deliveryButtons+'</div>':mayPlace?allocationPanel():pileView==='pending'?'<div class="mt-recipient-panel"><h3>Destinatário: '+esc(state.players[state.pending.target].name)+'</h3><p>Aguardando alocação.</p></div>':waiting?'<div class="mt-recipient-panel"><h3>'+esc(state.players[state.active].name)+'</h3><p>Escolhendo o destinatário. A frente será exibida após a confirmação.</p></div>':'')+'</div></dialog>';
}
function stepNumber(){return state.phase==='hidden'||(state.phase==='recipient'&&state.pending?.next==='open')?1:state.phase==='open'||state.phase==='recipient'?2:3;}
function presentation(){
 const played=Number(root.dataset.motionPlayed??0),events=state.motions??[],next=events.find(e=>e.seq>played);
 if(!next)return {turn:state.turn,active:state.active,step:stepNumber()};
 const lastGive=events.filter(e=>e.turn===next.turn&&e.seq<=next.seq&&e.kind==='give').at(-1);
 return {turn:next.turn,active:(next.turn-1)%state.players.length,step:next.kind==='reveal'?3:lastGive?.legs[0].from.kind==='hidden'?1:2};
}
function syncPresentation(){
 const v=presentation(),played=Number(root.dataset.motionPlayed??0);
 const inFlight=new Set((state.motions??[]).filter(e=>e.seq>played).flatMap(e=>e.legs.map(l=>l.uid)));
 for(const el of root.querySelectorAll('.mt-workspace img[data-motion-card],.mt-dock img[data-motion-card]'))el.classList.toggle('mt-in-flight',inFlight.has(el.dataset.motionCard));
 const counter=root.querySelector('.mt-toolbar strong'),owner=root.querySelector('.mt-turn-owner');
 if(counter)counter.textContent='Rodada '+Math.ceil(v.turn/state.players.length)+' · Jogada '+v.turn+' · '+v.step+'/3';
 if(owner)owner.textContent=online&&v.active===mySeat?'Sua jogada':'Jogada de '+state.players[v.active].name;
 root.dataset.presentationTurn=String(v.turn);root.dataset.presentationStep=String(v.step);
 for(const seat of root.querySelectorAll('.mt-seat'))seat.classList.toggle('mt-active',Number(seat.dataset.seat)===v.active);
 for(const marker of root.querySelectorAll('.mt-marker')){const active=Number(marker.dataset.markerOwner)===v.active;marker.classList.toggle('mt-active',active);const b=marker.querySelector('.mt-player');if(active)b?.setAttribute('aria-current','true');else b?.removeAttribute('aria-current');}
}
function render(){
  if(!state)return setup();
  root.dataset.motionLatest=String(state.motionSeq??0);
  if(state.phase==='handoff'&&!online&&!motion.busy()&&Number(root.dataset.motionPlayed??0)>=(state.motionSeq??0)){root.innerHTML='<section class="panel mt-handoff"><h1>'+esc(state.players[state.active].name)+'</h1><p>Turno '+state.turn+' · Passe o dispositivo.</p><button class="primary" data-action="begin">Sou '+esc(state.players[state.active].name)+' — iniciar turno</button></section>';return;}
  if(selected&&!canEdit(selected.owner)){selected=null;destination=null;}
  clearTimeout(victoryTimer);victoryTimer=null;
  const currentWins=new Set(state.players.flatMap((p,i)=>TYPES.flatMap(t=>p.wins[t]?[winKey(i,t,p.wins[t].cards)]:[])));
  newWins=new Set(knownWins===null?[]:[...currentWins].filter(k=>!knownWins.has(k)));
  knownWins=currentWins;
  if(state.phase==='finished'){inspected=null;selected=null;destination=null;geometry=false;}
  
  const places=viewerSeats(state.players.length,0);
  const seats=places.map(({owner,position})=>seat(state.players[owner],owner,position)).join('')+FIXED_SEATS.filter(s=>!places.some(p=>p.slot===s.slot)).map(s=>{const m=portraitSeat(s.slot,portraitAnchor());return '<div class="mt-reserved mt-'+s.position+'" data-fixed-slot="'+s.slot+'" data-portrait-seat="'+m.position+'" style="--fixed-x:'+s.x+'%;--fixed-y:'+s.y+'%;'+portraitCoords(m)+'" aria-hidden="true"></div>';}).join('');
  const markers=places.map(({owner,position})=>playerMarker(state.players[owner],owner,position)).join('');
  root.innerHTML='<div class="mt-toolbar"><strong>Rodada '+Math.ceil(state.turn/state.players.length)+' · Jogada '+state.turn+' · '+stepNumber()+'/3</strong><span class="mt-turn-owner">'+(online&&state.active===mySeat?'Sua jogada':'Jogada de '+esc(state.players[state.active].name))+'</span><span role="status">'+esc(state.message)+'</span><small>'+(online?state.remaining:state.deck.length)+' no monte</small><span class="mt-event-status" aria-live="polite"></span></div><div class="mt-workspace '+(organizer()?'mt-workspace-open':'')+'"><div class="mt-board-area"><div class="mt-board-shell mt-fixed-shell"><div class="mt-table mt-fixed-table" data-players="'+state.players.length+'"><div class="mt-plane"><div class="mt-surface" aria-hidden="true"><img class="mt-texture" src="assets/arena/mesa-valentia.webp" alt=""></div>'+seats+'<section class="mt-center"><div class="mt-piles">'+pile('hidden')+pile('open')+pile('discard')+'</div></section></div></div>'+markers+'</div><div class="mt-pile-legend" aria-label="Posições fixas dos montes">Monte fechado · Carta da mesa · Descarte</div><div class="mt-action">'+controls()+'</div></div>'+organizer()+'</div>'+(!organizer()?activeDock():'')+detail()+pileDialog();
  syncPresentation();
  const pd=root.querySelector('#mt-pile-dialog');if(pd){
    const preview=pileView==='hidden'&&state.phase==='hidden'&&(!online||state.active===mySeat)&&(online?state.privateCard:pileCard('hidden'));
    const origin=preview?root.querySelector('[data-pile="hidden"] img')?.getBoundingClientRect():null;
    pd.showModal();pd.addEventListener('cancel',e=>{e.preventDefault(); pileView=null;render();});
    if(preview&&drawPreviewTurn!==state.turn){drawPreviewTurn=state.turn;void animatePrivateDraw(pd,origin,preview.backUrl);}
  }
  if(state.phase==='finished'&&!state.recyclingResult&&Number.isInteger(state.winner)&&!review&&!motion.busy()&&Number(root.dataset.motionPlayed??0)>=(state.motionSeq??0)){
    const show=()=>{victoryTimer=null;if(!disposed&&state.phase==='finished'&&!root.querySelector('.ve-dialog'))mountVictory(root,state,undefined,{mode:online?'online':'mesa-local'});};
    if(newWins.size&&!matchMedia('(prefers-reduced-motion: reduce)').matches)victoryTimer=setTimeout(show,680);
    else show();
  }
  const dialog=root.querySelector('#mt-detail');
  if(dialog){dialog.showModal();dialog.addEventListener('cancel',e=>{e.preventDefault();inspected=null;selected=null;destination=null;geometry=false;zoomUid=null;render();});}
  motion.sync(state,previousAnchors);previousAnchors=null;
}
root.addEventListener('change',e=>{if(e.target.id==='mt-count')fillNames(root,localNames);});
const handleClick=async e=>{
  const b=e.target.closest('button');if(!b){const seat=e.target.closest('.mt-seat');if(seat&&!motion.busy()){inspected={owner:Number(seat.dataset.seat)};selected=null;render();}return;}
  try{
    
    const a=b.dataset.action;
    if(root.querySelector('#mt-pile-dialog[data-draw-animating]')&&['choose-recipient','give-pile','target'].includes(a))return;
    if(motion.busy()&&['open-distribution','give-pile','place','return','reveal','claim','defer','organize-claim','slot','begin','target','inspect','inspect-player','geometry','zoom-card','zoom-selected','toggle-dock','dock-prev','dock-next','pile'].includes(a))return;
    if(a==='open-distribution'){if(!['hidden','open'].includes(state.phase)||(online&&state.active!==mySeat))return;target=null;pileView=state.phase;inspected=null;selected=null;render();return;}
    if(a==='choose-recipient'){target=Number(b.dataset.owner);render();return;}
    if(a==='pile'){if(motion.busy())return;if(['hidden','open'].includes(b.dataset.pile)&&state.phase===b.dataset.pile&&(!online||state.active===mySeat))target=null;pileView=b.dataset.pile;inspected=null;selected=null;destination=null;geometry=false;render();return;}
    if(a==='close-pile'){pileView=null;render();return;}
    if(a==='organize-claim'){const owner=state.claimReview?.owner;if(owner==null||!canEdit(owner))return;const type=availableClaims(state,owner)[0]?.type??TYPES.find(t=>state.players[owner].zones[t].length)??TYPES[0];inspected={owner,type,locked:false};selected=null;destination=null;geometry=false;render();return;}
    if(a==='claim'||a==='defer'){
      const owner=state.claimReview?.owner;if(owner==null||(online&&owner!==mySeat)||submitting)return;
      previousAnchors=motion.capture(state);const payload=a==='claim'?{type:b.dataset.type,uids:JSON.parse(b.dataset.uids)}:{};
      inspected=null;selected=null;destination=null;geometry=false;pileView=null;
      if(online){submitting=true;try{await send('arena-'+a,payload);}finally{submitting=false;}return;}
      if(a==='claim')confirmClaim(state,owner,payload.type,payload.uids);else deferClaim(state,owner);render();return;
    }
    if(a==='organize-pending'){const owner=state.pending?.target;if(owner==null||!canEdit(owner))return;const type=TYPES.find(t=>state.players[owner].zones[t].length)||TYPES[0];pileView=null;inspected={owner,type,locked:false};selected=null;destination=null;geometry=false;render();return;}
    if(a==='give-pile'){
      if(submitting||target===null||!['hidden','open'].includes(state.phase)||pileView!==state.phase||(online&&state.active!==mySeat))return;
      previousAnchors=motion.capture(state);pileView=null;
      if(online){submitting=true;try{if(!await send('arena-give',{target,lockedType:b.dataset.type??null}))render();}finally{submitting=false;}return;}
      give(state,target,Math.random,b.dataset.type??null);render();return;
    }
    if(a==='toggle-dock'){dockExpanded=!dockExpanded;render();return;}
    if(a==='dock-prev'||a==='dock-next'){const n=state.players.length;dockOwner=((dockOwner??(online?mySeat:state.active))+(a==='dock-prev'?-1:1)+n)%n;dockExpanded=true;render();return;}
    if(a==='zoom-card'){zoomUid=b.dataset.uid;render();return;}
    if(a==='zoom-selected'){if(selected){inspected.type=selected.type;zoomUid=selected.uid;render();}return;}
    if(a==='zoom-back'){zoomUid=null;render();return;}
    zoomUid=null;
    if(a==='inspect-player'){inspected={owner:Number(b.dataset.owner)};selected=null;render();return;}
    if(a==='inspect'){inspected={owner:Number(b.dataset.owner),type:b.dataset.type,locked:b.dataset.locked==='true'};selected=null;destination=null;geometry=false;render();return;}
    if(a==='close'){inspected=null;selected=null;destination=null;geometry=false;render();return;}
    if(a==='target'){if(!['hidden','open'].includes(state.phase)||(online&&state.active!==mySeat))return;target=Number(b.dataset.owner);pileView=state.phase;inspected=null;selected=null;destination=null;geometry=false;render();return;}
    if(a==='geometry'){inspected.type=destination??inspected.type;geometry=true;render();return;}
    if(a==='dock-type'){destination=b.dataset.type;if(!selected)inspected.type=destination;render();return;}
    if(a==='slot'){
      previousAnchors=motion.capture(state);
      const owner=inspected.owner,type=destination??inspected.type,index=Number(b.dataset.index),c=state.players[owner].zones[type][index];
      if(!canEdit(owner))return;
      if(!selected){if(c)selected={owner,type,uid:c.uid};render();return;}
      if(isLimited(state)&&(type===state.pending?.lockedType||type===selected.type||c||index!==state.players[owner].zones[type].length))return;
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
    if(['place','return','reveal'].includes(a)){previousAnchors=motion.capture(state);if(a==='place'||a==='return')pileView=null;}
    if(online&&['place','return','reveal'].includes(a)){
      const payload=a==='place'?{type:b.dataset.type}:{};
      if(submitting)return;submitting=true;try{await send('arena-'+a,payload);}finally{submitting=false;}return;
    }
    if(a==='start'){motion.reset();drawPreviewTurn=0;reviewedSeq=0;firstPromptTurn=0;pendingPromptUid=null;const names=[...root.querySelectorAll('#mt-names input')].map((el,i)=>el.value.trim()||'Jogador '+(i+1));localNames=names;state=startOfficialMatch(catalog,Number(root.querySelector('#mt-count').value),Math.random,{manualClaims:true});state.players.forEach((p,i)=>p.name=names[i]);target=null;}
    else if(a==='begin'){dockOwner=null;begin(state);}
    else if(a==='place')place(state,b.dataset.type);
    else if(a==='return')returnPending(state);
    else if(a==='reveal'){reveal(state);target=state.active;inspected=null;destination=null;geometry=false;}
    
    else if(a!=='cancel')return;
    selected=null;render();
  }catch(err){if(state){state.message=err.message;render();}else root.textContent=err.message;}
};
root.addEventListener('click',handleClick);
if(online)render();else loadOfficialStock(fetch).then(c=>{if(!disposed){catalog=c;setup();}}).catch(e=>{root.textContent=e.message;});
const restart=()=>{if(catalog&&(!state||confirm('Reiniciar partida?')))setup();};
const restartButton=document.querySelector('#restart');if(!online)restartButton?.addEventListener('click',restart);
return {update,dispose(){disposed=true;motion.dispose();clearTimeout(victoryTimer);root.removeEventListener('click',handleClick);restartButton?.removeEventListener('click',restart);}};
}
