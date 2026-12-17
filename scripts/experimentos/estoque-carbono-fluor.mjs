import assert from 'node:assert/strict';
export function prepareExperimentalStock(stock,manifest){
 const keys=['classe','verso','arte_verso','backUrl','familias_possiveis'];
 const [a,b]=manifest.backSwap.map(uid=>stock.find(c=>c.uid===uid));
 assert.ok(a&&b&&a.familia===b.familia&&a.classe==='simples'&&b.classe==='enigmatico');
 assert.ok(manifest.uids.includes(a.uid)&&!manifest.uids.includes(b.uid));
 const prior=Object.fromEntries(keys.map(k=>[k,a[k]]));
 for(const k of keys){a[k]=b[k];b[k]=prior[k];}
 for(const k of ['simples','duplo','enigmatico'])assert.equal(stock.filter(c=>c.classe===k).length,52);
 for(const c of [a,b])assert.ok(c.familias_possiveis.includes(c.familia));
}
export function orderedCompact(stock,control,manifest){
 const byUid=new Map(stock.map(c=>[c.uid,c]));
 const cards=stock.filter(c=>control.uids.includes(c.uid)).map(c=>byUid.get(manifest.replacements[c.uid]??c.uid));
 assert.ok(cards.every(Boolean));assert.deepEqual(cards.map(c=>c.uid).sort(),[...manifest.uids].sort());
 return cards;
}
