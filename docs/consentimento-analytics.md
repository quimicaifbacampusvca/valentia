# PR 19 — Dados e consentimento
## Escopo deste rascunho
Formulário legível, escolha explícita sem pré-seleção, opção de recusa sem requisitos, leitura integral em diálogo e página permanente. Local: uma etapa privada por assento, com passagem de dispositivo; online: um diálogo individual por navegador, sem revelar escolhas aos outros. A prévia não persiste nem transmite escolhas. Fechar ou ignorar não bloqueia a partida. A política é minuta-0.1, não é termo válido. Coleta desativada. Nenhuma alteração em Supabase, motor, PR 18 ou Analytics.

## Bloqueadores de ativação
- Homologar controlador, contato oficial, operadores, finalidade, retenção, compartilhamentos/transferências e procedimento de direitos.
- Coleta inicialmente restrita a partidas integralmente de adultos; definir procedimento institucional para menores e eventual pesquisa científica em etapa própria.
- Implementar consentimento real versionado e revogação: no online, servidor autenticado registra somente a manifestação do próprio participante; no local, cada assento manifesta individualmente. Não compartilhar status individual com os demais. Ausência, recusa, revogação ou versão divergente bloqueiam a partida inteira para fins analíticos.
- Banco independente, RLS, credenciais exclusivamente servidor, contratos de ingestão, idempotência, minimização, retenção e exclusão; verificar desligamento global no servidor e tratamento de indisponibilidade. O contrato JS deste PR é teste de elegibilidade, não prova de consentimento nem barreira de servidor implementada.
- Não reusar consentimento de demonstração. Sem coleta retroativa. Dados operacionais de sala separados dos analíticos. PR 20 painel independente, somente após homologação.
Referências: LGPD arts. 8, 9, 14 e 18 (https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm); Enunciado CD/ANPD 1/2023 (https://bibliotecadigital.mj.gov.br/handle/1/10215). 
