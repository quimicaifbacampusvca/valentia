import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {officialStock} from '../supabase/functions/valentia-room/stock-156.js';
import {selectOfficialDeck} from '../src/domain/baralho-progressivo.js';
import {MODELS} from '../src/domain/formation-models.js';
import {match, startOfficialMatch, reveal} from '../src/domain/mesa-teste.js';
import {cohesionOf} from '../src/domain/reciclagem-limite.js';
import * as server from '../supabase/functions/valentia-room/arena-engine.js';
const deck=selectOfficialDeck(officialStock,2);
const rows=file=>readFileSync('docs/'+file+'.md','utf8').split('\n').filter(s=>s.startsWith('| ')).slice(1).map(s=>s.split('|').slice(1,-1).map(x=>x.trim()));
test('inventário publicado reproduz todas as instâncias e seus versos',()=>{
 assert.deepEqual(rows('inventario-92'),deck.map(c=>[c.uid,c.simbolo,c.familia,c.verso,c.abordagens.join(', ')]));
});
test('todos os 143 exemplos publicados podem ser montados na mesa e no servidor',()=>{
 const entries=rows('formacoes-143');
 assert.deepEqual(entries.map(x=>x[0]).sort(),MODELS.map(m=>m.id).sort());
 for(const [id,label,example,kind,score] of entries){
  const cards=example.split(' · ').map(uid=>deck.find(c=>c.uid===uid));
  const type=MODELS.find(m=>m.id===id).type;
  const hit=match(type,cards);
  assert.equal(hit?.modelId,id);assert.equal(hit.label,label);
  assert.deepEqual(server.match(type,cards),hit);
  assert.equal(cohesionOf(type,hit).kind,kind);assert.equal(cohesionOf(type,hit).value,Number(score));
 }
});
test('última carta vira na mesa sem abrir um terceiro ciclo',()=>{
 const s=startOfficialMatch(officialStock,2);
 s.phase='reveal';s.recycles=1;s.discard=s.deck.splice(1);s.discard.push(s.open);s.open=null;
 reveal(s,()=>assert.fail('embaralhamento adicional'));
 assert.equal(s.phase,'finished');assert.equal(s.recycles,1);assert.equal(s.discard.length,91);assert.ok(s.open);
});
