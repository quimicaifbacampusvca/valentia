import {loadCatalog} from './catalog-library.js';
import {buildAtlas} from './domain/atlas.js';
import {TOPICS,PROPERTIES,catalogElements,IONIC_STEPS,COVALENT} from './domain/chemistry-learning.js';
import {bondLines,shellLewis,diatomicLewis,exceptionLewis,ionicLewis,metalLewis,gameLewis} from './domain/lewis-diagrams.js';
const el=id=>document.getElementById(id);
const txt=(x,y,s,size=18,cls='')=>'<text class="'+cls+'" x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-size="'+size+'">'+s+'</text>';
function diagram(model,label){
 const dot=(p,cls='electron')=>'<circle class="'+cls+'" cx="'+p.x+'" cy="'+p.y+'" r="3.8"/>';
 let body='<defs><marker id="lewis-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#9b6441"/></marker></defs>';
 if(model.field)body+='<rect class="chem-metal-field" x="114" y="18" width="252" height="214" rx="12"/>'+model.field.map(p=>dot(p,'electron metal-electron')).join('');
 for(const b of model.bonds){body+=bondLines(model.atoms[b.a],model.atoms[b.b],b.order).map(l=>'<line class="lewis-bond" x1="'+l.x1+'" y1="'+l.y1+'" x2="'+l.x2+'" y2="'+l.y2+'"/>').join('');}
 for(const a of model.atoms){
  if(a.charge)body+='<path class="lewis-bracket" d="M'+(a.x-44)+' '+(a.y-44)+' h-8 v88 h8 M'+(a.x+44)+' '+(a.y-44)+' h8 v88 h-8"/>'+txt(a.x+61,a.y-44,a.charge,19);
  body+=txt(a.x,a.y,a.symbol,27,'lewis-symbol')+a.dots.map(p=>dot(p,p.transferred?'electron transferred':'electron')).join('');
 }
 if(model.transfer){const {source:s,target:t}=model.transfer;body+='<path class="chem-transfer" data-source-x="'+s.x+'" data-source-y="'+s.y+'" data-target-x="'+t.x+'" data-target-y="'+t.y+'" d="M'+s.x+' '+s.y+' C'+(s.x+45)+' 58 '+(t.x-45)+' 58 '+t.x+' '+t.y+'" marker-end="url(#lewis-arrow)"/>';}
 return '<figure class="lewis-figure"><svg class="chemistry-diagram" viewBox="0 0 480 290" role="img" aria-label="'+label+'"><g class="lewis-drawing">'+body+'</g></svg><figcaption>'+model.caption+'</figcaption></figure>';
}
// Enquadrar o conteúdo real, sem deformar o desenho; legenda independente da escala.
function fitDiagram(){
 const svg=el('lesson-visual').querySelector('.chemistry-diagram');if(!svg)return;
 const b=svg.querySelector('.lewis-drawing').getBBox();
 // Margem proporcional ao conteúdo: símbolos isolados não herdam o quadro de moléculas grandes.
 const pad=Math.min(14,Math.max(5,Math.max(b.width,b.height)*.14));
 const w=b.width+2*pad,h=b.height+2*pad;
 svg.setAttribute('viewBox',[b.x+b.width/2-w/2,b.y+b.height/2-h/2,w,h].join(' '));
 const figure=svg.closest('.lewis-figure');
 figure.style.setProperty('--diagram-width',String(w));
 figure.style.setProperty('--diagram-height',String(h));
 svg.style.setProperty('--diagram-ratio',String(w/h));
}
function explain(title,description){el('lesson-explanation').replaceChildren();const h=document.createElement('strong'),p=document.createElement('p');h.textContent=title;p.textContent=description;el('lesson-explanation').append(h,p);}
function controls(options,value,callback){
 const wrap=el('lesson-controls');wrap.replaceChildren();
 for(const [key,label] of options){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.option=key;b.setAttribute('aria-pressed',String(key===value));b.onclick=()=>callback(key);wrap.append(b);}
}
function photo(card){const img=document.createElement('img');img.src=card.frontUrl;img.alt=card.nome;return img;}
async function init(){
 const catalog=await loadCatalog(fetch),elements=catalogElements(catalog),rows=buildAtlas(catalog);
 let topic=0,property='en',oct='2',step=0,bond='1',metal='pure',selected='Na',exception='BF3',exceptionView='chemical';
 const visual=el('lesson-visual'),list=el('lesson-list'),select=el('lesson-select');
 TOPICS.forEach((name,i)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.topic=i;b.onclick=()=>go(i);list.append(b);const o=document.createElement('option');o.value=i;o.textContent=name;select.append(o);});
 function go(i){topic=i;render();el('lesson-title').focus({preventScroll:true});}
 function render(){
  el('lesson-title').textContent=TOPICS[topic];select.value=topic;el('lesson-page').textContent=(topic+1)+' / '+TOPICS.length;el('lesson-prev').disabled=topic===0;el('lesson-next').disabled=topic===5;
  [...list.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===topic)));
  visual.replaceChildren();visual.dataset.topic=topic;el('lesson-controls').replaceChildren();const sub=el('lesson-subcontrols');sub.replaceChildren();sub.hidden=true;
  if(topic===0){
   controls(Object.entries(PROPERTIES).map(([k,p])=>[k,p.label]),property,k=>{property=k;render();});
   const layout=document.createElement('div');layout.className='periodic-layout';const table=document.createElement('div');table.className='chem-periodic';
   for(let i=1;i<=7;i++){const label=document.createElement('span');label.className='family-label';label.textContent=i+'A';label.style.gridColumn=i;label.style.gridRow=1;table.append(label);}
   for(const e of elements){const b=document.createElement('button');b.type='button';b.className='chem-element';b.style.gridColumn=e.family;b.style.gridRow=e.period+1;b.dataset.symbol=e.symbol;b.setAttribute('aria-label',e.card.nome);b.setAttribute('aria-pressed',String(selected===e.symbol));const s=document.createElement('strong');s.textContent=e.symbol;const n=document.createElement('small');n.textContent=property==='valence'?e.card.eletrons_valencia+' e⁻':e.card.numero_atomico;b.append(s,n);b.onclick=()=>{selected=e.symbol;render();};table.append(b);}
   const side=document.createElement('div');side.className='periodic-card';const e=elements.find(e=>e.symbol===selected)??elements[0];const name=document.createElement('strong');name.textContent=e.card.nome;const count=document.createElement('small');count.textContent=e.card.eletrons_valencia+' e⁻ de valência · '+e.count+' carta(s)';side.append(photo(e.card),name,count);layout.append(table,side);visual.append(layout);
   explain(PROPERTIES[property].label+' '+PROPERTIES[property].direction,PROPERTIES[property].description+' Tendência qualitativa, com exceções; a tabela mostra somente elementos do baralho.');
  }else if(topic===1){
   controls([['2','Dueto'],['8','Octeto'],['ex','Exceções']],oct,k=>{oct=k;render();});
   if(oct==='ex'){
    const bar=document.createElement('div');bar.className='chemistry-controls exception-controls';bar.setAttribute('role','group');bar.setAttribute('aria-label','Escolher composto');const modes=document.createElement('div');modes.className='chemistry-controls exception-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label','Representação');
    for(const [key,label] of [['BF3','BF₃'],['BCl3','BCl₃'],['BeCl2','BeCl₂']]){const b=document.createElement('button');b.type='button';b.dataset.exception=key;b.textContent=label;b.setAttribute('aria-pressed',String(exception===key));b.onclick=()=>{exception=key;render();};bar.append(b);}
    const row=rows.find(r=>r.model.id==='C-'+exception);
    if(row)for(const [key,label] of [['chemical','Lewis'],['game','Encaixe didático']]){const b=document.createElement('button');b.type='button';b.dataset.exceptionView=key;b.textContent=label;b.setAttribute('aria-pressed',String(exceptionView===key));b.onclick=()=>{exceptionView=key;render();};modes.append(b);}
    sub.hidden=false;sub.append(bar,modes);const model=exceptionView==='game'&&row?gameLewis(row.at(0)):exceptionLewis(exception);
    const wrapper=document.createElement('div');wrapper.className='lewis-wrap';wrapper.innerHTML=diagram(model,'Estrutura de Lewis '+exception);visual.append(wrapper);
    explain('Octeto incompleto',exception==='BeCl2'?'No BeCl₂ molecular, o berílio tem quatro elétrons ao redor.':'No BF₃ e BCl₃, o boro tem seis elétrons ao redor. '+(exceptionView==='game'&&row?'O encaixe usa as direções das cartas, não os ângulos moleculares.':'Na geometria trigonal plana, as ligações formam ângulos de aproximadamente 120°.'));
   }else{
    visual.innerHTML=diagram(shellLewis(Number(oct)),'Símbolo de Lewis '+(oct==='2'?'He':'Ne'));
    explain(oct==='2'?'Dueto':'Octeto',oct==='2'?'O hélio possui dois elétrons na primeira camada. O hidrogênio pode completar o dueto compartilhando um par.':'O neônio possui oito elétrons de valência. Muitos elementos representativos podem atingir um octeto; não é uma regra universal.');
   }
  }else if(topic===2){
   controls([['0','Átomos'],['1','Transferência'],['2','Íons']],String(step),k=>{step=Number(k);render();});
   visual.innerHTML=diagram(ionicLewis(step),'Lewis: transferência eletrônica entre sódio e cloro');explain(...IONIC_STEPS[step]);
  }else if(topic===3){
   controls([['1','Simples'],['2','Dupla'],['3','Tripla']],bond,k=>{bond=k;render();});
   const n=Number(bond);visual.innerHTML=diagram(diatomicLewis(n),'Lewis: '+COVALENT[bond].formula);
   explain(n+' '+(n===1?'par compartilhado':'pares compartilhados'),'Cada traço representa um par de elétrons compartilhado; os pontos representam pares não ligantes. A interação entre núcleos e densidade eletrônica contribui para a estabilidade.');
  }else if(topic===4){
   controls([['pure','Metal puro'],['mixed','Liga metálica']],metal,k=>{metal=k;render();});
   visual.innerHTML=diagram(metalLewis(metal==='mixed'),'Rede metálica: representação didática dos elétrons deslocalizados');
   explain(metal==='pure'?'Rede de estanho':'Liga estanho-chumbo','Não há estrutura de Lewis molecular para a ligação metálica. Os pontos ilustram elétrons de valência deslocalizados, sem contagem estequiométrica. A deslocalização contribui para a coesão e condutividade.');
  }else{
   const row=rows.find(r=>r.model.id==='C-H2O');const result=row.at(0);
   const cards=document.createElement('div');cards.className='chemistry-example-cards';for(const c of result.cards)cards.append(photo(c));visual.append(cards);
   const link=document.createElement('a');link.href='formacoes.html';link.className='chemistry-atlas-link';link.textContent='Consultar Atlas de Formações';visual.append(link);explain('H₂O — da teoria ao jogo','Identifique os elétrons disponíveis, selecione cartas compatíveis e complete uma formação válida. O Atlas mostra bancada, formação do ponto e cartas e elétrons. A pontuação é um modelo didático.');
  }
  fitDiagram();
 }
 select.onchange=()=>go(Number(select.value));el('lesson-prev').onclick=()=>go(Math.max(0,topic-1));el('lesson-next').onclick=()=>go(Math.min(5,topic+1));render();list.dataset.ready='true';
}
init().catch(error=>{el('lesson-error').hidden=false;console.error(error);});
