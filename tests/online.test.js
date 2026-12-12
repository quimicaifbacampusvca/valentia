import test from 'node:test';
import assert from 'node:assert/strict';
import { project, change } from '../supabase/functions/valentia-room/room-model.js';
import { deck, recipes } from '../supabase/functions/valentia-room/catalog.js';
const fresh = () => ({
  code: 'AB12345678',
  members: [{ uid: 'a', name: 'Ana' }],
  revision: 0,
  state: null,
});
test('sala, anfitrião jogador e limite', () => {
  const r = fresh();
  assert.throws(() => change(r, 'a', 'start', {}, deck, recipes));
  change(r, 'b', 'join', { name: 'Beto' }, deck, recipes);
  assert.throws(() => change(r, 'b', 'start', {}, deck, recipes));
  change(r, 'a', 'start', {}, deck, recipes);
  assert.equal(r.state.players[0].name, 'Ana');
  assert.throws(() => change(r, 'c', 'join', { name: 'Cris' }, deck, recipes));
});
test('baralho secreto e acesso por participante', () => {
  const r = fresh();
  change(r, 'b', 'join', { name: 'Beto' }, deck, recipes);
  change(r, 'a', 'start', {}, deck, recipes);
  assert.throws(() => project(r, 'c'));
  const v = project(r, 'b');
  assert.equal(v.state.deck, undefined);
  assert.deepEqual(Object.keys(v.state.hint).sort(), ['color', 'family', 'valence']);
  assert.equal(v.members[0], 'Ana');
  assert.equal(v.state.remaining, 98);
});
test('controle de turno e oferta', () => {
  const r = fresh();
  change(r, 'b', 'join', { name: 'Beto' }, deck, recipes);
  change(r, 'a', 'start', {}, deck, recipes);
  assert.throws(() => change(r, 'b', 'draw', { source: 'hidden', target: 0 }, deck, recipes));
  change(r, 'a', 'draw', { source: 'hidden', target: 1 }, deck, recipes);
  assert.equal(r.state.players[1].hand.length, 1);
  assert.throws(() => change(r, 'a', 'draw', { source: 'open', target: 0 }, deck, recipes));
  change(r, 'a', 'end', {}, deck, recipes);
  assert.equal(r.state.active, 1);
});
test('catálogo do servidor coincide com o local', async () => {
  const fs = await import('node:fs');
  assert.deepEqual(
    deck,
    JSON.parse(fs.readFileSync(new URL('../data/deck.json', import.meta.url))),
  );
  assert.deepEqual(
    recipes,
    JSON.parse(fs.readFileSync(new URL('../data/recipes.json', import.meta.url))),
  );
  assert.equal(
    fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8'),
    fs.readFileSync(
      new URL('../supabase/functions/valentia-room/engine.js', import.meta.url),
      'utf8',
    ),
  );
});
