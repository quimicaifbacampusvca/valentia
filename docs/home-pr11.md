# PR11 — Página inicial do Valentia
Base: PR10, commit 3a1c739e88bac7de3fb1a3f6053862c2be42f174. PR10 ainda aberto: este PR empilhado compara apenas a home. Depois da integração do PR10, sincronizar a base e redirecionar o PR11 para main.
Referência: Raízes da Matéria, src/components/homeLayout.css (VF-001), src/components/navigationDrawer.css. Adaptar soluções, não copiar identidade ou funcionalidades.
## Etapa 1
- H01/H04/H06: grid e escalas por área útil; desktop, notebook, tablet, mobile vertical e horizontal.
- H02/H03: faixa única de baralho, link independente da seta, sem duplicar acesso à biblioteca na prévia.
- H05: cinco cartas oficiais preservadas; destaque, metadados e link de consulta coerentes.
- H07/H08/H09: destaque de Jogar na paleta do Valentia, atalho existente de Como jogar em formato proporcional, foco visível e ícone vetorial. Não inventar tutorial, perfil ou destino sem implementação.
- Removida quantidade fixa de cartas da home até homologação definitiva do catálogo/baralho.
## Aceite
18 imagens planejadas (9 início, 5 prévias, 4 menus), 27 estados diagnosticados. Sem overflow, imagem quebrada ou erro JS; seta e link independentes; menu abre e fecha; consulta acompanha carta destacada. Sem vídeos, simulações ou mudanças na arena. Inspeção manual ainda necessária.

## Etapa 2 — prioridade média autorizada
PR10 integrado à main (d68ba1e); PR11 redirecionado para main. Base de trabalho aaf59b4: 18 capturas e 27 estados sem falhas automáticas.
- H13: atalho Como jogar compacto, com ícone proporcional e hierarquia secundária.
- H14: leque com largura vinculada à altura real das cartas, metadados próximos, destaque pelo contorno visual da carta; foco de teclado preservado.
- H16: hero próprio construído com três WebPs oficiais e ornamento vetorial de valência, sem imagem de carta inventada ou alteração de regras. Paleta vinho, creme e ouro suave; filetes e molduras coerentes.
- Não executar nesta etapa as correções de alta prioridade H10/H11/H12 e H15 (horizontal, ocupação vertical geral e composição tablet), além dos efeitos incidentais da compactação.
- Próxima rodada: 14 capturas (9 iniciais + 5 leques); 27 estados ainda verificados, incluindo menus, com captura adicional em caso de falha. Não gerar vídeos nem simulações.
