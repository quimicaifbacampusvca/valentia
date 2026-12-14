import {loadOfficialStock} from './catalog-library.js';
import {buildRules} from './domain/regras.js';
const root=document.querySelector('#rules');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={trophy:'<path d="M8 3h8v7a4 4 0 0 1-8 0zM8 5H3v2a5 5 0 0 0 5 5m8-7h5v2a5 5 0 0 1-5 5M12 14v6m-5 1h10"/>',cards:'<rect x="7" y="3" width="13" height="18" rx="2"/><path d="M4 6H3v15a2 2 0 0 0 2 2h11"/>',users:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-4a6 6 0 0 1 12 0v4m2-15a3 3 0 0 1 0 6m3 9v-4a5 5 0 0 0-3-4"/>',turn:'<path d="M3 11a9 9 0 1 1 3 7M3 4v7h7"/>',link:'<path d="m10 13 4-4m-7 7-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m4 1 2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 0)"/>',move:'<path d="M3 7h17m-5-5 5 5-5 5M21 17H4m5-5-5 5 5 5"/>',burst:'<path d="m12 2 2 6 6-3-3 6 5 2-6 2 3 6-6-3-2 4-2-6-6 3 3-6-4-2 6-2-3-6 6 3z"/>',finish:'<path d="M4 22V3m0 1c6-5 10 5 16 0v11c-6 5-10-5-16 0"/>',prev:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',play:'<path d="m8 4 13 8-13 8z"/>',pause:'<path d="M9 5v14m6-14v14"/>',reset:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>'};
const icon=k=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>';
let modules,topic=0,example=0,step=0,timer=null;
function seats(f,module){
 const s=f.state;if(!s||!['preparacao','turno'].includes(module))return '';
 const pending=s.pending?.target;
 return '<div class="rules-seats" aria-label="Jogadores da mesa">'+s.players.map((p,i)=>'<div class="rules-seat'+(i===s.active?' active-seat':'')+(i===pending?' recipient-seat':'')+'" aria-label="Jogador '+(i+1)+(i===s.active?', vez atual':'')+(i===pending?', destinatário':'')+'"><span class="rules-avatar">'+(i+1)+'</span><small>'+ (i===pending?'Recebe':i===s.active?'Vez':'J'+(i+1))+'</small></div>').join('')+'</div>';
}

const btn=(label,key,attrs='',disabled=false)=>'<button type="button" '+attrs+' aria-label="'+esc(label)+'" title="'+esc(label)+'" '+(disabled?'disabled':'')+'>'+icon(key)+'</button>';
function stop(){if(timer){clearInterval(timer);timer=null;}}
function fitScene(){
 const scene=root.querySelector('.rules-scene'),inner=scene?.querySelector('.rules-scene-inner');
 if(!inner||!scene.clientWidth||!scene.clientHeight)return;
 const w=scene.clientWidth,h=scene.clientHeight,layout=inner.dataset.layout;
 let limit=Math.min(300,Math.floor(w*.95));
 // Use a fixed three-category layout across all frames of the demonstration.
 // Narrow scenes reserve 3+2 metallic cards, 2 ionic and 3 covalent.
 // Wider scenes reserve a single row per category.
 if(layout==='categories'){
  const compact=w<500&&window.innerHeight>500;
  inner.dataset.categoryMode=compact?'stacked':'wide';
  const cols=compact?3:5,rows=compact?4:3;
  const labelWidth=compact?76:Math.max(76,Math.ceil(w*.16));
  inner.style.setProperty('--category-label',labelWidth+'px');
  limit=Math.min(limit,Math.floor((w-labelWidth-30-(cols-1)*4)/(cols*16/9)),Math.floor((h-45-(rows-3)*4)/rows));
 }
 if(layout==='bench'){
  // Five empty portrait construction slots and one horizontal victory slot.
  // The unit is the height of a portrait slot in this schematic.
  const labelWidth=w<500?76:Math.max(76,Math.ceil(w*.16));
  inner.style.setProperty('--category-label',labelWidth+'px');
  limit=Math.min(limit,Math.floor((w-labelWidth-32)/(5*9/16+16/9*.65)),Math.floor((h-30)/3));
 }
 if(layout==='piles')limit=Math.min(limit,Math.floor((w-42)/3),Math.floor((h-22)*9/16));
 let lo=20,hi=Math.max(lo,limit),best=lo;
 function fits(n){
  inner.style.setProperty('--rule-unit',n+'px');
  const r=scene.getBoundingClientRect(),b=inner.getBoundingClientRect();
  const contains=(outer,q)=>q.left>=outer.left-1&&q.right<=outer.right+1&&q.top>=outer.top-1&&q.bottom<=outer.bottom+1;
  return b.height<=h+1&&inner.scrollWidth<=w+1&&[...inner.querySelectorAll('.rules-group,.rules-card,.rules-empty')].every(el=>{const q=el.getBoundingClientRect(),group=el.closest('.rules-group');return contains(r,q)&&(el===group||contains(group.getBoundingClientRect(),q));});
 }
 while(lo<=hi){const n=(lo+hi)>>1;if(fits(n)){best=n;lo=n+1;}else hi=n-1;}
 inner.style.setProperty('--rule-unit',best+'px');
 scene.dataset.unit=String(best);
}
let sceneObserver=null;
function observeScene(){
 sceneObserver?.disconnect();
 const scene=root.querySelector('.rules-scene');
 if(!scene)return;
 fitScene();
 document.fonts?.ready.then(()=>{if(scene.isConnected)fitScene();});
 sceneObserver=new ResizeObserver(()=>fitScene());sceneObserver.observe(scene);
}

function render(){
 const m=modules[topic],d=m.demos[example],f=d.frames[step];
 const layout=m.id==='preparacao'&&step===1?'bench':f.groups.every(g=>g.kind==='pile')?'piles':f.groups.length===3&&f.groups.every(g=>g.kind==='conquest')?'categories':'mixed';
 root.innerHTML='<div class="rules-work"><nav class="rules-list" aria-label="Conteúdos">'+modules.map((x,i)=>'<button data-topic="'+i+'" aria-pressed="'+(i===topic)+'">'+icon(x.icon)+'<span>'+esc(x.name)+'</span></button>').join('')+'</nav><article class="rules-detail" data-module="'+m.id+'">'+
 '<nav class="rules-nav" aria-label="Módulos">'+btn('Módulo anterior','prev','data-module-prev',topic===0)+'<div><h2>'+esc(m.name)+'</h2><small>'+(topic+1)+'/8</small></div>'+btn('Próximo módulo','next','data-module-next',topic===modules.length-1)+'</nav>'+
 '<div class="rules-examples" role="group" aria-label="Demonstrações">'+(m.demos.length>1?m.demos.map((x,i)=>'<button type="button" data-example="'+i+'" aria-label="'+esc(x.label)+'" title="'+esc(x.label)+'" aria-pressed="'+(i===example)+'">'+esc(m.id==='preparacao'?String(i+2):x.label)+'</button>').join(''):'')+'</div>'+
 '<section class="rules-stage" aria-label="Demonstração visual"><h3>'+esc(f.title)+'</h3>'+seats(f,m.id)+'<div class="rules-scene" data-demo="'+d.id+'" data-step="'+step+'"><div class="rules-scene-inner" data-layout="'+layout+'">'+f.groups.map(g=>'<figure class="rules-group" data-kind="'+(layout==='bench'?'bench':g.kind)+'" style="--n:'+Math.max(1,g.cards.length)+'"><div class="rules-cards" style="--n:'+Math.max(1,g.cards.length)+'">'+(layout==='bench'?'<div class="rules-bank-slots" role="group" aria-label="Cinco posições de construção">'+Array.from({length:5},(_,i)=>'<span class="rules-empty rules-bank-slot" aria-label="Posição de construção '+(i+1)+'"></span>').join('')+'</div><span class="rules-empty rules-bank-win" aria-label="Espaço de conquista">—</span>':g.cards.length?g.cards.map(c=>'<span class="rules-card" data-card="'+esc(c.uid??c.id)+'"><img src="'+esc(g.back?c.backUrl:c.frontUrl)+'" alt="'+esc(g.back?'Verso da carta':c.nome)+'"></span>').join(''):'<span class="rules-empty" aria-label="Vazio">—</span>')+'</div><figcaption>'+esc(g.label)+'</figcaption></figure>').join('')+'</div></div><div class="rules-stats">'+f.stats.map(x=>'<span><small>'+esc(x.label)+'</small><strong>'+esc(x.value)+'</strong></span>').join('')+'</div></section>'+
 '<div class="rules-explanation" aria-live="polite">'+esc(f.text)+'</div><nav class="rules-player" aria-label="Passos da demonstração">'+btn('Passo anterior','prev','data-step-prev',step===0)+btn(timer?'Pausar':'Reproduzir',timer?'pause':'play','data-play',d.frames.length===1)+btn('Próximo passo','next','data-step-next',step===d.frames.length-1)+btn('Reiniciar demonstração','reset','data-replay',step===0&&!timer)+'<span aria-live="polite">'+(step+1)+'/'+d.frames.length+'</span></nav></article></div><a class="rules-practice" href="laboratorio.html">Praticar no Laboratório</a>';
 observeScene();root.dataset.ready='true';root.setAttribute('aria-busy','false');
}
function changeTopic(i){stop();topic=i;example=0;step=0;render();}
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!modules)return;const d=b.dataset;
 if(d.topic!==undefined){changeTopic(Number(d.topic));return;}
 if('modulePrev'in d||'moduleNext'in d){changeTopic(topic+('modulePrev'in d?-1:1));return;}
 if(d.example!==undefined){stop();example=Number(d.example);step=0;render();return;}
 if('play'in d){if(timer){stop();render();return;}const frames=modules[topic].demos[example].frames;if(step===frames.length-1)step=0;timer=setInterval(()=>{if(step<frames.length-1)step++;if(step===frames.length-1)stop();render();},2600);render();return;}
 stop();if('replay'in d)step=0;else if('stepPrev'in d)step--;else if('stepNext'in d)step++;render();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer){stop();render();}});
loadOfficialStock(fetch).then(c=>{modules=buildRules(c);render();}).catch(e=>{root.textContent='Não foi possível carregar o manual: '+e.message;root.setAttribute('aria-busy','false');root.setAttribute('role','alert');});
