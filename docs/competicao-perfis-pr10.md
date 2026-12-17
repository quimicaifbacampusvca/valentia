# Competição entre perfis — PR 10
Ensaio com motor real e confirmação voluntária, baralhos 98/101/196 e 2–6 jogadores. Nenhuma alteração de regra, baralho padrão, arte ou Supabase.
## Desenho
- Iniciante: destinatário parcialmente aleatório, categoria aleatória, confirma maior trecho disponível, sem realocação.
- Químico: otimiza montagens por variantes e ordem, realoca/reordena, pode adiar uma ligação para construir outra ou preservar conquista.
- Ofensivo: usa montagem e prioriza entregas prejudiciais a adversários próximos da vitória; não controla a categoria escolhida pelo destinatário.
- Defensivo: valoriza evitar duplicidade e saturação, pode adiar duplicidade sempre que permitido, realiza até quatro melhorias legais.
- Dois e três: todas as combinações de perfis; quatro: um de cada; cinco: um perfil duplicado alternadamente; seis: todas as seis duplas de perfis duplicados. Cada bloco usa o mesmo sorteio inicial em todas as rotações; a ordem base é embaralhada deterministicamente.
- 1.200 partidas por composição para 2–5, 1.224 para 6; total 18.072. 300 turnos máximos, sem inventar vencedor. Taxa individual = vitórias/participações daquele perfil; referência uniforme 1/n. Não comparar taxa bruta de 2 com 6 diretamente. Rotações emparelhadas não são amostras independentes.
- Medir vitórias por perfil/assento, pontos finais, duração, entregas próprias/adversárias, confirmações, adiamentos, duplicidades, saturações, excessos, realocações, reciclagens e composição vencedora. Verificação de conservação dos UIDs, validade das conquistas, fase e vitória.
- Fr recebe permissão apenas no catálogo experimental, como na bateria precedente. As políticas são heurísticas, não equivalem à aprendizagem ou ao desempenho humano; resultados não comprovam equilíbrio universal. Iniciante tem acesso aos candidatos validados pelo motor, não escolhe por fórmula inválida. Não há leitura de cartas fechadas futuras: somente o ativo vê a carta atual.
