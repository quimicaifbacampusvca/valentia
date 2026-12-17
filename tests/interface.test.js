import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { roomCodeFrom, invitationUrl } from '../src/room-invite.js';
import { loadCatalog, filterCatalog } from '../src/catalog-library.js';
const read = (path) => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
test('convites de sala e código de dez caracteres', () => {
  assert.equal(roomCodeFrom(' ab12345678 '), 'AB12345678');
  assert.equal(
    roomCodeFrom(invitationUrl('https://example.com/valentia/index.html', 'AB12345678')),
    'AB12345678',
  );
  assert.equal(roomCodeFrom('ABC'), '');
  assert.equal(roomCodeFrom('#sala=AB123456789'), '');
});
test('catálogo aprovado tem 98 cartas e todos os ativos', async () => {
  const all = await loadCatalog(async (p) => ({ ok: true, json: async () => JSON.parse(read(p)) }));
  assert.equal(all.length, 98);
  assert.equal(new Set(all.map((c) => c.id)).size, 98);
  for (const c of all) {
    assert.ok(fs.existsSync(new URL('../' + c.frontUrl, import.meta.url)), c.frontUrl);
    assert.ok(fs.existsSync(new URL('../' + c.backUrl, import.meta.url)), c.backUrl);
    assert.ok(c.familias_possiveis.includes(c.familia));
  }
  for (let i = 1; i <= 7; i++) assert.equal(filterCatalog(all, { family: i + 'A' }).length, 14);
  assert.ok(filterCatalog(all, { query: 'sodio' }).every((c) => c.simbolo === 'Na'));
  assert.ok(filterCatalog(all, { back: 'duplo' }).length > 0);
});
test('navegação enxuta e marca em todas as páginas', () => {
  for (const f of [
    'index.html',
    'jogar.html',
    'local.html',
    'online.html',
    'baralho.html',
    'regras.html',
  ]) {
    const page = read(f);
    assert.ok(page.includes('assets/brand/valentia.svg'));
    for (const target of [
      'index.html',
      'jogar.html',
      'local.html',
      'online.html',
      'baralho.html',
      'regras.html',
    ])
      assert.ok(fs.existsSync(new URL('../' + target, import.meta.url)));
  }
  assert.ok(read('index.html').includes('assets/cartas/'));
});

test('hierarquia visual derivada do Raízes', () => {
  assert.ok(read('index.html').includes('lobby-layout'));
  assert.ok(read('index.html').includes('href="jogar.html"'));
  assert.ok(read('jogar.html').includes('play-portals'));
  assert.ok(read('baralho.html').includes('library-workspace'));
  assert.ok(read('src/app.js').match(/arrangeMatch\s*\(\s*root\s*\)/));
  assert.ok(
    read('src/online.js').match(/arrangeMatch\s*\(\s*root\s*,\s*\{\s*online\s*:\s*true\s*\}\s*\)/),
  );
});
