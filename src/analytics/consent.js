import {POLICY} from './policy.js';
// Contrato fail-closed. Não é um transporte ou uma autorização de produção.
export const DEFAULT_CONFIG=Object.freeze({enabled:false,policy:POLICY});
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
export function policyReady(config=DEFAULT_CONFIG){
 const p=config?.policy;
 return config?.enabled===true&&p?.approved===true&&nonempty(p.version)&&!p.version.startsWith('minuta')&&nonempty(p.controller)&&nonempty(p.contact)&&Number.isInteger(p.retentionDays)&&p.retentionDays>0;
}
export function canCollect({config=DEFAULT_CONFIG,participants,playerCount,startedAt,source='real'}={}){
 if(!policyReady(config)||source!=='real'||!Number.isInteger(playerCount)||playerCount<2||playerCount>6||!Array.isArray(participants)||participants.length!==playerCount||!Number.isFinite(startedAt))return false;
 return new Set(participants.map(p=>p?.seat)).size===playerCount&&participants.every(p=>Number.isInteger(p?.seat)&&p.seat>=0&&p.seat<playerCount&&p.choice==='allow'&&p.adult===true&&p.read===true&&p.version===config.policy.version&&Number.isFinite(p.decidedAt)&&p.decidedAt<=startedAt&&p.revoked!==true);
}
export function previewChoice(choice,adult,read){
 if(choice==='deny')return 'deny';
 return choice==='allow'&&adult===true&&read===true?'allow':null;
}
