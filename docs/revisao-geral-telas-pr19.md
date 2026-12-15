# PR 19 — inspeção geral e microajustes
Base temporária: PR 18, limitada V1, commit 87bdea0. Nenhuma alteração de mecânicas nesta primeira rodada. O conteúdo anterior do PR 19 (consentimento, analytics e privacidade em rascunho) foi integralmente removido do diff, restaurando a árvore do PR 18; nenhuma coleta, banco ou deploy foi ativado.
## Escopo
- Dez páginas públicas em Chromium, Firefox e WebKit, nove resoluções. 270 combinações página/viewport/navegador, mais estados de menu, leque, filtro, ampliação, entrada, preparação e arena.
- Baterias específicas: arena/fluxos, geometria dos assentos de 2–6, sincronização multiplayer com servidor em memória (sem partidas reais), 60 cenas do manual, Atlas, Laboratório, Aprendizagem.
- Evidências em PNG e JSON separadas por navegador/área. Inspeção humana em lotes de 12 ou 24, registrar página, dimensão, problema, solução e reteste. Não considerar ausência de erro automatizado como aprovação visual.
## Correções de roteiros
PR 18 apresentou oito timeouts em .mt-suggested: H₂ completo, ainda não confirmado, usa .mt-overhead, não classe de montagem parcial. Verificar duas cartas, ligação, e ausência de conquista; mantém verificação de H₂O posterior. Horizontal: abrir leque se o botão estiver visível, em vez de inferir por largura. Geometria e sincronização passam a usar as 156 instâncias e o sigilo da fechada. Sem alteração do código do jogo.
## Aceitação
Todas as páginas carregam, sem imagens quebradas na área visível, overflow horizontal ou erros JS/HTTP locais; testar as interações específicas e verificar as capturas. Corrigir falhas reais na interface sem alterar química, estoque, regras ou layout homologado sem necessidade. Retestar após microajustes. Retarget main após merge do PR 18. 

## Rodada 2 — microajustes após primeira inspeção
Portais: remover altura mínima antiga. Passagem: centralizar. Arena fixa retangular preservada; mais altura para conquistas e resumo legível no desktop; no horizontal reservar espaço às artes, ocultar resumo duplicado (disponível na doca/consulta), compactar controles e manter vista superior. Mobile vertical preservado. Corrigir teste da geometria antiga e espera por imagens no Firefox; teste de sincronização verifica verso inicial e frente após virada em todos os clientes. Manter limites de tamanho mínimo e colisão. Sem mudanças de regras ou motor.
