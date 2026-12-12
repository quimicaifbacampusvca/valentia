# Roadmap — 20 PRs de especialização química

Proposta para aprovação. A refatoração de arquitetura e o build são pré-requisitos e não contam como um dos vinte PRs funcionais. Numeração abaixo é ordinal de execução, não número GitHub. Uma finalidade por PR; não abrir todos em paralelo. Cada PR parte da base estável aprovada, conserva a paridade visual com Raízes e o Supabase exclusivo do Valentia.

## Base e validação química

| Etapa | Escopo | Critério de aceitação |
| --- | --- | --- |
| 01 | Contrato de dados e identificação das 98 cartas oficiais | IDs únicos, 14 por família, referências de frente/verso válidas; distinguir catálogo oficial do protótipo. |
| 02 | Modelo de Lewis e variantes funcionais | Número de elétrons de valência do átomo neutro e posições preservados conforme artes; validar inconsistências sem alterar artes sem autorização. |
| 03 | Versos simples, duplos e enigmáticos | Pistas e ativos idênticos quando pertencem à mesma classe de ambiguidade; nenhum vazamento por UI ou payload. |
| 04 | Catálogo químico e referências | Exemplos por classe, estequiometria, condições e limitações; revisão documentada, sem inventar espécies para preencher lacunas. |
| 05 | Motor de ligação metálica | Convenções de representação da rede metálica explicitadas; exemplos e contraexemplos testados. |
| 06 | Motor de ligação iônica | Cargas e neutralidade de unidades de fórmula, com combinações de teste e rejeições. |
| 07 | Motor de ligação covalente | Validação de espécies, conectividade, multiplicidade e exceções; não usar soma de elétrons como prova isolada. |
| 08 | Ligação covalente coordenada e casos especiais | Tratamento como subtipo covalente; exemplos e condições revisados, sem criar quarta categoria de vitória. |

## Mecânica e experiência da partida

| Etapa | Escopo | Critério de aceitação |
| --- | --- | --- |
| 09 | Baralho oficial na partida | Motor local e servidor utilizam o mesmo contrato e 98 registros homologados; remoção controlada do protótipo. |
| 10 | Compra aberta, fechada e oferta | Escolha de fonte e destinatário antes da revelação; transições, reposição e esgotamento testados. |
| 11 | Área pública e seleção de cartas | Somente o jogador autorizado altera seus conjuntos; cartas usadas não retornam; conjunto inválido não consome cartas. |
| 12 | Montagem visual de ligações | Conectores e posições coerentes com o contrato químico; validação desacoplada da animação. |
| 13 | Câmara de revelação | Arte oficial, frente/verso conforme estado e exibição consistente; sem vazamento antecipado. |
| 14 | Pontuação, vitória e fim de partida | Um ponto de cada categoria; esgotamento e empates conforme regra aprovada; registro de conjuntos. |
| 15 | Equilíbrio e regras complementares | Simulações e testes de 2–6 jogadores; descarte, limites e penalidades somente após aprovação explícita. |

## Multiplayer, ensino e homologação

| Etapa | Escopo | Critério de aceitação |
| --- | --- | --- |
| 16 | Paridade local/online e contratos | Mesmas regras e ações válidas; sincronização do motor e catálogo; testes de equivalência. |
| 17 | Sincronização, concorrência e reconexão | Revisões antigas rejeitadas; múltiplos clientes; preservação de estado; tratar abandono conforme regra aprovada. |
| 18 | Segurança e operação do Supabase | Proteção antiabuso, CAPTCHA, expiração/limpeza e isolamento; verificar RLS e segredos sem expor chaves administrativas. |
| 19 | Tutorial químico e feedback didático | Orientação interativa por etapa; explicar erros e distinção entre convenção lúdica e química real. |
| 20 | Homologação funcional, científica e visual | Fluxos completos local/online; revisão química; regressão visual desktop/mobile e publicação controlada. |

## Regras de execução

- Antes de começar: aprovar arquitetura, formatação e build, além da publicação de prévia.
- Usar o PR para uma responsabilidade; alterações transversais devem ser justificadas.
- Cada PR exige escopo, critérios de aceitação, testes positivos e negativos, documentação e evidência visual quando alterar telas.
- Confrontar regras ambíguas com o responsável antes de convertê-las em comportamento definitivo.
- A documentação antiga de protótipo contém referências obsoletas (60 variantes, artes não produzidas, ativação pendente); reconciliar no PR 01 com os catálogos existentes e registros atuais, sem apagar a história.
- Não declarar aprovação sem evidência; não mesclar automaticamente.
- Publicação pública e evolução do backend são etapas independentes, sem compartilhar o Supabase do Raízes.
