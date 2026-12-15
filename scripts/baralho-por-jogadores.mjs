// Composições experimentais por número de jogadores. Estoque original intacto.
export const DECK_SIZE_BY_PLAYERS=Object.freeze({2:99,3:105,4:111,5:120,6:156});
const cuts={
 5:'008-01@2 003-01@2 007-04@2 011-02@2 006-01@3 013-04@2 008-01@3 007-04@3 012-01@2 006-01@2 009-01@2 011-02@3 013-04@3 006-05@2 008-01@4 001-02@2 035-01@2 008-02@2 008-03@2 035-02@2 012-02@2 009-01@3 016-01@1 009-02@2 007-01@1 016-02@1 009-03@2 053-02@2 001-02@3 008-01@5 019-01@1 053-01@1 016-03@1 001-04@3 008-03@3 001-03@1',
 4:'008-02@3 019-02@2 017-01@2 035-01@3 017-02@2 017-03@2 009-02@3 017-04@2 004-02@1',
 3:'009-01@4 001-03@2 005-02@1 014-02@1 051-01@1 031-01@1',
 2:'001-02@4 088-01@1 032-02@1 083-01@1 049-02@1 081-03@1'
};
export function excludedUids(n){
 if(!Object.hasOwn(DECK_SIZE_BY_PLAYERS,n))throw Error('Mesa de 2 a 6 jogadores');
 return Array.from({length:6-n},(_,i)=>cuts[5-i].split(' ')).flat();
}
export function sizedStock(stock,n){
 const target=DECK_SIZE_BY_PLAYERS[n];
 const known=new Set(stock.map(c=>c.uid));
 if(stock.length!==156||known.size!==156)throw Error('Estoque original inválido');
 const omitted=excludedUids(n),omit=new Set(omitted);
 if(omit.size!==omitted.length||omitted.some(uid=>!known.has(uid)))throw Error('Retiradas inválidas');
 const result=stock.filter(c=>!omit.has(c.uid));
 if(result.length!==target||['simples','duplo','enigmatico'].some(k=>result.filter(c=>c.classe===k).length!==target/3))throw Error('Distribuição de versos inválida');
 if(new Set(result.map(c=>c.simbolo)).size!==38)throw Error('Elemento perdido');
 return result;
}
