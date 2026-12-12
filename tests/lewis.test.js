import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadCatalog } from '../src/catalog-library.js';
import { conventionalLewis, describeVariant, auditLewisCatalog } from '../src/domain/lewis.js';

const cards = await loadCatalog(async (path) => ({
  ok: true,
  json: async () => JSON.parse(fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8')),
}));

test('símbolo convencional distribui os pontos simples antes dos pares', () => {
  const patterns = [
    [0, 0, 0, 1],
    [0, 0, 1, 1],
    [0, 1, 1, 1],
    [1, 1, 1, 1],
    [1, 1, 1, 2],
    [1, 1, 2, 2],
    [1, 2, 2, 2],
  ];
  for (let n = 1; n <= 7; n++) {
    assert.deepEqual(Object.values(conventionalLewis(n)).sort(), patterns[n - 1]);
  }
  for (const n of [0, 8, 1.5, NaN]) assert.throws(() => conventionalLewis(n));
});

test('98 variantes preservam valência, posição gráfica e contagem à direita', () => {
  const before = structuredClone(cards);
  const report = auditLewisCatalog(cards);
  assert.equal(report.total, 98);
  assert.equal(report.conventionalCount + report.nonConventionalCount, 98);
  for (const [i, v] of report.variants.entries()) {
    assert.equal(v.cardId, cards[i].id);
    assert.equal(v.rightFacing, cards[i].eletrons_a_direita);
    assert.equal(Object.values(v.gameLayout).reduce((a, b) => a + b, 0), v.valence);
    assert.equal(Object.values(v.conventional).reduce((a, b) => a + b, 0), v.valence);
  }
  assert.deepEqual(cards, before);
});

test('quatro variantes com três pontos à direita são lúdicas, não Lewis convencional', () => {
  const report = auditLewisCatalog(cards);
  const triple = report.variants.filter((v) => v.rightFacing === 3);
  assert.deepEqual(triple.map((v) => v.cardId).sort(), ['005-03', '006-04', '007-04', '052-03']);
  for (const v of triple) {
    assert.equal(v.matchesConvention, false);
    assert.ok(v.diagnostics.includes('mais-de-dois-pontos-no-lado'));
    assert.equal(v.gameLayout.direita, 3);
  }
});

test('halogênios: sete pontos, três pares gráficos e um ponto isolado', () => {
  for (const card of cards.filter((c) => c.familia === '7A')) {
    const v = describeVariant(card);
    assert.equal(v.rightFacing, 1);
    assert.equal(v.matchesConvention, true);
    assert.equal(Object.values(v.gameLayout).filter((n) => n === 2).length, 3);
  }
});

test('rejeita dados inconsistentes sem inventar posições ou ligações', () => {
  const card = cards[0];
  for (const changes of [
    { eletrons_valencia: 2 },
    { posicoes_eletrons: ['invalida'] },
    { eletrons_a_direita: 0 },
    { familia: '8A' },
  ]) {
    assert.throws(() => describeVariant({ ...card, ...changes }));
  }
  assert.equal('bondOrder' in describeVariant(card), false);
});
