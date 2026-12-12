// Apresentação: produz HTML sem acesso a rede nem alteração de estado.
import { escapeHtml as esc } from './escape-html.js';

export function renderOnlineMatch(room, selection, notice, card, labels) {
  const s = room.state,
    mine = s?.active === room.seat,
    playing = s && s.phase !== 'finished';
  return (
    '<section class="panel"><div class="row"><h2>Sala ' +
    esc(room.code) +
    '</h2><button id="copy">Copiar código</button><button id="invite">Copiar convite</button><button id="exit">Sair da tela</button></div><p id="notice" role="status">' +
    esc(notice) +
    '</p></section>' +
    (!s
      ? '<section class="panel"><h3>Aguardando jogadores (' +
        room.members.length +
        '/6)</h3><p>' +
        room.members.map(esc).join(' · ') +
        '</p>' +
        (room.host
          ? '<button id="begin" ' +
            (room.members.length < 2 ? 'disabled' : '') +
            '>Iniciar partida</button>'
          : '<p>Aguardando o anfitrião.</p>') +
        '</section>'
      : '<section class="panel"><h2>' +
        (!playing
          ? s.winner === null
            ? 'Baralho esgotado'
            : esc(s.players[s.winner].name) + ' venceu!'
          : 'Vez de ' + esc(s.players[s.active].name)) +
        '</h2><p>' +
        s.remaining +
        ' cartas restantes · ' +
        (mine ? 'Seu turno' : 'Aguarde') +
        '</p><div class="row"><div>' +
        card(s.open) +
        '<p>Aberta</p></div><div>' +
        card(s.hint, true) +
        '<p>Fechada</p></div></div>' +
        (playing && mine
          ? s.phase === 'draw'
            ? '<label>Destinatário <select id="target">' +
              s.players
                .map(
                  (p, i) =>
                    '<option value="' +
                    i +
                    '" ' +
                    (i === room.seat ? 'selected' : '') +
                    '>' +
                    esc(p.name) +
                    '</option>',
                )
                .join('') +
              '</select></label><div class="row"><button id="open" ' +
              (!s.open ? 'disabled' : '') +
              '>Comprar aberta</button><button id="hidden" ' +
              (!s.hint ? 'disabled' : '') +
              '>Comprar fechada</button></div>'
            : '<div class="row"><button id="claim" ' +
              (!selection.size ? 'disabled' : '') +
              '>Validar ligação</button><button id="end">Passar vez</button></div>'
          : '') +
        '</section><div class="players">' +
        s.players
          .map(
            (p, i) =>
              '<section class="panel ' +
              (i === s.active ? 'active' : '') +
              '"><h3>' +
              esc(p.name) +
              (i === room.seat ? ' (você)' : '') +
              '</h3><div class="scores">' +
              Object.entries(labels)
                .map(([k, v]) => '<span>' + v + ': ' + p.scores[k] + '</span>')
                .join('') +
              '</div><div class="hand">' +
              p.hand
                .map((c) => card(c, false, mine && i === room.seat && s.phase === 'build'))
                .join('') +
              '</div><p>' +
              p.sets.map((x) => esc(x.recipe.label)).join(' · ') +
              '</p></section>',
          )
          .join('') +
        '</div>')
  );
}
