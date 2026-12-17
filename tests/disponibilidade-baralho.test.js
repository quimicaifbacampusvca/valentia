import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { loadOfficialStock, filterCatalog } from '../src/catalog-library.js';
import { officialStock } from '../supabase/functions/valentia-room/stock-156.js';

const stock = await loadOfficialStock(async path => ({
  ok: true, json: async () => JSON.parse(await readFile(path, 'utf8')),
}));
const digest = b => createHash('sha256').update(b).digest('hex');

test('catálogo completo: 156 UIDs, 100 variantes, 38 elementos, 52 cartas por classe', () => {
  assert.equal(stock.length, 156);
  assert.equal(new Set(stock.map(c => c.uid)).size, 156);
  assert.equal(new Set(stock.map(c => c.id)).size, 100);
  assert.equal(new Set(stock.map(c => c.numero_atomico)).size, 38);
  for (const back of ['simples','duplo','enigmatico']) {
    assert.equal(filterCatalog(stock, {back}).length, 52);
  }
  for (const card of stock) {
    const expected = card.classe === 'enigmatico' ? 'enigmatico' :
      card.classe + '-' + [...card.familias_possiveis].sort().join('-');
    assert.equal(card.verso, expected, card.uid);
    assert.equal(card.arte_verso, 'versos/' + expected + '.webp', card.uid);
    assert.ok(card.familias_possiveis.includes(card.familia), card.uid);
    assert.ok(filterCatalog(stock, {family:card.familia,back:card.classe,query:card.nome}).some(c=>c.uid===card.uid),card.uid);
  }
  assert.deepEqual(stock, officialStock);
});

test('cada frente e verso referenciado existe em WebP; pistas iguais têm artes idênticas', async () => {
  const bytes = new Map();
  for (const path of new Set(stock.flatMap(c => [c.frontUrl,c.backUrl]))) {
    const b = await readFile(path);
    assert.equal(b.toString('ascii',0,4),'RIFF',path);
    assert.equal(b.toString('ascii',8,12),'WEBP',path);
    assert.equal(b.readUInt32LE(4)+8,b.length,path);
    bytes.set(path,digest(b));
  }
  const clues = new Map();
  for (const c of stock) {
    if (clues.has(c.verso)) assert.equal(bytes.get(c.backUrl),clues.get(c.verso),c.uid);
    else clues.set(c.verso,bytes.get(c.backUrl));
  }
  assert.equal(clues.size,24);
});
