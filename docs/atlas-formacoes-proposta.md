# Atlas de Formações — proposta em discussão

Status: rascunho, sem homologação de interface.

## Escopo
- Consultar formações metálicas, iônicas e covalentes utilizando o catálogo homologado e as artes oficiais das 98 cartas.
- Reutilizar o modelo de validação existente, sem alterar as regras do jogo ou a arena aprovada no PR 12.
- Distinguir a biblioteca de cartas individuais do Atlas de combinações. A montagem livre ficará para o Laboratório (PR posterior).

## Proposta visual a discutir
- Desktop/notebook 16:9: catálogo pesquisável e área de visualização da formação selecionada, com painel de informações conciso.
- Mobile vertical: navegação adaptada, visualização ampliável das cartas, detalhes contextuais e controles por ícones acessíveis.
- Mobile horizontal: compatibilidade funcional, sem comprometer os layouts prioritários.
- Filtros por tipo de ligação, elemento e fórmula; exibir apenas combinações homologadas, respeitando as simplificações pedagógicas do Valentia. Não assumir que uma combinação válida no jogo é descrição completa de uma espécie química real.
- Representar transferência, compartilhamento e deslocalização de elétrons de forma coerente com cada modelo, sem adicionar regras novas.

## Homologação futura
- Aprovar proposta visual antes de implementar.
- Testar fidelidade ao catálogo, disponibilidade real das cartas, filtros, navegação, zoom, acessibilidade, desktop Full HD/notebook e mobile vertical.
- Inspecionar capturas reais antes do merge; preservar arena e paridade local/online.
- Após merge, confirmar GitHub Pages e comparar backend publicado no Supabase com a main; publicar somente mudanças de backend necessárias e validar a partida online.

Nenhuma mudança de código do jogo neste primeiro commit.

## Requisitos definidos na discussão — navegação e coerência das cartas
- Mobile vertical: eliminar a faixa de rolagem horizontal de formações; utilizar botões anterior/próximo (setas esquerda/direita), indicador de posição e acesso compacto aos filtros. As setas percorrem o resultado filtrado; desabilitar nos limites.
- Não escolher cartas somente pelo símbolo ou fórmula. Enumerar variantes reais por ID, com estoque de uma unidade por variante do baralho de 98 cartas, e validar a combinação completa no motor existente (`compatibleNode`, `solveModel` e, quando aplicável à ordem da bancada, `matchPositionedModels`).
- Renderizar as artes WebP exatas, com coordenadas e rotações retornadas pelo validador. Cada aresta precisa conectar lados com a mesma ordem de ligação autorizada; não desenhar ligação simples contra um par de elétrons. Não modificar a arte para forçar encaixe.
- Exemplo H₂O: dois H de IDs distintos, cada qual com uma conexão simples, ligados a duas faces distintas do O que tenham exatamente um elétron cada. Uma disposição H• diante de uma face O: não é válida como ligação simples; outra rotação/face da mesma variante pode ser válida se homologada pelo motor. Não excluir variantes por classe do verso isoladamente.
- Exibir somente combinações concretamente montáveis no estoque, sem reutilizar a mesma carta; distinguir fórmula homologada de variante e orientação. Adicionar testes positivos e negativos de encaixe e de conservação de cartas, incluindo H₂O. A química real e a convenção gráfica do jogo devem permanecer distinguíveis.

## Organização visual aprovada
- Desktop/notebook: opção B, Atlas exploratório, com navegação lateral pesquisável e área central ampla para a formação selecionada.
- Mobile vertical: uma formação por vez, sem faixa de rolagem horizontal; setas anterior/próximo com indicador de posição, controles compactos de filtro e detalhes, cartas ampliáveis.
- Agrupar variantes válidas sob a mesma fórmula/modelo; permitir navegar entre variantes sem duplicar a formação no catálogo principal. Usar as artes e os encaixes reais homologados.
- Preservar a estrutura da arena e a biblioteca existente. Implementação e inspeção visual ainda pendentes.

- Ajuste aprovado: o texto central entre as setas é o nome do composto/espécie (por exemplo, Água), com o contador em linha secundária; Rede metálica para a regra metálica. Não usar o rótulo genérico Formações nessa posição.

## Duas visualizações da mesma formação
- Seletor Bancada / Formação do ponto acima da área de cartas, tanto no desktop quanto no mobile. Bancada como estado inicial.
- Bancada: sequência horizontal das cartas na ordem aceita pelo motor, arte em orientação original (0°), sem linhas de ligação artificiais. Não oferece rotação interativa. A disposição lógica é distinta da geometria de apresentação.
- Formação do ponto: coordenadas e rotações 0°, 90°, 180° e 270° devolvidas pelo validador para exibir o encaixe visual, preservando as mesmas cartas. Para a rede metálica, agrupamento ilustrativo.
- Alternar vistas não muda fórmula, variante, filtros, IDs, ordem da bancada nem regras de pontuação. Não alterar o motor ou o backend neste PR.
- Capturar e testar ambas as vistas em todas as resoluções e tipos de ligação.

## Galeria metálica aprovada (máximo 30 modelos)
- 10 ligas reais representativas de cinco cartas distintas e 20 redes uniformes conceituais, limitadas ao estoque efetivo dos 20 metais elegíveis no baralho. Nenhuma carta duplicada; redes puras exibem apenas 1–3 cartas e são explicitamente não pontuáveis.
- Nome da liga e símbolos dos constituintes, sem fórmula molecular, com aviso de que quantidades de cartas não representam porcentagens, fase ou composição industrial. Fr, Ra e Po são representações conceituais, não instruções experimentais.
- Ligações metálicas: bancada linear e rede com campo ilustrativo de elétrons deslocalizados. Seletor de variantes oculto (um exemplo por modelo). Nomes e quantidades descritos em src/domain/atlas.js.
- Referências: https://patents.google.com/patent/EP2882567A1/en (Rose, Field, Cerrolow 174); https://www.indium.com/blog/a-guide-to-low-temperature-solder-alloys/ e https://www.indium.com/blog/making-bismuth-solder-less-brittle/ (soldas); https://www.sciencedirect.com/science/article/pii/S2589152922003234 (Ga-In-Sn, Galinstan); https://doi.org/10.1016/j.jre.2026.02.009 (Mg-Li e Mg-Li-Al); https://www.sciencedirect.com/topics/materials-science/aluminum-magnesium-alloys (Al-Mg).

## Refinamento final: versos não distinguem formações
- Agrupar combinações aceitas pelo motor pela distribuição eletrônica de cada frente (símbolo e contagem em cada lado), ignorando IDs, classes e versos para a deduplicação visual. A busca ainda utiliza IDs reais distintos e só registra a chave depois de encontrar um encaixe aceito, preservando a disponibilidade do baralho.
- Ocultar a navegação secundária quando existe um único encaixe; quando houver diferenças eletrônicas reais, rotular como Encaixe. Remover classe de verso e ID dos textos de consulta do Atlas; manter o link individual da carta para a biblioteca.
- Preservar os 30 modelos metálicos, navegação principal, vistas e motor local/online. Testar ausência de duplicatas e casos NaCl, H₂O e variantes de O.

## Terceira vista — Cartas e elétrons
- Seletor comum Bancada / Formação do ponto / Cartas e elétrons, mantendo fórmula, encaixe e filtros selecionados.
- A terceira vista agrupa as frentes eletrônicas usadas no encaixe validado, exibe arte oficial ampliável, número de cartas necessárias, número total no baralho único elegível para o tipo de ligação e elétrons por face. O estoque é estático do baralho completo, não a mão de uma partida; não conta versos como diferenças químicas. Em redes conceituais, indicar cartas exibidas, não necessárias para pontuar.
- Encaixes eletrônicos alternativos continuam acessíveis pelo seletor existente somente quando diferem de fato. Sem mudanças de motor, arte, backend ou regras.
- Testar H₂O (2 H necessários, 3 cartas H disponíveis), contagem por distribuição de O, demais formações e as três vistas nas seis resoluções.
