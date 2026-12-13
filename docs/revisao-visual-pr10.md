# Revisão visual PR10 — 13/12/2026
Base de evidência: commit aa43240, execução 49060424464, artefato 16654222396. 329 imagens nas nove resoluções, zero overflow, imagens quebradas ou erros JS no relatório. Primeiras 20 inspecionadas individualmente; outras 309 em 18 pranchas por resolução (triagem geral, não validação pixel a pixel).
## Corrigir nesta etapa
- V01 indicadores no contorno e coerentes com os assentos (04–05, 15–18, 20–24). Trilhos laterais, topologia de cinco colunas, nomes quebram linha.
- V02 cabeçalho sticky sobre cartas em compacto, 360 e horizontal (05, 16, 17, 18, 21, 23, 24); manter fluxo normal na arena. Fundo contínuo, mesa desktop usa área maior.
- V03/V04 escala proporcional ao número de jogadores, com leitura do observador inferior e cartas dos adversários; medir visualmente a mesa de seis ocupada.
- V05 leque com abertura maior; preservar proporção e WebP.
- V06 montes centrais mais legíveis. V07 estado de conquista, marcadores e contraste.
- V08 confirmação de formações (17b/17c) em grade; V09 consulta pública (18a/22) compacta, cabeçalho de fechamento acessível. 
- Menu (02): aguardar fim da animação de entrada antes de capturar; a evidência anterior não permite concluir que o menu permanece oculto.
## Pode ficar para depois
01/02a/02b: refinar hierarquia e espaços ociosos em desktop/tablet. 03/06–09: acabamento e distribuição de painéis de preparação, convite e lobby. 11–12b: refinamento de grade e apresentação frontal/verso, sem mudar as artes. 13: diagramação de regras. 14: centralização fina da passagem de turno. 17a/19/19a: modais de formação e zoom preservados. Não alterar conteúdo químico nem resolver pendências químicas nesta rodada.
## Evidência reduzida
Nove resoluções, 96 PNGs planejados: 8 comuns (72) + 6 adicionais em desktop/mobile/horizontal (18) + 3 assentos extras em desktop/mobile (6). Diagnóstico de todas as 329 situações continua, screenshots somente para seleção e falhas, nomes originais intactos. VALENTIA_FULL_CAPTURES=1 restaura modo completo. Sem vídeos, sem simulações ou novas baterias de mecânica. A homologação depende de nova inspeção visual, especialmente 320x568 e mesa de seis.

## Rodada final V10–V17
Base b09918a: 96 capturas, nove resoluções, 329 situações, sem falhas automáticas. Inspeção por pranchas apontou cartas fora do contorno e leques próximos aos montes (especialmente horizontal), indicadores laterais estreitos, monte único deslocado, fundo descontínuo e afastamento superior desktop.
- Geometria: assentos internos, largura/altura das cartas adaptada ao horizontal; sem clipping. Indicadores laterais compactos com nome completo no título/aria-label e consulta existente.
- Montes: somente os não vazios ocupam espaço visual, legenda acompanha a ordem efetiva. Botões e seletores permanecem.
- Fundo contínuo, passagem de turno compacta, indicadores superiores mais próximos da superfície projetada. Verificação considera a superfície real para marcadores superiores, não a caixa não projetada.
- Evidência: 24 PNGs planejados (18 de mesa cheia/leque nas nove resoluções; 6 de dois jogadores/passagem em desktop, mobile e horizontal), mais falhas se houver. Diagnóstico dos 329 estados preservado. Sem alteração de regras, IDs ou servidor. Confirmação visual ainda necessária.
