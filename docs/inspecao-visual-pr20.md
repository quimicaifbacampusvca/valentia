# PR 20 — inventário visual e comparação tela a tela

A finalidade do PR 20 passa a ser inspeção da construção das interfaces em seis resoluções. A implementação dos baralhos progressivos V2, regras e resultados históricos não é alterada. Versão anterior arquivada em `archive/pr20-simulacoes-v2-homologadas` (commit 317465a2db12bb021d6d8a39a3f5caa05273deec). Os ensaios anteriores não devem ser executados novamente neste ciclo.

## Resoluções
- desktop: 1440 × 900
- notebook: 1366 × 768
- tablet: 768 × 1024
- mobile: 390 × 844
- compacto: 320 × 568
- mobile-horizontal: 844 × 390

## Coleta
- Geral: as dez rotas, menus, entrada online, catálogo, preparação e mesa.
- Arena: estados de jogo e lobby simulado, entrega, construção, conquista, consulta, leque e saturação.
- Manual: 8 módulos, demonstrações e seus passos.
- Atlas: modos bancada, ponto, estoque/elétrons e zoom dos tipos de ligação.
- Laboratório: modos, seleção, busca, montagem, conquista, orientação e reinício.
- Aprendizagem: seis temas e suas variantes demonstrativas.

Um navegador (Chromium), mesma escala de dispositivo e artefatos separados por área. Capturas PNG da viewport exata e, quando aplicável, página inteira suplementar. Os índices JSON registram URL, resolução, rolagem, caixas de controles, diálogos, imagens quebradas, transbordamento e observações de critérios. Os roteiros de captura derivam dos roteiros anteriores, sem modificar os testes herdados. Divergências de critérios não interrompem automaticamente a coleta; falhas reais de fluxo permanecem evidências de cobertura incompleta. Não são capturas de cada composto ou cada carta, e sim das telas e estados representativos disponíveis. Conferir os índices antes de declarar cobertura completa.

## Revisão
Organizar a inspeção por identificador da tela, comparar as seis resoluções e registrar: hierarquia, espaçamento, alinhamento, legibilidade, controles, corte/rolagem, consistência de componentes, proposta de correção e prioridade. Não mesclar automaticamente após as capturas. Sincronizar com o PR 19 após seus ajustes.
