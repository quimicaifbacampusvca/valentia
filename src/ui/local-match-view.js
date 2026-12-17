// Apresentação: produz HTML sem acesso a rede nem alteração de estado.
import { escapeHtml as esc } from './escape-html.js';

export function renderLocalMatch(s, selected, msg, recipes, card, TYPES, labels) {
  const p = s.players[s.active];
  return (
    '<section class="panel"><div class="row"><h2>' +
    (s.phase === 'finished'
      ? s.winner === null
        ? 'Baralho esgotado — sem vencedor'
        : esc(s.players[s.winner].name) + ' venceu!'
      : 'Vez de ' + esc(p.name)) +
    '</h2><button id="reset">Nova partida</button></div><p class="muted">' +
    (s.deck.length + (s.open ? 1 : 0)) +
    ' cartas restantes · modo local · protótipo</p><p class="message" role="status">' +
    esc(msg) +
    '</p></section>' +
    (s.phase === 'finished'
      ? ''
      : '<div class="table"><section class="panel"><h3>Mesa</h3><div class="row"><div>' +
        card(s.open) +
        '<p>Aberta</p></div><div>' +
        card(s.deck.at(-1), true) +
        '<p>Fechada</p></div></div></section><section class="panel"><h3>Jogada</h3>' +
        (s.phase === 'draw'
          ? '<p>Escolha o destinatário antes de comprar.</p><label for="target">Destinatário</label> <select id="target">' +
            s.players
              .map(
                (x, i) =>
                  '<option value="' +
                  i +
                  '" ' +
                  (i === s.active ? 'selected' : '') +
                  '>' +
                  esc(x.name) +
                  (i === s.active ? ' (você)' : '') +
                  '</option>',
              )
              .join('') +
            '</select><div class="row"><button id="open" ' +
            (!s.open ? 'disabled' : '') +
            '>Comprar aberta</button><button id="hidden" ' +
            (!s.deck.length ? 'disabled' : '') +
            '>Comprar fechada</button></div>'
          : '<p>Selecione cartas próprias para validar uma ligação.</p><div class="row"><button id="claim" class="primary" ' +
            (!selected.size ? 'disabled' : '') +
            '>Validar ligação</button><button id="end">Passar vez</button></div>') +
        '</section></div>') +
    '<div class="players">' +
    s.players
      .map(
        (x, i) =>
          '<section class="panel ' +
          (i === s.active ? 'active' : '') +
          '"><h3>' +
          esc(x.name) +
          '</h3><div class="scores">' +
          TYPES.map((t) => '<span>' + labels[t] + ': ' + x.scores[t] + '</span>').join('') +
          '</div><p class="muted">Cartas disponíveis: ' +
          x.hand.length +
          '</p><div class="hand">' +
          x.hand.map((c) => card(c, false, i === s.active && s.phase === 'build')).join('') +
          '</div><p class="muted">Conquistas: ' +
          (x.sets.map((a) => a.recipe.label).join(', ') || '—') +
          '</p></section>',
      )
      .join('') +
    '</div><details class="panel"><summary>Combinações disponíveis no protótipo</summary>' +
    TYPES.map(
      (t) =>
        '<h3>' +
        labels[t] +
        '</h3><p>' +
        recipes
          .filter((r) => r.type === t)
          .map((r) => r.label + ' (' + r.symbols.join(' + ') + ')')
          .join(' · ') +
        '</p>',
    ).join('') +
    '</details>'
  );
}
