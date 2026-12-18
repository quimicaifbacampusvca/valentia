# Validação das regras homologadas

Foram simuladas 1.946 partidas com 14 perfis automatizados, rotação de assentos e os 91 pares de perfis representados em cada tamanho de mesa. Cada partida usa as mesmas 92 cartas. Os percentis medem turnos individuais. A coluna de reposição inclui as partidas que depois chegaram ao segundo esgotamento.

| Pessoas | Partidas | Três conquistas | Vitória por coesão | Empate | Reposição | Mediana | P90 |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 182 | 182 | 0 | 0 | 0 | 16 | 26 |
| 3 | 294 | 294 | 0 | 0 | 5 | 21 | 31 |
| 4 | 392 | 392 | 0 | 0 | 10 | 28 | 38 |
| 5 | 490 | 483 | 3 | 4 | 32 | 33 | 44 |
| 6 | 588 | 569 | 13 | 6 | 104 | 37 | 51 |

Houve 1.920 vitórias convencionais e 26 apurações por coesão, com 16 vitórias e 10 empates. Das 151 partidas com reposição, nenhuma exigiu outro embaralhamento. Não houve encerramento por limite de segurança. Registraram-se 26.729 realocações, 5.262 saturações, 778 duplicidades e nenhum descarte antecipado por excesso eletrônico.

A bateria registrou conquistas de 90 dos 143 modelos iônicos e covalentes. Os [53 restantes](formacoes-143.md) têm exemplos possíveis e podem ser trabalhados em aula. As estratégias programadas e a seleção de mesas afetam essas frequências. Os valores não estimam o tempo de uma aula nem a frequência de cada montagem com estudantes.

## Reprodução

Use Node.js 22 e execute `npm test` na raiz. Na branch de testes com o simulador de homologação, rode o comando abaixo. A base das sementes é 20470675. Cada pasta de saída em `comparativo-92` contém resumo, circulação e relatório por partida.

```bash
for n in 2 3 4 5 6; do node scripts/simular-homologacao.mjs "$n"; done
```
