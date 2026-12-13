// Medição da geometria projetada real. Quatro pontos de tamanho zero,
// fora do fluxo, preservam rotação e perspectiva CSS de todos os ancestrais.
export function projectedQuads(elements){
 const entries=elements.map(el=>{
  const old=el.style.position;
  if(getComputedStyle(el).position==='static')el.style.position='relative';
  const probes=[[0,0],[100,0],[100,100],[0,100]].map(([x,y])=>{
   const p=document.createElement('span');p.setAttribute('aria-hidden','true');
   Object.assign(p.style,{position:'absolute',left:x+'%',top:y+'%',width:'0',height:'0',padding:'0',margin:'0',border:'0',pointerEvents:'none'});
   el.append(p);return p;
  });return {el,old,probes};
 });
 const result=entries.map(({probes})=>probes.map(p=>{const r=p.getBoundingClientRect();return {x:r.left,y:r.top};}));
 for(const {el,old,probes} of entries){for(const p of probes)p.remove();el.style.position=old;}
 return result;
}
// Eixos de separação de dois quadriláteros convexos. Valor positivo:
// há uma faixa livre; valor negativo: sobreposição. Não confundir
// cruzamento de caixas AABB com colisão entre imagens inclinadas.
export function polygonGap(a,b){
 let gap=-Infinity;
 for(const polygon of [a,b])for(let i=0;i<polygon.length;i++){
  const p=polygon[i],q=polygon[(i+1)%polygon.length],dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
  if(len<.001)continue;
  const project=pts=>pts.map(v=>(-dy*v.x+dx*v.y)/len);
  const u=project(a),v=project(b);
  gap=Math.max(gap,Math.min(...u)-Math.max(...v),Math.min(...v)-Math.max(...u));
 }
 return gap;
}
export function fitArenaSpacing(table){
 if(!table||!table.clientWidth)return;
 const seats=[...table.querySelectorAll('.mt-seat')];
 // Recomeçar na escala original a cada ocupação/resolução; sem encolhimento
 // cumulativo após turnos. Os três slots centrais são obstáculos permanentes.
 for(const s of seats)s.style.setProperty('--seat-fit','1');
 if(seats.length<3)return;
 const scales=new Map(seats.map(s=>[s,1]));
 const piles=[...table.querySelectorAll('.mt-center .mt-pile-button')];
 const fans=[...table.querySelectorAll('.mt-seat .mt-fan')];
 const owners=fans.map(f=>f.closest('.mt-seat'));
 const targetGap=4;
 for(let pass=0;pass<10;pass++){
  const polys=projectedQuads([...piles,...fans]),obstacles=polys.slice(0,piles.length),groups=polys.slice(piles.length),shrink=new Set();
  for(let i=0;i<groups.length;i++){
   if(obstacles.some(p=>polygonGap(p,groups[i])<targetGap))shrink.add(owners[i]);
   for(let j=i+1;j<groups.length;j++)if(owners[i]!==owners[j]&&polygonGap(groups[i],groups[j])<targetGap){
    // Preservar tamanho do jogador local quando houver alternativa.
    const left=owners[i],right=owners[j];
    if(left.classList.contains('mt-bottom')!==right.classList.contains('mt-bottom')){
     const other=left.classList.contains('mt-bottom')?right:left;
     if(scales.get(other)>.70)shrink.add(other);else{shrink.add(left);shrink.add(right);}
    }else{shrink.add(left);shrink.add(right);}
   }
  }
  if(!shrink.size)break;
  let changed=false;
  for(const s of shrink){const scale=Math.max(.55,scales.get(s)*.91);if(scale<scales.get(s)-.001){scales.set(s,scale);s.style.setProperty('--seat-fit',String(scale));changed=true;}}
  if(!changed)break;
 }
 table.dataset.fitMinimum=String(Math.min(...scales.values()));
}
