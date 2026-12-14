import {POLICY,SECTIONS} from './policy.js';
import {previewChoice} from './consent.js';
export const consentLink=()=>'<button type="button" class="va-privacy-link" data-consent-open>Dados e consentimento</button>';
export function renderNotice(container){
 container.replaceChildren();
 for(const [title,content] of SECTIONS){
  const section=document.createElement('section'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=title;p.textContent=content;section.append(h,p);container.append(section);
 }
}
let current=null;
// A prévia não usa fetch, armazenamento local, identificadores de contas ou estado do jogo.
export function openConsent({count=1,online=false,trigger=null}={}){
 if(current?.open)return;
 const n=online?1:Math.max(1,Math.min(6,Number(count)||1));
 const d=document.createElement('dialog');d.className='va-consent';d.setAttribute('aria-labelledby','va-consent-title');
 d.innerHTML=`<form class="va-consent-form"><div class="va-consent-head"><div><small>PRÉVIA · coleta desativada</small><h2 id="va-consent-title">Dados e consentimento</h2></div><button type="button" data-va-close aria-label="Fechar formulário">×</button></div><p class="va-participant" aria-live="polite"></p><div class="va-consent-notice" tabindex="0" role="region" aria-label="Informações completas sobre os dados"></div><fieldset><legend>Sua decisão (demonstração)</legend><label class="va-check"><input type="checkbox" name="read"> Li as informações sobre a proposta.</label><label class="va-check"><input type="checkbox" name="adult"> Declaro ter 18 anos ou mais.</label><label class="va-check"><input type="radio" name="choice" value="allow"> Autorizaria o uso dos dados desta partida para melhoria do jogo.</label><label class="va-check"><input type="radio" name="choice" value="deny"> Prefiro jogar sem compartilhar dados.</label></fieldset><p class="va-consent-hint" role="status">Nenhuma opção marcada. Recusar não exige declaração de idade ou leitura.</p><div class="va-consent-actions"><button type="button" data-va-skip>Continuar sem compartilhar</button><button type="submit" data-va-confirm disabled>Confirmar escolha de teste</button></div></form>`;
 const form=d.querySelector('form'),status=d.querySelector('.va-consent-hint'),confirm=d.querySelector('[data-va-confirm]'),participant=d.querySelector('.va-participant');
 renderNotice(d.querySelector('.va-consent-notice'));
 let seat=0,transition=false;
 const choice=()=>previewChoice(form.elements.choice.value,form.elements.adult.checked,form.elements.read.checked);
 const update=()=>{confirm.disabled=!choice()||transition;status.textContent=form.elements.choice.value==='allow'&&!choice()?'Para simular autorização, confirme a leitura e a maioridade.':'Nenhuma resposta é salva nem enviada.';};
 function next(){
  form.reset();transition=true;confirm.disabled=true;seat++;
  if(seat>=n){d.close();return;}
  participant.textContent='Passe o dispositivo ao participante '+(seat+1)+'.';
  const notice=d.querySelector('.va-consent-notice');notice.scrollTop=0;
  form.querySelector('fieldset').hidden=true;
  confirm.hidden=true;d.querySelector('[data-va-skip]').hidden=true;
  const handoff=document.createElement('button');handoff.type='button';handoff.textContent='Sou o participante '+(seat+1);handoff.className='va-handoff';form.querySelector('.va-consent-actions').append(handoff);
  handoff.onclick=()=>{handoff.remove();transition=false;show();};
  handoff.focus();
 }
 function show(){form.reset();participant.textContent=online?'Sua escolha é individual.':'Participante '+(seat+1)+' de '+n+' · responda individualmente.';form.querySelector('fieldset').hidden=false;confirm.hidden=false;d.querySelector('[data-va-skip]').hidden=false;update();d.querySelector('.va-consent-notice').focus();}
 form.addEventListener('change',update);
 form.addEventListener('submit',e=>{e.preventDefault();if(!transition&&choice())next();});
 d.querySelector('[data-va-skip]').onclick=()=>{if(!transition)next();};
 d.querySelector('[data-va-close]').onclick=()=>d.close();
 d.addEventListener('close',()=>{form.reset();d.remove();current=null;if(trigger?.isConnected)trigger.focus({preventScroll:true});},{once:true});
 document.body.append(d);current=d;d.showModal();show();
}
