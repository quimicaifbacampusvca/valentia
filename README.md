# Valentia
O jogo das ligações químicas. Interface inicial, partida local e online, consulta dos 98 registros de arte aprovados. Execute `python3 -m http.server 8000` e abra http://localhost:8000. Testes: `npm test` (Node 22).
As artes aprovadas estão em assets/cartas; o motor usa data/deck.json provisório até a conciliação química. Supabase independente já configurado, sem alteração nesta etapa. Consulte docs/interface.md, docs/rules.md e docs/online.md.

## Desenvolvimento e entrega
- Arquitetura: [docs/architecture.md](docs/architecture.md).
- Validação: `npm test`.
- Pacote publicável: `npm run build` (saída `dist/`).
- Prévia do pacote: `npm run preview`.
- Formatação: `npm run format` e `npm run format:check`.

## Montagem homologada do baralho

- [Regras de preparação por quantidade de jogadores](docs/rules.md).
- [Inventário completo da composição progressiva V2](docs/baralhos-progressivos-v2.md): 99/105/111/120/156 cartas para 2/3/4/5/6 jogadores, respectivamente. O estoque integral é reservado às mesas de seis jogadores; a seleção automática está implementada para novas partidas locais e online na branch de validação, ainda sem publicação.
