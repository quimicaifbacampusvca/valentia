import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';
import {arenaCatalog} from '../supabase/functions/valentia-room/arena-catalog.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const audit=read('tests/fixtures/homologacao-quimica-v2.json');
const cards=await loadCatalog(async p=>({ok:true,json:async()=>read(p)}));
test('98 variantes revisadas: permissões e paridade',()=>{assert.equal(audit.cartas.length,98);assert.equal(new Set(audit.cartas.map(c=>c.id)).size,98);for(const c of cards){const r=audit.cartas.find(x=>x.id===c.id),s=arenaCatalog.find(x=>x.id===c.id);assert.ok(r&&s,c.id);assert.deepEqual(r.permissoes_originais,c.abordagens);assert.deepEqual(s.abordagens,c.abordagens);assert.deepEqual(r.posicoes_eletrons,c.posicoes_eletrons);assert.deepEqual(Object.keys(r.categorias).sort(),[...c.abordagens].sort());}assert.equal(audit.cartas.filter(c=>c.categorias.metalica).length,43);const fr=audit.cartas.find(c=>c.simbolo==='Fr');assert.equal(fr.estado,'revisado');assert.deepEqual(fr.permissoes_originais,['ionica','metalica']);assert.equal(fr.categorias.ionica.cargas_formais_candidatas[0],1);});
test('144 modelos formais sem ativação indevida',()=>{const triage=read('tests/fixtures/catalogo-formacoes-v1.json');assert.equal(audit.formacoes.length,144);assert.equal(new Set(audit.formacoes.map(r=>r.id)).size,144);for(const r of audit.formacoes){const src=triage.entradas.find(x=>x.id===r.id);assert.ok(src);assert.equal(r.formula,src.formula);assert.equal(r.homologacao_final,false);assert.equal(r.modelo_basico,Object.values(r.verificacoes).every(Boolean)?'coerente':'revisao_especial');}});

test('decisões especiais do mantenedor preservam ordens e exclusões',()=>{
  const approved={BeCl2:[1,1],SO2:[2,2],BCl3:[1,1,1],BF3:[1,1,1]};
  const rejected=['CO','NO','HCO','NO2','O3','ClF3','SF4','BrF3'];
  const find=formula=>audit.formacoes.find(r=>r.categoria==='covalente'&&r.formula===formula);
  const triage=read('tests/fixtures/catalogo-formacoes-v1.json');
  for(const [formula,orders] of Object.entries(approved)){
    const r=find(formula);
    assert.equal(r.decisao_mantenedor.estado,'aprovada');
    assert.deepEqual(r.decisao_mantenedor.ordens_ligacoes,orders);
    assert.deepEqual(triage.entradas.find(x=>x.id===r.id).conexoes.map(e=>e.ordem),orders);
  }
  for(const formula of rejected){
    const r=find(formula);
    assert.equal(r.decisao_mantenedor.estado,'descartada');
    assert.equal(r.motor,'nao_habilitado');
  }
  assert.equal(Object.keys(approved).length + rejected.length, 12);
});
