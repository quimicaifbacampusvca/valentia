// Adaptador solo: todas as consequências de cartas vêm do motor de produção.
import {start,startOfficialMatch,senderDestinations,begin,give,place,reveal,move,returnPending,confirmClaim,deferClaim,availableClaims,canMove,TYPES,makeDeck} from './mesa-teste.js';
import {MODELS} from './formation-matcher.js';
import {buildAtlas,formationName,enumerateVariants} from './atlas.js';
const goalCache=new WeakMap();
export function trainingGoals(catalog){
 if(goalCache.has(catalog))return goalCache.get(catalog);
 const rows=buildAtlas(catalog),byId=new Map(rows.map(r=>[r.model.id,r]));
 const doubled=[92,156].includes(catalog.length)?null:makeDeck(catalog,2,()=>.999999,{deckSize:'double'});
 const goals=MODELS.map(m=>{
  const r=byId.get(m.id),example=r?.at(0)??(doubled?enumerateVariants(m,doubled)[0]:undefined);
  return {id:m.id,type:m.type,label:m.label,name:formationName(m),deckSize:r?'single':example?'double':null,example};
 });
 goals.push({id:'metal',type:'metalica',label:'Rede metálica',name:'Qualquer conjunto de cinco metais',deckSize:'single'});
 for(const r of rows.filter(r=>r.model.type==='metalica'&&!r.conceptual))goals.push({id:r.model.id,type:'metalica',label:r.model.label,name:r.name,composition:r.composition,example:r.at(0),deckSize:'single'});
 goalCache.set(catalog,goals);return goals;
}
export const MODES=['free','random','challenge'];
export function newTraining(catalog,mode='free',goal='C-H2O',random=Math.random){
 const goals=trainingGoals(catalog),target=goals.find(g=>g.id===goal);if(!MODES.includes(mode)||!target||(mode==='challenge'&&!target.deckSize))throw Error('Desafio sem encaixe disponível.');
 // O contrato do motor exige dois lugares; o segundo fica inativo e vazio.
 const deckSize=mode==='challenge'?target.deckSize:'single';const state=catalog.length===92?startOfficialMatch(catalog,2,random):start(catalog,2,random,{manualClaims:true,deckSize});state.players[0].name='Você';state.players[1].name='Lugar inativo';begin(state,random);
 return {state,mode,goal,goals,deckSize,history:[],random};
}
export function selectable(t){const s=t.state;return t.mode!=='random'&&['hidden','open'].includes(s.phase)?[...s.deck,...(s.open?[s.open]:[])]:[];}
export function chooseCard(t,uid){
 const s=t.state;if(!selectable(t).some(c=>c.uid===uid))throw Error('Carta indisponível nesta etapa.');
 const i=s.deck.findIndex(c=>c.uid===uid);
 if(s.phase==='hidden'){if(i<0){const top=s.deck.length-1;[s.deck[top],s.open]=[s.open,s.deck[top]];}else [s.deck[i],s.deck[s.deck.length-1]]=[s.deck[s.deck.length-1],s.deck[i]];}
 else{if(i<0)return;const card=s.deck[i];if(s.open)s.deck[i]=s.open;else s.deck.splice(i,1);s.open=card;}
}
export function trainingScore(t){return TYPES.filter(k=>t.state.players[0].wins[k]).length;}
export function goalReached(t){const g=t.goals.find(g=>g.id===t.goal),w=t.state.players[0].wins[g.type];if(!w)return false;if(g.composition){const counts={};for(const c of w.cards)counts[c.simbolo]=(counts[c.simbolo]??0)+1;return Object.keys(counts).length===Object.keys(g.composition).length&&Object.entries(g.composition).every(([s,n])=>counts[s]===n);}return g.id==='metal'||w.modelId===g.id;}
export function act(t,action,arg={}){
 const s=t.state;if(s.phase==='finished')throw Error('Treinamento encerrado. Reinicie para continuar.');
 switch(action){
 case 'draw':give(s,0,t.random,arg.type??(s.directedOpen&&s.phase==='open'&&s.open?senderDestinations(s.players[0],s.open)[0]??null:null));break;
 case 'place':place(s,arg.type);break;
 case 'return':returnPending(s);break;
 case 'claim':confirmClaim(s,0,arg.type,arg.uids);break;
 case 'defer':deferClaim(s,0);break;
 case 'move':move(s,0,arg.from,arg.uid,arg.to,arg.swapUid??null,arg.position??null);break;
 case 'next':reveal(s,t.random);if(s.phase!=='finished'){s.active=0;begin(s,t.random);}break;
 default:throw Error('Ação desconhecida.');
 }
 t.history.push({turn:s.turn,message:s.message,score:trainingScore(t)});if(t.history.length>20)t.history.shift();
 return t;
}
export const claims=t=>availableClaims(t.state,0);
export const editable=t=>canMove(t.state,0);
export function allCards(t){const s=t.state;return [...s.deck,...(s.open?[s.open]:[]),...s.discard,...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>TYPES.flatMap(k=>[...p.zones[k],...(p.wins[k]?.cards??[])]))];}
