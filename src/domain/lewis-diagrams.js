// Geometria comum de Lewis: direções, pares, traços e transferência.
export const DIR={right:[1,0],bottom:[0,1],left:[-1,0],top:[0,-1]};
export function electronPair(x,y,direction,count=2,radius=32){
 const [dx,dy]=typeof direction==='string'?DIR[direction]:direction;
 return Array.from({length:count},(_,i)=>({x:x+dx*radius-dy*(i-(count-1)/2)*12,y:y+dy*radius+dx*(i-(count-1)/2)*12}));
}
export function bondLines(a,b,order=1){
 const length=Math.hypot(b.x-a.x,b.y-a.y),dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
 return Array.from({length:order},(_,i)=>{const offset=(i-(order-1)/2)*8;return {x1:a.x+dx*22-dy*offset,y1:a.y+dy*22+dx*offset,x2:b.x-dx*22-dy*offset,y2:b.y-dy*22+dx*offset};});
}
const atom=(symbol,x,y,dots=[],charge='')=>({symbol,x,y,dots,charge});
const pairs=(x,y,sides)=>sides.flatMap(s=>electronPair(x,y,s));
export function shellLewis(n){
 return {atoms:[atom(n===2?'He':'Ne',240,125,pairs(240,125,n===2?['right']:Object.keys(DIR)))],bonds:[],caption:n+' elétrons de valência'};
}
export function diatomicLewis(order){
 const s=['','H','O','N'][order],sides=order===1?[]:order===2?['top','bottom']:['left'];
 const a=atom(s,198,125,pairs(198,125,sides)),b=atom(s,282,125,pairs(282,125,order===3?['right']:sides));
 return {atoms:[a,b],bonds:[{a:0,b:1,order}],caption:s+'₂ · '+(2*order)+' elétrons compartilhados'};
}
export function exceptionLewis(symbol='BF3',orthogonal=false){
 const isBe=symbol==='BeCl2',center=atom(isBe?'Be':'B',240,130),halogen=isBe||symbol==='BCl3'?'Cl':'F';
 const directions=isBe?[[-1,0],[1,0]]:orthogonal?[[0,-1],[-1,0],[1,0]]:[[0,-1],[-Math.sqrt(3)/2,.5],[Math.sqrt(3)/2,.5]];
 const atoms=[center,...directions.map(([dx,dy])=>{const x=center.x+86*dx,y=center.y+86*dy;
 // Os três pares livres ocupam a face externa e os lados perpendiculares à ligação.
 return atom(halogen,x,y,[[dx,dy],[-dy,dx],[dy,-dx]].flatMap(d=>electronPair(x,y,d,2,28)));
 })];
 // Recentrar o conjunto para dar margem aos pares livres, inclusive no topo.
 const ys=atoms.flatMap(a=>[a.y,...a.dots.map(p=>p.y)]),shift=133-(Math.min(...ys)+Math.max(...ys))/2;
 for(const a of atoms){a.y+=shift;for(const p of a.dots)p.y+=shift;}
 return {atoms,bonds:directions.map((_,i)=>({a:0,b:i+1,order:1})),caption:(isBe?'BeCl₂':symbol==='BCl3'?'BCl₃':'BF₃')+' · '+(2*directions.length)+' elétrons ao redor de '+center.symbol};
}
export function ionicLewis(step){
 const a=atom('Na',166,125,step===2?[]:electronPair(166,125,'right',1),step===2?'+':'');
 const b=atom('Cl',314,125,pairs(314,125,['right','top','bottom']),step===2?'−':'');
 const left=electronPair(314,125,'left');b.dots.push(left[0]);if(step===2)b.dots.push({...left[1],transferred:true});
 const source=a.dots[0]??electronPair(166,125,'right',1)[0],target=left[1];
 return {atoms:[a,b],bonds:[],transfer:step===1?{source,target,donor:0,receiver:1}:null,caption:['Átomos neutros','Transferência de um elétron','Íons de cargas opostas'][step]};
}
export function metalLewis(mixed=false){
 const atoms=Array.from({length:9},(_,i)=>atom(mixed&&i%3===0?'Pb':'Sn',150+i%3*90,55+Math.floor(i/3)*70));
 const dots=[];for(let y=27;y<=223;y+=28)for(let x=124;x<=356;x+=29)if(atoms.every(a=>Math.hypot(x-a.x,y-a.y)>30))dots.push({x,y});
 return {atoms,bonds:[],field:dots,caption:'Elétrons deslocalizados · esquema qualitativo'};
}
// Encaixe do motor: preserva as posições e rotações efetivamente homologadas.
export function gameLewis(result){
 const xs=result.layout.map(p=>p.x),ys=result.layout.map(p=>p.y),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
 const pitch=Math.min(88,176/Math.max(1,Math.max(...ys)-Math.min(...ys)),360/Math.max(1,Math.max(...xs)-Math.min(...xs)));
 const atoms=result.cards.map((c,i)=>{const p=result.layout[i],x=240+(p.x-cx)*pitch,y=133+(p.y-cy)*pitch;
 const sides=['right','bottom','left','top'],local=['direita','base','esquerda','topo'];
 const used=new Set(result.edges.filter(e=>e[0]===i||e[1]===i).map(e=>{const q=result.layout[e[0]===i?e[1]:e[0]];return q.x>p.x?'right':q.x<p.x?'left':q.y>p.y?'bottom':'top';}));
 const free=sides.flatMap((side,k)=>{if(used.has(side))return [];const n=c.posicoes_eletrons.filter(v=>v===local[(k-p.angle/90+4)%4]).length;return electronPair(x,y,side,n,28);});
 return atom(c.simbolo,x,y,free);
 });
 return {atoms,bonds:result.edges.map(([a,b,order])=>({a,b,order})),caption:'Encaixe validado · adaptação didática'};
}

// Exemplos simultâneos: a água liga os dois conceitos sem mudar sua geometria.
export function waterLewis(rule){
 const x=240,y=100,angle=52.25*Math.PI/180;
 const dx=84*Math.sin(angle),dy=84*Math.cos(angle);
 const o=atom('O',x,y,[[-Math.SQRT1_2,-Math.SQRT1_2],[Math.SQRT1_2,-Math.SQRT1_2]].flatMap(d=>electronPair(x,y,d)));
 return {atoms:[o,atom('H',x-dx,y+dy),atom('H',x+dx,y+dy)],bonds:[{a:0,b:1,order:1},{a:0,b:2,order:1}],focus:rule===2?[1,2]:[0],caption:rule===2?'H₂O · 2 e⁻ por H':'H₂O · 8 e⁻ no O'};
}
export function chlorineLewis(){
 return {atoms:[atom('Cl',198,125,pairs(198,125,['top','bottom','left'])),atom('Cl',282,125,pairs(282,125,['top','bottom','right']))],bonds:[{a:0,b:1,order:1}],caption:'Cl₂ · 8 e⁻ por Cl'};
}
export function ruleExamples(rule){
 const shell=shellLewis(rule);shell.caption=rule===2?'He · 2 e⁻':'Ne · 8 e⁻';
 const other=rule===2?diatomicLewis(1):chlorineLewis();if(rule===2)other.caption='H₂ · 2 e⁻ por H';
 return [shell,other,waterLewis(rule)];
}

// Alternância didática: usa o encaixe validado do baralho, não uma geometria inventada.
export function ruleGameExamples(rule,rows){
 const examples=ruleExamples(rule);
 examples[0].caption+=' · sem carta';
 for(const [i,id] of [[1,rule===2?'C-H2':'C-Cl2'],[2,'C-H2O']]){
  const result=rows.find(r=>r.model.id===id)?.at(0);
  if(!result)throw new Error('Encaixe didático indisponível: '+id);
  const model=gameLewis(result);
  model.caption=examples[i].caption;
  model.formationId=id;
  if(i===2)model.focus=model.atoms.flatMap((a,j)=>a.symbol===(rule===2?'H':'O')?[j]:[]);
  examples[i]=model;
 }
 return examples;
}
