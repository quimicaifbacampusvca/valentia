import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../src/online-config.js';
import { isValentiaConfig, VALENTIA_URL } from '../src/project-guard.js';
const root = fileURLToPath(new URL('../', import.meta.url));
test('Valentia aceita apenas seu próprio endpoint e chave pública', () => {
  assert.ok(isValentiaConfig(config));
  assert.equal(config.url, VALENTIA_URL);
  assert.equal(
    isValentiaConfig({ ...config, url: 'https://imnvwsdmflkcpzukhols.supabase.co' }),
    false,
  );
  assert.equal(isValentiaConfig({ ...config, key: 'sb_secret_example' }), false);
  assert.equal(isValentiaConfig({ ...config, url: VALENTIA_URL + '/' }), false);
});
test('nenhum endpoint Supabase externo nos arquivos executáveis', () => {
  const roots = ['src', 'supabase', 'database', 'scripts', '.github/workflows'];
  const files = [];
  function visit(dir) {
    for (const ent of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const f = path.join(dir, ent.name);
      if (ent.isDirectory()) visit(f);
      else if (/\.(js|mjs|ts|sql|yml|yaml|json|toml)$/.test(f)) files.push(f);
    }
  }
  roots.forEach(visit);
  files.push(...fs.readdirSync(root).filter((f) => f.endsWith('.html')));
  for (const f of files) {
    const s = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(!s.includes('imnvwsdmflkcpzukhols'), f);
    for (const m of s.matchAll(/https?:\/\/([a-z0-9]+)\.supabase\.co\b/g))
      assert.equal(m[1], 'lqbhqnuegcsiozribmvk', f);
  }
  const client = fs.readFileSync(path.join(root, 'src/online-client.js'), 'utf8');
  assert.ok(/configured\s*=\s*isValentiaConfig\(config\)/.test(client));
  assert.ok(/if\s*\(\s*!configured\s*\)\s*(?:\{\s*)?throw/.test(client));
});
