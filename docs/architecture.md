# Arquitetura e engenharia de software — Valentia

## Objetivo
Separar regras, apresentação, comunicação e entrega; preservar o comportamento homologado no PR 3. Sem mudança de regra química, sem alteração das artes e sem migração do Supabase.

## Mapa atual e responsabilidades

| Caminho | Responsabilidade |
| --- | --- |
| Páginas HTML na raiz | Pontos de entrada e estrutura semântica |
| src/engine.js | Estado e regras de domínio, independentes de DOM e rede |
| src/app.js | Controlador da partida local |
| src/online.js | Controlador da partida online e sincronização |
| src/ui/ | Templates de partida e utilitário de escape |
| src/workspace.js | Composição compartilhada dos painéis |
| src/catalog-library.js | Carregamento e filtragem do catálogo de consulta |
| src/library.js e src/deck-showcase.js | Interação com cartas de consulta |
| src/navigation.js | Navegação e menu |
| src/styles/ | Base, layout e paridade, em ordem de cascata |
| src/online-client.js | Transporte e autenticação |
| src/online-config.js e project-guard.js | Endpoint exclusivo do Valentia |
| data/ | Dados do protótipo de partida (não são as artes oficiais) |
| assets/cartas/ | Catálogos e artes oficiais, sem alterações |
| supabase/functions/valentia-room/ | Backend autorizado, motor e catálogo espelhados |
| database/ | Definição SQL |
| tests/ | Testes de domínio, interface, integração e isolamento |
| scripts/ | Build e verificações |
| .github/workflows/ | CI, evidência visual e publicação |

## Convenções
Indentação de dois espaços, UTF-8, nomes descritivos, funções pequenas e coesas, imports explícitos, comentários que expliquem decisões e não repitam código, nenhuma credencial administrativa no navegador. Prettier 3.6.2 fixado para formatação. Não reordenar regras CSS sem comparar capturas. Evitar abstrações sem necessidade; manter o motor livre de dependências de interface. Testar comportamento, não detalhes de espaçamento.

## Entrega
Node 22: npm test, npm run build, npm run preview. O build gera dist/ com lista permitida de arquivos do cliente. O CI disponibiliza ZIP do site; inspeção visual serve dist/. GitHub Pages proposto por Actions, exclusivamente main, disparo manual enquanto configuração e homologação não forem confirmadas. Não publicar branch experimental nem incluir arquivos gerados no Git.

## Limites e próximos passos
Separação inicial de apresentação; os controladores e desenhos provisórios ainda podem ser subdivididos. O motor e catálogo do servidor são espelhados; os testes já verificam igualdade. A eliminação da duplicação ou geração automática do catálogo precisa considerar empacotamento da Edge Function; não redeploy nesta refatoração. As 98 cartas oficiais serão integradas em etapa funcional separada.
