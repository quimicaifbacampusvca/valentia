# Atlas de Formações — proposta em discussão

Status: rascunho, sem homologação de interface.

## Escopo
- Consultar formações metálicas, iônicas e covalentes utilizando o catálogo homologado e as artes oficiais das 98 cartas.
- Reutilizar o modelo de validação existente, sem alterar as regras do jogo ou a arena aprovada no PR 12.
- Distinguir a biblioteca de cartas individuais do Atlas de combinações. A montagem livre ficará para o Laboratório (PR posterior).

## Proposta visual a discutir
- Desktop/notebook 16:9: catálogo pesquisável e área de visualização da formação selecionada, com painel de informações conciso.
- Mobile vertical: navegação adaptada, visualização ampliável das cartas, detalhes contextuais e controles por ícones acessíveis.
- Mobile horizontal: compatibilidade funcional, sem comprometer os layouts prioritários.
- Filtros por tipo de ligação, elemento e fórmula; exibir apenas combinações homologadas, respeitando as simplificações pedagógicas do Valentia. Não assumir que uma combinação válida no jogo é descrição completa de uma espécie química real.
- Representar transferência, compartilhamento e deslocalização de elétrons de forma coerente com cada modelo, sem adicionar regras novas.

## Homologação futura
- Aprovar proposta visual antes de implementar.
- Testar fidelidade ao catálogo, disponibilidade real das cartas, filtros, navegação, zoom, acessibilidade, desktop Full HD/notebook e mobile vertical.
- Inspecionar capturas reais antes do merge; preservar arena e paridade local/online.
- Após merge, confirmar GitHub Pages e comparar backend publicado no Supabase com a main; publicar somente mudanças de backend necessárias e validar a partida online.

Nenhuma mudança de código do jogo neste primeiro commit.
