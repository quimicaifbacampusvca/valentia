# Regras do Valentia — preparação do baralho

## Regra vigente de composição (progressivo V2)

A quantidade de participantes determina **quais cartas entram na partida**, não apenas o número de cartas. O estoque de 156 cartas é o conjunto completo de referência e só é utilizado integralmente em partidas de seis jogadores.

| Jogadores | Cartas | Versos simples | Versos duplos | Versos enigmáticos | Cartas fora da partida |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 99 | 33 | 33 | 33 | 57 |
| 3 | 105 | 35 | 35 | 35 | 51 |
| 4 | 111 | 37 | 37 | 37 | 45 |
| 5 | 120 | 40 | 40 | 40 | 36 |
| 6 | 156 | 52 | 52 | 52 | 0 |

Antes de embaralhar, selecionar o subconjunto fixo de cartas definido no **[inventário oficial de composição V2](baralhos-progressivos-v2.md)**. O inventário identifica individualmente as 156 cópias, suas variantes, versos, pistas e número mínimo de participantes. Também informa as quantidades por família e elemento. Não selecionar aleatoriamente as cartas que serão retiradas, nem substituir livremente variantes de um mesmo elemento. As cartas externas à partida não entram no descarte nem na reciclagem.

A composição progressiva preserva 38 elementos, todos os 136 modelos químicos homologados (53 covalentes e 83 iônicos) e a formação metálica. A seleção V2 foi validada em 6.461 partidas simuladas com 14 perfis estratégicos e 150 testes automatizados aprovados. A especificação V2 substitui a composição experimental V1 para a montagem dos baralhos; a seleção é aplicada em novas partidas da arena local e online pela função startOfficialMatch. A publicação e o teste real do servidor ainda dependem da aprovação do PR.

## Registro histórico (não normativo)

As regras abaixo foram registradas no protótipo 0.1 e são mantidas para rastreabilidade. As referências a 60 variantes, 98 cartas, rede metálica provisória e encerramento por esgotamento não descrevem a regra homologada atual de composição e não devem ser usadas como instruções de preparação.

> Registro histórico do motor provisório. O catálogo oficial de consulta já possui 98 cartas aprovadas artisticamente; consulte [contrato v1](catalogo-oficial.md). A referência a 60 variantes abaixo é histórica, não a meta atual. O motor não foi migrado nesta etapa.
Confirmado: 38 elementos dos grupos 1, 2, 13–17 até At, mais Fr e Ra; excluir gases nobres e superpesados; vitória exige um ponto metálico, um iônico e um covalente. Lewis do átomo neutro é invariável por variante.
Provisório: 98 cartas, 14 por família; cópias de teste não equivalem às 60 variantes finais. Partida local 2–6 jogadores. Uma carta aberta e topo fechado com pista de família. Jogador escolhe fonte e destinatário antes de revelar o topo. Carta revelada entra na área pública do destinatário. Jogador ativo pode validar um ou mais conjuntos próprios por turno após comprar; cartas usadas não retornam. Conjunto inválido não consome cartas. Limite e penalidades ainda não definidos. Ao esgotar o baralho, termina sem vencedor se ninguém completou as três categorias.
Validação inicial por catálogo de exemplos, não por soma de elétrons. Rede metálica: duas cartas do mesmo metal como convenção de jogo (mínimo provisório, não representa molécula). Fórmulas iônicas são unidades de fórmula, não moléculas. PCl5 é exemplo molecular em fase gasosa. BF3 é exceção ao octeto. Lista não exaustiva. Elementos raros permanecem no catálogo; combinações ainda precisam revisão e não são inventadas.
Pendências: 60 variantes, regras de descarte e equilíbrio, conectores gráficos, revisão química com referências, modo online com estado autoritativo, testes visuais, artes WebP.
