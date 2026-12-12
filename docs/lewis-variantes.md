# Lewis e variantes funcionais — etapa 02/20

## Dois modelos, duas responsabilidades

- Símbolo de Lewis convencional: pontos representam elétrons de valência. No modelo didático usual, distribuem-se os primeiros quatro pontos individualmente e depois formam-se pares. A orientação é gráfica, não uma geometria de orbitais.
- Variante do Valentia: disposição gráfica aprovada no catálogo, com pontos voltados à direita conforme a mecânica. Preserva-se o número total de elétrons. Uma distribuição lúdica não equivale automaticamente ao símbolo convencional, nem determina a ordem de ligação.

Exemplo: C possui quatro elétrons de valência no átomo neutro. A carta 006-04 concentra três pontos à direita, sem alterar o total. Isso é um arranjo lúdico, não evidência de uma ligação tripla possível.

## Inventário por orientação

| Família | 1 à direita | 2 à direita | 3 à direita | Total |
| --- | ---: | ---: | ---: | ---: |
| 1A | 14 | 0 | 0 | 14 |
| 2A | 8 | 6 | 0 | 14 |
| 3A | 6 | 7 | 1 | 14 |
| 4A | 6 | 7 | 1 | 14 |
| 5A | 6 | 7 | 1 | 14 |
| 6A | 6 | 7 | 1 | 14 |
| 7A | 14 | 0 | 0 | 14 |
| Total | 60 | 34 | 4 | 98 |

As quatro variantes com três pontos à direita: B 005-03, C 006-04, N 007-04 e Te 052-03. Outras distribuições podem também divergir do padrão convencional, inclusive pares antes de preencher os quatro lados. O relatório automatizado registra todos esses casos sem reprovar as artes por uma convenção de jogo.

## Uso do código

src/domain/lewis.js é independente de DOM, rede e renderização. Recebe dados normalizados pelo contrato v1. conventionalLewis calcula a distribuição didática; describeVariant separa os dois modelos; auditLewisCatalog registra divergências. Execute node scripts/audit-lewis.mjs para obter relatório JSON. Não foram modificadas artes, dados de origem, UI, regras de combinação, Supabase ou motor.

## Referências científicas

- OpenStax, Chemistry 2e, seção 7.3: https://openstax.org/books/chemistry-2e/pages/7-3-lewis-symbols-and-structures
- Chemistry LibreTexts, Valence Electrons and Lewis Dot Symbols: https://chem.libretexts.org/Courses/can/CHEM_410%3A_Chemistry_for_Health_Science/04%3A_Ions_and_Ionic_Compounds/4.02%3A__Valence_Electrons_and_Lewis_Dot_Symbols

A revisão de espécies químicas, conectores, multiplicidade e regras de vitória ocorrerá nos PRs específicos. Não se deve usar a contagem de pontos à direita como validação química isolada.
