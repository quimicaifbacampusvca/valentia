// Coordenadas da vista superior: convenção de encaixe das artes, não geometria molecular.
import { match, RECIPES } from '../domain/mesa-teste.js';

const templates = {
  'NaCl': [[-1,0,0],[0,0,180]],
  'MgO': [[-1,0,0],[0,0,180]],
  'K₂O': [[-1,0,0],[0,0,0],[1,0,180]],
  'H₂': [[-1,0,0],[0,0,180]],
  'O₂': [[-1,0,0],[0,0,180]],
  'N₂': [[-1,0,0],[0,0,180]],
  'H₂O': [[-1,0,0],[0,0,0],[1,0,180]],
  'CH₄': [[0,0,0],[1,0,180],[-1,0,0],[0,-1,90],[0,1,270]],
  'H₂O₂': [[-1,0,0],[0,0,0],[1,0,0],[2,0,180]],
  'Rede metálica': [[-1,0,0],[0,0,0],[1,0,0],[-1,1,0],[0,1,0]],
};

// Ligações ilustrativas apenas para receitas completas. A rede metálica tem
// uma malha difusa, não ligações localizadas; as iônicas indicam vizinhança.
const links = {
  'NaCl': [[0,1,1]], 'MgO': [[0,1,1]], 'K₂O': [[0,1,1],[1,2,1]],
  'H₂': [[0,1,1]], 'O₂': [[0,1,2]], 'N₂': [[0,1,3]],
  'H₂O': [[0,1,1],[1,2,1]], 'CH₄': [[0,1,1],[0,2,1],[0,3,1],[0,4,1]],
  'H₂O₂': [[0,1,1],[1,2,1],[2,3,1]],
  'Rede metálica': [[0,1,1],[1,2,1],[0,3,1],[1,4,1],[3,4,1],[1,3,1],[2,4,1]],
};
export const seatAngles={bottom:0,left:90,right:-90,top:180,'top-left':180,'top-right':180};

// Atribuição injetiva das cartas reais às posições da receita candidata.
function partialAssignment(cards,slots){
  function visit(i,used){
    if(i===cards.length)return [];
    for(let j=0;j<slots.length;j++){
      if(used.has(j)||!slots[j].includes(cards[i].id))continue;
      const tail=visit(i+1,new Set([...used,j]));
      if(tail)return [j,...tail];
    }
    return null;
  }
  return visit(0,new Set());
}

export function groupLayout(type,cards,snapshot=null){
  const formed=snapshot??match(type,cards);
  const make=(label,ordered,complete,slotIndices)=>{
    const positions=templates[label];
    const items=ordered.map((card,i)=>{
      const [x,y,angle]=positions[slotIndices[i]];
      return {card,x,y,angle};
    });
    const edges=links[label].flatMap(([a,b,n])=>{
      const i=slotIndices.indexOf(a),j=slotIndices.indexOf(b);
      return i>=0&&j>=0?[[i,j,n]]:[];
    });
    return {label:complete?label:'Possibilidade: '+label,formed:complete,suggested:!complete,items,edges};
  };
  if(formed?.layout)return {label:formed.label,formed:true,suggested:false,items:formed.cards.map((card,i)=>({card,...formed.layout[i]})),edges:formed.edges};
  if(formed)return make(formed.label,formed.cards,true,formed.cards.map((_,i)=>i));
  if(type==='metalica'&&cards.length&&cards.every(c=>c.abordagens.includes(type)))return make('Rede metálica',cards,false,cards.map((_,i)=>i));
  if(cards.length&&cards.every(c=>c.abordagens.includes(type))){
    const candidates=RECIPES.filter(([kind,,slots])=>kind===type&&slots.length>cards.length)
      .map(([,label,slots])=>({label,slots,indices:partialAssignment(cards,slots)}))
      .filter(c=>c.indices===null||c.indices.every((index,i)=>i===0||index>c.indices[i-1]))
      .filter(c=>c.indices!==null).sort((a,b)=>a.slots.length-b.slots.length);
    const best=candidates[0];
    if(best)return make(best.label,cards,false,best.indices);
  }
  return {label:'Em construção',formed:false,suggested:false,edges:[],items:cards.map((card,i)=>({card,x:i,y:0,angle:0}))};
}

// Unidade de comprimento = largura da carta original. O ângulo muda a
// caixa ocupada, não a proporção da arte. Eixos compactados sem colisões.
export function groupScene(data){
  const gap=.30,pad=.24,ratio=16/9;
  const items=data.items.map(item=>{
    const turned=Math.abs(item.angle%180)===90;
    return {...item,w:turned?ratio:1,h:turned?1:ratio};
  });
  function axis(key,size){
    const values=[...new Set(items.map(item=>item[key]))].sort((a,b)=>a-b);
    let cursor=pad;const centers=new Map();
    for(const value of values){
      const width=Math.max(...items.filter(i=>i[key]===value).map(i=>i[size]));
      centers.set(value,cursor+width/2);cursor+=width+gap;
    }
    return {centers,extent:Math.max(1,cursor-gap+pad)};
  }
  const x=axis('x','w'),y=axis('y','h');
  return {width:x.extent,height:y.extent,items:items.map(i=>({...i,cx:x.centers.get(i.x),cy:y.centers.get(i.y)})),edges:data.edges};
}

export function seatPositions(count) {
  const places = {
    2:['bottom','top'],
    3:['bottom','left','right'],
    4:['bottom','left','top','right'],
    5:['bottom','left','top-left','top-right','right'],
    6:['bottom','left','top-left','top','top-right','right'],
  };
  if (!places[count]) throw new Error('Quantidade de jogadores inválida.');
  return places[count];
}

// Rotação somente visual: IDs/índices de dono nunca mudam no servidor.
export function viewerSeats(count,viewer=0){
 const positions=seatPositions(count);
 if(!Number.isInteger(viewer)||viewer<0||viewer>=count)throw Error('Assento inválido.');
 return positions.map((position,offset)=>({position,owner:(viewer+offset)%count}));
}

/* Coordenadas normalizadas por quantidade de assentos. A posição do dono
 * é relativa ao observador, nunca ao turno online. Ângulos no plano da mesa. */
const ovalLayouts={
  2:{bottom:[50,82,0],top:[50,18,180]},
  3:{bottom:[50,82,0],left:[25,26,135],right:[75,26,-135]},
  4:{bottom:[50,82,0],left:[15,50,90],top:[50,18,180],right:[85,50,-90]},
  5:{bottom:[50,82,0],left:[15,61,65],'top-left':[25,23,140],'top-right':[75,23,-140],right:[85,61,-65]},
  6:{bottom:[50,82,0],left:[14,61,65],'top-left':[25,25,140],top:[50,13,180],'top-right':[75,25,-140],right:[86,61,-65]},
};
const portraitLayouts={
  2:{bottom:[50,85,0],top:[50,15,180]},
  3:{bottom:[50,85,0],left:[24,27,140],right:[76,27,-140]},
  4:{bottom:[50,85,0],left:[19,50,90],top:[50,15,180],right:[81,50,-90]},
  5:{bottom:[50,85,0],left:[22,65,55],'top-left':[23,26,140],'top-right':[77,26,-140],right:[78,65,-55]},
  6:{bottom:[50,85,0],left:[22,65,55],'top-left':[23,32,140],top:[50,12,180],'top-right':[77,32,-140],right:[78,65,-55]},
};
export function ovalSeat(count,position,portrait=false){
 const p=(portrait?portraitLayouts:ovalLayouts)[count]?.[position];
 if(!p)throw Error('Posição oval inválida.');
 return {x:p[0],y:p[1],angle:p[2]};
}
