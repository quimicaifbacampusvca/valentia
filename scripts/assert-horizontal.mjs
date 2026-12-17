import assert from 'node:assert/strict';
// Medir a carta individual, não somente a classe da conquista.
// A orientação é relativa ao assento: a rotação do jogador pertence ao mat.
export async function assertHorizontal(page,owner,type,count,{fresh=false}={}){
 const group=page.locator('.mt-seat[data-seat="'+owner+'"] .mt-conquest[data-type="'+type+'"] .mt-won');
 await group.waitFor();
 if(fresh){
  assert.equal(await group.evaluate(el=>el.classList.contains('mt-new-win')),true,'Nova conquista deve ter transição própria');
  const anim=await group.locator('.mt-fan-card img').first().evaluate(el=>getComputedStyle(el).animationName);
  assert.equal(anim,'mt-win-turn');
 }
 await group.evaluate(async el=>{await Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})));});
 const actual=await group.locator('.mt-fan-card').evaluateAll(cards=>cards.map(c=>{
  const img=c.querySelector('img'),m=new DOMMatrixReadOnly(getComputedStyle(img).transform);
  return {uid:c.dataset.cardUid,ratio:c.offsetWidth/c.offsetHeight,angle:Math.atan2(m.b,m.a)*180/Math.PI,loaded:img.complete&&img.naturalWidth>0};
 }));
 assert.equal(actual.length,count);assert.equal(new Set(actual.map(x=>x.uid)).size,count);
 for(const c of actual){assert.ok(c.loaded,'Arte original carregada');assert.ok(Math.abs(c.ratio-16/9)<.15,'Cada carta tem caixa horizontal: '+c.ratio);assert.ok(Math.abs(c.angle-90)<.1,'Rotação real da arte: '+c.angle);}
 return group;
}
