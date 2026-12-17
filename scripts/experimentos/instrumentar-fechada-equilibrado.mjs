import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const file='scripts/comparativo-92-exec.mjs';
let a=await fs.readFile(file,'utf8');
function sub(x,y){assert.ok(a.includes(x),'Marcador ausente: '+x);a=a.replace(x,y);}
sub("const view=hidden?{classe:top.classe,familias_possiveis:[...top.familias_possiveis]}:top;","// Somente o remetente recebe a frente da carta comprada; não acessa as demais cartas do monte.\n   const view=top;");
sub("bestTarget(publicView(),actor,view,roles,decisions[actor],true)","bestTarget(publicView(),actor,view,roles,decisions[actor],false)");
sub("view:hidden?view:top.id,","view:top.id,...(hidden?{privateReveal:true,seenBy:actor,uid:top.uid}:{}),");
await fs.writeFile(file,a);
