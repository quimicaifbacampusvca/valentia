// Estoque experimental. Não altera catálogo ou motor de produção.
import {normalizeCard} from '../src/domain/card-contract.js';
export const COUNTS=Object.freeze({"001-02":4,"001-03":3,"001-04":3,"017-01":2,"017-02":2,"017-03":2,"017-04":2,"008-01":5,"008-02":3,"008-03":3,"009-01":4,"009-02":3,"009-03":3,"016-01":2,"016-02":2,"016-03":2,"035-01":3,"035-02":3,"006-01":3,"006-02":1,"006-03":1,"006-04":2,"006-05":2,"007-01":2,"007-02":1,"007-03":1,"007-04":4,"053-01":2,"053-02":2,"053-03":1,"003-01":4,"003-02":1,"011-02":4,"011-03":1,"019-01":2,"019-02":2,"012-01":2,"012-02":2,"012-03":1,"020-01":1,"020-02":2,"020-03":1,"013-01":1,"013-02":1,"013-03":1,"013-04":3});
export const clueKey=c=>c.classe+':'+[...c.familias_possiveis].sort().join(',');
export function expandedStock(official,rawVariants){
 const original=official.map(c=>c.id==='087-01'?{...c,abordagens:['ionica','metalica']}:c);
 const variants=rawVariants.map(c=>normalizeCard(c,c.familia));
 const catalog=[...original,...variants],ids=new Set(catalog.map(c=>c.id));
 if(original.length!==98||catalog.length!==100||ids.size!==100)throw Error('Catálogo de ensaio inesperado');
 const backs=['simples','duplo','enigmatico'],target=Object.fromEntries(backs.map(k=>[k,52]));
 const stock=original.map(c=>({...c,uid:c.id+'@1'}));
 const counts=Object.fromEntries(backs.map(k=>[k,stock.filter(c=>c.classe===k).length]));
 const extras=catalog.flatMap(c=>Array.from({length:(COUNTS[c.id]??1)-Number(original.some(o=>o.id===c.id))},(_,i)=>({c,copy:i+1+Number(original.some(o=>o.id===c.id))})));
 const used=new Map();
 for(const c of stock)used.set(c.id+':'+c.classe,1);
 for(const {c,copy} of extras){
  const options=backs.filter(k=>counts[k]<target[k]&&original.some(o=>o.familia===c.familia&&o.classe===k));
  options.sort((x,y)=>(used.get(c.id+':'+x)??0)-(used.get(c.id+':'+y)??0)||((target[y]-counts[y])-(target[x]-counts[x]))||backs.indexOf(x)-backs.indexOf(y));
  const k=options[0];if(!k)throw Error('Sem verso disponível');
  const sources=original.filter(o=>o.familia===c.familia&&o.classe===k).filter((o,i,all)=>all.findIndex(x=>clueKey(x)===clueKey(o))===i);
  sources.sort((x,y)=>stock.filter(o=>clueKey(o)===clueKey(x)).length-stock.filter(o=>clueKey(o)===clueKey(y)).length||clueKey(x).localeCompare(clueKey(y)));
  const b=sources[0];stock.push({...c,uid:c.id+'@'+copy,classe:k,verso:b.verso,arte_verso:b.arte_verso,backUrl:b.backUrl,familias_possiveis:[...b.familias_possiveis]});
  counts[k]++;used.set(c.id+':'+k,(used.get(c.id+':'+k)??0)+1);
 }
 if(stock.length!==156||new Set(stock.map(c=>c.uid)).size!==156||backs.some(k=>counts[k]!==52))throw Error('Estoque ou versos inválidos: '+JSON.stringify(counts));
 for(const c of catalog)if(stock.filter(o=>o.id===c.id).length!==(COUNTS[c.id]??1))throw Error('Quantidade incorreta: '+c.id);
 for(const c of stock)if(!c.familias_possiveis.includes(c.familia)||c.familias_possiveis.length!==({simples:1,duplo:2,enigmatico:7}[c.classe]))throw Error('Pista inválida: '+c.uid);
 return {catalog,stock,counts};
}
