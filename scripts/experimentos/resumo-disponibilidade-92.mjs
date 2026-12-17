import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root='pedagogico-input',out='pedagogico-summary',all=[];
for(const d of (await fs.readdir(root,{withFileTypes:true})).filter(x=>x.isDirectory()))all.push(JSON.parse(await fs.readFile(path.join(root,d.name,'disponibilidade-quimica.json'),'utf8')));
assert.equal(all.length,25);
const results=[];
for(const mode of [...new Set(all.map(r=>r.mode))]){
 const group=all.filter(r=>r.mode===mode);assert.equal(group.length,5);
 assert.ok(group.every(r=>JSON.stringify(r.rows)===JSON.stringify(group[0].rows)));
 results.push(group.find(r=>r.n===2));
}
await fs.writeFile(path.join(out,'disponibilidade-quimica.json'),JSON.stringify(results,null,2));
const rows=results.flatMap(r=>r.rows.map(m=>({mode:r.mode,...m,delta:m.after-m.before})));
const cols=Object.keys(rows[0]);await fs.writeFile(path.join(out,'disponibilidade-quimica.csv'),[cols.join(','),...rows.map(r=>cols.map(k=>'"'+String(r[k]).replaceAll('"','""')+'"').join(','))].join('\n'));
