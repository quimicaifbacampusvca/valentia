import {renderNotice,openConsent} from './consent-view.js';
renderNotice(document.querySelector('#privacy-notice'));const b=document.querySelector('[data-consent-open]');b.onclick=()=>openConsent({online:true,trigger:b});
