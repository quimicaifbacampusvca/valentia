// Espera as apresentações automáticas; nunca clica para o observador.
export async function settlePresentation(page){
 await page.waitForFunction(()=>{const r=document.querySelector('#mesa');return (!r||Number(r.dataset.motionPlayed??0)>=Number(r.dataset.motionLatest??0))&&!document.querySelector('[data-draw-animating]');},null,{timeout:45000});
}
export async function chooseRecipient(page,owner){
 await settlePresentation(page);
 const modal=page.locator('#mt-pile-dialog[open]');
 if(!await modal.count())await page.locator('[data-action=open-distribution]').click();
 await page.locator('[data-draw-animating]').waitFor({state:'detached'});
 await page.locator('[data-action=choose-recipient][data-owner="'+owner+'"]').click();
 return '[data-action=give-pile]';
}

// Uma confirmação é uma ação real do proprietário, nunca um ponto automático.
export async function confirmAvailable(page){
 await settlePresentation(page);
 while(await page.locator('[data-action=claim]').count()){
  await page.locator('[data-action=claim]').first().click();await settlePresentation(page);
 }
}
