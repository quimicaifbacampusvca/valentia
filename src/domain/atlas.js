import {MODELS, compatibleNode, modelSlotOrders} from './formation-matcher.js';
import {makeDeck, match} from './mesa-teste.js';
export const labels={ionica:'Iônica',covalente:'Covalente',metalica:'Metálica'};
const covalentNames={
Br2:'Bromo',BrCl:'Cloreto de bromo',Cl2:'Cloro',ClF:'Fluoreto de cloro',F2:'Flúor',H2:'Hidrogênio',HBr:'Brometo de hidrogênio',HCl:'Cloreto de hidrogênio',HF:'Fluoreto de hidrogênio',HI:'Iodeto de hidrogênio',I2:'Iodo',IBr:'Brometo de iodo',ICl:'Cloreto de iodo',N2:'Nitrogênio',O2:'Oxigênio',BeCl2:'Cloreto de berílio',Cl2O:'Monóxido de dicloro',CO2:'Dióxido de carbono',CS2:'Dissulfeto de carbono',H2O:'Água',H2S:'Sulfeto de hidrogênio',H2Se:'Seleneto de hidrogênio',H2Te:'Telureto de hidrogênio',HCN:'Cianeto de hidrogênio',OF2:'Difluoreto de oxigênio',SCl2:'Dicloreto de enxofre',SO2:'Dióxido de enxofre',AsH3:'Arsina',AsCl3:"Tricloreto de arsênio",AsF3:"Trifluoreto de arsênio",SbCl3:"Tricloreto de antimônio",SbH3:"Estibina",GeF4:"Tetrafluoreto de germânio",AtI:"Monoiodeto de astato",AtBr:"Monobrometo de astato",BCl3:'Tricloreto de boro',BF3:'Trifluoreto de boro',C2H2:'Etino',CH2O:'Metanal',H2O2:'Peróxido de hidrogênio',N2H2:'Diazeno',NH3:'Amônia',PBr3:'Tribrometo de fósforo',PCl3:'Tricloreto de fósforo',PF3:'Trifluoreto de fósforo',PH3:'Fosfina',S2Cl2:'Dicloreto de dienxofre',CCl4:'Tetracloreto de carbono',CF4:'Tetrafluoreto de carbono',CH2Cl2:'Diclorometano',CH3Br:'Bromometano',CH3Cl:'Clorometano',CH3F:'Fluorometano',CH3I:'Iodometano',CH4:'Metano',CHCl3:'Triclorometano',GeH4:'Germano',SiCl4:'Tetracloreto de silício',SiF4:'Tetrafluoreto de silício',SiH4:'Silano'};
const anions={O:'Óxido',S:'Sulfeto',Se:'Seleneto',Te:'Telureto',F:'Fluoreto',Cl:'Cloreto',Br:'Brometo',I:'Iodeto',N:'Nitreto'};
const cations={Al:'alumínio',Ba:'bário',Ca:'cálcio',Cs:'césio',K:'potássio',Li:'lítio',Mg:'magnésio',Na:'sódio',Pb:'chumbo(II)',Rb:'rubídio',Sn:'estanho(II)',Sr:'estrôncio'};
export function formationName(model){
 if(model.type==='metalica')return 'Rede metálica';
 if(model.type==='covalente')return covalentNames[model.id.slice(2)]??model.label;
 const positive=model.nodes.find(n=>n.charge>0),negative=model.nodes.find(n=>n.charge<0);
 return positive&&negative&&anions[negative.symbol]&&cations[positive.symbol]?anions[negative.symbol]+' de '+cations[positive.symbol]:model.label;
}
// Versos, IDs e classes não alteram a representação eletrônica da frente.
export function electronicKey(cards){
 return cards.map(c=>JSON.stringify([c.simbolo,...['direita','base','esquerda','topo'].map(side=>(c.posicoes_eletrons??[c.posicao_eletron]).filter(p=>p===side).length)])).sort().join('|');
}
// Uma linha por frente eletrônica utilizada no encaixe selecionado.
export function cardAvailability(result,catalog,type){
 const pool=makeDeck(catalog,2,()=>.999999,{deckSize:'single'}).filter(c=>c.abordagens.includes(type));
 const groups=new Map();
 for(const c of result.cards){
  const key=electronicKey([c]);
  if(!groups.has(key)){
   const sides=['direita','base','esquerda','topo'];
   const positions=c.posicoes_eletrons??[c.posicao_eletron];
   groups.set(key,{key,card:c,required:0,available:pool.filter(p=>electronicKey([p])===key).length,electrons:Object.fromEntries(sides.map(s=>[s,positions.filter(p=>p===s).length]))});
  }
  groups.get(key).required++;
 }
 return [...groups.values()];
}
export function enumerateVariants(model,pool){
 const candidates=model.nodes.map((_,i)=>pool.filter(c=>compatibleNode(model,i,c)));
 const found=new Map(),assigned=[],used=new Set(),orders=modelSlotOrders(model);
 function visit(i){
  if(i===candidates.length){
   const key=electronicKey(assigned);if(found.has(key))return;
   for(const order of orders){
    const result=match(model.type,order.map(n=>assigned[n]));
    if(result?.modelId===model.id){found.set(key,result);break;}
   }return;
  }
  for(const c of candidates[i])if(!used.has(c.uid)){used.add(c.uid);assigned[i]=c;visit(i+1);used.delete(c.uid);}
 }
 visit(0);return [...found.values()];
}
const ALLOYS=[
 ['sn-pb','Solda estanho-chumbo',{Sn:3,Pb:2}],
 ['sn-bi','Solda estanho-bismuto',{Sn:3,Bi:2}],
 ['in-sn','Solda índio-estanho',{In:2,Sn:3}],
 ['rose','Metal de Rose',{Bi:2,Pb:2,Sn:1}],
 ['field','Metal de Field',{In:2,Bi:2,Sn:1}],
 ['galinstan','Galinstan',{Ga:3,In:1,Sn:1}],
 ['cerrolow174','Cerrolow 174',{Bi:2,In:1,Sn:2}],
 ['mg-li','Liga magnésio-lítio',{Mg:3,Li:2}],
 ['mg-li-al','Liga magnésio-lítio-alumínio',{Mg:3,Li:1,Al:1}],
 ['al-mg','Liga alumínio-magnésio',{Al:3,Mg:2}]
];
export function metallicModels(pool){
 const metals=pool.filter(c=>c.abordagens.includes('metalica'));
 const groups=new Map();
 for(const c of metals){if(!groups.has(c.simbolo))groups.set(c.simbolo,[]);groups.get(c.simbolo).push(c);}
 const rows=[];
 for(const [id,name,composition] of ALLOYS){
  const symbols=Object.keys(composition);
  if(symbols.some(s=>(groups.get(s)?.length??0)<composition[s]))continue;
  const cards=symbols.flatMap(s=>groups.get(s).slice(0,composition[s]));
  const result=match('metalica',cards);if(!result)continue;
  rows.push({model:{id:'metal-'+id,label:symbols.join(' – '),type:'metalica'},name,count:1,at:i=>i===0?result:undefined,symbols,conceptual:false,composition});
 }
 for(const [symbol,cards] of groups){
  const sample=cards.slice(0,5),result={label:cards[0].nome,cards:sample};
  rows.push({model:{id:'metal-pure-'+symbol,label:symbol,type:'metalica'},name:cards[0].nome+' — rede uniforme',count:1,at:i=>i===0?result:undefined,symbols:[symbol],conceptual:!match('metalica',sample),composition:{[symbol]:sample.length}});
 }
 return rows.slice(0,30);
}
export function buildAtlas(catalog){
 const pool=makeDeck(catalog,2,()=>.999999,{deckSize:'single'});
 const rows=MODELS.flatMap(model=>{
  const variants=enumerateVariants(model,pool);
  if(!variants.length)return [];
  return [{model,name:formationName(model),count:variants.length,at:i=>variants[i],symbols:[...new Set(model.nodes.map(n=>n.symbol))]}];
 });
 return [...rows,...metallicModels(pool)];
}
export const normalizeQuery=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[₀₁₂₃₄₅₆₇₈₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).toLowerCase().trim();
