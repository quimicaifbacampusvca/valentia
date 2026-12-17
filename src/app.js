import {mountVictory} from './ui/victory-view.js';
import { start, draw, claim, endTurn, TYPES } from './engine.js';
import { arrangeMatch, arrangePreparation } from './workspace.js';
const root = document.querySelector('#app');
import { escapeHtml as esc } from './ui/escape-html.js';
import { renderLocalMatch } from './ui/local-match-view.js';

const labels = { metalica: 'Metálica', ionica: 'Iônica', covalente: 'Covalente' };
let deck,
  recipes,
  s,
  selected = new Set(),
  msg = '';
const points = [
  [50, 25],
  [79, 51],
  [50, 78],
  [21, 51],
  [60, 25],
  [79, 61],
  [60, 78],
];
const singles = [
  [50, 25],
  [79, 56],
  [50, 78],
  [21, 56],
];
function dots(n) {
  const coords =
    n <= 4
      ? singles.slice(0, n)
      : [
          [45, 25],
          [79, 51],
          [45, 78],
          [21, 56],
          [55, 25],
          [79, 61],
          [55, 78],
        ].slice(0, n);
  return coords
    .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="2.5" fill="#514454"/>')
    .join('');
}
function card(c, back = false, selectable = false) {
  if (!c) return '<p>Sem carta</p>';
  const mark = back
    ? '<svg viewBox="0 0 100 140" aria-hidden="true"><path d="M4 4 Q65 25 50 70 Q35 115 96 136 M96 4 Q35 25 50 70 Q65 115 4 136" stroke="#fff8ed" stroke-width="1.4" fill="none"/><circle cx="50" cy="70" r="30" fill="none" stroke="#fff8ed"/>' +
      Array.from({ length: c.valence }, (_, i) => {
        const a = (i * 2 * Math.PI) / c.valence - Math.PI / 2;
        return (
          '<circle cx="' +
          (50 + 30 * Math.cos(a)) +
          '" cy="' +
          (70 + 30 * Math.sin(a)) +
          '" r="2.8" fill="#fff8ed"/>'
        );
      }).join('') +
      '<text x="50" y="84" text-anchor="middle" font-family="Georgia" font-size="39" fill="#fff8ed">V</text></svg>'
    : '<svg viewBox="0 0 100 140" aria-hidden="true"><text x="9" y="15" font-size="11" fill="#42394a">' +
      c.z +
      '</text><text x="91" y="15" text-anchor="end" font-size="11" fill="#42394a">' +
      c.family +
      '</text><text x="50" y="68" text-anchor="middle" font-family="Georgia" font-size="30" fill="#42394a">' +
      c.symbol +
      '</text>' +
      dots(c.valence) +
      '<text x="50" y="100" text-anchor="middle" font-size="9" fill="#42394a">' +
      c.name +
      '</text><text x="50" y="120" text-anchor="middle" font-size="9" fill="#42394a">' +
      c.valence +
      ' e⁻ de valência</text></svg>';
  const cls = 'card ' + (back ? 'back ' : '') + (selected.has(c.id) ? 'selected' : '');
  const label = back
    ? 'Carta fechada da família ' + c.family
    : c.name + ', ' + c.valence + ' elétrons de valência';
  return selectable
    ? '<button class="' +
        cls +
        '" style="--family:' +
        c.color +
        '" data-card="' +
        c.id +
        '" aria-label="' +
        label +
        '" aria-pressed="' +
        selected.has(c.id) +
        '">' +
        mark +
        '</button>'
    : '<div class="' +
        cls +
        '" style="--family:' +
        c.color +
        '" role="img" aria-label="' +
        label +
        '">' +
        mark +
        '</div>';
}
function setup() {
  s = null;
  root.innerHTML =
    '<section class="panel"><h2>Configurar partida</h2><div class="row"><label for="count">Jogadores</label><select id="count">' +
    [2, 3, 4, 5, 6].map((n) => '<option>' + n + '</option>').join('') +
    '</select></div><div id="names" class="player-fields"></div><button id="start" class="primary">Iniciar partida</button></section>';
  arrangePreparation(root);
  const count = document.querySelector('#count'),
    names = document.querySelector('#names');
  const values = [];
  function fields() {
    names.querySelectorAll('input').forEach((n, i) => (values[i] = n.value));
    names.replaceChildren();
    for (let i = 0; i < Number(count.value); i++) {
      const l = document.createElement('label');
      l.textContent = 'Jogador ' + (i + 1);
      const input = document.createElement('input');
      input.maxLength = 32;
      input.value = values[i] ?? 'Jogador ' + (i + 1);
      l.append(input);
      names.append(l);
    }
  }
  count.onchange = fields;
  fields();
  document.querySelector('#start').onclick = () => {
    const n = [...names.querySelectorAll('input')].map(
      (v, i) => v.value.trim() || 'Jogador ' + (i + 1),
    );
    s = start(deck, n.length);
    s.players.forEach((p, i) => (p.name = n[i]));
    selected.clear();
    msg = '';
    render();
  };
}
function render() {
  root.innerHTML = renderLocalMatch(s, selected, msg, recipes, card, TYPES, labels);
  arrangeMatch(root);
  if(s.phase==='finished')mountVictory(root,s,c=>card(c),{mode:'local'});
  const on = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.onclick = fn;
  };
  on('reset', () => {
    if (confirm('Iniciar outra partida?')) setup();
  });
  for (const source of ['open', 'hidden'])
    on(source, () => {
      const t = Number(document.querySelector('#target').value);
      const c = draw(s, source, t);
      msg = c.name + ' foi entregue a ' + s.players[t].name;
      render();
    });
  root.querySelectorAll('[data-card]').forEach(
    (b) =>
      (b.onclick = () => {
        const id = b.dataset.card;
        selected.has(id) ? selected.delete(id) : selected.add(id);
        render();
      }),
  );
  on('claim', () => {
    try {
      const r = claim(s, [...selected], recipes);
      selected.clear();
      msg = r.label + ' — +1 ponto ' + labels[r.type].toLowerCase();
    } catch (e) {
      msg = e.message;
    }
    render();
  });
  on('end', () => {
    endTurn(s);
    selected.clear();
    msg = '';
    render();
  });
}
try {
  [deck, recipes] = await Promise.all(
    ['data/deck.json', 'data/recipes.json'].map(async (path) => {
      const r = await fetch(path);
      if (!r.ok) throw Error('Falha ao carregar ' + path);
      return r.json();
    }),
  );
  setup();
} catch (e) {
  root.textContent = e.message;
}

document.querySelectorAll('.nav-header a').forEach((a) =>
  a.addEventListener('click', (e) => {
    if (
      s &&
      s.phase !== 'finished' &&
      !confirm('Sair da partida local? O progresso não será salvo.')
    )
      e.preventDefault();
  }),
);
