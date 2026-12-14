# PR 14 — Aprendizagem de Química
Seis módulos: propriedades, dueto/octeto e exceções, ligação iônica, covalente, metálica, aplicação no Valentia. Navegação lateral desktop, seletor e setas mobile. Catálogo oficial de 38 elementos/98 cartas; exemplos gráficos esquemáticos, sem simular dinâmica quântica ou composições industriais. Tendências qualitativas, sem valores experimentais fabricados. Exemplo de H₂O validado pelo Atlas e link para consulta. Laboratório de montagem livre e regras detalhadas permanecem fora deste PR. Testes unitários e 14 estados visuais em seis resoluções (84 capturas previstas). Não altera motor, Supabase ou regras.

## Revisão de Lewis e direção eletrônica
Símbolos de Lewis sem círculos/orbitais, pares livres explícitos, traços centrados para ligações múltiplas e seta com origem/destino exatos para NaCl. BF₃, BCl₃ e BeCl₂ em Lewis químico e encaixe ortogonal do motor. Campo metálico qualitativo, sem sobrepor símbolos; não é Lewis molecular. Testes de simetria vetorial, conservação de elétrons, posições e encaixes; 19 estados por resolução (114 capturas previstas). Sem alterações no motor ou backend.

## Revisão de ocupação e controles
Enquadramento pelo conteúdo efetivo de cada SVG, legenda externa, escala uniforme e margem; átomos aproximados para reduzir traços longos. Navegação por setas junto ao título, seletores de composto e modo em grupos próprios fora do desenho. Teste de ocupação mínima em pelo menos um eixo, recortes, posição dos controles e comprimento das ligações; 114 capturas previstas. A escala não representa comprimento de ligação experimental.

Correção da execução visual #4: substituir mínimos fixos de enquadramento por margem proporcional, preservando a exigência de ocupação de 60% em pelo menos um eixo. Registrar medições inclusive em falhas. Nenhuma mudança na geometria química.

## Escala gráfica uniforme
Uma única escala responsiva por resolução para símbolos (27 unidades), pontos e traços; não cresce quando o átomo está isolado. Moldura acompanha o desenho, ligações diatômicas com centros separados por 84 unidades e traços de 40 unidades. Campo metálico ilustrativo de nove centros, mais compacto, sem relação estequiométrica. Teste mede escala efetiva via matriz SVG, tolerância de 2,5% entre todos os diagramas na mesma resolução, símbolo de no mínimo 16 px, mantendo ocupação, direção e ausência de recortes. 114 capturas previstas.

## Revisão de navegação e aplicação
Lista lateral exclusivamente no desktop; setas e indicador exclusivamente no mobile, sem seletor redundante. Ícones com nomes acessíveis para dueto, octeto, exceções e representação. Link contextual do Atlas apenas em aplicação. Arco de transferência mais baixo, origem e destino inalterados. Água, NaCl e solda Sn–Pb com diagramas e cartas de formações disponíveis. 21 estados por resolução, 126 capturas previstas. Testes de navegação exclusiva, acessibilidade dos ícones, arco, quantidade de cartas e escala comum.

## Aproveitamento vertical mobile
Em retrato, o painel ocupa no mínimo a altura útil: navegação no topo, desenho centralizado na área flexível, explicação na base, rolagem natural quando necessária. No dueto/octeto, as exceções passam a usar uma única barra contextual inferior com seletor de composto e dois ícones de representação; desktop mantém os botões. Escala comum preservada. Testes verificam barra em uma linha, posição fora do desenho, ausência de espaço externo inferior e os 21 estados em seis resoluções.

## Correção da regressão visual #8
Restaurar a grade de uma coluna com largura explícita, áreas nomeadas e alinhamento stretch, evitando colapso de largura intrínseca do container inline-size. O painel em retrato cresce até a altura útil; desenho na faixa flexível e barra contextual abaixo. Desktop preservado. Guardas de largura da coluna, texto, dimensões físicas de SVG/glifos, seletor e rolagem. Manter 126 capturas e testes químicos.

## Exemplos simultâneos de dueto e octeto
Dueto: He, H₂, H₂O; octeto: Ne, Cl₂, H₂O. Água com geometria angular aproximada de 104,5°, dois pares livres e destaque dos H ou O conforme a regra; mesma estrutura nos dois casos. Comparação em uma linha no desktop quando couber; duas figuras acima e água abaixo no retrato. Sem novos controles ou alterações nas exceções, no motor ou no backend. Testes de contagem total/local, geometria e escala em todos os SVGs, molduras sem sobreposição. 126 capturas previstas. Em compacto, rolagem adicional limitada para os três exemplos em vez de ocultá-los.

## Paridade Lewis / encaixe no dueto e octeto
Mesmos dois ícones e barra contextual das exceções. H₂, Cl₂ e H₂O usam formações homologadas pelo Atlas no modo didático; He e Ne permanecem exemplos químicos, explicitamente sem carta. A água conserva o destaque H/O conforme o conceito. Em telas largas, os três exemplos podem ocupar a mesma linha; retrato preservado. Testes verificam alternância, IDs, contagem de elétrons, direções e dimensões; 23 estados por resolução (138 capturas previstas). Sem mudanças nas exceções, no motor ou backend.

## Doca contextual desktop
Os controles de todos os conteúdos ocupam uma coluna vertical entre a lista de conteúdos e a área de desenho. Dueto, octeto e exceções usam doca de 64 px; opções com texto usam 152 px. Os grupos de composto e representação ficam separados. Mobile mantém a ordem e o layout anteriores via display:contents, sem duplicação de botões. Testes verificam posição, alinhamento, tamanho, ausência de sobreposição e preservação da escala. 138 capturas previstas.
