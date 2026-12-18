import {selectOfficialDeck} from './baralho-progressivo.js';
// Cenas isoladas do manual. A montagem inicial de uma cena é um recorte
// didático de uma partida; as transições são executadas pelo motor oficial.
import {TYPES,LABELS,isLimited,start,startOfficialMatch,begin,give,place,reveal,move,match,confirmClaim,availableClaims,canMove,canDeferClaim,deferClaim,returnPending,destinations} from './mesa-teste.js';
export const MODULES=[
 {id:'objetivo',name:'Objetivo',icon:'trophy'},
 {id:'baralho',name:'Baralho',icon:'cards'},
 {id:'preparacao',name:'Preparação',icon:'users'},
 {id:'turno',name:'Turno',icon:'turn'},
 {id:'formacoes',name:'Formações',icon:'link'},
 {id:'realocacao',name:'Realocação',icon:'move'},
 {id:'estouro',name:'Estouro',icon:'burst'},
 {id:'encerramento',name:'Encerramento',icon:'finish'}
];
const rng=()=>.999999;
const fresh=(catalog,n=3)=>[92,156].includes(catalog.length)?startOfficialMatch(catalog,n,rng):start(catalog,n,rng,{manualClaims:true});
const all=s=>[...s.deck,...(s.open?[s.open]:[]),...s.discard,...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>TYPES.flatMap(k=>[...p.zones[k],...(p.wins[k]?.cards??[])]))];
export function assertStock(s){const cards=all(s);const total=s.initialCardCount??(isLimited(s)?92:98);if(cards.length!==total||new Set(cards.map(c=>c.uid)).size!==total)throw Error('Cena alterou o estoque oficial.');}
function take(s,id){if(s.directedOpen)id=({'017-01':'017-02','017-03':'017-04','003-02':'003-01'})[id]??id;const i=s.deck.findIndex(c=>c.id===id);if(i>=0)return s.deck.splice(i,1)[0];if(s.open?.id===id){const c=s.open;s.open=s.deck.pop()??null;return c;}throw Error('Carta indisponível: '+id);}
function top(s,id){const c=take(s,id);s.deck.push(c);}
function opened(s,id){const c=take(s,id);if(s.open)s.deck.push(s.open);s.open=c;}
function seed(s,type,ids,owner=0){s.players[owner].zones[type]=ids.map(id=>take(s,id));}
function won(s,type,ids,owner=0){const cards=ids.map(id=>take(s,id)),formed=match(type,cards);if(!formed)throw Error('Conquista inicial inválida: '+type);s.players[owner].wins[type]=formed;}
function openPhase(s,id,owner=0){opened(s,id);begin(s,rng);s.phase='open';s.closedRecipient=owner;}
function claim(s,owner,type,label){const hit=availableClaims(s,owner).find(c=>c.type===type&&(!label||c.formed.label===label));if(!hit)throw Error('Sem conquista '+type);confirmClaim(s,owner,type,hit.uids);}
const group=(label,cards,kind='cards',back=false)=>({label,cards:[...cards],kind,back});
const stat=(label,value)=>({label,value:String(value)});
const frame=(title,text,groups=[],stats=[],s=null)=>{if(s)assertStock(s);return {title,text,groups,stats,state:s?structuredClone(s):null};};
const score=(s,owner=0)=>TYPES.filter(k=>s.players[owner].wins[k]).length;
const wins=(s,owner=0)=>TYPES.map(k=>group(LABELS[k],s.players[owner].wins[k]?.cards??[],'conquest'));
const banks=(s,type,owner=0)=>group(LABELS[type],s.players[owner].zones[type]);
const piles=s=>[group('Fechada',s.deck.slice(-1),'pile',true),group('Aberta',s.open?[s.open]:[],'pile'),group('Descarte',s.discard.slice(-1),'pile',true)];
const counter=s=>[stat('Monte',s.deck.length),stat('Descarte',s.discard.length),stat('Pontos',score(s)+'/3')];
const demo=(id,label,frames)=>({id,label,frames});
const METAL=['003-01','012-01','020-01','013-01','019-01'],SALT=['011-02','017-01'],WATER=['001-02','008-01','001-03'];
function objective(c){
 const s=fresh(c),fs=[frame('Três categorias','Conquiste um ponto de cada categoria, em qualquer ordem.',wins(s),[stat('Pontos','0/3')],s)];
 for(const [type,ids] of [['metalica',METAL],['ionica',SALT],['covalente',WATER]]){
  seed(s,type,ids.slice(0,-1));if(s.phase==='handoff')openPhase(s,ids.at(-1));else{opened(s,ids.at(-1));s.phase='open';}
  give(s,0,rng,type);place(s,type);claim(s,0,type);
  fs.push(frame(score(s)===3?'Vitória!':'Conquista '+LABELS[type].toLowerCase(),score(s)===3?'A terceira categoria encerra a partida imediatamente.':'A formação confirmada vale um ponto e fica bloqueada.',wins(s),[stat('Pontos',score(s)+'/3')],s));
 }
 return demo('vitoria','Vitória',fs);
}
function deck(c){
 const sample=c.find(x=>x.id==='008-01');
 return [demo('frente','Frente',[frame('Anatomia da carta','Número atômico, família, símbolo, elétrons de valência e categorias permitidas.',[group('Frente', [sample],'detail')],[stat('Número atômico',sample.numero_atomico),stat('Família',sample.familia),stat('Elétrons de valência',sample.eletrons_valencia),stat('Categorias',sample.abordagens.map(k=>LABELS[k]).join(' · '))])]),
 ...['simples','duplo','enigmatico'].map((kind,i)=>{const x=c.find(x=>x.classe===kind);return demo(kind,['Simples','Duplo','Enigmático'][i],[frame('Pistas do verso',(kind==='simples'?'Uma família possível.':kind==='duplo'?'Duas famílias possíveis.':'Sete famílias possíveis: a identidade continua oculta.')+(c.length===92?' O baralho tem 38 simples, 27 duplas e 27 enigmáticas.':''),[group('Verso',[x],'detail',true)],[stat('Famílias possíveis',x.familias_possiveis.join(' · '))]),frame('Revelação','O verso não informa o elemento exato. Veja a frente em segredo antes de decidir.',[group('Frente',[x],'detail'),group('Verso',[x],'detail',true)])]);})];
}
function preparation(c,n){
 const s=[92,156].includes(c.length)?startOfficialMatch(c,n,rng,{manualClaims:true}):fresh(c,n);
 return demo('j'+n,n+' jogadores',[frame('Mesa inicial',(s.initialCardCount?'92 cartas para 2 a 6 jogadores, com 38 simples, 27 duplas e 27 enigmáticas. ':'Baralho histórico de 98 cartas. ')+'Bancadas vazias e uma carta aberta.',piles(s),[stat('Jogadores',n),stat('Monte fechado',s.deck.length),stat('Aberta',1),stat('Bancadas vazias',n)],s),frame('Bancada individual','Cada participante tem três categorias, com cinco posições de construção e uma conquista por categoria.',wins(s),[stat('Posições',15),stat('Conquistas',0)],s)]);
}
function turn(c){
 const s=fresh(c);opened(s,'001-02');top(s,'012-01');begin(s,rng);
 const fs=[frame('1 · Carta fechada','O jogador da vez vê a frente em segredo e decide se fica com a carta ou a entrega.',piles(s),[stat('Vez','J1'),stat('Destino','J2')],s)];
 give(s,1,rng);fs.push(frame('2 · Revelação','A carta fechada é revelada ao destinatário escolhido.',[group('J2 recebe',[s.pending.card],'detail')],[stat('Categorias',destinations(s).map(k=>LABELS[k]).join(' · '))],s));
 place(s,'ionica');fs.push(frame('3 · Incorporar','O destinatário escolhe a categoria. Na fechada com uma única categoria permitida e disponível, a incorporação é automática.',[banks(s,'ionica',1),...piles(s).slice(1,2)],[stat('Realocação',canMove(s,1)?'J2':'—')],s));
 give(s,2,rng,'covalente');fs.push(frame('4 · Carta aberta','Escolha o destinatário e fixe a categoria compatível da carta aberta. Pode ser a mesma pessoa, outro jogador ou você.',[group('J3 recebe',[s.pending.card],'detail'),banks(s,'ionica',1)],[stat('Realocação',isLimited(s)?'J3':'J2 e J3')],s));
 place(s,'covalente');fs.push(frame('5 · Incorporar e validar','A aberta exige confirmação. O dono valida as formações disponíveis, inclusive após a fechada.',[banks(s,'ionica',1),banks(s,'covalente',2)],[],s));
 reveal(s,rng);fs.push(frame('6 · Próxima vez','Revele a próxima carta aberta e passe a vez. No modo local, passe também o dispositivo.',piles(s),[stat('Vez','J'+(s.active+1)),stat('Turno',s.turn)],s));
 return demo('ciclo','Ciclo completo',fs);
}
function formation(c,type,ids,label,description){
 const s=fresh(c);seed(s,type,ids.slice(0,-1));openPhase(s,ids.at(-1));
 const fs=[frame('Em construção',description,[banks(s,type),group('Carta aberta',[s.open])],counter(s),s)];
 give(s,0,rng,type);place(s,type);fs.push(frame('Formação disponível','O dono confirma a formação válida. A ordem e as variantes das cartas precisam ser compatíveis.',[banks(s,type)],counter(s),s));
 claim(s,0,type,label);fs.push(frame('Conquista confirmada','As cartas passam para a área de conquista, na horizontal. Não podem ser realocadas.',[group(s.players[0].wins[type].label,s.players[0].wins[type].cards,'conquest')],counter(s),s));
 return demo(type,LABELS[type],fs);
}
function rearrange(c){
 const s=fresh(c);seed(s,'covalente',['001-02','001-03','008-01']);openPhase(s,'019-01');
 const fs=[frame('Reorganizar','Na janela permitida, troque as posições das cartas em construção.',[banks(s,'covalente')],[stat('Realocação',canMove(s,0)?'Permitida':'Bloqueada')],s)];
 move(s,0,'covalente',s.players[0].zones.covalente[1].uid,'covalente',null,2);
 fs.push(frame('Ordem corrigida','O motor reavalia a bancada após o movimento: H–O–H permite a formação da água.',[banks(s,'covalente')],counter(s),s));claim(s,0,'covalente','H₂O');fs.push(frame('Cartas fixadas','Conquistas não podem ser movidas, trocadas ou reordenadas.',[group('H₂O',s.players[0].wins.covalente.cards,'conquest')],counter(s),s));return demo('ordem','Posições',fs);
}
function reallocate(c,swap=false){
 const s=fresh(c);seed(s,'ionica',['012-01']);if(swap)seed(s,'metalica',['013-01']);openPhase(s,'001-02');
 const fs=[frame(swap?'Troca entre categorias':'Realocar carta','Só as cartas em construção podem mudar de categoria, se ambas as categorias forem compatíveis.',[banks(s,'ionica'),banks(s,'metalica')],[stat('Realocação','Permitida')],s)];
 move(s,0,'ionica',s.players[0].zones.ionica[0].uid,'metalica',swap?s.players[0].zones.metalica[0].uid:null);
 fs.push(frame(swap?'Troca concluída':'Movimento concluído',swap?'As duas cartas precisam ser compatíveis com seus novos destinos.':'A categoria de origem perde a carta; a categoria de destino recebe a carta.',[banks(s,'ionica'),banks(s,'metalica')],counter(s),s));
 return demo(swap?'troca':'mover',swap?'Trocar':'Mover',fs);
}
function windowDemo(c){
 const s=fresh(c);opened(s,'001-02');top(s,'012-01');begin(s,rng);
 const fs=[frame('Antes da distribuição','Nenhum jogador pode realocar nesta fase.',piles(s),[stat('Realocação','Bloqueada')],s)];
 give(s,1,rng);place(s,'ionica');fs.push(frame('Decisão da aberta','O destinatário da fechada incorporada pode realocar.',[banks(s,'ionica',1)],[stat('Pode realocar','J2')],s));
 give(s,2,rng,'covalente');fs.push(frame('Aberta entregue','Os dois destinatários podem realocar até a incorporação da aberta. Na validação, somente o dono da formação pode realocar.',[banks(s,'ionica',1),group('J3 recebe',[s.pending.card])],[stat('Pode realocar','J2 e J3')],s));
 place(s,'covalente');fs.push(frame('Aberta incorporada','A janela de realocação encerra; cartas conquistadas continuam bloqueadas.',[banks(s,'ionica',1),banks(s,'covalente',2)],[stat('Realocação','Bloqueada')],s));return demo('janela','Quando?',fs);
}
function limitedWindow(c){
 const s=fresh(c);opened(s,'001-02');top(s,'012-01');seed(s,'ionica',['020-01'],2);begin(s,rng);
 const fs=[frame('Antes da distribuição','A realocação está bloqueada.',piles(s),[stat('Realocação','Bloqueada')],s)];
 give(s,1,rng);place(s,'ionica');fs.push(frame('Fechada incorporada','Receber a fechada não dá direito à realocação.',[banks(s,'ionica',1)],[stat('Realocação','Bloqueada')],s));
 give(s,2,rng,'covalente');fs.push(frame('Aberta entregue','O destinatário pode mover uma carta própria em construção para outra categoria compatível com vaga, exceto a reservada, antes de incorporá-la. Vale também quando o jogador entrega a carta a si mesmo.',[banks(s,'ionica',2),group('J3 recebe',[s.pending.card])],[stat('Realocação','J3 · 1 disponível')],s));
 place(s,'covalente');fs.push(frame('Aberta incorporada','A oportunidade não utilizada expira. Conquistas permanecem bloqueadas.',[banks(s,'ionica',2),banks(s,'covalente',2)],[stat('Realocação','Bloqueada')],s));
 return demo('janela','Quando?',fs);
}
function limitedMove(c){
 const s=fresh(c);seed(s,'ionica',['012-01','020-01']);seed(s,'metalica',['013-01']);openPhase(s,'001-02');give(s,0,rng,'covalente');
 const fs=[frame('Uma transferência opcional','O destinatário pode escolher uma carta em construção compatível com outra categoria.',[banks(s,'ionica'),banks(s,'metalica')],[stat('Realocação','1 disponível')],s)];
 move(s,0,'ionica',s.players[0].zones.ionica[0].uid,'metalica');
 fs.push(frame('Transferência concluída','A carta vai ao fim da categoria de destino. Não há troca, reordenação ou segunda transferência nesta entrega.',[banks(s,'ionica'),banks(s,'metalica')],[stat('Realocação','Utilizada')],s));
 place(s,'covalente');fs.push(frame('Incorporar a aberta','Depois da incorporação, não é mais possível realocar.',[banks(s,'metalica'),banks(s,'covalente')],counter(s),s));return demo('mover','Transferir',fs);
}
function limitedOrder(c){
 const s=fresh(c);seed(s,'covalente',['001-02','008-01']);openPhase(s,'001-03');give(s,0,rng,'covalente');
 const fs=[frame('Planeje a ordem','A nova carta entra no fim da bancada. Não é possível reordenar as cartas existentes.',[banks(s,'covalente'),group('Carta recebida',[s.pending.card])],counter(s),s)];
 place(s,'covalente');fs.push(frame('H–O–H','A sequência compatível permite validar a água.',[banks(s,'covalente')],counter(s),s));
 claim(s,0,'covalente','H₂O');fs.push(frame('Cartas fixadas','As cartas conquistadas não podem ser realocadas.',[group('H₂O',s.players[0].wins.covalente.cards,'conquest')],counter(s),s));return demo('ordem','Posições',fs);
}
function burst(c,kind){
 const s=fresh(c);
 if(kind==='duplicidade'){
  won(s,'metalica',['038-01','056-01','031-01','003-02','012-02']);won(s,'ionica',SALT);
  seed(s,'metalica',METAL.slice(0,-1));openPhase(s,METAL.at(-1));
  const fs=[frame('Ponto metálico existente','Uma nova formação da mesma categoria não vale um segundo ponto.',[group('Conquista anterior',s.players[0].wins.metalica.cards,'conquest'),banks(s,'metalica'),group('Nova carta',[s.open])],counter(s),s)];
  give(s,0,rng,'metalica');place(s,'metalica');fs.push(frame('Segunda formação válida','Ao confirmar novamente, ocorre duplicidade.',[group('Conquista anterior',s.players[0].wins.metalica.cards,'conquest'),banks(s,'metalica')],counter(s),s));claim(s,0,'metalica');
  fs.push(frame('Estouro por duplicidade','As duas formações metálicas vão ao descarte. O ponto iônico permanece.',[group('Descarte',s.discard,'discard',true),group('NaCl preservado',s.players[0].wins.ionica.cards,'conquest')],counter(s),s));return demo(kind,'Duplicidade',fs);
 }
 const ids=kind==='saturacao'?['017-02','017-03','009-01','035-01','053-01']:['035-01','012-02','012-01','008-02'];
 won(s,'ionica',SALT);seed(s,'ionica',ids.slice(0,-1));openPhase(s,ids.at(-1));
 const fs=[frame(kind==='saturacao'?'Quatro cartas sem formação':'Trecho com proporção incompatível',kind==='saturacao'?'A quinta carta pode saturar a categoria se não houver formação válida.':'Uma proporção incompatível pode permanecer em construção.',[banks(s,'ionica'),group('Carta aberta',[s.open]),group('NaCl preservado',s.players[0].wins.ionica.cards,'conquest')],counter(s),s)];
 give(s,0,rng,'ionica');place(s,'ionica');const expected=kind==='saturacao'?'saturation':'excess-electronic';if(kind==='saturacao'&&s.motions.at(-1)?.kind!==expected)throw Error('Cena não reproduziu '+expected);
 fs.push(frame(kind==='saturacao'?'Estouro por saturação':'Construção preservada',kind==='saturacao'?'Cinco cartas sem formação válida são descartadas. O ponto anterior permanece.':'As quatro cartas e o ponto anterior permanecem. Não há descarte por excesso eletrônico.',[group('Descarte',s.discard,'discard',true),banks(s,'ionica'),group('NaCl preservado',s.players[0].wins.ionica.cards,'conquest')],counter(s),s));
 return demo(kind,kind==='saturacao'?'Saturação':'Excesso eletrônico',fs);
}
function recycle(c){
 const s=fresh(c);s.discard=s.deck.splice(0);const fs=[frame('Monte esgotado','No primeiro esgotamento, embaralhe só o descarte. É o segundo e último embaralhamento, contando a preparação.',piles(s),counter(s),s)];
 begin(s,rng);fs.push(frame('Monte reabastecido','As cartas abertas, em construção e conquistadas não entram na reciclagem.',piles(s),counter(s),s));return demo('reciclagem','Reposição',fs);
}
function end(){
 // Condição de término, sem inventar uma distribuição de cartas
 // em bancadas acima dos limites. A transição é testada no motor.
 return demo('sem-vencedor','Coesão',[frame('Segundo esgotamento','Encerre sem novo embaralhamento. Some apenas conquistas mantidas. Se não houver vitória convencional, ligação de hidrogênio vale 3, forças de London valem 2, dipolo-dipolo, iônica e metálica valem 1 cada. A maior soma vence. Somatórios máximos iguais empatam.',[])]);

}
export function buildRules(catalog){
 return MODULES.map(m=>({...m,demos:({
 objetivo:()=>[objective(catalog)],baralho:()=>deck(catalog.length===156?selectOfficialDeck(catalog,2):catalog),
 preparacao:()=>[2,3,4,5,6].map(n=>preparation(catalog,n)),turno:()=>[turn(catalog)],
 formacoes:()=>[formation(catalog,'metalica',METAL,'Rede metálica','Cinco cartas metálicas compatíveis formam uma rede.'),formation(catalog,'ionica',SALT,'NaCl','Monte a proporção iônica homologada com cartas compatíveis.'),formation(catalog,'covalente',WATER,'H₂O','Monte ligações covalentes com as variantes, posições e exceções homologadas.')],
 realocacao:()=>[92,156].includes(catalog.length)?[limitedWindow(catalog),limitedMove(catalog),limitedOrder(catalog)]:[windowDemo(catalog),reallocate(catalog),reallocate(catalog,true),rearrange(catalog)],
 estouro:()=>['saturacao','duplicidade','eletronico'].map(k=>burst(catalog,k)),
 encerramento:()=>[objective(catalog),recycle(catalog),end(catalog)]
 })[m.id]()}));
}
