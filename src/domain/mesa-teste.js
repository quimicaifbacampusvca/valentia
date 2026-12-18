import {matchPositionedModels,positionedContinuation,electronicExcess} from './formation-matcher.js';
import {recyclingResult} from './reciclagem-limite.js';
import {selectOfficialDeck,DECK_COMPOSITION} from './baralho-progressivo.js';
// Motor compartilhado da mesa local e da sala online.
export const TYPES = ['metalica', 'ionica', 'covalente'];
export const LABELS = { metalica: 'Metálica', ionica: 'Iônica', covalente: 'Covalente' };
const MAX = 5;
export const RULES_VERSION='limited-v1';
export const isLimited=s=>s?.rulesVersion===RULES_VERSION;
export const isOfficialStock=catalog=>Array.isArray(catalog)&&catalog.length===156&&new Set(catalog.map(c=>c.uid)).size===156&&new Set(catalog.map(c=>c.id)).size===100&&['simples','duplo','enigmatico'].every(k=>catalog.filter(c=>c.classe===k).length===52);
// Histórico público limitado; nenhuma identidade do monte ainda fechado é publicada.
export function recordMotion(s,kind,legs){
  if(!legs.length)return;
  s.motionSeq=(s.motionSeq??0)+1;
  s.motions=[...(s.motions??[]),{seq:s.motionSeq,turn:s.turn,kind,legs:legs.map(({card,from,to,back=false})=>({uid:card.uid,frontUrl:card.frontUrl,backUrl:card.backUrl,name:card.nome,from,to,back:back||to.kind==='discard'}))}].slice(-64);
  s.__audit?.("motion",s,s.motions.at(-1));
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
  return matchPositionedModels(type,cards);
}
export function shuffle(cards, random=Math.random) {
  const a=[...cards];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
export function makeDeck(catalog,n,random=Math.random,{deckSize='single'}={}) {
  if(!Number.isInteger(n)||n<2||n>6) throw Error('Sala de 2 a 6 jogadores.');
  if(catalog.length===92&&new Set(catalog.map(c=>c.uid)).size===92)return shuffle(catalog.map(c=>({...c})),random);
  if(isOfficialStock(catalog)){
    if(!['single',DECK_COMPOSITION].includes(deckSize))throw Error('Composição oficial inválida, sem reforços.');
    const selected=deckSize===DECK_COMPOSITION?selectOfficialDeck(catalog,n):catalog;
    return shuffle(selected.map(c=>({...c})),random);
  }
  if(deckSize===DECK_COMPOSITION)throw Error('A composição homologada exige o estoque oficial completo.');
  const composition=deckSize??'single';
  if(!['single','reinforced','double'].includes(composition))throw Error('Composição de baralho inválida.');
  // Acervo histórico: uma instância de cada variante oficial.
  // O Fr integra a composição de 98 testada com a permissão didática
  // iônica/metálica já aprovada; a arte/legenda definitiva continua pendente.
  const base=catalog.map(c=>c.id==='087-01'&&!c.abordagens.length?{...c,abordagens:['ionica','metalica']}:c).filter(c=>c.abordagens.length);
  // Composições alternativas são opções explícitas dos ensaios, nunca do lobby.
  const reinforced=['001-02','007-04','008-01'];
  const count=c=>composition==='single'?1:composition==='reinforced'?1+Number(reinforced.includes(c.id)):2;
  const copies=base.flatMap(c=>Array.from({length:count(c)},(_,i)=>({...c,uid:c.id+'@'+(i+1)})));
  return shuffle(copies,random);
}
const newPlayer=i=>({name:'Jogador '+(i+1),zones:Object.fromEntries(TYPES.map(t=>[t,[]])),wins:Object.fromEntries(TYPES.map(t=>[t,null]))});
export function start(catalog,n,random=Math.random,options={}) {
  const deck=makeDeck(catalog,n,random,options);
  return {...(options.deckSize===DECK_COMPOSITION?{deckComposition:DECK_COMPOSITION,initialCardCount:deck.length}:{}),...(isOfficialStock(catalog)||catalog.length===92?{rulesVersion:RULES_VERSION,relocationUsedTurn:null}:{}),players:Array.from({length:n},(_,i)=>newPlayer(i)),deck,open:deck.pop(),discard:[],motionSeq:0,motions:[],active:0,phase:'handoff',pending:null,closedRecipient:null,winner:null,manualClaims:options.manualClaims===true,claimReview:null,recycles:0,...(options.endAfterTwoExhaustions===true?{endAfterTwoExhaustions:true}:{}),turn:1,message:'Confirme o jogador da vez.'};
}
// Entrada oficial compartilhada pelo modo local e pelo servidor de salas novas.
export function startOfficialMatch(catalog,n,random=Math.random,options={}){
 if(!isOfficialStock(catalog)&&!(catalog.length===92&&new Set(catalog.map(c=>c.uid)).size===92))throw Error('Estoque oficial completo obrigatório.');
 return {...start(catalog,n,random,{...options,deckSize:DECK_COMPOSITION,manualClaims:true,endAfterTwoExhaustions:true}),directedOpen:true};
}
function refill(s,random=Math.random){
  if(!s.deck.length&&s.endAfterTwoExhaustions&&s.recycles>=1)return;
  if(!s.deck.length&&s.discard.length){s.__audit?.("before-refill",s);s.deck=shuffle(s.discard,random);s.discard=[];s.recycles=(s.recycles??0)+1;s.__audit?.("after-refill",s);}
}
function take(s,random=Math.random){refill(s,random);return s.deck.pop()??null;}
function finishIfWon(s){
  const i=s.players.findIndex(p=>TYPES.every(t=>p.wins[t]));
  if(i>=0){s.winner=i;s.phase='finished';s.message=s.players[i].name+' venceu!';}
}
// Ordem: formação válida (incluindo exceções) >
// saturação > formação incompleta. A duplicidade depende da conquista anterior.
// Maior trecho válido primeiro; empate: menor índice da bancada. Uma
// montagem maior já iniciada pode reservar suas cartas até ficar completa.
// Nunca selecionar cartas que pulam uma posição ocupada.
export function findPositionedFormation(type,cards,{protect=true}={}){
  if(type==='metalica'){
    const formed=match(type,cards);return formed?{formed,start:0,length:cards.length}:null;
  }
  const complete=match(type,cards);if(complete)return {formed:complete,start:0,length:cards.length};
  if(protect&&positionedContinuation(type,cards))return null;
  for(let length=Math.min(5,cards.length-1);length>=2;length--)for(let start=0;start+length<=cards.length;start++){
    const formed=match(type,cards.slice(start,start+length));if(formed)return {formed,start,length};
  }
  return null;
}
export function classifyFormation(type,cards){
  if(!TYPES.includes(type)||cards.some(c=>!c.abordagens?.includes(type))||new Set(cards.map(c=>c.uid)).size!==cards.length)throw Error('Formação inválida.');
  const hit=findPositionedFormation(type,cards);if(hit)return {kind:'conquest',...hit};
  if(type==='metalica'&&cards.length>MAX)return {kind:'excess-metallic',start:0,length:cards.length};
  // Preservar um prefixo de montagem maior, mesmo havendo uma subformação
  // teoricamente possível se o motor mudasse a posição das cartas.
  if(type!=='metalica'&&positionedContinuation(type,cards))return {kind:'incomplete'};
  // Sem descarte antecipado por excesso eletrônico.
  // Formação inválida permanece em construção até a saturação da bancada.
  if(cards.length>=MAX)return {kind:'saturation',start:0,length:cards.length};
  return {kind:'incomplete'};
}
function award(s,p,t,formed,indices){
  const owner=s.players.indexOf(p);
  if(p.wins[t]){
    const previous=p.wins[t].cards;
    s.discard.push(...previous,...formed.cards);
    recordMotion(s,'burst',[...previous.map((card,index)=>({card,from:{kind:'conquest',owner,type:t,index},to:pile('discard')})),...formed.cards.map(card=>({card,from:bank(owner,t,indices.get(card.uid)),to:pile('discard')}))]);
    p.wins[t]=null;s.__audit?.('loss',s,{owner,type:t,label:formed.label,previousUids:previous.map(c=>c.uid),duplicateUids:formed.cards.map(c=>c.uid)});s.message='Estouro por duplicidade: '+LABELS[t]+'.';
  }else{
    p.wins[t]=formed;s.__audit?.('gain',s,{owner,type:t,label:formed.label,modelId:formed.modelId??null,uids:formed.cards.map(c=>c.uid)});s.message='Conquista: '+formed.label+'.';
  }
}
function evaluate(s,p,t) {
  const original=[...p.zones[t]],indices=new Map(original.map((c,i)=>[c.uid,i]));
  if(s.manualClaims&&formationChoices(t,original).length){s.message='Formação disponível para sua validação.';return;}
  const result=classifyFormation(t,original),owner=s.players.indexOf(p);
  if(result.kind==='incomplete')return;
  if(result.kind==='conquest'){
    // Selecionar trechos disjuntos no arranjo original. Não criar uma ligação
    // artificial atravessando a lacuna deixada por uma conquista nesta ação.
    const claimed=new Set(),formations=[];
    function collect(segment){
      const hit=findPositionedFormation(t,segment,{protect:true});if(!hit)return;
      formations.push(hit.formed);for(const c of hit.formed.cards)claimed.add(c.uid);
      collect(segment.slice(0,hit.start));collect(segment.slice(hit.start+hit.length));
    }
    collect(original);
    p.zones[t]=original.filter(c=>!claimed.has(c.uid));
    for(const formed of formations)award(s,p,t,formed,indices);
    return;
  }
  const cards=original.slice(result.start,result.start+result.length),discarded=new Set(cards.map(c=>c.uid));
  p.zones[t]=original.filter(c=>!discarded.has(c.uid));s.discard.push(...cards);
  recordMotion(s,result.kind,cards.map(card=>({card,from:bank(owner,t,indices.get(card.uid)),to:pile('discard')})));
  s.message=result.kind==='saturation'?'Saturação: '+LABELS[t]+' sem formação válida.':result.kind==='excess-metallic'?'Estouro: limite metálico excedido.':'Estouro: excesso eletrônico em '+LABELS[t]+' ('+result.excess.label+').';
}
// A escolha pertence ao dono, mas a legalidade continua autoritativa.
export function formationChoices(type,cards){
  if(!TYPES.includes(type))return [];
  const out=[];
  for(let length=Math.min(MAX,cards.length);length>=2;length--)for(let start=0;start+length<=cards.length;start++){
    const formed=match(type,cards.slice(start,start+length));
    if(formed)out.push({type,start,length,formed,uids:formed.cards.map(c=>c.uid)});
  }
  return out;
}
export function availableClaims(s,owner){
  const p=s.players[owner];return p?TYPES.flatMap(t=>formationChoices(t,p.zones[t])):[];
}
export function canDeferClaim(s,owner){
  return !!s.manualClaims&&s.phase==='claim'&&s.claimReview?.owner===owner&&TYPES.every(t=>s.players[owner].zones[t].length<MAX);
}
function offerClaim(s,owner){
  if(!s.manualClaims||s.phase==='finished'||s.phase==='claim'||!availableClaims(s,owner).length)return;
  s.claimReview={owner,next:s.phase};s.phase='claim';s.message='Confirme uma formação ou mantenha as cartas em construção.';
}
function resumeClaim(s){
  const next=s.claimReview.next;s.claimReview=null;s.phase=next;
}
export function deferClaim(s,owner){
  if(!canDeferClaim(s,owner))throw Error('Somente o dono pode adiar; uma bancada cheia precisa ser resolvida.');
  resumeClaim(s);s.message='Formação mantida em construção.';
}
export function confirmClaim(s,owner,type,uids){
  if(!s.manualClaims||s.phase!=='claim'||s.claimReview?.owner!==owner)throw Error('Somente o dono pode validar nesta etapa.');
  if(!Array.isArray(uids)||uids.length<2||uids.length>MAX||new Set(uids).size!==uids.length)throw Error('Seleção inválida.');
  const p=s.players[owner],choices=formationChoices(type,p.zones[type]??[]);
  const hit=choices.find(c=>c.uids.length===uids.length&&c.uids.every((uid,i)=>uid===uids[i]));
  if(!hit)throw Error('A seleção não forma uma ligação válida nas posições atuais.');
  const original=p.zones[type],indices=new Map(original.map((c,i)=>[c.uid,i])),used=new Set(uids);
  p.zones[type]=original.filter(c=>!used.has(c.uid));
  award(s,p,type,hit.formed,indices);finishIfWon(s);
  if(s.phase==='finished'){s.claimReview=null;return;}
  if(!availableClaims(s,owner).length)resumeClaim(s);
}
// Encerrar no limite do turno, sem interromper
// uma distribuição/validação já em andamento. Vitória normal tem prioridade.
function finishAfterRecycling(s){
 if(!s.endAfterTwoExhaustions||s.recycles<1||s.deck.length||s.phase!=='handoff')return false;
 const result=recyclingResult(s.players);
 s.winner=result.winner;s.finishReason=result.reason;s.recyclingResult=result;s.phase='finished';
 s.message=result.winner===null?'Empate pelo critério de coesão no segundo esgotamento.':s.players[result.winner].name+' venceu'+(result.reason==='vitoria'?'!':' por coesão no segundo esgotamento.');
 s.message+=' '+result.rows.map(r=>s.players[r.seat].name+' ('+r.score+')').join(' · ');
 return true;
}
export function begin(s,random=Math.random){
  if(s.phase!=='handoff')throw Error('Fase incorreta.');
  s.closedRecipient=null;
  if(finishAfterRecycling(s))return;
  refill(s,random);
  if(s.deck.length){s.phase='hidden';s.message='Escolha o destinatário da carta fechada.';}
  else if(s.open){s.phase='open';s.message='Monte sem cartas; distribua a carta aberta.';}
  else{s.phase='finished';s.winner=null;s.message='Partida encerrada sem vencedor: não há cartas disponíveis no monte, descarte ou mesa.';}
}
// Regra da mesa: categoria da aberta fixada pelo remetente.
export function senderDestinations(p,c){
 return c.abordagens.filter(t=>p.zones[t].length<MAX||(t==='metalica'&&p.zones[t].length===MAX)||p.zones[t].some(x=>x.abordagens.some(to=>to!==t&&p.zones[to].length<MAX)));
}
export function give(s,target,random=Math.random,lockedType=null){
  if(!['hidden','open'].includes(s.phase)||!s.players[target])throw Error('Distribuição inválida.');
  const phase=s.phase;
  if(s.directedOpen&&phase==='open'&&s.open){
   const legal=senderDestinations(s.players[target],s.open);
   if(lockedType===null)throw Error('Categoria aberta obrigatória.');
   else if(!legal.includes(lockedType))throw Error('Categoria definida pelo remetente indisponível.');
  }
  const c=phase==='hidden'?take(s,random):s.open;
  if(!c){s.phase=phase==='hidden'?'open':'reveal';return;}
  if(phase==='open')s.open=null;
  s.pending={card:c,target,next:phase==='hidden'?'open':'reveal',...(s.directedOpen&&phase==='open'?{lockedType}: {})};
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
  return card.abordagens.filter(t=>(!s.directedOpen||s.pending.next!=='reveal'||s.pending.lockedType===t)&&(s.players[target].zones[t].length<MAX||(t==='metalica'&&s.players[target].zones[t].length===MAX)));
}
export function place(s,t) {
  if(s.phase!=='recipient'||!destinations(s).includes(t))throw Error('Destino indisponível.');
  const {card,target,next}=s.pending;
  const p=s.players[target];const index=p.zones[t].length;p.zones[t].push(card);recordMotion(s,'place',[{card,from:pending(target),to:bank(target,t,index)}]);if(next==='open')s.closedRecipient=target;s.pending=null;s.phase=next;
  s.message='Carta incorporada.';evaluate(s,p,t);finishIfWon(s);offerClaim(s,target);
}
// Só para permitir continuação do ensaio quando todas as zonas autorizadas estão cheias.
// Não descarta conquistas nem inventa um estouro químico.
export function returnPending(s){
  if(s.phase!=='recipient'||destinations(s).length||s.directedOpen&&s.pending?.lockedType)throw Error('Há destino disponível ou categoria fixada.');
  const {card,target,next}=s.pending;recordMotion(s,'return',[{card,from:pending(target),to:pile('hidden'),back:true}]);s.deck.unshift(card);s.pending=null;s.phase=next;
  s.message='Sem espaço: carta devolvida ao fundo (regra provisória de teste).';
}
export function reveal(s,random=Math.random){
  if(s.phase!=='reveal')throw Error('Distribua as duas cartas antes.');
  s.closedRecipient=null;s.open=take(s,random);if(s.open)recordMotion(s,'reveal',[{card:s.open,from:pile('hidden'),to:pile('open'),back:true}]);s.active=(s.active+1)%s.players.length;s.turn++;s.phase='handoff';
  s.message='Passe o dispositivo ao próximo jogador.';
  finishAfterRecycling(s);
}
// Somente durante a decisão/alocação da carta aberta: destinatário que
// efetivamente incorporou a fechada e destinatário já definido da aberta.
export function canMove(s,owner){
  if(!Number.isInteger(owner)||!s.players[owner])return false;
  if(isLimited(s))return s.phase==='recipient'&&s.pending?.next==='reveal'&&s.pending.target===owner&&s.relocationUsedTurn!==s.turn;
  if(s.phase==='claim')return s.claimReview?.owner===owner;
  if(s.phase==='open')return s.closedRecipient===owner;
  if(s.phase==='recipient'&&s.pending?.next==='reveal')return s.closedRecipient===owner||s.pending.target===owner;
  return false;
}
export function move(s,owner,from,uid,to,swapUid=null,position=null){
  if(!canMove(s,owner))throw Error(isLimited(s)?'Realocação disponível apenas uma vez ao destinatário da carta aberta, antes da incorporação.':'Realocação disponível apenas aos destinatários durante a decisão da carta aberta.');
  if(!TYPES.includes(from)||!TYPES.includes(to))throw Error('Movimento inválido.');
  const p=s.players[owner];if(!p)throw Error('Jogador inválido.');const a=p.zones[from],b=p.zones[to],i=a.findIndex(c=>c.uid===uid),c=a[i];
  if(!c||!c.abordagens.includes(to))throw Error('Carta bloqueada ou incompatível.');
  if(s.directedOpen&&s.pending?.next==='reveal'){
    const locked=s.pending.lockedType;if(!locked||to===locked)throw Error('A categoria fixada não pode receber realocação.');
    if(!destinations(s).length&&from!==locked)throw Error('É necessário liberar o destino fixado.');
  }
  if(isLimited(s)){
    if(from===to||swapUid!==null||(position!==null&&position!==b.length))throw Error('Realocação única: sem troca ou reordenação, somente ao fim de outra categoria.');
    if(b.length>=MAX)throw Error('Sem espaço.');
    s.relocationUsedTurn=s.turn;
  }
  if(from===to){
    if(!Number.isInteger(position)||position<0||position>=a.length)throw Error('Posição indisponível.');
    const other=a[position];[a[i],a[position]]=[a[position],a[i]];if(i!==position)recordMotion(s,'reorder',[{card:c,from:bank(owner,from,i),to:bank(owner,to,position)},{card:other,from:bank(owner,to,position),to:bank(owner,from,i)}]);s.message='Ordem reorganizada.';evaluate(s,p,from);finishIfWon(s);offerClaim(s,owner);return;
  }
  if(swapUid!==null){
    const j=b.findIndex(x=>x.uid===swapUid),d=b[j];
    if(!d||!d.abordagens.includes(from))throw Error('Troca incompatível.');
    a[i]=d;b[j]=c;recordMotion(s,'swap',[{card:c,from:bank(owner,from,i),to:bank(owner,to,j)},{card:d,from:bank(owner,to,j),to:bank(owner,from,i)}]);
  }else{
    if(b.length>=MAX)throw Error('Sem espaço.');
    const j=Number.isInteger(position)?Math.max(0,Math.min(position,b.length)):b.length;a.splice(i,1);b.splice(j,0,c);recordMotion(s,'move',[{card:c,from:bank(owner,from,i),to:bank(owner,to,j)}]);
  }
  s.message='Movimentação realizada.';evaluate(s,p,from);evaluate(s,p,to);finishIfWon(s);offerClaim(s,owner);
}
