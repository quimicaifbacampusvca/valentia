# Diretriz normativa de paridade visual e funcional
Referência: Raízes da Matéria main 03e6d63e327fda01274ade810a1b14a43d82eb7c. Não criar uma interface alternativa quando já existe padrão homologado no Raízes. Preservar geometria, navegação, foco, responsividade, comportamento de painéis e controles. Adaptar apenas marca, paleta, artes, textos, quantidade de jogadores e regras específicas. Supabase exclusivo do Valentia (sem migração de banco). Não copiar dados, guardiões, mapas, Libras ou mecânicas incompatíveis.

| Componente de referência | Valentia | Estado |
|---|---|---|
| App home-lobby-v4 + homeLayout.css | Mesmo arranjo de identidade, portal Jogar, exposição livre e atalho | implementação, revisão visual pendente |
| DeckCarousel + cardLibrary.css | Cinco zonas fixas, destaque por hover/foco/seleção, consultar carta, prévia mobile recolhível; SEM caixa externa do leque | implementação, testes novos |
| GameHeader + navigationDrawer.css | Menu modal lateral direito de altura integral, fechar, Esc, foco, item atual, alvos 44px | implementação, testes novos |
| play-modes-v2 | Três portais com arte, descrição e ação, reflow mobile | revisão estética pendente |
| PreparationLayout | Formulário e prévia compartilhados local/online | revisão pendente |
| LibraryFilters + CardDetail | Filtros, galeria, ampliação frente/verso, anterior/próximo, teclado, contador | implementação parcial; layout selecionável e filtros avançados pendentes |
| arena-workspace-grid + MatchLayers | Mesa principal, ações e jogadores recolhíveis, lógica compartilhada | parcial; falta homologar arena com cartas oficiais, revelação, gestos pertinentes |
| GuidedTutorial | Tutorial interativo específico do Valentia | pendente |
| Visual inspection | Capturas Chromium em desktop, tablet e mobile; incluir paisagem, WebKit e Firefox antes da homologação | parcial |

Não declarar cópia idêntica até comparar capturas reais lado a lado com o Raízes e aprovar cada tela. As cartas na partida ainda são protótipo: reconciliar identificadores, pistas ambíguas e regras antes de vincular artes. O catálogo de consulta permanece intacto. Não mesclar antes da aprovação visual.
