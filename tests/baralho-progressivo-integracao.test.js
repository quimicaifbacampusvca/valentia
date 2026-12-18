import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {loadOfficialStock} from '../src/catalog-library.js';
import {startOfficialMatch,begin,isLimited} from '../src/domain/mesa-teste.js';
import {selectOfficialDeck} from '../src/domain/baralho-progressivo.js';
import {officialStock} from '../supabase/functions/valentia-room/stock-156.js';
import {change,project} from '../supabase/functions/valentia-room/room-model.js';
import {buildRules} from '../src/domain/regras.js';
const stock=await loadOfficialStock(async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(p,'utf8'))}));
const ids=cards=>cards.map(c=>c.uid).sort();
const all=s=>[...s.deck,...(s.open?[s.open]:[]),...s.discard,...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>Object.keys(p.zones).flatMap(t=>[...p.zones[t],...(p.wins[t]?.cards??[])]))];
const sizes={2:92,3:92,4:92,5:92,6:92};
test('seletor fixo idêntico no cliente e servidor',async()=>{
 assert.equal(await fs.readFile('src/domain/baralho-progressivo.js','utf8'),await fs.readFile('supabase/functions/valentia-room/baralho-progressivo.js','utf8'));
 assert.deepEqual(stock,officialStock);
 assert.throws(()=>selectOfficialDeck(stock,1));assert.throws(()=>selectOfficialDeck(stock,7));assert.throws(()=>startOfficialMatch(stock.slice(0,99),2));
});
for(const n of [2,3,4,5,6])test('fixo '+n+' jogadores: início local e online, composição exata, projeção e reciclagem',()=>{
 const expected=selectOfficialDeck(stock,2),size=sizes[n];
 assert.deepEqual(selectOfficialDeck(stock,n),expected);
 const s=startOfficialMatch(stock,n,()=>.5,{manualClaims:true});
 assert.equal(s.initialCardCount,size);assert.equal(s.deckComposition,'fixo-92');assert.ok(isLimited(s));assert.equal(s.deck.length,size-1);
 assert.deepEqual(ids(all(s)),ids(expected));assert.equal(new Set(ids(all(s))).size,size);
 for(const k of ['simples','duplo','enigmatico'])assert.equal(all(s).filter(c=>c.classe===k).length,({simples:38,duplo:27,enigmatico:27})[k]);
 const room={code:'AB12345678',revision:0,members:Array.from({length:n},(_,i)=>({uid:String(i),name:'Jogador '+(i+1)})),state:null};
 change(room,'0','start',{protocol:'arena-v2',deckSize:'double',initialCardCount:156},[],[]);
 assert.deepEqual(ids(all(room.state)),ids(expected));assert.equal(room.state.initialCardCount,size);
 for(const m of room.members){const v=project(room,m.uid).state;assert.equal(v.remaining,size-1);assert.equal(v.initialCardCount,size);assert.equal(v.deck,undefined);assert.equal(v.privateCard,m.uid==='0'?room.state.deck.at(-1):undefined);assert.deepEqual(Object.keys(v.hint),['backUrl']);}
 for(const state of [s,room.state]){state.phase='handoff';state.discard.push(...state.deck);state.deck=[];begin(state,()=>.5);assert.equal(state.recycles,1);assert.deepEqual(ids(all(state)),ids(expected));}
});
test('manual de preparação demonstra os cinco grupos',()=>{
 const prep=buildRules(stock).find(m=>m.id==='preparacao');
 assert.equal(prep.demos.length,5);
 for(let n=2;n<=6;n++){const frame=prep.demos.find(d=>d.id==='j'+n).frames[0];assert.equal(frame.state.initialCardCount,sizes[n]);assert.equal(frame.state.deck.length,sizes[n]-1);assert.ok(frame.text.includes(String(sizes[n])+' cartas'));}
});
