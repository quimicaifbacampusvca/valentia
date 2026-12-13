# Correção do baralho único
Base: main d68ba1e (PR10 integrado), Supabase v4. O padrão proporcional antigo produzia 200 cartas com dois participantes (198 restantes após a primeira entrega). O ensaio de competição entre perfis validou 98/101/196, com 98 recomendado para 2–6.
## Correção
- Motor local e servidor idênticos: padrão single, uma instância de cada ID, 98 cartas totais, 97 fechadas e uma aberta no início.
- Fr 087-01 habilitado no baralho em execução para iônica/metálica tal como no ensaio de 98 e na decisão didática já registrada; a arte e o catálogo de consulta permanecem marcados como pendentes, sem homologação química experimental.
- Reforçado 101 e duplo 196 continuam apenas como opções explícitas para ensaios; o servidor não aceita tamanho arbitrário enviado pelo cliente.
- Ajustar fixtures dependentes das duplicações: conservação de 98, cartas distintas, água em vez de metano (metano não cabe no estoque de três H), leque de seis participantes com IDs reais.
- Salas já abertas não são alteradas. Após CI, integrar à main, publicar o frontend e redeploy dos oito arquivos da função valentia-room com verify_jwt=true. Validar sala nova de 2 a 6 pessoas.

## Descarte virado para baixo
Todas as cartas destinadas ao descarte (saturação, excesso eletrônico/metálico e duplicidade) são animadas com o verso visível e permanecem de face para baixo no monte e na consulta. O servidor projeta apenas backUrl e quantidade do descarte. Eventos antigos recebem o mesmo tratamento no cliente; reciclagem e conservação de cartas não mudam. Testes de eventos, projeção e inspeção do monte adicionados.

## Animação de retirada do monte
Prévia automática no turno: verso desloca do monte até a consulta privada e vira (850 ms), uma vez por turno; decisões bloqueadas apenas durante essa apresentação, fechamento disponível. Somente o jogador ativo recebe a frente privada. A entrega/revelação pública existente (1850 ms) começa pelo verso quando a origem é o monte fechado e vira no centro antes do deslocamento final. Sem nova compra ou alteração de estado; acessibilidade respeita movimento reduzido. Verificação unitária e espera de apresentação atualizadas; inspeção em navegador ainda necessária.

## Separação espacial de montes e conquistas
Relato em partida online de dois jogadores: montes centrais sobrepostos e conquista próxima da borda. Fixar grade de 1–3 colunas, largura limitada por tamanho da mesa e duas faixas por assento (formações e conquistas), com respiro e redução adaptativa apenas quando coexistem. Preservar ângulos e proporção das artes. Bateria específica de 18 imagens nas nove resoluções: conquista de um jogador e duas faixas ocupadas em ambos, três montes, usando estado de teste com cartas únicas. Medir distância entre montes, montes e formações/conquistas e entre faixas do mesmo jogador. Sem alteração de regras ou geração de vídeo. Homologação visual pendente.

## Posições permanentes e validação de 2–6 jogadores
Monte fechado à esquerda, carta da mesa no centro, descarte à direita. As três caixas permanecem visíveis, com contorno discreto e botão desabilitado quando vazias; não deslocar os montes nem mudar a legenda. A bateria geométrica passa a cobrir 2–6 jogadores × nove resoluções × quatro densidades (180 estados), com oito combinações de ocupação por estado (1440 verificações de estabilidade), 30 imagens previstas (mesa cheia, três resoluções e dois estados de ocupação), além de falhas. Mede também colisões entre grupos de jogadores diferentes. Retângulos projetados são conservadores para diagonais: distinguir falso positivo por inspeção. Sem publicação ou alteração de regras nesta etapa.
