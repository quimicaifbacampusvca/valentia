// Adaptador solo: todas as consequências de cartas vêm do motor de produção.
import {start,begin,give,place,reveal,move,returnPending,confirmClaim,deferClaim,availableClaims,canMove,TYPES} from './mesa-teste.js';
export const MODES=['free','random','challenge'];
export const GOALS=[{id:'C-H2O',type:'covalente',label:'Água (H₂O)'},{id:'I-NaCl',type:'ionica',label:'Sal (NaCl)'},{id:'metal',type:'metalica',label:'Rede metálica'}];
export function newTraining(catalog,mode='free',goal='C-H2O',random=Math.random){
 if(!MODES.includes(mode)||!GOALS.some(g=>g.id===goal))throw Error('Treino inválido.');
 // O contrato do motor exige dois lugares; o segundo fica inativo e vazio.
 const state=start(catalog,2,random,{manualClaims:true});state.players[0].name='Você';state.players[1].name='Lugar inativo';begin(state,random);
 return {state,mode,goal,history:[],random};
}
export function selectable(t){const s=t.state;return t.mode!=='random'&&['hidden','open'].includes(s.phase)?[...s.deck,...(s.open?[s.open]:[])]:[];}
export function chooseCard(t,uid){
 const s=t.state;if(!selectable(t).some(c=>c.uid===uid))throw Error('Carta indisponível nesta etapa.');
 const i=s.deck.findIndex(c=>c.uid===uid);
 if(s.phase==='hidden'){if(i<0){const top=s.deck.length-1;[s.deck[top],s.open]=[s.open,s.deck[top]];}else [s.deck[i],s.deck[s.deck.length-1]]=[s.deck[s.deck.length-1],s.deck[i]];}
 else{if(i<0)return;const card=s.deck[i];if(s.open)s.deck[i]=s.open;else s.deck.splice(i,1);s.open=card;}
}
export function trainingScore(t){return TYPES.filter(k=>t.state.players[0].wins[k]).length;}
export function goalReached(t){const g=GOALS.find(g=>g.id===t.goal),w=t.state.players[0].wins[g.type];return !!w&&(g.id==='metal'||w.modelId===g.id);}
export function act(t,action,arg={}){
 const s=t.state;if(s.phase==='finished')throw Error('Treinamento encerrado. Reinicie para continuar.');
 switch(action){
 case 'draw':give(s,0,t.random);break;
 case 'place':place(s,arg.type);break;
 case 'return':returnPending(s);break;
 case 'claim':confirmClaim(s,0,arg.type,arg.uids);break;
 case 'defer':deferClaim(s,0);break;
 case 'move':move(s,0,arg.from,arg.uid,arg.to,arg.swapUid??null,arg.position??null);break;
 case 'next':reveal(s,t.random);s.active=0;begin(s,t.random);break;
 default:throw Error('Ação desconhecida.');
 }
 t.history.push({turn:s.turn,message:s.message,score:trainingScore(t)});if(t.history.length>20)t.history.shift();
 return t;
}
export const claims=t=>availableClaims(t.state,0);
export const editable=t=>canMove(t.state,0);
export function allCards(t){const s=t.state;return [...s.deck,...(s.open?[s.open]:[]),...s.discard,...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>TYPES.flatMap(k=>[...p.zones[k],...(p.wins[k]?.cards??[])]))];}
