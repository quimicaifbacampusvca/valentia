import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FAMILIES, GROUP_BY_FAMILY, normalizeCard, validateCatalog } from '../src/domain/card-contract.js';
import { loadCatalog } from '../src/catalog-library.js';

const read = (path) => JSON.parse(fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const raw = FAMILIES.flatMap((family) => read(`assets/cartas/${family}/catalogo_${family}.json`));
const catalog = raw.map((c) => normalizeCard(c, c.familia));

test('contrato oficial mantém as 98 cartas, 38 elementos e 14 por família', () => {
  assert.equal(validateCatalog(catalog).length, 98);
  assert.deepEqual(
    FAMILIES.map((f) => ['simples', 'duplo', 'enigmatico'].map((k) =>
      catalog.filter((c) => c.familia === f && c.classe === k).length)),
    [[7, 4, 3], [6, 5, 3], ...Array.from({ length: 5 }, () => [5, 6, 3])],
  );
});

test('normalização preserva identidade, artes, classe, posições e status da fonte', () => {
  for (const [i, card] of catalog.entries()) {
    const source = raw[i];
    assert.equal(card.id, source.id);
    assert.equal(card.numero_atomico, source.numero_atomico);
    assert.equal(card.grupo, GROUP_BY_FAMILY[card.familia]);
    assert.equal(card.validacao, source.validacao);
    assert.equal(card.classe, source.classe);
    assert.deepEqual(card.posicoes_eletrons, source.posicoes_eletrons ?? [source.posicao_eletron]);
    assert.equal(card.eletrons_a_direita, card.posicoes_eletrons.filter((p) => p === 'direita').length);
    for (const asset of [card.frontUrl, card.backUrl, ...(card.camada ? [`assets/cartas/${card.familia}/${card.camada}`] : [])]) {
      assert.ok(fs.existsSync(new URL('../' + asset, import.meta.url)), asset);
    }
  }
});

test('normalização não altera registros originais', () => {
  const source = structuredClone(raw[0]);
  const before = structuredClone(source);
  const card = normalizeCard(source, source.familia);
  card.familias_possiveis.push('2A');
  assert.deepEqual(source, before);
});

test('rejeita campos inválidos, IDs duplicados e catálogos incompletos', () => {
  const source = raw[0];
  for (const changes of [
    { id: '999-01' }, { numero_atomico: 2 }, { grupo: 17 },
    { frente: '../x.webp' }, { familias_possiveis: ['7A'] },
    { eletrons_valencia: 3 }, { posicoes_eletrons: [] },
  ]) {
    assert.throws(() => normalizeCard({ ...source, ...changes }, source.familia));
  }
  assert.throws(() => validateCatalog(catalog.slice(1)));
  assert.throws(() => validateCatalog([catalog[0], ...catalog.slice(0, 97)]));
});

test('biblioteca carrega contrato oficial e rejeita fonte indisponível', async () => {
  const cards = await loadCatalog(async (path) => ({ ok: true, json: async () => read(path) }));
  assert.deepEqual(cards, catalog);
  await assert.rejects(loadCatalog(async () => ({ ok: false })));
});

test('frâncio homologado preserva abordagens iônica e metálica', () => {
  const card = catalog.find((c) => c.id === '087-01');
  assert.equal(card.validacao, 'homologada');
  assert.deepEqual(card.abordagens, ['ionica', 'metalica']);
  assert.throws(() => normalizeCard({ ...raw[0], abordagens: [] }, raw[0].familia));
});
