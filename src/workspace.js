// Shared presentation only: never alters the authoritative state or card identity.
export function arrangeMatch(root,{online=false}={}){
 const players=root.querySelector('.players');if(!players)return;
 const table=root.querySelector('.table');
 const main=online?players.previousElementSibling:table;
 if(!main||!main.classList.contains(online?'panel':'table'))return;
 const workspace=document.createElement('div');workspace.className='match-workspace';
 main.before(workspace);
 if(online){
  const stage=document.createElement('section');stage.className='match-stage panel';
  const row=main.querySelector('.row');if(row){stage.append(row);row.classList.add('table-cards');}
  const title=document.createElement('h3');title.textContent='Mesa';stage.prepend(title);
  main.classList.add('match-actions');workspace.append(stage,main);
 }else{
  const parts=[...table.children];for(const part of parts)workspace.append(part);
  table.remove();parts[0]?.classList.add('match-stage');parts[1]?.classList.add('match-actions');
  parts[0]?.querySelector('.row')?.classList.add('table-cards');
 }
 const side=document.createElement('details');side.className='match-player-drawer';side.open=true;
 const summary=document.createElement('summary');summary.textContent='Jogadores';side.append(summary,players);workspace.append(side);
}
export function arrangePreparation(root){
 const form=root.querySelector('.panel');if(!form)return;
 form.classList.add('prep-form');
 const shell=document.createElement('div');shell.className='prep-workspace';
 form.before(shell);shell.append(form);
 const preview=document.createElement('section');preview.className='prep-preview panel';
 preview.innerHTML='<h2>Baralho</h2><div class="prep-art"><img src="assets/cartas/1A/frentes/001-02.webp" alt=""><img src="assets/cartas/4A/frentes/006-C-1-direita.webp" alt=""><img src="assets/cartas/6A/frentes/008-O-1-direita.webp" alt=""></div><a href="baralho.html">Consultar cartas</a>';
 shell.append(preview);
}
