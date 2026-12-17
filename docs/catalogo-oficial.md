# Contrato de dados oficial — v1

PR funcional 01 de 20. Fonte: os sete arquivos assets/cartas/{1A..7A}/catalogo_*.json aprovados. Não alterar os arquivos de arte nem o catálogo provisório da partida nesta etapa.

## Inventário

| Família | Simples | Duplo | Enigmático | Total |
| --- | ---: | ---: | ---: | ---: |
| 1A | 7 | 4 | 3 | 14 |
| 2A | 6 | 5 | 3 | 14 |
| 3A | 5 | 6 | 3 | 14 |
| 4A | 5 | 6 | 3 | 14 |
| 5A | 5 | 6 | 3 | 14 |
| 6A | 5 | 6 | 3 | 14 |
| 7A | 5 | 6 | 3 | 14 |
| Total | 38 | 39 | 21 | 98 |

São 38 elementos e 98 variantes identificadas individualmente. O contrato valida estrutura e referências; não homologa abordagens químicas.

## Modelo

| Campo | Tipo e finalidade |
| --- | --- |
| id | string, Z com 3 dígitos e sufixo de variante com 2 |
| numero_atomico, simbolo, nome | identificação do elemento |
| familia, grupo | classificação periódica; grupo derivado quando ausente |
| eletrons_valencia | quantidade de elétrons de valência |
| posicoes_eletrons | lista de posições, preservando repetições |
| eletrons_a_direita | contagem derivada quando ausente |
| classe, verso, familias_possiveis | classificação e conjunto de pistas; não prova equivalência visual dos versos |
| abordagens | proposta de possibilidades; revisão científica posterior |
| frente, arte_verso, camada | referências relativas WebP; camada opcional |
| validacao | estado original, quando informado; ausência não implica aprovação |
| frontUrl, backUrl | caminhos resolvidos para a interface |

## Normalização

28 registros (1A e 2A) não registram grupo; derivado da família. A família 1A usa posicao_eletron singular, convertido em lista. A contagem à direita deriva da lista quando ausente. Campos específicos são preservados. Nenhuma regra de ligação é inferida desses campos. Não há migração do Supabase nem troca do motor de partida.

## Próximos PRs

Lewis e variantes, equivalência dos versos (incluindo bytes e projeção pública), revisão científica e integração ao motor. O catálogo de consulta e o protótipo permanecem separados.

O registro 087-01 (Fr) está homologado para as abordagens iônica e metálica no modelo didático, por decisão do mantenedor. Não inferir outras possibilidades químicas.
