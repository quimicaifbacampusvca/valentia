// Composição V2 homologada: PR 20, 6461 partidas. Não alterar as cópias ou pistas.
export const DECK_SIZE_BY_PLAYERS=Object.freeze({2:99,3:105,4:111,5:120,6:156});
export const DECK_COMPOSITION='progressive-v2';
const cuts={
 5:'019-01@1 003-02@1 011-03@1 088-01@1 004-02@1 050-03@1 007-01@1 083-01@1 016-01@1 084-02@1 016-03@1 053-01@1 003-01@2 011-02@2 011-02@3 001-04@3 012-01@2 012-02@2 006-01@2 006-01@3 007-04@2 007-04@3 008-01@3 008-01@4 008-02@2 008-03@3 009-01@2 009-01@3 035-01@2 009-02@2 035-02@2 053-02@2 009-03@2 013-04@2 013-04@3 006-05@2',
 4:'031-01@1 081-01@1 049-02@1 082-01@1 019-02@2 017-01@2 035-01@3 009-02@3 017-04@2',
 3:'005-02@1 031-03@1 081-03@1 050-01@1 014-02@1 051-01@1',
 2:'032-02@1 016-02@1 001-02@2 008-01@5 008-03@2 009-01@4'
};
export function selectOfficialDeck(stock,n){
 if(!Number.isInteger(n)||!Object.hasOwn(DECK_SIZE_BY_PLAYERS,n))throw Error('Sala de 2 a 6 jogadores.');
 const ids=new Set(stock.map(c=>c.uid));
 if(stock.length!==156||ids.size!==156||new Set(stock.map(c=>c.id)).size!==100)throw Error('Estoque oficial inválido.');
 const list=Array.from({length:6-n},(_,i)=>cuts[5-i].split(' ')).flat(),omit=new Set(list);
 if(omit.size!==list.length||list.some(uid=>!ids.has(uid)))throw Error('Retiradas inválidas.');
 const cards=stock.filter(c=>!omit.has(c.uid)),target=DECK_SIZE_BY_PLAYERS[n];
 if(cards.length!==target||new Set(cards.map(c=>c.simbolo)).size!==38||['simples','duplo','enigmatico'].some(k=>cards.filter(c=>c.classe===k).length!==target/3))throw Error('Composição V2 inválida.');
 return cards;
}
