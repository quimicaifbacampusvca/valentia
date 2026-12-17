import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { start, draw, claim, endTurn, match } from '../src/engine.js';
const deck = JSON.parse(fs.readFileSync(new URL('../data/deck.json', import.meta.url))),
  recipes = JSON.parse(fs.readFileSync(new URL('../data/recipes.json', import.meta.url)));
test('98 cartas únicas, 38 elementos, 14 por família', () => {
  assert.equal(deck.length, 98);
  assert.equal(new Set(deck.map((c) => c.id)).size, 98);
  assert.equal(new Set(deck.map((c) => c.z)).size, 38);
  for (const g of [1, 2, 13, 14, 15, 16, 17])
    assert.equal(deck.filter((c) => c.group === g).length, 14);
  assert.ok(deck.every((c) => c.z < 104));
});
test('compra oculta destinada a adversário e turno único', () => {
  const s = start(deck, 3, () => 0.5);
  const expected = s.deck.at(-1);
  assert.equal(draw(s, 'hidden', 2), expected);
  assert.equal(s.players[2].hand[0], expected);
  assert.throws(() => draw(s, 'open', 0));
  endTurn(s);
  assert.equal(s.active, 1);
});
test('compra aberta repõe mesa', () => {
  const s = start(deck, 2, () => 0.5);
  const c = s.open;
  draw(s, 'open', 0);
  assert.equal(s.players[0].hand[0], c);
  assert.notEqual(s.open.id, c.id);
});
test('validação exata e vitória nas três categorias', () => {
  const s = start(deck, 2);
  s.phase = 'build';
  const ids = (sy, n) => deck.filter((c) => c.symbol === sy).slice(0, n);
  const hand = [...ids('Mg', 2), ...ids('Na', 1), ...ids('Cl', 1), ...ids('O', 2)];
  s.players[0].hand = hand;
  assert.throws(() => claim(s, [hand[0].id, hand[0].id], recipes));
  assert.throws(() => claim(s, [hand[0].id, hand[2].id], recipes));
  assert.equal(s.players[0].hand.length, 6);
  claim(
    s,
    hand.slice(0, 2).map((c) => c.id),
    recipes,
  );
  claim(
    s,
    hand.slice(2, 4).map((c) => c.id),
    recipes,
  );
  assert.equal(s.winner, null);
  claim(
    s,
    hand.slice(4).map((c) => c.id),
    recipes,
  );
  assert.equal(s.winner, 0);
  assert.equal(s.phase, 'finished');
  assert.equal(s.players[0].hand.length, 0);
});
test('soma oito não implica ligação válida', () => {
  assert.equal(match([{ symbol: 'C' }, { symbol: 'C' }], recipes), null);
});
test('esgotamento sem vitória', () => {
  const s = start(deck.slice(0, 1), 2);
  draw(s, 'open', 0);
  endTurn(s);
  assert.equal(s.phase, 'finished');
  assert.equal(s.winner, null);
});
test('todas receitas podem ser montadas a partir do baralho', () => {
  for (const r of recipes)
    for (const sy of new Set(r.symbols))
      assert.ok(
        deck.filter((c) => c.symbol === sy).length >= r.symbols.filter((s) => s === sy).length,
        r.label,
      );
});
