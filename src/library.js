import {loadCatalog,filterCatalog} from './catalog-library.js';
const family=document.querySelector('#family'),search=document.querySelector('#search'),back=document.querySelector('#back-type'),cards=document.querySelector('#cards'),count=document.querySelector('#count'),dialog=document.querySelector('#inspect');
try{
 const all=await loadCatalog(fetch);
 function render(){
  const items=filterCatalog(all,{family:family.value,query:search.value,back:back.value});
  count.textContent=items.length+' de '+all.length+' cartas';cards.replaceChildren();
  for(const c of items){
   const b=document.createElement('button');b.className='library-item';b.type='button';
   const img=document.createElement('img');img.src=c.frontUrl;img.alt=c.nome+' — '+c.simbolo;img.loading='lazy';
   const label=document.createElement('small');label.textContent=c.nome+' · '+c.familia;
   b.append(img,label);b.onclick=()=>{document.querySelector('#detail-title').textContent=c.nome+' — '+c.simbolo;document.querySelector('#detail-front').src=c.frontUrl;document.querySelector('#detail-back').src=c.backUrl;dialog.showModal();};cards.append(b);
  }
 }
 family.addEventListener('change',render);back.addEventListener('change',render);search.addEventListener('input',render);render();
}catch(e){count.textContent=e.message;}
