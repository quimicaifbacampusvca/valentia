import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ headless: true });
const base = 'http://127.0.0.1:8000/';
const out = 'visual-captures';
await fs.mkdir(out, { recursive: true });
const findings = [];
for (const [name, width, height] of [
  ['desktop', 1440, 900],
  ['mobile', 390, 844],
  ['compacto', 320, 568],
  ['tablet', 768, 1024],
]) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  let errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let fixture = null;
  await page.route('**/auth/v1/signup', (r) =>
    r.fulfill({ json: { access_token: 'visual-fixture', expires_in: 3600 } }),
  );
  await page.route('**/functions/v1/valentia-room', async (r) => {
    const b = r.request().postDataJSON();
    if (b.action === 'create')
      fixture = {
        code: 'AB12345678',
        revision: 0,
        seat: 0,
        host: true,
        members: [b.payload.name, 'Jogador 2'],
        state: null,
      };
    if (b.action === 'start')
      fixture = {
        ...fixture,
        revision: 1,
        state: {
          active: 0,
          phase: 'draw',
          winner: null,
          remaining: 98,
          open: {
            id: '011-01',
            z: 11,
            symbol: 'Na',
            name: 'Sódio',
            family: '1A',
            color: '#D58C83',
            valence: 1,
          },
          hint: { family: '6A', color: '#B29AC9', valence: 6 },
          players: fixture.members.map((name) => ({
            name,
            hand: [],
            scores: { metalica: 0, ionica: 0, covalente: 0 },
            sets: [],
          })),
        },
      };
    await r.fulfill({ json: fixture ?? { error: 'Fixture indisponível' } });
  });
  const capture = async (label) => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      const images = [...document.images].filter((i) => !i.closest('dialog:not([open])'));
      for (const i of images) {
        i.loading = 'eager';
      }
      await Promise.all(images.map((i) => i.decode().catch(() => {})));
    });
    const result = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      broken: [...document.images]
        .filter((i) => !i.closest('dialog:not([open])'))
        .filter((i) => !i.getAttribute('src') || !i.complete || i.naturalWidth === 0)
        .map((i) => i.getAttribute('src') || i.id || '(imagem sem src)'),
    }));
    await page.screenshot({ path: out + '/' + name + '-' + label + '.png', fullPage: true });
    findings.push({ viewport: name, screen: label, ...result, errors: [...errors] });
    errors = [];
  };
  const go = async (path) => {
    await page.goto(base + path);
  };
  try {
    await go('index.html');
    await capture('01-inicio');
    await page.locator('#menu-open').click();
    await page.locator('#game-menu[open]').waitFor();
    await capture('02-menu');
    await page.keyboard.press('Escape');
    await page.locator('#game-menu').waitFor({ state: 'hidden' });
    if (width <= 800) await page.locator('#preview-toggle').click();
    await page.locator('.deck-preview-card[data-slot="0"]').click();
    assert.equal(
      await page.locator('.deck-preview-card[data-slot="0"]').getAttribute('aria-pressed'),
      'true',
    );
    await capture('02a-leque-interativo');
    await page.locator('.lobby-play').click();
    await page.locator('.play-portals').waitFor();
    await capture('02b-jogar');
    await page.locator('.play-portal[href="local.html"]').click();
    await page.locator('#count').waitFor();
    await page.locator('#count').selectOption('4');
    await capture('03-preparacao-local');
    await page.locator('#start').click();
    await page.locator('#target').waitFor();
    await page.locator('.match-workspace').waitFor();
    await capture('04-arena-local');
    if (width <= 800) {
      await page.locator('.match-player-drawer summary').click();
      await capture('04b-jogadores');
    }
    await page.locator('#hidden').click();
    await page.locator('#end').waitFor();
    await capture('05-turno-local');
    await go('online.html');
    await page.locator('#create-mode').waitFor();
    await capture('06-criar-sala');
    await page.locator('#join-mode').click();
    await capture('07-entrar-sala');
    await go('online.html#sala=AB12345678');
    await page.reload();
    await page.locator('#code').waitFor();
    assert.equal(await page.locator('#code').inputValue(), 'AB12345678');
    await capture('08-convite');
    await page.locator('#create-mode').click();
    await page.locator('#name').fill('Jogador 1');
    await page.locator('#entry-submit').click();
    await page.locator('#begin').waitFor();
    await capture('09-lobby-fixture');
    await page.locator('#begin').click();
    await page.locator('#target').waitFor();
    await page.locator('.match-workspace').waitFor();
    await capture('10-arena-online-fixture');
    await go('baralho.html');
    await page.locator('.library-item').first().waitFor();
    await page.locator('#family').selectOption('1A');
    await capture('11-biblioteca');
    await page.locator('.library-item').first().click();
    await page.locator('#inspect[open]').waitFor();
    await capture('12-carta-ampliada');
    await page.locator('#detail-next').click();
    assert.equal(await page.locator('#detail-position').textContent(), '2 / 14');
    await capture('12b-proxima-carta');
    await go('regras.html');
    await capture('13-regras');
    await go('mesa-teste.html');
    await page.locator('#mt-count').selectOption('4');
    await page.locator('[data-action=start]').click();
    await capture('14-mesa-passagem');
    await page.locator('[data-action=begin]').click();
    await capture('15-mesa-experimental');
    await page.locator('[data-action=give]').click();
    if(await page.locator('[data-action=place]').count()) await page.locator('[data-action=place]').first().click();
    await capture('16-mesa-distribuicao');
  } catch (e) {
    findings.push({ viewport: name, error: e.message });
    await page.screenshot({ path: out + '/' + name + '-falha.png', fullPage: true });
  }
  await context.close();
}
await browser.close();
await fs.writeFile(out + '/relatorio.json', JSON.stringify(findings, null, 2));
console.log(JSON.stringify(findings));
if (findings.some((f) => f.error || f.overflow || f.broken?.length || f.errors?.length))
  process.exitCode = 1;
