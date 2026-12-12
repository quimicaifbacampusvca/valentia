# Valentia
O jogo das ligações químicas — protótipo web local.

Execute `python3 -m http.server 8000` na raiz e abra http://localhost:8000. Sem dependências externas. Testes: `npm test` (Node 22).
- data: catálogo provisório 98 cartas / 38 elementos e receitas iniciais.
- src: motor independente e interface responsiva.
- docs: regras e direção de arte.
- assets/cards: organização de frentes e versos WebP (pendentes).
- tests: testes do motor.

O protótipo usa símbolos de Lewis, pistas por família no verso, escolha de destinatário antes da revelação e vitória por três categorias de ligação. Sem Libras ou distribuição eletrônica por camadas.
Regras e variantes ainda não homologadas; sem multiplayer online ou publicação. Consulte docs/rules.md e docs/design.md.
