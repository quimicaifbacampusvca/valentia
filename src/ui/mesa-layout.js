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
export const seatAngles={'bottom-left':0,'bottom-right':0,right:-90,'top-right':180,'top-left':180,left:90};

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

// Seis posições físicas permanentes, em sequência 1–6 ao redor da mesa.
// Índice do dono (owner) continua sendo o índice original do servidor.
export const FIXED_SEATS=Object.freeze([
 {slot:1,position:'bottom-left',x:25,y:83,angle:0},
 {slot:2,position:'bottom-right',x:75,y:83,angle:0},
 {slot:3,position:'right',x:83,y:50,angle:-90},
 {slot:4,position:'top-right',x:75,y:17,angle:180},
 {slot:5,position:'top-left',x:25,y:17,angle:180},
 {slot:6,position:'left',x:17,y:50,angle:90},
].map(Object.freeze));
const occupancy={2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,4,5],6:[1,2,3,4,5,6]};
export function seatPositions(count){
 const slots=occupancy[count];if(!slots)throw Error('Quantidade de jogadores inválida.');
 return slots.map(slot=>FIXED_SEATS[slot-1].position);
}
export function viewerSeats(count,viewer=0){
 if(!Number.isInteger(viewer)||viewer<0||viewer>=count)throw Error('Assento inválido.');
 // A vista é global. O argumento viewer fica por compatibilidade; não gira assentos.
 return seatPositions(count).map((position,owner)=>({position,owner,slot:FIXED_SEATS.find(s=>s.position===position).slot}));
}
export function fixedSeat(position){
 const seat=FIXED_SEATS.find(s=>s.position===position);if(!seat)throw Error('Posição fixa inválida.');return seat;
}

// Vista responsiva de celular vertical. A ponta inferior pertence ao
// observador (online) ou ao participante com o dispositivo (local).
// Percorrer o anel dos assentos físicos conserva a ordem, inclusive vazios.
export const PORTRAIT_SEATS=Object.freeze([
 {position:'bottom',x:50,y:88,angle:0},
 {position:'right-lower',x:83,y:64,angle:-90},
 {position:'right-upper',x:83,y:36,angle:-90},
 {position:'top',x:50,y:12,angle:180},
 {position:'left-upper',x:17,y:36,angle:90},
 {position:'left-lower',x:17,y:64,angle:90},
].map(Object.freeze));
export function portraitSeat(slot,anchorSlot){
 if(!Number.isInteger(slot)||slot<1||slot>6||!Number.isInteger(anchorSlot)||anchorSlot<1||anchorSlot>6)throw Error('Assento de celular inválido.');
 return PORTRAIT_SEATS[(slot-anchorSlot+6)%6];
}
