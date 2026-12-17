import { readFile } from 'node:fs/promises';
import { loadCatalog } from '../src/catalog-library.js';
import { auditLewisCatalog } from '../src/domain/lewis.js';

const catalog = await loadCatalog(async (path) => ({
  ok: true,
  json: async () => JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8')),
}));

const report = auditLewisCatalog(catalog);
console.log(JSON.stringify(report, null, 2));
