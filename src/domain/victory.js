// Snapshot imutável da vitória; não cria cartas nem muda pontuação.
export const VICTORY_TYPES=['metalica','ionica','covalente'];
export function victorySnapshot(state){
  if(state?.phase!=='finished'||!Number.isInteger(state.winner))return null;
  const player=state.players[state.winner];
  if(!player)return null;
  const groups=VICTORY_TYPES.map(type=>{
    const win=player.wins?.[type]??player.sets?.find(x=>x.recipe.type===type);
    return win?.cards?.length?{type,label:win.label??win.recipe.label,cards:win.cards.map(c=>({...c})),...(win.modelId?{modelId:win.modelId,edges:win.edges,charges:win.charges}:{})}:null;
  });
  if(groups.some(g=>!g))return null;
  return {winner:state.winner,name:player.name,groups};
}
const charges={Li:1,Na:1,K:1,Rb:1,Cs:1,Mg:2,Ca:2,Sr:2,Ba:2,Al:3,O:-2,S:-2,F:-1,Cl:-1,Br:-1,I:-1};
export function symbol(card){return card.simbolo??card.symbol;}
export function electronPlan(group){
  const cards=group.cards,syms=cards.map(symbol),edges=[];
  const result={edges,charges:[],mode:group.type};
  if(group.modelId&&Array.isArray(group.edges)){
    result.edges=group.edges.map(([from,to,count])=>({from,to,count}));result.charges=group.charges??[];return result;
  }
  if(group.type==='metalica'){
    for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++)if(j===i+1||j===i+3)edges.push({from:i,to:j,count:1});
  }else if(group.type==='ionica'){
    const q=syms.map(s=>charges[s]);
    if(q.some(n=>!n)||q.reduce((a,b)=>a+b,0)!==0)return result;
    result.charges=q;
    const balances=[...q];
    for(let i=0;i<cards.length;i++)if(q[i]>0)for(let j=0;j<cards.length;j++)if(q[j]<0){
      const n=Math.min(balances[i],-balances[j]);
      if(n>0){edges.push({from:i,to:j,count:n});balances[i]-=n;balances[j]+=n;}
    }
  }else if(group.type==='covalente'){
    // Receitas explícitas: não inferir portas livres por contagem de pontos.
    const label=group.label.replace(/[₀₁₂₃₄₅₆₇₈₉]/g,c=>String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c)));
    const add=(from,to,count=1)=>edges.push({from,to,count});
    if(cards.length===2){
      const orders={H2:1,F2:1,Cl2:1,Br2:1,I2:1,HF:1,HCl:1,O2:2,N2:3};
      if(orders[label])add(0,1,orders[label]);
    }else if(label==='H2O2'){
      const os=syms.flatMap((s,i)=>s==='O'?[i]:[]),hs=syms.flatMap((s,i)=>s==='H'?[i]:[]);
      if(os.length===2&&hs.length===2){add(os[0],os[1]);add(os[0],hs[0]);add(os[1],hs[1]);}
    }else{
      const centers={H2O:['O',1],H2S:['S',1],CH4:['C',1],NH3:['N',1],CO2:['C',2],CS2:['C',2],BF3:['B',1],PCl3:['P',1],PCl5:['P',1]};
      const rule=centers[label],center=rule?syms.indexOf(rule[0]):-1;
      if(center>=0)syms.forEach((_,i)=>{if(i!==center)add(center,i,rule[1]);});
    }
  }
  return result;
}
