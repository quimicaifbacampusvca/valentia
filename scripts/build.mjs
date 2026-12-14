import { cp, mkdir, rm, readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const pages = [
  'index.html',
  'jogar.html',
  'local.html',
  'online.html',
  'baralho.html',
  'regras.html',
  'aprendizagem.html',
  'formacoes.html',
  'mesa-teste.html',
  'laboratorio.html',
  'privacidade.html',
];

// Publicar somente arquivos do cliente. Banco, scripts, testes e Edge Functions não fazem parte do site.
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const item of [...pages, 'src', 'data', 'assets']) {
  await cp(join(root, item), join(output, item), { recursive: true });
}
await writeFile(join(output, '.nojekyll'), '');
for (const page of pages) {
  const html = await readFile(join(output, page), 'utf8');
  for (const match of html.matchAll(/(?:src|href)="([^"#?]+)"/g)) {
    const target = match[1];
    if (/^(?:https?:|data:|mailto:)/.test(target)) continue;
    await stat(join(output, target));
  }
}
async function count(directory) {
  let total = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    total += entry.isDirectory() ? await count(join(directory, entry.name)) : 1;
  }
  return total;
}
console.log('Build estático concluído: ' + (await count(output)) + ' arquivos em dist/.');
