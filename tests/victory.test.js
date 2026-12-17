import test from 'node:test';
import assert from 'node:assert/strict';
import {victorySnapshot,electronPlan} from '../src/domain/victory.js';
const c=(symbol,id)=>({symbol,id});
test('vitória usa três grupos estabilizados reais e não inventa cartas',()=>{
 const wins={metalica:{label:'Rede metálica',cards:[c('Na','a')]},ionica:{label:'NaCl',cards:[c('Na','b'),c('Cl','c')]},covalente:{label:'N₂',cards:[c('N','d'),c('N','e')]}};
 const state={phase:'finished',winner:0,players:[{name:'Vencedor',wins}]};
 const snap=victorySnapshot(state);assert.deepEqual(snap.groups.flatMap(g=>g.cards.map(c=>c.id)),['a','b','c','d','e']);
 assert.equal(victorySnapshot({...state,phase:'draw'}),null);
 assert.equal(victorySnapshot({...state,winner:null}),null);
 assert.equal(victorySnapshot({...state,players:[{name:'Vencedor',wins:{...wins,covalente:null}}]}),null);
});
test('transferência respeita cargas e multiplicidade; ordem covalente é separada',()=>{
 const p=electronPlan({type:'ionica',label:'MgCl₂',cards:[c('Cl','a'),c('Mg','b'),c('Cl','c')]});
 assert.deepEqual(p.charges,[-1,2,-1]);assert.deepEqual(p.edges,[{from:1,to:0,count:1},{from:1,to:2,count:1}]);
 assert.equal(electronPlan({type:'ionica',label:'AlO2',cards:[c('Al','a'),c('O','b'),c('O','c')]}).edges.length,0);
 assert.equal(electronPlan({type:'covalente',label:'N₂',cards:[c('N','a'),c('N','b')]}).edges[0].count,3);
 assert.equal(electronPlan({type:'covalente',label:'CH₄',cards:[c('H','a'),c('C','b'),c('H','c'),c('H','d'),c('H','e')]}).edges.length,4);
});
test('projeção online usa cartas da receita efetivamente registrada',()=>{
 const sets=[['metalica','Na metálico',['Na','Na']],['ionica','NaCl',['Na','Cl']],['covalente','O₂',['O','O']]].map(([type,label,symbols])=>({recipe:{type,label},cards:symbols.map((s,i)=>c(s,type+i))}));
 const s={phase:'finished',winner:1,players:[{name:'A'},{name:'B',sets}]};
 assert.equal(victorySnapshot(s).name,'B');assert.deepEqual(victorySnapshot(s).groups[2].cards,sets[2].cards);
});
