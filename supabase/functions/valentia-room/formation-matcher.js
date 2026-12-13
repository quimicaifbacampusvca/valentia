import {MODELS} from './formation-models.js';
export {MODELS};
const sides=['direita','base','esquerda','topo'],dx=[1,0,-1,0],dy=[0,1,0,-1];
const signature=syms=>syms.slice().sort().join('|');
const index=new Map();
for(const m of MODELS){const key=m.type+':'+signature(m.nodes.map(n=>n.symbol));if(!index.has(key))index.set(key,[]);index.get(key).push(m);}
function ports(c){
 if(!Array.isArray(c.posicoes_eletrons))return null;
 const p=sides.map(s=>c.posicoes_eletrons.filter(v=>v===s).length);
 // 7A: os pares livres não são portas covalentes extras.
 if(c.familia==='7A')return [p[0],0,0,0];
 return p;
}
export function compatibleNode(model,i,card){
 const n=model.nodes[i];if(!n.ids.includes(card.id)||!card.abordagens.includes(model.type))return false;
 const p=ports(card);if(!p)return false;
 const orders=model.edges.filter(e=>e[0]===i||e[1]===i).map(e=>e[2]).sort((a,b)=>b-a);
 // Uma conexão por lado; quantidade de pontos não prova a química.
 // O modelo autorizado já estabelece a ordem e, nas iônicas, a transferência.
 function fit(k,used){if(k===orders.length)return true;return p.some((v,j)=>v===orders[k]&&!(used&(1<<j))&&fit(k+1,used|(1<<j)));}
 return fit(0,0);
}
function embed(model,cards){
 const count=cards.length,layout=Array(count).fill(null),used=new Set(),links=model.edges;
 const p=cards.map(ports);
 function edgeOK(i,j,order){const a=layout[i],b=layout[j];const d=dx.findIndex((x,k)=>b.x-a.x===x&&b.y-a.y===dy[k]);return d>=0&&p[i][(d-a.rot+4)%4]===order&&p[j][(d+2-b.rot+4)%4]===order;}
 function step(done){
  if(done===count)return layout.map(v=>({x:v.x,y:v.y,angle:v.rot*90}));
  let i=layout.findIndex((v,k)=>!v&&links.some(e=>(e[0]===k&&layout[e[1]])||(e[1]===k&&layout[e[0]])));
  if(i<0)i=layout.findIndex(v=>!v);
  const neighbors=links.flatMap(([a,b,o])=>a===i&&layout[b]?[[b,o]]:b===i&&layout[a]?[[a,o]]:[]);
  const candidates=neighbors.length?dx.map((x,d)=>[layout[neighbors[0][0]].x+x,layout[neighbors[0][0]].y+dy[d]]):[[0,0]];
  for(const [x,y] of candidates){const key=x+','+y;if(used.has(key))continue;
   for(let rot=0;rot<4;rot++){layout[i]={x,y,rot};if(neighbors.every(([j,o])=>edgeOK(i,j,o))){used.add(key);const answer=step(done+1);if(answer)return answer;used.delete(key);}layout[i]=null;}
  }return null;
 }return step(0);
}
export function solveModel(model,cards){
 if(cards.length!==model.nodes.length||new Set(cards.map(c=>c.uid)).size!==cards.length)return null;
 const order=model.nodes.map((_,i)=>i).sort((a,b)=>cards.filter(c=>compatibleNode(model,a,c)).length-cards.filter(c=>compatibleNode(model,b,c)).length),chosen=Array(cards.length),used=new Set();
 function assign(k){
  if(k===order.length){const layout=embed(model,chosen);return layout?{label:model.label,cards:[...chosen],modelId:model.id,layout,edges:model.edges,charges:model.type==='ionica'?model.nodes.map(n=>n.charge):[]}:null;}
  const i=order[k];for(const c of cards){if(used.has(c.uid)||!compatibleNode(model,i,c))continue;used.add(c.uid);chosen[i]=c;const result=assign(k+1);if(result)return result;used.delete(c.uid);}return null;
 }return assign(0);
}
// Cache apenas solução abstrata por IDs, nunca objetos/UIDs de partidas anteriores.
const cache=new Map();
export function matchModels(type,cards){
 if(cards.length<2||cards.length>5||new Set(cards.map(c=>c.uid)).size!==cards.length||cards.some(c=>!c.abordagens.includes(type)||!ports(c)))return null;
 const candidates=index.get(type+':'+signature(cards.map(c=>c.simbolo)));if(!candidates)return null;
 const ordered=[...cards].sort((a,b)=>a.id.localeCompare(b.id));
 const key=type+':'+ordered.map(c=>c.id).join('|');
 if(cache.has(key)){const hit=cache.get(key);return hit?{...hit,indices:undefined,cards:hit.indices.map(i=>ordered[i])}:null;}
 for(const m of candidates){const result=solveModel(m,ordered);if(result){const {cards:assigned,...meta}=result;const hit={...meta,indices:assigned.map(c=>ordered.indexOf(c))};if(cache.size<100000)cache.set(key,hit);return result;}}
 if(cache.size<100000)cache.set(key,null);return null;
}

/* Estouro só quando demonstrado no modelo didático autorizado.
 * Uma lista incompleta de fórmulas ou encaixe inexistente, isoladamente,
 * não autoriza descarte antecipado. Toda continuação por composição é
 * preservada, inclusive aquelas cujo encaixe ainda não foi homologado. */
const counts=xs=>{const out={};for(const x of xs)out[x]=(out[x]??0)+1;return out;};
const compositions=MODELS.map(m=>({m,counts:counts(m.nodes.map(n=>n.symbol))}));
const continuationCache=new Map();
function hasContinuation(type,cards){
 const key=type+':'+signature(cards.map(c=>c.simbolo));
 if(continuationCache.has(key))return continuationCache.get(key);
 const need=counts(cards.map(c=>c.simbolo));
 const possible=compositions.some(({m,counts:have})=>m.type===type&&m.nodes.length>=cards.length&&Object.entries(need).every(([symbol,n])=>(have[symbol]??0)>=n));
 if(continuationCache.size<100000)continuationCache.set(key,possible);return possible;
}
const maxCovalent=new Map();
for(const m of MODELS.filter(m=>m.type==='covalente'))for(let i=0;i<m.nodes.length;i++){
 const symbol=m.nodes[i].symbol,degree=m.edges.filter(e=>e[0]===i||e[1]===i).reduce((n,e)=>n+e[2],0);
 maxCovalent.set(symbol,Math.max(maxCovalent.get(symbol)??0,degree));
}
export function electronicExcess(type,cards){
 if(!['ionica','covalente'].includes(type)||cards.length<3||cards.length>5||cards.some(c=>!c.simbolo||!c.abordagens?.includes(type))||hasContinuation(type,cards))return null;
 const symbols=new Set(cards.map(c=>c.simbolo));
 // Para uma estrutura conectada de n átomos são necessárias ao menos n−1
 // conexões. O limite conservador usa todas as exceções autorizadas.
 if(type==='covalente'){
  if(cards.some(c=>!maxCovalent.has(c.simbolo)))return null;
  const capacity=cards.reduce((n,c)=>n+maxCovalent.get(c.simbolo),0);
  if(capacity>=2*(cards.length-1))return null;
 }else if(symbols.size!==2)return null;
 // Exigir uma subformação efetivamente montável. Não confundir combinação
 // incompatível, deficiência de elétrons ou ausência de dados com excesso.
 for(let mask=1;mask<(1<<cards.length)-1;mask++){
  const subset=cards.filter((_,i)=>mask&(1<<i));if(subset.length<2)continue;
  if(type==='ionica'&&new Set(subset.map(c=>c.simbolo)).size!==2)continue;
  const found=matchModels(type,subset);if(!found)continue;
  if(type==='covalente')return {modelId:found.modelId,label:found.label,reason:'capacidade-de-conectividade'};
  const model=MODELS.find(m=>m.id===found.modelId);
  const charges=new Map();
  for(const node of model.nodes){if(!charges.has(node.symbol))charges.set(node.symbol,new Set());charges.get(node.symbol).add(node.charge);}
  if([...charges.values()].some(v=>v.size!==1)||cards.some(c=>!charges.has(c.simbolo)))continue;
  const q=cards.reduce((n,c)=>n+[...charges.get(c.simbolo)][0],0);
  if(q!==0)return {modelId:found.modelId,label:found.label,reason:'proporcao-ionica-excedida',charge:q};
 }
 return null;
}
