// Coordenadas da vista superior: convenção de encaixe das artes, não geometria molecular.
import { match } from '../domain/mesa-teste.js';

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

export function groupLayout(type, cards) {
  const formed = match(type, cards);
  const positions = formed && templates[formed.label];
  if (positions) return {label:formed.label, formed:true, edges:links[formed.label], items:formed.cards.map((card,i)=>({card,x:positions[i][0],y:positions[i][1],angle:positions[i][2]}))};
  // Sem receita completa não se desenham ligações presumidas.
  return {label:'Em construção',formed:false,edges:[],items:cards.map((card,i)=>({card,x:i%3-1,y:Math.floor(i/3),angle:0}))};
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
