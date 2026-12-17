import assert from 'node:assert/strict';
import {prepareCombinedStock} from './estoque-combinado-92.mjs';
export function prepareBalancedStock(stock,control,manifest){
 const previous=prepareCombinedStock(stock,control,manifest.baseline);
 const byUid=new Map(stock.map(c=>[c.uid,c]));
 const deck=previous.map(c=>byUid.get(manifest.substitutions[c.uid]??c.uid));
 assert.ok(deck.every(Boolean));assert.equal(deck.length,92);
 assert.deepEqual(deck.map(c=>c.uid).sort(),[...manifest.uids].sort());
 assert.equal(new Set(deck.map(c=>c.uid)).size,92);
 assert.equal(new Set(deck.map(c=>c.simbolo)).size,38);
 const simple=deck.filter(c=>c.classe==='simples');
 assert.equal(simple.length,38);assert.equal(new Set(simple.map(c=>c.simbolo)).size,38);
 for(const [k,v] of Object.entries(manifest.expected.backs))assert.equal(deck.filter(c=>c.classe===k).length,v,k);
 for(const c of deck)assert.ok(c.familias_possiveis.includes(c.familia));
 assert.equal(deck.filter(c=>c.abordagens.includes('metalica')).length,37);
 for(const c of previous)for(const t of c.abordagens)assert.ok(deck.some(d=>d.simbolo===c.simbolo&&d.abordagens.includes(t)),c.simbolo+':'+t);
 return deck;
}
