// Pontuação especial aprovada para ensaio: não representa energia de coesão.
// London: moléculas apolares (BeCl2 monomérico); dipolo: polares sem H-N/O/F;
// hidrogenio: motivo doador H-N/O/F no modelo (inclui diazena). Uma categoria por conquista.
import {MODELS} from './formation-models.js';
const groups={
 london:'Br2 Cl2 F2 H2 I2 N2 O2 BeCl2 CO2 CS2 BCl3 BF3 C2H2 CCl4 CF4 CH4 GeH4 SiCl4 SiF4 SiH4 GeF4',
 dipolo:'BrCl ClF HBr HCl HI IBr ICl Cl2O H2S H2Se H2Te HCN OF2 SCl2 SO2 AsH3 AsCl3 AsF3 SbCl3 SbH3 AtI AtBr CH2O PBr3 PCl3 PF3 PH3 S2Cl2 CH2Cl2 CH3Br CH3Cl CH3F CH3I CHCl3',
 hidrogenio:'HF H2O H2O2 N2H2 NH3'
};
const molecular=new Map(Object.entries(groups).flatMap(([kind,ids])=>ids.split(' ').map(id=>['C-'+id,kind])));
const models=MODELS.filter(m=>m.type==='covalente');
if(molecular.size!==models.length||models.some(m=>!molecular.has(m.id)))throw Error('Classificação intermolecular incompleta ou excedente');
export const COHESION_WEIGHTS=Object.freeze({london:2,dipolo:1,hidrogenio:3,ionica:1,metalica:1});
export function cohesionOf(type,formation){
 if(!formation)return null;
 const kind=type==='covalente'?molecular.get(formation.modelId):type;
 if(!Object.hasOwn(COHESION_WEIGHTS,kind))throw Error('Conquista sem classificação: '+formation.modelId);
 return {type,label:formation.label,modelId:formation.modelId??null,kind,value:COHESION_WEIGHTS[kind]};
}
export function recyclingResult(players){
 const rows=players.map((p,seat)=>{
  const forms=['metalica','ionica','covalente'].map(t=>cohesionOf(t,p.wins[t])).filter(Boolean);
  return {seat,points:forms.length,score:forms.reduce((a,f)=>a+f.value,0),forms};
 });
 // Vitória normal sempre prevalece, ainda que a pontuação didática fosse inferior.
 const normal=rows.find(r=>r.points===3);
 const max=Math.max(...rows.map(r=>r.score));
 const leaders=rows.filter(r=>r.score===max).map(r=>r.seat);
 return {winner:normal?normal.seat:leaders.length===1?leaders[0]:null,reason:normal?'vitoria':leaders.length===1?'vitoria-reciclagem':'empate-reciclagem',leaders:normal?[normal.seat]:leaders,rows};
}
