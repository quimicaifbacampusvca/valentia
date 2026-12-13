import {matchModels,electronicExcess} from './formation-matcher.js';
// Motor isolado da arena experimental. Não é homologação química definitiva.
export const TYPES = ['metalica', 'ionica', 'covalente'];
export const LABELS = { metalica: 'Metálica', ionica: 'Iônica', covalente: 'Covalente' };
const MAX = 5;
// Histórico público limitado; nenhuma identidade do monte ainda fechado é publicada.
export function recordMotion(s,kind,legs){
  if(!legs.length)return;
  s.motionSeq=(s.motionSeq??0)+1;
  s.motions=[...(s.motions??[]),{seq:s.motionSeq,turn:s.turn,kind,legs:legs.map(({card,from,to,back=false})=>({uid:card.uid,frontUrl:card.frontUrl,backUrl:card.backUrl,name:card.nome,from,to,back}))}].slice(-64);
}
const bank=(owner,type,index)=>({kind:'group',owner,type,index});
const pending=owner=>({kind:'recipient',owner});
const pile=kind=>({kind});
export const RECIPES = [
  ['ionica', 'NaCl', [['011-02'], ['017-01','017-02','017-03','017-04']]],
  ['ionica', 'MgO', [['012-02','012-03'], ['008-02','008-03']]],
  ['ionica', 'K₂O', [['019-01','019-02'], ['008-01'], ['019-01','019-02']]],
  ['covalente', 'H₂', [['001-02','001-03','001-04'], ['001-02','001-03','001-04']]],
  ['covalente', 'O₂', [['008-02','008-03'], ['008-02','008-03']]],
  ['covalente', 'N₂', [['007-04'], ['007-04']]],
  ['covalente', 'H₂O', [['001-02','001-03','001-04'], ['008-01'], ['001-02','001-03','001-04']]],
  ['covalente', 'CH₄', [['006-01'], ...Array.from({length:4},()=>['001-02','001-03','001-04'])]],
  ['covalente', 'H₂O₂', [['001-02','001-03','001-04'], ['008-01'], ['008-01'], ['001-02','001-03','001-04']]],
];
export function match(type, cards) {
  if (!TYPES.includes(type) || new Set(cards.map(c=>c.uid)).size!==cards.length || cards.some(c=>!c.abordagens.includes(type))) return null;
  if (type === 'metalica') return cards.length===5 ? {label:'Rede metálica', cards:[...cards]} : null;
  for (const [kind,label,slots] of RECIPES) {
    if (kind!==type || slots.length!==cards.length) continue;
    function assign(i, remaining) {
      if(i===slots.length) return [];
      for (const c of remaining) if(slots[i].includes(c.id)) {
        const tail=assign(i+1,remaining.filter(x=>x.uid!==c.uid));
        if(tail) return [c,...tail];
      }
      return null;
    }
    const ordered=assign(0,cards);
    if(ordered) return {label,cards:ordered};
  }
  return matchModels(type,cards);
}
export function shuffle(cards, random=Math.random) {
  const a=[...cards];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
export function makeDeck(catalog,n,random=Math.random,{deckSize=null}={}) {
  if(!Number.isInteger(n)||n<2||n>6) throw Error('Sala de 2 a 6 jogadores.');
  // Reserva provisória por jogador: H adicional para CH4, N triplo adicional para N2.
  const base=catalog.filter(c=>c.abordagens.length);
  const reinforced=['001-02','007-04','008-01'];
  const count=c=>deckSize==='single'?1:deckSize==='reinforced'?1+Number(reinforced.includes(c.id)):deckSize==='double'?2:n*(reinforced.includes(c.id)?2:1);
  if(deckSize!==null&&!['single','reinforced','double'].includes(deckSize))throw Error('Composição de baralho inválida.');
  const copies=base.flatMap(c=>Array.from({length:count(c)},(_,i)=>({...c,uid:c.id+'@'+(i+1)})));
  return shuffle(copies,random);
}
const newPlayer=i=>({name:'Jogador '+(i+1),zones:Object.fromEntries(TYPES.map(t=>[t,[]])),wins:Object.fromEntries(TYPES.map(t=>[t,null]))});
export function start(catalog,n,random=Math.random,options={}) {
  const deck=makeDeck(catalog,n,random,options);
  return {players:Array.from({length:n},(_,i)=>newPlayer(i)),deck,open:deck.pop(),discard:[],motionSeq:0,motions:[],active:0,phase:'handoff',pending:null,closedRecipient:null,winner:null,recycles:0,turn:1,message:'Confirme o jogador da vez.'};
}
function refill(s,random=Math.random){
  if(!s.deck.length&&s.discard.length){s.deck=shuffle(s.discard,random);s.discard=[];s.recycles=(s.recycles??0)+1;}
}
function take(s,random=Math.random){refill(s,random);return s.deck.pop()??null;}
function finishIfWon(s){
  const i=s.players.findIndex(p=>TYPES.every(t=>p.wins[t]));
  if(i>=0){s.winner=i;s.phase='finished';s.message=s.players[i].name+' venceu!';}
}
// Ordem: formação válida (incluindo exceções) > excesso comprovável >
// saturação > formação incompleta. A duplicidade depende da conquista anterior.
export function classifyFormation(type,cards){
  if(!TYPES.includes(type)||cards.some(c=>!c.abordagens?.includes(type))||new Set(cards.map(c=>c.uid)).size!==cards.length)throw Error('Formação inválida.');
  const formed=match(type,cards);if(formed)return {kind:'conquest',formed};
  if(type==='metalica'&&cards.length>MAX)return {kind:'excess-metallic'};
  const excess=electronicExcess(type,cards);if(excess)return {kind:'excess-electronic',excess};
  if(cards.length>=MAX)return {kind:'saturation'};
  return {kind:'incomplete'};
}
function evaluate(s,p,t) {
  const result=classifyFormation(t,p.zones[t]),owner=s.players.indexOf(p);
  if(result.kind==='incomplete')return;
  if(result.kind!=='conquest'){
    const cards=p.zones[t];p.zones[t]=[];s.discard.push(...cards);
    recordMotion(s,result.kind,cards.map((card,index)=>({card,from:bank(owner,t,index),to:pile('discard')})));
    s.message=result.kind==='saturation'?'Saturação: '+LABELS[t]+' sem formação válida.':result.kind==='excess-metallic'?'Estouro: limite metálico excedido.':'Estouro: excesso eletrônico em '+LABELS[t]+' ('+result.excess.label+').';
    return;
  }
  const formed=result.formed;
  p.zones[t]=[];
  if(p.wins[t]){
    const previous=p.wins[t].cards;
    s.discard.push(...previous,...formed.cards);
    recordMotion(s,'burst',[...previous.map((card,index)=>({card,from:{kind:'conquest',owner,type:t,index},to:pile('discard')})),...formed.cards.map((card,index)=>({card,from:bank(owner,t,index),to:pile('discard')}))]);
    p.wins[t]=null;s.message='Estouro por duplicidade: '+LABELS[t]+'.';
  }else{
    p.wins[t]=formed;s.message='Conquista: '+formed.label+'.';
  }
}
export function begin(s,random=Math.random){
  if(s.phase!=='handoff')throw Error('Fase incorreta.');
  s.closedRecipient=null;
  refill(s,random);
  if(s.deck.length){s.phase='hidden';s.message='Escolha o destinatário da carta fechada.';}
  else if(s.open){s.phase='open';s.message='Monte sem cartas; distribua a carta aberta.';}
  else{s.phase='finished';s.winner=null;s.message='Partida encerrada sem vencedor: não há cartas disponíveis no monte, descarte ou mesa.';}
}
export function give(s,target,random=Math.random){
  if(!['hidden','open'].includes(s.phase)||!s.players[target])throw Error('Distribuição inválida.');
  const phase=s.phase;
  const c=phase==='hidden'?take(s,random):s.open;
  if(!c){s.phase=phase==='hidden'?'open':'reveal';return;}
  if(phase==='open')s.open=null;
  s.pending={card:c,target,next:phase==='hidden'?'open':'reveal'};
  s.phase='recipient';s.message='Destinatário: '+s.players[target].name+'.';
  recordMotion(s,'give',[{card:c,from:pile(phase),to:pending(target),back:phase==='hidden'}]);
  const options=destinations(s);
  // A carta aberta exige confirmação, inclusive quando só há uma categoria.
  // O destinatário tem oportunidade de gerenciar suas formações antes de incorporá-la.
  if(phase==='hidden'&&c.abordagens.length===1&&options.length===1) place(s,options[0]);
}
export function destinations(s){
  if(!s.pending)return [];
  const {card,target}=s.pending;
  return card.abordagens.filter(t=>s.players[target].zones[t].length<MAX||(t==='metalica'&&s.players[target].zones[t].length===MAX));
}
export function place(s,t) {
  if(s.phase!=='recipient'||!destinations(s).includes(t))throw Error('Destino indisponível.');
  const {card,target,next}=s.pending;
  const p=s.players[target];const index=p.zones[t].length;p.zones[t].push(card);recordMotion(s,'place',[{card,from:pending(target),to:bank(target,t,index)}]);if(next==='open')s.closedRecipient=target;s.pending=null;s.phase=next;
  s.message='Carta incorporada.';evaluate(s,p,t);finishIfWon(s);
}
// Só para permitir continuação do ensaio quando todas as zonas autorizadas estão cheias.
// Não descarta conquistas nem inventa um estouro químico.
export function returnPending(s){
  if(s.phase!=='recipient'||destinations(s).length)throw Error('Há destino disponível.');
  const {card,target,next}=s.pending;recordMotion(s,'return',[{card,from:pending(target),to:pile('hidden'),back:true}]);s.deck.unshift(card);s.pending=null;s.phase=next;
  s.message='Sem espaço: carta devolvida ao fundo (regra provisória de teste).';
}
export function reveal(s,random=Math.random){
  if(s.phase!=='reveal')throw Error('Distribua as duas cartas antes.');
  s.closedRecipient=null;s.open=take(s,random);if(s.open)recordMotion(s,'reveal',[{card:s.open,from:pile('hidden'),to:pile('open'),back:true}]);s.active=(s.active+1)%s.players.length;s.turn++;s.phase='handoff';
  s.message='Passe o dispositivo ao próximo jogador.';
}
// Somente durante a decisão/alocação da carta aberta: destinatário que
// efetivamente incorporou a fechada e destinatário já definido da aberta.
export function canMove(s,owner){
  if(!Number.isInteger(owner)||!s.players[owner])return false;
  if(s.phase==='open')return s.closedRecipient===owner;
  if(s.phase==='recipient'&&s.pending?.next==='reveal')return s.closedRecipient===owner||s.pending.target===owner;
  return false;
}
export function move(s,owner,from,uid,to,swapUid=null,position=null){
  if(!canMove(s,owner))throw Error('Realocação disponível apenas aos destinatários durante a decisão da carta aberta.');
  if(!TYPES.includes(from)||!TYPES.includes(to))throw Error('Movimento inválido.');
  const p=s.players[owner];if(!p)throw Error('Jogador inválido.');const a=p.zones[from],b=p.zones[to],i=a.findIndex(c=>c.uid===uid),c=a[i];
  if(!c||!c.abordagens.includes(to))throw Error('Carta bloqueada ou incompatível.');
  if(from===to){
    if(!Number.isInteger(position)||position<0||position>=a.length)throw Error('Posição indisponível.');
    const other=a[position];[a[i],a[position]]=[a[position],a[i]];if(i!==position)recordMotion(s,'reorder',[{card:c,from:bank(owner,from,i),to:bank(owner,to,position)},{card:other,from:bank(owner,to,position),to:bank(owner,from,i)}]);s.message='Ordem reorganizada.';return;
  }
  if(swapUid!==null){
    const j=b.findIndex(x=>x.uid===swapUid),d=b[j];
    if(!d||!d.abordagens.includes(from))throw Error('Troca incompatível.');
    a[i]=d;b[j]=c;recordMotion(s,'swap',[{card:c,from:bank(owner,from,i),to:bank(owner,to,j)},{card:d,from:bank(owner,to,j),to:bank(owner,from,i)}]);
  }else{
    if(b.length>=MAX)throw Error('Sem espaço.');
    const j=Number.isInteger(position)?Math.max(0,Math.min(position,b.length)):b.length;a.splice(i,1);b.splice(j,0,c);recordMotion(s,'move',[{card:c,from:bank(owner,from,i),to:bank(owner,to,j)}]);
  }
  s.message='Movimentação realizada.';evaluate(s,p,from);evaluate(s,p,to);finishIfWon(s);
}
