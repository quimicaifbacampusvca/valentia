import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('dez páginas usam a folha única de arredondamento proporcional das cartas',()=>{
 for(const page of ['index','jogar','local','online','baralho','regras','aprendizagem','formacoes','mesa-teste','laboratorio']){
  assert.match(read(page+'.html'),/href="src\/style\.css"/,page);
 }
 assert.match(read('src/style.css'),/@import '\.\/styles\/card-corners\.css';/);
 const css=read('src/styles/card-corners.css');
 assert.match(css,/--card-radius:\s*9% \/ 5\.0625%/);
 assert.match(css,/viewBox='0 0 540 960'/);
 assert.match(css,/rx='48\.6'/);
 assert.match(css,/img\[src\*="assets\/cartas\/"\]/);
 assert.match(css,/mask: var\(--card-corner-mask\) center \/ contain no-repeat/);
});
