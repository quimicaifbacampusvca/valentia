import {loadPlayingDeck,filterCatalog} from './catalog-library.js';
import {TYPES,LABELS,destinations,senderDestinations,canDeferClaim} from './domain/mesa-teste.js';
import {suggestModels} from './domain/formation-matcher.js';
import {newTraining,selectable,chooseCard,trainingScore,goalReached,act,claims,editable} from './domain/laboratorio.js';
const root=document.querySelector('#lab'),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=(c,back=false)=>c?'<img src="'+esc(back?c.backUrl:c.frontUrl)+'" alt="'+esc(back?'Verso da carta':c.nome)+'">':'<span class="lab-empty">—</span>';
const btn=(label,attrs='',disabled=false)=>'<button type="button" '+attrs+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
let catalog,training,query='',family='',chosen=null,feedback='',libraryOpen=false,showHints=false,pane='bench';
const modes={free:'Livre',random:'Sorteio',challenge:'Desafios'};
const glyphs={bench:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 12h18M9 4v16M15 4v16"/>',library:'<rect x="7" y="3" width="13" height="18" rx="2"/><path d="M4 6H3v15a2 2 0 0 0 2 2h11"/><path d="M11 8h5m-5 4h5"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3h.01"/>',reset:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>'};
const icon=k=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[k]+'</svg>';
const dock=()=>'<nav class="lab-dock" aria-label="Áreas do laboratório">'+[['bench','Bancada'],['library','Baralho'],['help','Orientação']].map(([k,label])=>'<button type="button" data-pane="'+k+'" aria-controls="lab-'+k+'" aria-pressed="'+(pane===k)+'" aria-label="'+label+'" title="'+label+'">'+icon(k)+(k==='help'?'':'<span>'+label+'</span>')+'</button>').join('')+'</nav>';
const soloMessage=(message,phase)=>message==='Escolha o destinatário da carta fechada.'?'Receba a carta fechada.':message==='Monte sem cartas; distribua a carta aberta.'?'Receba a carta aberta.':message.startsWith('Destinatário:')?'Escolha a categoria.':message==='Confirme uma formação ou mantenha as cartas em construção.'?'Confirme ou mantenha a formação.':message==='Formação disponível para sua validação.'?'Formação disponível.':message==='Carta incorporada.'?'Carta incorporada.':message;

function reset(mode,goal=training?.goal??'C-H2O'){training=newTraining(catalog,mode,goal);query='';family='';chosen=null;feedback='';libraryOpen=false;showHints=false;pane='bench';render();}
function renderLibrary(){
 const holder=root.querySelector('#lab-stock');if(!holder)return;
 const cards=filterCatalog(selectable(training),{query,family}).sort((a,b)=>a.numero_atomico-b.numero_atomico||a.id.localeCompare(b.id)||a.uid.localeCompare(b.uid));
 holder.innerHTML='<p class="lab-stock-count">'+cards.length+' cartas disponíveis</p><div class="lab-cards">'+cards.map(c=>'<button type="button" data-pick="'+esc(c.uid)+'" aria-label="Selecionar '+esc(c.nome+' '+c.id)+'" title="'+esc(c.nome+' · '+c.id)+'">'+img(c)+'</button>').join('')+'</div>';
}
function render(){
 const t=training,s=t.state,p=s.players[0],phase=s.phase,possible=editable(t),choices=phase==='claim'?claims(t):[];
 if(chosen&&!p.zones[chosen.type].some(c=>c.uid===chosen.uid))chosen=null;
 const cardMarkup=(c,k,i,locked=false)=>locked?'<span class="lab-card locked">'+img(c)+'</span>':'<button type="button" class="lab-card" data-select="'+esc(c.uid)+'" data-type="'+k+'" aria-label="Selecionar '+esc(c.nome)+' na posição '+(i+1)+'" aria-pressed="'+(chosen?.uid===c.uid)+'" '+(!possible?'disabled':'')+'>'+img(c)+'</button>';
 let actions='';
 if(phase==='hidden'||phase==='open')actions=btn(phase==='hidden'?'Receber fechada':'Receber aberta','data-act="draw" class="primary"');
 if(phase==='open'&&s.directedOpen&&s.open)actions='<strong>Escolha a categoria da aberta</strong><div class="lab-actions">'+senderDestinations(p,s.open).map(k=>btn(LABELS[k],'data-open-type="'+k+'"')).join('')+'</div>';
 if(phase==='recipient')actions='<div class="lab-pending">'+img(s.pending.card)+'<div><strong>'+esc(s.pending.card.nome)+'</strong><div class="lab-actions">'+destinations(s).map(k=>btn(LABELS[k],'data-place="'+k+'"')).join('')+(destinations(s).length?'':btn('Devolver ao monte','data-act="return"'))+'</div></div></div>';
 if(phase==='claim')actions='<strong>Validar formação</strong><div class="lab-actions">'+choices.map((c,i)=>btn(c.formed.label+' · '+LABELS[c.type],'data-claim="'+i+'"')).join('')+btn('Manter','data-act="defer"',!canDeferClaim(s,0))+'</div>';
 if(phase==='reveal')actions=btn('Próximo turno','data-act="next" class="primary"');
 if(phase==='finished')actions='<strong>Treinamento encerrado · '+trainingScore(t)+'/3 pontos</strong>';
 const target=t.goals.find(g=>g.id===t.goal);
 const goalOptions=TYPES.map(k=>'<optgroup label="'+LABELS[k]+'">'+t.goals.filter(g=>g.type===k).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).map(g=>'<option value="'+esc(g.id)+'" '+(g.id===t.goal?'selected ':'')+(!g.deckSize?'disabled ':'')+'data-deck="'+(g.deckSize??'unavailable')+'">'+esc(g.label+' · '+g.name+(!g.deckSize?' · sem encaixe':''))+'</option>').join('')+'</optgroup>').join('');
 const goals=t.mode==='challenge'?'<div class="lab-goalbar"><label for="lab-goal">Objetivo</label><select id="lab-goal" aria-label="Formação do desafio">'+goalOptions+'</select><span class="lab-deck-size" title="'+'Baralho oficial de 92 cartas'+'">'+'92'+'</span></div><p class="lab-goal" '+(!goalReached(t)?'hidden':'')+'>Objetivo alcançado!</p>':'';
 const available=selectable(t),canPick=available.length>0;root.dataset.pane=pane;
 root.innerHTML='<div class="lab-top"><div class="lab-modes" role="group" aria-label="Modalidade">'+Object.entries(modes).map(([k,v])=>btn(v,'data-mode="'+k+'" aria-pressed="'+(t.mode===k)+'"')).join('')+'</div>'+'<button type="button" data-reset aria-label="Reiniciar" title="Reiniciar">'+icon('reset')+'</button>'+'<strong data-score="'+trainingScore(t)+'">'+trainingScore(t)+'/3 pontos</strong></div>'+goals+
 '<div class="lab-work"><aside id="lab-library" class="lab-library"><div class="lab-library-heading"><h2>Baralho</h2>'+'<button type="button" data-library aria-label="'+(libraryOpen?'Ver pilhas':'Escolher cartas')+'" title="'+(libraryOpen?'Ver pilhas':'Escolher cartas')+'" aria-expanded="'+libraryOpen+'" '+(!canPick?'disabled':'')+'>'+icon('library')+'<span>'+(libraryOpen?'Pilhas':'Cartas')+'</span></button>'+'</div>'+
 (t.mode==='random'?'<p class="lab-context-note">Use as pistas do verso.</p>':canPick?'<div class="lab-picker" '+(!libraryOpen?'hidden':'')+'><label>Buscar <input id="lab-query" type="search" value="'+esc(query)+'" placeholder="Nome ou símbolo"></label><label>Família <select id="lab-family"><option value="">Todas</option>'+['1A','2A','3A','4A','5A','6A','7A'].map(k=>'<option '+(family===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label><div id="lab-stock"></div></div>':'')+
 '<div class="lab-piles">'+[['Fechada',s.deck.at(-1),true,s.deck.length],['Aberta',s.open,false,s.open?1:0],['Descarte',s.discard.at(-1),true,s.discard.length]].map(([label,c,back,n])=>'<div>'+img(c,back)+'<small>'+label+' · '+n+'</small></div>').join('')+'</div><p class="lab-turn">Turno '+s.turn+'</p></aside>'+
 '<div class="lab-bench"><div id="lab-bench" class="lab-board-content"><h2>Bancada</h2><div class="lab-zones">'+TYPES.map(k=>'<section class="lab-zone" data-zone="'+k+'"><div class="lab-zone-head"><h3>'+LABELS[k]+'</h3><small>'+p.zones[k].length+'/5'+(p.wins[k]?' · 1 ponto':'')+'</small></div><div class="lab-slots">'+Array.from({length:5},(_,i)=>p.zones[k][i]?cardMarkup(p.zones[k][i],k,i):'<span class="lab-slot">+</span>').join('')+'</div>'+(p.wins[k]?'<div class="lab-win"><strong>'+esc(p.wins[k].label)+' · fixada</strong><div>'+p.wins[k].cards.map((c,i)=>cardMarkup(c,k,i,true)).join('')+'</div></div>':'')+'</section>').join('')+'</div>'+
 (chosen&&possible?'<section class="lab-move"><strong>Realocar uma carta</strong><div class="lab-actions">'+TYPES.filter(k=>k!==chosen.type&&k!==s.pending?.lockedType&&p.zones[chosen.type].find(c=>c.uid===chosen.uid)?.abordagens.includes(k)&&p.zones[k].length<5).map(k=>btn(LABELS[k],'data-move="'+k+'"')).join('')+'</div><small>Uma transferência antes de incorporar a aberta; sem troca de posições.</small></section>':'')+
 '</div><div class="lab-actionbar"><section class="lab-action" data-phase="'+phase+'">'+actions+'</section><p role="status" class="lab-feedback">'+esc(feedback||(!['Receba a carta fechada.','Receba a carta aberta.','Escolha a categoria.','Confirme ou mantenha a formação.'].includes(soloMessage(s.message,phase))?soloMessage(s.message,phase):''))+'</p></div></div>'+
 '<aside id="lab-help" class="lab-help"><h2>Orientação</h2><details class="lab-rules"><summary>Regras do treino</summary><p>Treino com as 92 cartas oficiais. Um ponto por categoria. Duplicidade descarta as duas formações da mesma categoria; cinco cartas sem formação válida causam saturação, preservando a conquista anterior. Excesso eletrônico isolado não causa descarte. Conquistas ficam bloqueadas. A aberta tem categoria reservada; uma transferência é permitida antes de incorporá-la. O segundo esgotamento encerra o treino.</p></details>'+btn(showHints?'Ocultar pistas':'Pedir pista','data-hints')+(showHints?'<div class="lab-hints">'+TYPES.map(k=>'<p><strong>'+LABELS[k]+':</strong> '+(k==='metalica'?'Complete cinco cartas metálicas compatíveis.':p.zones[k].length?esc(suggestModels(k,p.zones[k],2).map(m=>m.label+(m.missing.length?' · faltam '+m.missing.join(', '):' · confira a ordem')).join('; ')||'Nenhuma sugestão do catálogo para estas variantes.'):'Adicione cartas compatíveis.')+'</p>').join('')+'</div>':'')+
 '<details><summary>Histórico</summary><ol>'+t.history.slice().reverse().map(h=>'<li>'+esc(soloMessage(h.message,''))+' · '+h.score+'/3</li>').join('')+'</ol></details><a href="formacoes.html">Atlas de Formações</a></aside></div>'+dock();
 renderLibrary();root.dataset.ready='true';root.setAttribute('aria-busy','false');
}
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled||!training)return;const d=b.dataset;
 try{
  if(d.mode){if(d.mode!==training.mode)reset(d.mode);return;}
  if('reset'in d){reset(training.mode);return;}
  if(d.pane){pane=d.pane;if(pane==='library')libraryOpen=selectable(training).length>0;render();return;}
  if('library'in d){libraryOpen=!libraryOpen;render();return;}
  if('hints'in d){showHints=!showHints;render();return;}
  if(d.pick){chooseCard(training,d.pick);libraryOpen=false;feedback='Carta selecionada.';pane='bench';render();return;}
  if(d.select){chosen=chosen?.uid===d.select?null:{uid:d.select,type:d.type};render();return;}
  feedback='';
  if(d.openType)act(training,'draw',{type:d.openType});
  else if(d.act)act(training,d.act);
  else if(d.place)act(training,'place',{type:d.place});
  else if(d.claim!==undefined){const c=claims(training)[Number(d.claim)];act(training,'claim',{type:c.type,uids:c.uids});}
  else if(d.move||d.position!==undefined||d.swap){act(training,'move',{from:chosen.type,uid:chosen.uid,to:d.move||d.to||chosen.type,position:d.position===undefined?null:Number(d.position),swapUid:d.swap??null});chosen=null;}
  libraryOpen=false;pane='bench';render();
 }catch(err){feedback=err.message;render();}
});
root.addEventListener('input',e=>{if(e.target.id==='lab-query'){query=e.target.value;renderLibrary();}});
root.addEventListener('change',e=>{if(e.target.id==='lab-family'){family=e.target.value;renderLibrary();}if(e.target.id==='lab-goal')reset('challenge',e.target.value);});
loadPlayingDeck(fetch).then(c=>{catalog=c;reset('free');}).catch(e=>{root.textContent=e.message;root.setAttribute('aria-busy','false');});
