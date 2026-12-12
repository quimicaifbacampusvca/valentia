// Espera a fila de movimentos e confirma cada modal público antes de decidir.
export async function settlePresentation(page){
 for(let attempt=0;attempt<80;attempt++){
  await page.waitForFunction(()=>{const r=document.querySelector('#mesa');return !r||!!r.querySelector('#mt-review-dialog[open]')||Number(r.dataset.motionPlayed??0)>=Number(r.dataset.motionLatest??0);},null,{timeout:30000});
  const ack=page.locator('#mt-review-dialog[open] [data-action=ack-review]');
  if(await ack.count()){await ack.click();continue;}
  return;
 }
 throw Error('Fila de apresentações não terminou');
}
export async function chooseRecipient(page,owner){
 await settlePresentation(page);
 const modal=page.locator('#mt-pile-dialog[open]');
 if(!await modal.count())await page.locator('[data-action=open-distribution]').click();
 await page.locator('[data-action=choose-recipient][data-owner="'+owner+'"]').click();
 return '[data-action=give-pile]';
}
