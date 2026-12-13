import {MODELS, compatibleNode, modelSlotOrders} from './formation-matcher.js';
import {makeDeck, match} from './mesa-teste.js';
export const labels={ionica:'Iônica',covalente:'Covalente',metalica:'Metálica'};
const covalentNames={
Br2:'Bromo',BrCl:'Cloreto de bromo',Cl2:'Cloro',ClF:'Fluoreto de cloro',F2:'Flúor',H2:'Hidrogênio',HBr:'Brometo de hidrogênio',HCl:'Cloreto de hidrogênio',HF:'Fluoreto de hidrogênio',HI:'Iodeto de hidrogênio',I2:'Iodo',IBr:'Brometo de iodo',ICl:'Cloreto de iodo',N2:'Nitrogênio',O2:'Oxigênio',BeCl2:'Cloreto de berílio',Cl2O:'Monóxido de dicloro',CO2:'Dióxido de carbono',CS2:'Dissulfeto de carbono',H2O:'Água',H2S:'Sulfeto de hidrogênio',H2Se:'Seleneto de hidrogênio',H2Te:'Telureto de hidrogênio',HCN:'Cianeto de hidrogênio',OF2:'Difluoreto de oxigênio',SCl2:'Dicloreto de enxofre',SO2:'Dióxido de enxofre',AsH3:'Arsina',BCl3:'Tricloreto de boro',BF3:'Trifluoreto de boro',C2H2:'Etino',CH2O:'Metanal',H2O2:'Peróxido de hidrogênio',N2H2:'Diazeno',NH3:'Amônia',PBr3:'Tribrometo de fósforo',PCl3:'Tricloreto de fósforo',PF3:'Trifluoreto de fósforo',PH3:'Fosfina',S2Cl2:'Dicloreto de dienxofre',CCl4:'Tetracloreto de carbono',CF4:'Tetrafluoreto de carbono',CH2Cl2:'Diclorometano',CH3Br:'Bromometano',CH3Cl:'Clorometano',CH3F:'Fluorometano',CH3I:'Iodometano',CH4:'Metano',CHCl3:'Triclorometano',GeH4:'Germano',SiCl4:'Tetracloreto de silício',SiF4:'Tetrafluoreto de silício',SiH4:'Silano'};
const anions={O:'Óxido',S:'Sulfeto',Se:'Seleneto',Te:'Telureto',F:'Fluoreto',Cl:'Cloreto',Br:'Brometo',I:'Iodeto',N:'Nitreto'};
const cations={Al:'alumínio',Ba:'bário',Ca:'cálcio',Cs:'césio',K:'potássio',Li:'lítio',Mg:'magnésio',Na:'sódio',Pb:'chumbo(II)',Rb:'rubídio',Sn:'estanho(II)',Sr:'estrôncio'};
export function formationName(model){
 if(model.type==='metalica')return 'Rede metálica';
 if(model.type==='covalente')return covalentNames[model.id.slice(2)]??model.label;
 const positive=model.nodes.find(n=>n.charge>0),negative=model.nodes.find(n=>n.charge<0);
 return positive&&negative&&anions[negative.symbol]&&cations[positive.symbol]?anions[negative.symbol]+' de '+cations[positive.symbol]:model.label;
}
export function enumerateVariants(model,pool){
 const candidates=model.nodes.map((_,i)=>pool.filter(c=>compatibleNode(model,i,c)));
 const found=new Map(),assigned=[],used=new Set(),orders=modelSlotOrders(model);
 function visit(i){
  if(i===candidates.length){
   const key=assigned.map(c=>c.id).sort().join('|');if(found.has(key))return;
   for(const order of orders){
    const result=match(model.type,order.map(n=>assigned[n]));
    if(result?.modelId===model.id){found.set(key,result);break;}
   }return;
  }
  for(const c of candidates[i])if(!used.has(c.uid)){used.add(c.uid);assigned[i]=c;visit(i+1);used.delete(c.uid);}
 }
 visit(0);return [...found.values()];
}
function choose(n,k){if(k<0||k>n)return 0;let v=1;for(let i=1;i<=k;i++)v=v*(n-i+1)/i;return Math.round(v);}
function metalAt(pool,index){
 const cards=[];let start=0;
 for(let k=5;k>0;k--)for(let i=start;i<=pool.length-k;i++){
  const size=choose(pool.length-i-1,k-1);
  if(index>=size){index-=size;continue;}
  cards.push(pool[i]);start=i+1;break;
 }
 return match('metalica',cards);
}
export function buildAtlas(catalog){
 const pool=makeDeck(catalog,2,()=>.999999,{deckSize:'single'});
 const rows=MODELS.flatMap(model=>{
  const variants=enumerateVariants(model,pool);
  if(!variants.length)return [];
  return [{model,name:formationName(model),count:variants.length,at:i=>variants[i],symbols:[...new Set(model.nodes.map(n=>n.symbol))]}];
 });
 const metals=pool.filter(c=>c.abordagens.includes('metalica'));
 if(metals.length>=5)rows.push({model:{id:'metal-rule',label:'Rede metálica',type:'metalica'},name:'Rede metálica',count:choose(metals.length,5),at:i=>metalAt(metals,i),symbols:[...new Set(metals.map(c=>c.simbolo))]});
 return rows;
}
export const normalizeQuery=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[₀₁₂₃₄₅₆₇₈₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).toLowerCase().trim();
