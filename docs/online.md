# Multiplayer 0.1

> Registro histórico com atualização: projeto Valentia independente ativo, função valentia-room v1 ativa, autenticação anônima e smoke real aprovados anteriormente. Segurança antiabuso e homologação completa permanecem pendentes. O catálogo oficial ainda não foi integrado ao backend.
Proposta independente do Raízes da Matéria, inspirada no fluxo de salas e autoridade do servidor. 2–6 jogadores, anfitrião joga, apelido, código de 10 caracteres, autenticação anônima, estado persistido por 24h. Reconexão na mesma aba/sessão. Consulta periódica a cada 2 s (não usa Realtime neste MVP); atualização imediata após a própria ação. Não enviar baralho secreto ao cliente. Concorrência: compare-and-swap por revisão no banco, não aceitar revisões antigas. Sem mestre.
## Ativação (ainda não executada)
1. Autorizar projeto Supabase independente ou ambiente compartilhado com nomes isolados. Não modificar Raízes sem autorização.
2. Revisar e aplicar database/online.sql; verificar RLS e grants com advisors.
3. Habilitar anonymous sign-ins. Configurar proteção contra abuso, CAPTCHA antes de publicação pública, limites e limpeza de salas expiradas. Edge Function deve manter validação de JWT e conferir usuário em auth/v1/user.
4. Publicar valentia-room com os arquivos adjacentes. Confirmar secrets padrão no servidor. Preencher src/online-config.js com URL/chave pública exclusivamente. Não versionar service_role.
5. Testar dois navegadores distintos: criar, entrar, iniciar, compra aberta/fechada e oferta, validar 3 categorias, reconectar, tentativa fora do turno, concorrência e inspeção do payload. Não declarar homologado sem testes reais.
## Limitações
Sem abandono/substituição automática de jogadores, sem WebSocket, sem arte final. Sala expira em 24 horas; exclusão física e antiabuso ainda pendentes. Sem deploy nem banco provisionado.

## Implantação registrada
Projeto `valentia` (lqbhqnuegcsiozribmvk, sa-east-1). Migração `valentia_online_initial` aplicada. RLS ativada, acesso direto anon/authenticated negado. Edge Function `valentia-room` versão 1 ativa, verify_jwt=true. Chave pública configurada em src/online-config.js. Teste real em scripts/supabase-smoke.mjs; Auth anônimo depende da configuração do painel e não foi confirmado. Aviso RLS sem policy é intencional. Antes de publicação pública: CAPTCHA, limpeza de salas e usuários expirados e testes em navegadores.
