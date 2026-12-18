// Inventário fixo. Os identificadores preservam a ordem usada nas simulações.
export const DECK_SIZE_BY_PLAYERS=Object.freeze({2:92,3:92,4:92,5:92,6:92});
export const DECK_COMPOSITION='fixo-92';
const uids=[
 "037-01@1",
 "055-01@1",
 "087-01@1",
 "003-01@1",
 "019-02@2",
 "011-03@1",
 "004-01@1",
 "038-01@1",
 "056-01@1",
 "088-01@1",
 "038-02@1",
 "013-03@1",
 "056-02@1",
 "012-03@1",
 "020-01@1",
 "005-01@1",
 "013-01@1",
 "031-01@1",
 "049-01@1",
 "009-02@1",
 "013-02@1",
 "016-02@1",
 "020-02@1",
 "081-02@1",
 "006-04@2",
 "081-01@1",
 "014-01@1",
 "032-01@1",
 "050-01@1",
 "082-01@1",
 "006-02@1",
 "037-02@1",
 "055-02@1",
 "050-02@1",
 "082-02@1",
 "006-04@1",
 "015-01@1",
 "033-01@1",
 "051-01@1",
 "083-01@1",
 "007-02@1",
 "015-03@1",
 "033-02@1",
 "051-02@1",
 "012-02@2",
 "034-01@1",
 "052-01@1",
 "084-01@1",
 "008-02@1",
 "034-02@1",
 "052-02@1",
 "084-02@1",
 "008-03@1",
 "052-03@1",
 "009-01@1",
 "017-02@1",
 "085-01@1",
 "017-04@1",
 "009-03@1",
 "001-02@2",
 "001-02@3",
 "001-02@4",
 "003-01@2",
 "003-01@3",
 "011-02@3",
 "011-02@1",
 "019-01@1",
 "001-03@2",
 "001-03@1",
 "001-04@2",
 "012-01@1",
 "020-02@2",
 "006-01@1",
 "007-01@2",
 "007-04@2",
 "007-04@4",
 "008-01@4",
 "008-01@5",
 "016-01@1",
 "008-02@2",
 "016-02@2",
 "009-01@2",
 "009-01@4",
 "035-01@2",
 "035-01@3",
 "053-01@2",
 "017-02@2",
 "035-02@2",
 "053-02@2",
 "017-04@2",
 "013-04@3",
 "006-05@1"
];
const backSource={'006-04@2':'006-05@2','055-02@1':'001-03@1','001-03@1':'055-02@1'};
export function selectOfficialDeck(stock,n){
 if(!Number.isInteger(n)||!Object.hasOwn(DECK_SIZE_BY_PLAYERS,n))throw Error('Sala de 2 a 6 jogadores.');
 const byUid=new Map(stock.map(c=>[c.uid,c]));
 if(stock.length!==156||byUid.size!==156)throw Error('Acervo incompleto.');
 const cards=uids.map(uid=>{
  const card=byUid.get(uid);
  if(!card)throw Error('Carta ausente: '+uid);
  const source=byUid.get(backSource[uid]);
  if(!source)return card;
  return {...card,...Object.fromEntries(['classe','verso','arte_verso','backUrl','familias_possiveis'].map(k=>[k,source[k]]))};
 });
 const simple=cards.filter(c=>c.classe==='simples');
 if(new Set(uids).size!==92||simple.length!==38||new Set(simple.map(c=>c.simbolo)).size!==38||
    ['duplo','enigmatico'].some(k=>cards.filter(c=>c.classe===k).length!==27)||
    cards.some(c=>!c.familias_possiveis.includes(c.familia)))throw Error('Inventário de 92 cartas inválido.');
 return cards;
}
