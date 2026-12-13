# PR11 — Página inicial do Valentia
Base: PR10, commit 3a1c739e88bac7de3fb1a3f6053862c2be42f174. PR10 ainda aberto: este PR empilhado compara apenas a home. Depois da integração do PR10, sincronizar a base e redirecionar o PR11 para main.
Referência: Raízes da Matéria, src/components/homeLayout.css (VF-001), src/components/navigationDrawer.css. Adaptar soluções, não copiar identidade ou funcionalidades.
## Etapa 1
- H01/H04/H06: grid e escalas por área útil; desktop, notebook, tablet, mobile vertical e horizontal.
- H02/H03: faixa única de baralho, link independente da seta, sem duplicar acesso à biblioteca na prévia.
- H05: cinco cartas oficiais preservadas; destaque, metadados e link de consulta coerentes.
- H07/H08/H09: destaque de Jogar na paleta do Valentia, atalho existente de Como jogar em formato proporcional, foco visível e ícone vetorial. Não inventar tutorial, perfil ou destino sem implementação.
- Removida quantidade fixa de cartas da home até homologação definitiva do catálogo/baralho.
## Aceite
18 imagens planejadas (9 início, 5 prévias, 4 menus), 27 estados diagnosticados. Sem overflow, imagem quebrada ou erro JS; seta e link independentes; menu abre e fecha; consulta acompanha carta destacada. Sem vídeos, simulações ou mudanças na arena. Inspeção manual ainda necessária.

## Etapa 2 — prioridade média autorizada
PR10 integrado à main (d68ba1e); PR11 redirecionado para main. Base de trabalho aaf59b4: 18 capturas e 27 estados sem falhas automáticas.
- H13: atalho Como jogar compacto, com ícone proporcional e hierarquia secundária.
- H14: leque com largura vinculada à altura real das cartas, metadados próximos, destaque pelo contorno visual da carta; foco de teclado preservado.
- H16: hero próprio construído com três WebPs oficiais e ornamento vetorial de valência, sem imagem de carta inventada ou alteração de regras. Paleta vinho, creme e ouro suave; filetes e molduras coerentes.
- Não executar nesta etapa as correções de alta prioridade H10/H11/H12 e H15 (horizontal, ocupação vertical geral e composição tablet), além dos efeitos incidentais da compactação.
- Próxima rodada: 14 capturas (9 iniciais + 5 leques); 27 estados ainda verificados, incluindo menus, com captura adicional em caso de falha. Não gerar vídeos nem simulações.

## Etapa 3 — textura aprovada e regressões restantes
- Recuperada a arte suave aprovada (fundo_valentia_de_ciência_fantástica.png). Conversão WebP, 1254 × 1254, 64172 bytes, SHA-256 c58f5f0beddc379fbec58135dce666538029a7db40709c86de4fc8428f5a826f. Fundo cover sem deformação; camada clara discreta para texto ameixa. Arquivo assets/brand/jogar-textura.webp.
- Removido ornamento SVG redundante e caractere solto >. Três cartas oficiais com contêiner de tamanho explícito.
- H10: faixa horizontal sem estilo de link cru; título e descrição empilhados.
- H11/H12: ocupação vertical ajustada em celular e tablet; composição específica tablet.
- H15: altura do painel Jogar independente da expansão horizontal do baralho.
- Teste: carregar textura e verificar dimensões; detectar cartas de tamanho zero/invisíveis/fora do painel; impedir texto solto e sublinhado; comprovar altura estável. 14 capturas previstas, 27 estados nas nove resoluções, com imagens adicionais em falhas. Inspeção manual pendente. Não altera arena ou motor.

## Etapa 4 — acessos contextuais como no Raízes da Matéria
Referência: src/components/homeLayout.css e livingCards.css, main de Raízes. Quatro cards na ordem Química, Cartas, Laboratório e Regras; desktop/notebook quatro colunas imediatamente abaixo de Jogar, 801–1050 px intermediário em 2×2, celular/tablet vertical até 800 px em lista, horizontal compacto em quatro colunas. Hero e baralho aprovados preservados, altura ajustada para acomodar os atalhos. Ilustrações vetoriais suaves e cartas oficiais, não artes novas homologadas.
Destinos funcionais: aprendizagem.html com seções de química, guia de cartas e exploração guiada de três exemplos, e regras.html existente. O laboratório de montagem livre continua pendente e é explicitamente identificado como tal. Sem alterar motor, arena ou Supabase. Build inclui a nova página. Testes nas nove resoluções: 63 estados (27 anteriores + 36 destinos), 22 imagens previstas (14 anteriores + 8 destinos em desktop/mobile), extras em falhas. Verificar colunas, visibilidade, área de toque, navegação e abertura da explicação.

## Etapa 5 — Formações no lugar de Cartas
Remover redundância do acesso Cartas; guia passa a integrar Baralho. Formações tem página própria, busca por fórmula/elemento, filtro por tipo e disponibilidade, paginação e exemplos de ordem das cartas verificados pelo motor existente. Comparar conjunto único e duplo, sem publicar PR12 nem alterar o motor; 136 modelos de ensaio e uma entrada da regra metálica. Distinção explícita entre encaixe didático e homologação química. Fundos vetoriais temáticos suaves (quatro SVG originais preliminares), ampliar área ilustrativa desktop, textos à esquerda mobile/tablet. Preservar textura de Jogar, leque e quatro posições como Raízes. 22 capturas previstas/63 estados; falhas adicionais. Não foram geradas artes raster definitivas. Laboratório permanece exploração guiada. Teste H2O montável e CH4 com cópias extras; sem merge.

## Etapa 6 — correção da execução 49124724881
A home passou nas nove resoluções, porém 9 testes falharam por seleção parcial da fórmula H2O (também retornava CH2O e H2O2). Seletor de fórmula exata no teste, preservando busca parcial para o usuário; filtro de montabilidade verifica exclusão do CH4; remoção do caractere solto após main em formacoes.html; asserção de ausência de texto solto no body. Corrigir especificidade de background das três ilustrações que ainda ocultavam textura temática e ampliar discretamente as gravuras vetoriais. Mantém os SVG preliminares, não substitui por arte raster definitiva. Mesma bateria de 63 estados / 22 capturas, com extras em falha. Sem alterar mecânicas, sem merge.
