import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const manifest=JSON.parse(await readFile('docs/versos-homologados-manifesto.json','utf8'));
let approved=0;
for (const [path,expected] of Object.entries(manifest)) {
  let actual=null;
  try { actual=createHash('sha256').update(await readFile(path)).digest('hex'); } catch {}
  const ok=actual===expected;
  if(ok)approved++;
  console.log((ok?'OK ':'PENDENTE ')+path);
}
console.log(approved+'/'+Object.keys(manifest).length+' arquivos homologados byte a byte.');
if(approved!==Object.keys(manifest).length)process.exitCode=1;
