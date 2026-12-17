export const TOPICS=['Elementos e propriedades','Dueto e octeto','Ligação iônica','Ligação covalente','Ligação metálica','Aplicação no Valentia'];
export const PROPERTIES={
 en:{label:'Eletronegatividade',direction:'↗',description:'Tendência de atrair densidade eletrônica em uma ligação. Em geral, aumenta para cima e para a direita.'},
 radius:{label:'Raio atômico',direction:'↙',description:'O tamanho do átomo geralmente aumenta para baixo e para a esquerda.'},
 ionization:{label:'Energia de ionização',direction:'↗',description:'Energia necessária para remover um elétron de um átomo isolado. Em geral, aumenta para cima e para a direita.'},
 metallic:{label:'Caráter metálico',direction:'↙',description:'A tendência ao comportamento metálico geralmente aumenta para baixo e para a esquerda.'},
 valence:{label:'Elétrons de valência',direction:'→',description:'Nos grupos representativos do jogo, o número de elétrons de valência corresponde à família.'}
};
export function period(z){return [2,10,18,36,54,86,118].findIndex(n=>z<=n)+1;}
export function catalogElements(catalog){
 const elements=new Map();
 for(const card of catalog){if(!elements.has(card.simbolo))elements.set(card.simbolo,{card,symbol:card.simbolo,period:period(card.numero_atomico),family:Number(card.familia[0]),count:0});elements.get(card.simbolo).count++;}
 return [...elements.values()].sort((a,b)=>a.card.numero_atomico-b.card.numero_atomico);
}
export const IONIC_STEPS=[
 ['Átomos neutros','O sódio tem baixa energia de ionização; o cloro atrai fortemente densidade eletrônica.'],
 ['Transferência eletrônica','O modelo representa a perda de um elétron pelo sódio e seu recebimento pelo cloro.'],
 ['Atração eletrostática','Na⁺ e Cl⁻ se atraem. No sólido, os íons formam uma rede cristalina; não moléculas isoladas de NaCl.']
];
export const COVALENT={1:{symbol:'H',formula:'H₂',pairs:1,lone:0},2:{symbol:'O',formula:'O₂',pairs:2,lone:2},3:{symbol:'N',formula:'N₂',pairs:3,lone:1}};

export const APPLICATIONS=[
 {key:'water',id:'C-H2O',formula:'H₂O',name:'Água',type:'Covalente',description:'Duas ligações simples O–H. O oxigênio conserva dois pares livres. O encaixe das cartas é uma adaptação didática, não o ângulo molecular.'},
 {key:'salt',id:'I-NaCl',formula:'NaCl',name:'Cloreto de sódio',type:'Iônica',description:'O sódio perde um elétron e o cloro o recebe. As cartas ilustram a proporção 1:1 dos íons; o sal sólido forma uma rede cristalina.'},
 {key:'alloy',id:'metal-sn-pb',formula:'Sn–Pb',name:'Solda estanho-chumbo',type:'Metálica',description:'Cinco cartas metálicas compatíveis formam um ponto. A rede esquemática mostra elétrons deslocalizados; a liga não possui fórmula molecular fixa nem proporção experimental definida pelas cartas.'}
];
