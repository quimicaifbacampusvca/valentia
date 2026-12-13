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
