export const TYPES = ['metalica', 'ionica', 'covalente'];
const key = (symbols) => [...symbols].sort().join('|');
export function shuffle(cards, random = Math.random) {
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function start(cards, count, random = Math.random) {
  if (!Number.isInteger(count) || count < 2 || count > 6) throw Error('Escolha 2 a 6 jogadores.');
  const deck = shuffle(cards, random);
  return {
    deck,
    open: deck.pop() ?? null,
    players: Array.from({ length: count }, (_, i) => ({
      name: 'Jogador ' + (i + 1),
      hand: [],
      scores: { metalica: 0, ionica: 0, covalente: 0 },
      sets: [],
    })),
    active: 0,
    phase: 'draw',
    winner: null,
    last: null,
  };
}
export function draw(s, source, target) {
  if (s.phase !== 'draw' || !Number.isInteger(target) || !s.players[target])
    throw Error('Jogada indisponível.');
  if (!['open', 'hidden'].includes(source)) throw Error('Fonte inválida.');
  const card = source === 'open' ? s.open : s.deck.at(-1);
  if (!card) throw Error('Fonte vazia.');
  if (source === 'open') s.open = s.deck.pop() ?? null;
  else s.deck.pop();
  s.players[target].hand.push(card);
  s.last = { card, target };
  s.phase = 'build';
  return card;
}
export function match(cards, recipes) {
  return recipes.find((r) => key(r.symbols) === key(cards.map((c) => c.symbol))) ?? null;
}
export function claim(s, ids, recipes) {
  if (s.phase !== 'build') throw Error('Compre primeiro.');
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length)
    throw Error('Seleção inválida.');
  const p = s.players[s.active],
    selected = ids.map((id) => p.hand.find((c) => c.id === id));
  if (selected.some((c) => !c)) throw Error('Carta não pertence ao jogador.');
  const r = match(selected, recipes);
  if (!r) throw Error('Combinação não consta no catálogo de teste.');
  p.hand = p.hand.filter((c) => !ids.includes(c.id));
  p.scores[r.type]++;
  p.sets.push({ recipe: r, cards: selected });
  if (TYPES.every((t) => p.scores[t] > 0)) {
    s.winner = s.active;
    s.phase = 'finished';
  }
  return r;
}
export function endTurn(s) {
  if (s.phase !== 'build') throw Error('Compre antes de passar.');
  if (!s.deck.length && !s.open) {
    s.phase = 'finished';
    return;
  }
  s.active = (s.active + 1) % s.players.length;
  s.phase = 'draw';
  s.last = null;
}
