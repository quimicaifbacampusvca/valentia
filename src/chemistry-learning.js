import {loadCatalog} from './catalog-library.js';
import {buildAtlas} from './domain/atlas.js';
import {TOPICS,PROPERTIES,catalogElements,IONIC_STEPS,COVALENT} from './domain/chemistry-learning.js';
const el=id=>document.getElementById(id);
const diagram=(body,label)=>'<svg class="chemistry-diagram" viewBox="0 0 360 220" role="img" aria-label="'+label+'">'+body+'</svg>';
const dot=(x,y,kind='electron')=>'<circle class="'+kind+'" cx="'+x+'" cy="'+y+'" r="4.5"/>';
const txt=(x,y,s,size=18)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'">'+s+'</text>';
const line=(x,y,X,Y,cls='chem-line')=>'<line class="'+cls+'" x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'"/>';
const atom=(x,y,s,cls='atom')=>'<circle class="'+cls+'" cx="'+x+'" cy="'+y+'" r="25"/>'+txt(x,y+6,s,20);
const dots=(points,kind)=>points.map(p=>dot(...p,kind)).join('');
function explain(title,description){el('lesson-explanation').replaceChildren();const h=document.createElement('strong'),p=document.createElement('p');h.textContent=title;p.textContent=description;el('lesson-explanation').append(h,p);}
function controls(options,value,callback){
 const wrap=el('lesson-controls');wrap.replaceChildren();
 for(const [key,label] of options){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.option=key;b.setAttribute('aria-pressed',String(key===value));b.onclick=()=>callback(key);wrap.append(b);}
}
function photo(card){const img=document.createElement('img');img.src=card.frontUrl;img.alt=card.nome;return img;}
async function init(){
 const catalog=await loadCatalog(fetch),elements=catalogElements(catalog),rows=buildAtlas(catalog);
 let topic=0,property='en',oct='2',step=0,bond='1',metal='pure',selected='Na';
 const visual=el('lesson-visual'),list=el('lesson-list'),select=el('lesson-select');
 TOPICS.forEach((name,i)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.topic=i;b.onclick=()=>go(i);list.append(b);const o=document.createElement('option');o.value=i;o.textContent=name;select.append(o);});
 function go(i){topic=i;render();el('lesson-title').focus({preventScroll:true});}
 function render(){
  el('lesson-title').textContent=TOPICS[topic];select.value=topic;el('lesson-page').textContent=(topic+1)+' / '+TOPICS.length;el('lesson-prev').disabled=topic===0;el('lesson-next').disabled=topic===5;
  [...list.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===topic)));
  visual.replaceChildren();visual.dataset.topic=topic;el('lesson-controls').replaceChildren();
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
    const points=[[180,39],[95,165],[265,165]];
    const svg=points.map(([x,y])=>line(180,110,x,y)+atom(x,y,'F','atom-secondary')).join('')+atom(180,110,'B')+txt(180,211,'BF₃ · 6 elétrons ao redor de B',15);
    visual.innerHTML=diagram(svg,'Estrutura de Lewis simplificada de BF3');explain('Octeto incompleto','No BF₃ e BCl₃, o boro é representado com seis elétrons ao redor; no BeCl₂ molecular, o berílio tem quatro. O octeto não é universal.');
   }else{
    const n=Number(oct),symbol=n===2?'He':'Ne';let svg=atom(180,99,symbol);
    if(n===8)svg+='<circle class="chem-orbit" cx="180" cy="99" r="38"/>'+dots([[142,99],[218,99]]);
    svg+='<circle class="chem-orbit" cx="180" cy="99" r="76"/>'+dots(Array.from({length:n},(_,i)=>[180+76*Math.cos(i*2*Math.PI/n),99+76*Math.sin(i*2*Math.PI/n)]))+txt(180,207,n+' elétrons na camada externa',15);
    visual.innerHTML=diagram(svg,'Modelo esquemático de camadas eletrônicas');explain(n===2?'Dueto':'Octeto',n===2?'A primeira camada comporta dois elétrons. O hidrogênio pode completar o dueto compartilhando um par.':'Muitos elementos representativos podem ser descritos com oito elétrons ao redor em estruturas de Lewis. É um modelo, não a causa universal da ligação.');
   }
  }else if(topic===2){
   controls([['0','Átomos'],['1','Transferência'],['2','Íons']],String(step),k=>{step=Number(k);render();});
   const cl=[[259,73],[271,73],[290,99],[290,111],[259,137],[271,137],[235,99]];
   let svg=atom(85,105,step===2?'Na⁺':'Na')+atom(265,105,step===2?'Cl⁻':'Cl','atom-secondary')+dots(cl,'electron-secondary');
   svg+=step===0?dot(115,105):step===1?'<path class="chem-transfer" d="M115 105 Q180 10 235 111"/><path class="chem-transfer" d="M224 104 L235 111 L233 98"/>'+dot(175,58):dot(235,111)+line(120,105,230,105,'chem-attraction');
   visual.innerHTML=diagram(svg+txt(180,205,IONIC_STEPS[step][0],15),'Modelo de formação de íons de sódio e cloreto');explain(...IONIC_STEPS[step]);
  }else if(topic===3){
   controls([['1','Simples'],['2','Dupla'],['3','Tripla']],bond,k=>{bond=k;render();});
   const d=COVALENT[bond],n=d.pairs;
   let svg='<circle class="chem-cloud" cx="130" cy="100" r="65"/><circle class="chem-cloud second" cx="230" cy="100" r="65"/>'+txt(113,107,d.symbol,28)+txt(247,107,d.symbol,28);
   for(let i=0;i<n;i++){const y=100+(i-(n-1)/2)*23;svg+=dot(173,y)+dot(187,y,'electron-secondary');}
   for(let i=0;i<d.lone;i++)for(const x of [80,280])svg+=dots([[x-6,82+i*34],[x+6,82+i*34]]);
   visual.innerHTML=diagram(svg+txt(180,205,d.formula+' · '+(2*n)+' elétrons compartilhados',17),'Representação de pares ligantes e não ligantes');explain(n+' '+(n===1?'par compartilhado':'pares compartilhados'),'A densidade eletrônica compartilhada entre os núcleos contribui para a estabilidade. As ligações podem ser simples, duplas ou triplas; o desenho não representa orbitais reais.');
  }else if(topic===4){
   controls([['pure','Metal puro'],['mixed','Liga metálica']],metal,k=>{metal=k;render();});
   let svg='<rect class="chem-metal-field" x="12" y="10" width="336" height="175" rx="14"/>';
   for(let i=0;i<15;i++){const x=42+i%5*69,y=38+Math.floor(i/5)*59;svg+=atom(x,y,metal==='mixed'&&i%3===0?'Pb':'Sn',metal==='mixed'&&i%3===0?'atom-secondary':'atom');}
   for(let i=0;i<24;i++)svg+=dot(16+i%8*46,15+Math.floor(i/8)*79);
   visual.innerHTML=diagram(svg+txt(180,210,'Elétrons deslocalizados · esquema',15),'Rede metálica de estanho ou liga estanho-chumbo');explain(metal==='pure'?'Rede de estanho':'Liga estanho-chumbo','Elétrons deslocalizados contribuem para a coesão e condutividade. A ligação não direcional ajuda a explicar maleabilidade e ductilidade. O arranjo é ilustrativo, não uma estrutura cristalina ou composição real.');
  }else{
   const row=rows.find(r=>r.model.id==='C-H2O');const result=row.at(0);
   const cards=document.createElement('div');cards.className='chemistry-example-cards';for(const c of result.cards)cards.append(photo(c));visual.append(cards);
   const link=document.createElement('a');link.href='formacoes.html';link.className='chemistry-atlas-link';link.textContent='Consultar Atlas de Formações';visual.append(link);explain('H₂O — da teoria ao jogo','Identifique os elétrons disponíveis, selecione cartas compatíveis e complete uma formação válida. O Atlas mostra bancada, formação do ponto e cartas e elétrons. A pontuação é um modelo didático.');
  }
 }
 select.onchange=()=>go(Number(select.value));el('lesson-prev').onclick=()=>go(Math.max(0,topic-1));el('lesson-next').onclick=()=>go(Math.min(5,topic+1));render();list.dataset.ready='true';
}
init().catch(error=>{el('lesson-error').hidden=false;console.error(error);});
