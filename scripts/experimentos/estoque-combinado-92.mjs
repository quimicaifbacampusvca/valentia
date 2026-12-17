import assert from 'node:assert/strict';
import {prepareExperimentalStock,orderedCompact} from './estoque-carbono-fluor.mjs';
export function prepareCombinedStock(stock,control,manifest){
 prepareExperimentalStock(stock,manifest);
 const [a,b]=manifest.secondBackSwap.map(uid=>stock.find(c=>c.uid===uid));
 assert.ok(a&&b&&a.familia===b.familia&&a.classe==='enigmatico'&&b.classe==='duplo');
 assert.ok(manifest.uids.includes(a.uid)&&!manifest.uids.includes(b.uid));
 for(const k of ['classe','verso','arte_verso','backUrl','familias_possiveis']) [a[k],b[k]]=[b[k],a[k]];
 for(const c of [a,b])assert.ok(c.familias_possiveis.includes(c.familia));
 for(const k of ['simples','duplo','enigmatico'])assert.equal(stock.filter(c=>c.classe===k).length,52);
 const cards=orderedCompact(stock,control,manifest);
 assert.equal(cards.length,92);assert.equal(new Set(cards.map(c=>c.simbolo)).size,38);
 for(const [k,v] of Object.entries(manifest.targets))assert.equal(cards.filter(c=>c.simbolo===k).length,v,k);
 for(const [k,v] of Object.entries(manifest.expected.backs))assert.equal(cards.filter(c=>c.classe===k).length,v,k);
 assert.equal(cards.filter(c=>c.abordagens.includes('metalica')).length,38);
 return cards;
}
