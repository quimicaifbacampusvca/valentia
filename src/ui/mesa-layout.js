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

export function groupLayout(type, cards) {
  const formed = match(type, cards);
  const positions = formed && templates[formed.label];
  if (positions) return {label:formed.label, formed:true, items:formed.cards.map((card,i)=>({card,x:positions[i][0],y:positions[i][1],angle:positions[i][2]}))};
  // Sem receita completa não se desenham ligações presumidas.
  return {label:'Em construção',formed:false,items:cards.map((card,i)=>({card,x:i%3-1,y:Math.floor(i/3),angle:0}))};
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
