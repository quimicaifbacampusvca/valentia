import {loadPlayingDeck} from './catalog-library.js';
import {buildAtlas,labels,normalizeQuery,cardAvailability} from './domain/atlas.js';
const el=id=>document.getElementById(id);
const svg=(name,attrs={})=>{const e=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
function zoom(card){el('atlas-zoom-title').textContent=card.nome;el('atlas-zoom-image').src=card.frontUrl;el('atlas-zoom-image').alt=card.nome;el('atlas-library-link').href='baralho.html?carta='+encodeURIComponent(card.id);el('atlas-zoom').showModal();}
function draw(result,type,view){
 const metallic=type==='metalica',bench=view==='bench',layout=bench?result.cards.map((_,i)=>({x:i,y:0,angle:0})):metallic?result.cards.map((_,i)=>({x:i<3?i:(i-3)+.5,y:i<3?0:1,angle:0})):result.layout;
 const pitch=bench?106:180,w=92,h=164,points=layout.map(p=>({x:p.x*(metallic&&!bench?112:pitch),y:p.y*(metallic&&!bench?180:pitch),angle:p.angle}));
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y),minX=Math.min(...xs)-98,minY=Math.min(...ys)-98,width=Math.max(...xs)-minX+98,height=Math.max(...ys)-minY+98;
 const stage=svg('svg',{viewBox:[minX,minY,width,height].join(' '),class:'atlas-geometry',role:'group','aria-label':bench?'Sequência de cartas na bancada':'Encaixe visual da formação do ponto','data-view':view});
 if(metallic&&!bench){
  stage.append(svg('rect',{x:minX+5,y:minY+5,width:width-10,height:height-10,rx:18,class:'atlas-metal-field'}));
  // Pontos ilustrativos: elétrons deslocalizados, sem contagem ou ligações localizadas.
  for(let y=minY+18;y<minY+height-10;y+=22)for(let x=minX+18;x<minX+width-10;x+=24){if(points.some(p=>Math.abs(x-p.x)<w/2+3&&Math.abs(y-p.y)<h/2+3))continue;const dot=svg('circle',{cx:x,cy:y,r:2.5,class:'atlas-delocalized'});stage.append(dot);}
 }
 if(!metallic&&!bench)for(const [i,j,order] of result.edges){
  const a=points[i],b=points[j],dx=Math.sign(b.x-a.x),dy=Math.sign(b.y-a.y);
  const extent=(p)=>dx?(p.angle%180===0?w/2:h/2):(p.angle%180===0?h/2:w/2);
  for(let k=0;k<order;k++){const off=(k-(order-1)/2)*5;stage.append(svg('line',{x1:a.x+dx*extent(a)-dy*off,y1:a.y+dy*extent(a)+dx*off,x2:b.x-dx*extent(b)-dy*off,y2:b.y-dy*extent(b)+dx*off,class:'atlas-bond'}));}
 }
 result.cards.forEach((c,i)=>{
  const p=points[i],g=svg('g',{transform:'translate('+p.x+' '+p.y+') rotate('+p.angle+')',tabindex:0,role:'button','aria-label':'Ampliar '+c.nome,'data-card-id':c.id,'data-angle':p.angle,class:'atlas-card'});
  const im=svg('image',{href:c.frontUrl,x:-w/2,y:-h/2,width:w,height:h});g.append(im);
  const title=svg('title');title.textContent=c.nome;g.append(title);
  g.addEventListener('click',()=>zoom(c));g.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();zoom(c);}});stage.append(g);
 });
 el('atlas-stage').replaceChildren(stage);
}
function drawAvailability(result,row,catalog){
 const grid=document.createElement('div');grid.className='atlas-stock-grid';
 grid.setAttribute('aria-label','Cartas e elétrons do encaixe selecionado');
 const header=document.createElement('p');header.className='atlas-stock-caption';header.textContent='Distribuições do encaixe selecionado · estoque oficial de '+catalog.length+' cartas, não da mão atual.';
 for(const group of cardAvailability(result,catalog,row.model.type)){
  const tile=document.createElement('article');tile.className='atlas-stock-tile';tile.dataset.symbol=group.card.simbolo;tile.dataset.required=group.required;tile.dataset.available=group.available;
  const button=document.createElement('button');button.type='button';button.className='atlas-stock-card';button.setAttribute('aria-label','Ampliar '+group.card.nome);
  const image=document.createElement('img');image.src=group.card.frontUrl;image.alt=group.card.nome;button.append(image);button.onclick=()=>zoom(group.card);
  const name=document.createElement('strong');name.textContent=group.card.nome;
  const count=document.createElement('span');count.className='atlas-stock-count';count.textContent=group.required+(row.conceptual?' exibida(s)':' necessária(s)')+' / '+group.available+' no baralho';
  const electronic=document.createElement('small');electronic.className='atlas-stock-electrons';electronic.textContent=Object.entries(group.electrons).filter(([,n])=>n).map(([side,n])=>n+' e⁻ '+side).join(' · ');
  tile.append(button,name,count,electronic);grid.append(tile);
 }
 el('atlas-stage').replaceChildren(header,grid);
}
async function init(){
 const catalog=await loadPlayingDeck(fetch),rows=buildAtlas(catalog);
 let filtered=[],index=0,variant=0,view='bench';
 const type=el('formation-type'),search=el('formation-search'),list=el('formation-results');
 function detail(){
  const row=filtered[index];el('atlas-detail').hidden=!row;el('atlas-empty').hidden=!!row;
  if(!row){el('atlas-stage').replaceChildren();return;}
  const r=row.at(variant);if(!r)throw Error('Variante indisponível');
  el('atlas-formula').textContent=row.model.label;el('atlas-kind').textContent=labels[row.model.type];el('atlas-name').textContent=row.name;
  el('formation-page').textContent=(index+1)+' / '+filtered.length;
  el('formation-prev').disabled=index===0;el('formation-next').disabled=index===filtered.length-1;
  el('variant-page').textContent='Encaixe '+(variant+1).toLocaleString('pt-BR')+' / '+row.count.toLocaleString('pt-BR');
  el('variant-prev').disabled=variant===0;el('variant-next').disabled=variant===row.count-1;el('variant-page').parentElement.hidden=row.count<=1;
  const metal=row.model.type==='metalica';const note=el('atlas-metal-note');note.hidden=!metal;note.textContent=metal?(row.conceptual?'Modelo conceitual: '+r.cards.length+' carta(s) disponível(is); não completa a conquista de cinco cartas.':'Liga real de referência · cinco cartas distintas · proporção ilustrativa, não composição industrial.')+(view==='point'?' Mar de elétrons ilustrativo.':''):'';
  el('atlas-view-point').textContent=row.conceptual?'Rede conceitual':'Formação do ponto';
  el('atlas-explanation').textContent=row.model.type==='metalica'?(row.conceptual?'Metal puro: exemplo conceitual de deslocalização eletrônica. Não é uma conquista possível com o estoque atual.':'Liga metálica de referência com cinco cartas distintas elegíveis no motor. O arranjo não representa composição percentual, fase ou estrutura cristalina real.'):row.model.type==='ionica'?'Modelo didático de transferência eletrônica e atração entre íons de cargas opostas.':'Modelo didático de compartilhamento de pares eletrônicos, com ordens de ligação validadas pelo motor.';
  if(row.model.evidence)el('atlas-explanation').textContent+=' '+row.model.evidence.qualification;
  el('atlas-cards').textContent=r.cards.map(c=>c.nome).join(' · ');
  el('atlas-view-bench').setAttribute('aria-pressed',String(view==='bench'));el('atlas-view-point').setAttribute('aria-pressed',String(view==='point'));el('atlas-view-stock').setAttribute('aria-pressed',String(view==='stock'));el('atlas-stage').dataset.view=view;if(view==='stock')drawAvailability(r,row,catalog);else draw(r,row.model.type,view);[...list.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  const active=list.children[index];if(active&&list.clientHeight&&active.offsetTop-list.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=active.offsetTop-list.offsetTop;
 }
 function filter(){
  const q=normalizeQuery(search.value);
  filtered=rows.filter(r=>(!type.value||r.model.type===type.value)&&(!q||normalizeQuery(r.name).includes(q)||normalizeQuery(r.model.label).includes(q)||r.symbols.some(s=>normalizeQuery(s)===q||catalog.some(c=>c.simbolo===s&&normalizeQuery(c.nome)===q))));
  index=variant=0;list.replaceChildren();
  for(const [i,row] of filtered.entries()){
   const b=document.createElement('button'),f=document.createElement('strong'),n=document.createElement('small');b.type='button';b.className='atlas-entry';b.dataset.modelId=row.model.id;f.textContent=row.model.label;n.textContent=row.name;b.append(f,n);b.onclick=()=>{index=i;variant=0;detail();};list.append(b);
  }
  const conceptual=filtered.filter(r=>r.conceptual).length,chemical=filtered.filter(r=>r.model.type!=='metalica').length,metallic=filtered.filter(r=>r.model.type==='metalica'&&!r.conceptual).length;el('formation-status').textContent=chemical+' montagens iônicas e covalentes'+(metallic?' · '+metallic+' modelos metálicos montáveis':'')+(conceptual?' · '+conceptual+' modelos conceituais':'');detail();
 }
 for(const item of [type,search])item.addEventListener('input',filter);
 el('formation-prev').onclick=()=>{if(index>0){index--;variant=0;detail();}};
 el('formation-next').onclick=()=>{if(index+1<filtered.length){index++;variant=0;detail();}};
 el('variant-prev').onclick=()=>{if(variant>0){variant--;detail();}};
 el('variant-next').onclick=()=>{if(variant+1<filtered[index].count){variant++;detail();}};
 el('atlas-view-bench').onclick=()=>{view='bench';detail();};
 el('atlas-view-point').onclick=()=>{view='point';detail();};
 el('atlas-view-stock').onclick=()=>{view='stock';detail();};
 el('atlas-zoom-close').onclick=()=>el('atlas-zoom').close();
 filter();list.dataset.ready='true';
}
init().catch(e=>{el('formation-status').textContent='Não foi possível carregar as formações.';console.error(e);});
