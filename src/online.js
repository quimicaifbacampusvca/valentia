import {mountArena} from './arena.js';
import {openConsent} from './analytics/consent-view.js';
import {mountVictory} from './ui/victory-view.js';
import { rpc, configured } from './online-client.js';
import { arrangeMatch } from './workspace.js';
import { roomCodeFrom, invitationUrl } from './room-invite.js';
const root = document.querySelector('#app');
import { escapeHtml as esc } from './ui/escape-html.js';
import {renderEntry,renderLobby,preview,joinContext} from './ui/preparation-view.js';
import { renderOnlineMatch } from './ui/online-match-view.js';
let room = null,
  busy = false,
  selection = new Set(),
  notice = '',
  timer;
let arena=null;
const labels = { metalica: 'Metálica', ionica: 'Iônica', covalente: 'Covalente' };
function card(c, back = false, selectable = false) {
  if (!c) return '<p>Sem carta</p>';
  const n = c.valence,
    dots =
      n <= 4
        ? [
            [50, 25],
            [79, 56],
            [50, 78],
            [21, 56],
          ].slice(0, n)
        : [
            [45, 25],
            [79, 51],
            [45, 78],
            [21, 56],
            [55, 25],
            [79, 61],
            [55, 78],
          ].slice(0, n);
  const mark = back
    ? '<circle cx="50" cy="70" r="30" fill="none" stroke="#fff8ed"/><text x="50" y="84" text-anchor="middle" font-family="Georgia" font-size="39" fill="#fff8ed">V</text>' +
      Array.from(
        { length: n },
        (_, i) =>
          '<circle cx="' +
          (50 + 30 * Math.cos((i * 2 * Math.PI) / n - Math.PI / 2)) +
          '" cy="' +
          (70 + 30 * Math.sin((i * 2 * Math.PI) / n - Math.PI / 2)) +
          '" r="2.8" fill="#fff8ed"/>',
      ).join('')
    : '<text x="8" y="15" font-size="11">' +
      c.z +
      '</text><text x="92" y="15" text-anchor="end" font-size="11">' +
      esc(c.family) +
      '</text><text x="50" y="68" text-anchor="middle" font-size="30" font-family="Georgia">' +
      esc(c.symbol) +
      '</text>' +
      dots.map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="2.5"/>').join('') +
      '<text x="50" y="100" text-anchor="middle" font-size="9">' +
      esc(c.name) +
      '</text>';
  const tag = selectable ? 'button' : 'div';
  return (
    '<' +
    tag +
    ' class="card ' +
    (back ? 'back ' : '') +
    (selection.has(c.id) ? 'selected' : '') +
    '" style="--family:' +
    esc(c.color) +
    '" ' +
    (selectable ? 'data-card="' + esc(c.id) + '" aria-pressed="' + selection.has(c.id) + '"' : '') +
    ' aria-label="' +
    esc(back ? 'Carta fechada ' + c.family : c.name) +
    '"><svg viewBox="0 0 100 140" fill="#42394a">' +
    mark +
    '</svg></' +
    tag +
    '>'
  );
}
function status() {
  const e = document.querySelector('#notice');
  if (e) e.textContent = notice;
}
function entry() {
  arena?.dispose();arena=null;document.body.classList.remove('mesa-body');delete root.dataset.roomRevision;delete root.dataset.roomPhase;delete root.dataset.roomTurn;delete root.dataset.roomActive;
  const invitation = roomCodeFrom(location.hash) || roomCodeFrom(location.search);
  let mode = invitation || new URLSearchParams(location.search).get('modo')==='entrar' ? 'join' : 'create';
  root.innerHTML=renderEntry();
  const code = document.querySelector('#code');
  code.value = invitation;
  function update() {
    document.querySelector('#create-mode').setAttribute('aria-pressed', String(mode === 'create'));
    document.querySelector('#join-mode').setAttribute('aria-pressed', String(mode === 'join'));
    document.querySelector('#code-field').hidden = mode !== 'join';
    code.required = mode === 'join';
    document.querySelector('#vp-entry-title').textContent=mode==='create'?'Criar partida':'Entrar na partida';
    const context=root.querySelector('#vp-context');context.innerHTML=mode==='create'?preview():joinContext();
    root.querySelector('.vp-entry').dataset.mode=mode;
    document.querySelector('#entry-submit').textContent =
      mode === 'create' ? 'Criar sala' : 'Entrar na sala';
  }
  function switchMode(next){
    mode=next;
    const url=new URL(location.href);
    url.hash='';
    url.searchParams.set('modo',mode==='join'?'entrar':'criar');
    history.replaceState(null,'',url);
    update();
  }
  document.querySelector('#create-mode').onclick=()=>switchMode('create');
  document.querySelector('#join-mode').onclick=()=>switchMode('join');
  document.querySelector('#entry-form').onsubmit = (e) => {
    e.preventDefault();
    const name = document.querySelector('#name').value.trim();
    if (name.length < 2) {
      notice = 'Apelido: 2 a 32 caracteres.';
      status();
      return;
    }
    if (mode === 'join') {
      const value = roomCodeFrom(code.value);
      if (!value) {
        notice = 'Código de sala inválido.';
        status();
        return;
      }
      act('join', { name }, value);
    } else act('create', { name });
  };
  update();
  if (!configured) {
    notice = 'Modo online ainda não configurado no Supabase.';
    root.querySelectorAll('button').forEach((b) => (b.disabled = true));
  }
  status();
}
async function act(action, payload = {}, code = room?.code) {
  // A revisão pertence à interface em que o usuário clicou. Não repetir
  // automaticamente uma compra/movimento contra um estado diferente.
  const expected=room?.revision;
  for(let i=0;busy&&i<100;i++)await new Promise(resolve=>setTimeout(resolve,50));
  if(busy){notice='Sincronização em curso. Tente novamente.';status();return false;}
  busy=true;
  try{
    const mutating=action!=='read'&&action!=='create'&&action!=='join';
    if(mutating&&room?.revision!==expected){
      notice='A partida mudou. Confira a mesa e repita a jogada.';status();return false;
    }
    const next=await rpc(action,code,payload,expected);
    room=next;sessionStorage.setItem('valentia.room',room.code);
    // Links de entrada não devem impedir retomada após o ingresso bem-sucedido.
    if(action==='create'||action==='join'){const url=new URL(location.href);url.searchParams.delete('modo');url.searchParams.delete('sala');url.hash='';history.replaceState(null,'',url);}
    selection.clear();notice='';render();return true;
  }catch(e){
    if(e.status===409&&room?.code){
      try{const next=await rpc('read',room.code);if(next.revision>=room.revision){room=next;selection.clear();render();}}catch{}
      notice='Jogada simultânea: mesa sincronizada quando disponível. Confira e tente novamente.';
    }else notice=e.message;
    status();return false;
  }finally{busy=false;}
}
async function poll(){
  if(!room||busy||document.hidden||room.state?.phase==='finished')return;
  busy=true;
  try{
    const next=await rpc('read',room.code);
    if(next.revision>room.revision){room=next;selection.clear();render();}
    if(notice.startsWith('Conexão interrompida:')){notice='';status();}
  }catch(e){notice='Conexão interrompida: '+e.message;status();}
  finally{busy=false;}
}
function render() {
  root.dataset.roomRevision=String(room.revision);
  root.dataset.roomPhase=room.state?.phase??'lobby';
  root.dataset.roomTurn=String(room.state?.turn??0);
  root.dataset.roomActive=String(room.state?.active??-1);
  const s = room.state,
    mine = s?.active === room.seat,
    playing = s && s.phase !== 'finished';
  if(s?.protocol==='arena-v2'){
    if(arena){arena.update(s);status();return;}
    root.innerHTML='<div class="row"><strong>Sala '+esc(room.code)+'</strong><button id="exit">Sair</button><span id="notice" role="status"></span></div><div id="mesa"></div>';
    document.body.classList.add('mesa-body');
    root.querySelector('#exit').onclick=()=>{if(busy)return;room=null;sessionStorage.removeItem('valentia.room');entry();};
    arena=mountArena(root.querySelector('#mesa'),{online:true,seat:room.seat,initial:s,send:act});
    return;
  }
  root.innerHTML = s ? renderOnlineMatch(room, selection, notice, card, labels) : renderLobby(room,notice);
  if (s && playing) arrangeMatch(root, { online: true });
  if(s?.phase==='finished')mountVictory(root,s,c=>card(c),{mode:'online'});
  const on = (id, fn) => {
    const b = document.getElementById(id);
    if (b) b.onclick = fn;
  };
  on('copy', async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      notice = 'Código copiado.';
    } catch {
      notice = 'Código: ' + room.code;
    }
    status();
  });
  on('invite', async () => {
    try {
      await navigator.clipboard.writeText(invitationUrl(location.href, room.code));
      notice = 'Convite copiado.';
    } catch {
      notice = invitationUrl(location.href, room.code);
    }
    status();
  });
  on('exit', () => {
    if (busy) return;
    room = null;
    selection.clear();
    sessionStorage.removeItem('valentia.room');
    entry();
  });
  const consent=root.querySelector('[data-consent-open]');if(consent&&!s)consent.onclick=()=>openConsent({online:true,trigger:consent});
  on('begin', () => act('start', {protocol:'arena-v2',manualClaims:true}));
  for (const source of ['open', 'hidden'])
    on(source, () =>
      act('draw', { source, target: Number(document.querySelector('#target').value) }),
    );
  on('claim', () => act('claim', { ids: [...selection] }));
  on('end', () => act('end'));
  root.querySelectorAll('[data-card]').forEach(
    (b) =>
      (b.onclick = () => {
        if (busy) return;
        const id = b.dataset.card;
        selection.has(id) ? selection.delete(id) : selection.add(id);
        render();
      }),
  );
}
entry();
if (configured) {
  const code = sessionStorage.getItem('valentia.room');
  if (code && !new URLSearchParams(location.search).has('modo') && !roomCodeFrom(location.hash) && !roomCodeFrom(location.search)) act('read', {}, code);
  // Ações autoritativas chegam por revisão; consulta curta quando a página está visível.
  timer = setInterval(poll, 500);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});
  window.addEventListener('focus',poll);
}
