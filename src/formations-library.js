import {loadCatalog} from './catalog-library.js';
import {MODELS,compatibleNode,solveModel,modelSlotOrders} from './domain/formation-matcher.js';
import {match} from './domain/mesa-teste.js';
const el=id=>document.getElementById(id);
const labels={ionica:'Iônica',covalente:'Covalente',metalica:'Metálica'};
const norm=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[₀₁₂₃₄₅₆₇₈₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).toLowerCase().trim();
function witness(model,pool){
 const candidates=model.nodes.map((_,i)=>pool.filter(c=>compatibleNode(model,i,c)));
 const order=candidates.map((_,i)=>i).sort((a,b)=>candidates[a].length-candidates[b].length),used=new Set(),chosen=[];
 function search(k){
  if(k===order.length){
   const solved=solveModel(model,chosen);if(!solved)return null;
   for(const slot of modelSlotOrders(model)){
    const cards=slot.map(i=>solved.cards[i]);const result=match(model.type,cards);
    if(result?.modelId===model.id)return result;
   }return null;
  }
  for(const c of candidates[order[k]]){if(used.has(c.uid))continue;used.add(c.uid);chosen.push(c);const r=search(k+1);if(r)return r;chosen.pop();used.delete(c.uid);}return null;
 }return search(0);
}
const makePool=(catalog,n)=>catalog.filter(c=>c.abordagens.length).flatMap(c=>Array.from({length:n},(_,i)=>({...c,uid:c.id+'@'+(i+1)})));
function entry(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
async function init(){
 const catalog=await loadCatalog(fetch);
 // Mesma elegibilidade didática usada no ensaio de 98; não muda o motor.
 const normalized=catalog.map(c=>c.id==='087-01'&&!c.abordagens.length?{...c,abordagens:['ionica','metalica']}:c);
 const single=makePool(normalized,1),double=makePool(normalized,2);
 const rows=MODELS.map(m=>{const one=witness(m,single);const more=one?null:witness(m,double);return {model:m,one,more};});
 const metals=single.filter(c=>c.abordagens.includes('metalica')).slice(0,5);
 rows.push({model:{id:'metal-rule',label:'Rede metálica',type:'metalica',nodes:metals.map(c=>({symbol:c.simbolo}))},one:match('metalica',metals),more:null});
 let page=0;const size=12;
 function render(){
  const term=norm(el('formation-search').value),type=el('formation-type').value,available=el('formation-available').checked;
  const filtered=rows.filter(r=>(!type||r.model.type===type)&&(!available||r.one)&&(!term||norm(r.model.label).includes(term)||r.model.nodes.some(n=>norm(n.symbol)===term)));
  const pages=Math.max(1,Math.ceil(filtered.length/size));page=Math.min(page,pages-1);
  el('formation-status').textContent=filtered.length+' resultados · '+rows.filter(r=>r.one).length+' montáveis entre '+rows.length+' entradas (inclui regra metálica)';
  el('formation-results').replaceChildren();
  for(const r of filtered.slice(page*size,(page+1)*size)){
   const d=entry('details',null,'formation-entry'),head=entry('summary'),status=r.one?'Montável com variantes únicas':r.more?'Exemplo requer cópias adicionais':'Sem encaixe encontrado';
   d.dataset.modelId=r.model.id;
   head.append(entry('strong',r.model.label),entry('small',labels[r.model.type]+' · '+status));d.append(head);
   const body=entry('div',null,'formation-example'),example=r.one||r.more;
   if(example){body.append(entry('p','Exemplo de ordem das cartas no jogo:'));
    const images=entry('div',null,'formation-cards');
    for(const c of example.cards){const a=entry('a');a.href='baralho.html?carta='+encodeURIComponent(c.id);const img=entry('img');img.src=c.frontUrl;img.alt=c.nome+' — variante '+c.id;img.loading='lazy';a.append(img);images.append(a);}body.append(images);
    if(r.model.type==='metalica')body.append(entry('p','A regra didática exige cinco cartas elegíveis para a conquista metálica; não representa uma molécula.'));
   }else body.append(entry('p','Nenhum exemplo encontrado com uma ou duas instâncias por variante. Não significa que a substância seja quimicamente impossível.'));
   d.append(body);el('formation-results').append(d);
  }
  el('formation-page').textContent=(page+1)+' / '+pages;el('formation-prev').disabled=page===0;el('formation-next').disabled=page+1>=pages;
 }
 for(const id of ['formation-search','formation-type','formation-available'])el(id).addEventListener('input',()=>{page=0;render();});
 el('formation-prev').addEventListener('click',()=>{page--;render();});el('formation-next').addEventListener('click',()=>{page++;render();});
 render();el('formation-results').dataset.ready='true';
}
init().catch(e=>{el('formation-status').textContent='Não foi possível carregar as formações.';console.error(e);});
