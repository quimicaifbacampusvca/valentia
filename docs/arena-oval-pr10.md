# Arena oval — revisão posterior ao PR 9
Base: 5a55b15. Não mesclar antes da inspeção.
- Mesa oval adaptativa; 2–6, ordem cíclica preservada. Online: observador inferior permanente; não girar ao mudar turno. Local: assentos fixos no dispositivo compartilhado nesta etapa.
- Retrato: oval vertical, bancada inferior ampliada, demais em arco. Paisagem: oval horizontal; textura WebP intacta.
- Cartas mantêm proporção e orientação do dono; conquistas horizontais. Consulta da formação e ampliação individual sem girar a arte; doca mobile recolhível. Indicadores M/I/C discretos.
- Vídeos: partida completa em velocidade normal, captura isolada do dialog de vitória com timestamps, Firefox e Chromium. Não modificar celebração homologada antes de distinguir defeitos do gravador.
- Capturas: 9 resoluções, 2–6, mesa preenchida e consulta, modais. Conferir sobreposição, área de toque, legibilidade, animações e ausência de overflow. Ainda falta inspeção humana e online com 3–6 clientes reais.
- 150 sorteios independentes, limite 300 jogadas, conservação de cartas/ordem de turno, registro de vitória, retornos e duplicidade. Política heurística sem realocação; não representa duração humana ou equilíbrio definitivo.
- Pendências separadas: Fr e testes afetados; validação de catálogo químico, dueto/octeto, saturação e excesso eletrônico; não habilitar sem regras homologadas. Pinça/zoom da mesa ainda não implementados; ampliação por consulta nesta etapa.

## Revisão da mesa exclusivamente de cartas
- Marcadores, nomes, indicadores e legendas fora da superfície; a própria carta é o controle de consulta.
- A entrega e a revelação são automáticas por evento confirmado, sem modal de confirmação pública. A frente aparece e voa para a bancada; apenas jogador ativo e destinatário decidem.
- Transporte nesta etapa: consulta de revisão a cada 500 ms com página visível. Não é Realtime push nem sincronismo absoluto; medir atrasos. Histórico preserva ordem e deduplicação.
- Teste da conquista verifica ampliação, ausência de edição e retorno à formação. Instalar FFmpeg antes da conversão.
- O PR não altera a Edge Function, catálogo ou motor químico. O zoom gestual continua pendente.

- Bateria adicional: 2–6 clientes simulados e seis clientes reais, dois envios e uma revelação por sala, sem cliques dos espectadores, conferência de frente, dono, ordem e diferença de início (limite de teste 3 s, registrar valores reais). Gravar seis perspectivas simultâneas.
