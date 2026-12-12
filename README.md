# Valentia
O jogo das ligações químicas. Interface inicial, partida local e online, consulta dos 98 registros de arte aprovados. Execute `python3 -m http.server 8000` e abra http://localhost:8000. Testes: `npm test` (Node 22).
As artes aprovadas estão em assets/cartas; o motor usa data/deck.json provisório até a conciliação química. Supabase independente já configurado, sem alteração nesta etapa. Consulte docs/interface.md, docs/rules.md e docs/online.md.

## Desenvolvimento e entrega
- Arquitetura: [docs/architecture.md](docs/architecture.md).
- Validação: `npm test`.
- Pacote publicável: `npm run build` (saída `dist/`).
- Prévia do pacote: `npm run preview`.
- Formatação: `npm run format` e `npm run format:check`.
