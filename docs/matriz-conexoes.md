# Matriz de conexões — auditoria preliminar

Fonte: main `00e3a29fbe6e5c2289743a3b40bb400145c158c5`. Catálogos idênticos aos do PR 5: true. Inventário de 98 cartas e 38 elementos. A matriz JSON adjacente lista cada ID, os quatro lados, abordagens e portas propostas, além de exemplos com IDs de testemunho.

## Regras atualizadas

- Metálica: exatamente quatro cartas metálicas, iguais ou diferentes, rede simplificada. 42 cartas com permissão e 19 elementos; 111930 quartetos de IDs distintos (sem considerar distribuição entre jogadores). Não afirmar que toda combinação é uma liga real.
- Iônica: 2–4 cartas; conservação eletrônica, cargas e proporção válida. A capacidade da porta é indivisível (1/2/3); não é multiplicidade de ligação iônica.
- Covalente: 2–3 cartas; conectividade e ordem de ligação, conservação eletrônica, cargas formais, exceções ao octeto mediante catálogo.
- Destinatário escolhe a categoria autorizada; uma só abordagem encaminha automaticamente; três abordagens também existem nos dados e precisam revisão.
- Estouro por excesso de capacidade ou duplicidade de categoria (descartar ambas e perder ponto); pode ser voluntário. Monte inicial embaralhado, reembaralhar descarte ao esgotar. Mesa pública; transição local privada, online automática. Nenhuma mudança de motor neste commit.

## Limitações

Portas provisórias: contagem direita/esquerda; esquerda da 7A bloqueada provisoriamente por metadados de três pares livres e ordem covalente 1. Demais disponibilidades exigem conferência visual, inclusive distinção entre pares livres e pontos funcionais. Topo/base não são portas neste cenário. Rotação 180 e um vizinho por lado são hipóteses de triagem, não regras aprovadas definitivamente. Cada ID só pode ser usado uma vez. Ligações coordenadas, ramificações, valência variável e exceções precisam de modelagem adicional. Não se trata de enumeração de todas as espécies conhecidas.

## Resultados

| Categoria | Cartas | Elementos |
| --- | ---: | ---: |
| metalica | 42 | 19 |
| ionica | 72 | 28 |
| covalente | 73 | 26 |

| Categoria | Tamanho | Exemplos avaliados | Compatíveis no cenário | Elementos nos exemplos compatíveis |
| --- | ---: | ---: | ---: | ---: |
| ionica | 2 | 32 | 32 | 17 |
| ionica | 3 | 26 | 6 | 5 |
| ionica | 4 | 2 | 0 | 0 |
| covalente | 2 | 17 | 15 | 7 |
| covalente | 3 | 13 | 9 | 8 |

Exemplos compatíveis são candidatos estruturais, não espécies homologadas. Casos de radicais e ressonância estão marcados no JSON. Uma porta de dois elétrons não é automaticamente duas portas simples. Em particular, MgCl2 e AlF3 ficam bloqueados no cenário lateral estrito; CO2 exige duas portas de ordem 2 no C, inexistentes. N2 exige dois IDs com porta tripla, existe apenas um N. Avaliar portas ramificadas ou regra alternativa sem inventar elétrons ou cartas.

## Referências de fundamentação

- https://openstax.org/books/chemistry-2e/pages/7-1-ionic-bonding
- https://openstax.org/books/chemistry-2e/pages/7-3-lewis-symbols-and-structures
- https://openstax.org/books/chemistry-2e/pages/7-4-formal-charges-and-resonance
