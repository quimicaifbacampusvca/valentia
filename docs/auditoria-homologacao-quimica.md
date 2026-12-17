# Revisão independente de homologação química

Base oficial: 136 montagens (83 iônicas, 53 covalentes), 38 elementos, 100 IDs de variante e 156 cartas. O PR26 usa um estoque experimental de 92 e sete propostas ainda não homologadas. Esta revisão não integra nenhuma proposta à produção, não modifica as regras, não exige duas cópias de cada elemento e não estabelece duração-alvo.

## Cobertura por elemento no catálogo oficial
- Sem formação nem rede metálica: Sb e At.
- Apenas uma covalente, sem rede metálica: As (AsH3) e Ge (GeH4).
- Uma covalente e rede metálica: Be (BeCl2).
- Exclusivamente rede metálica: Fr, Ra, Ga, In, Tl, Bi, Po.
- Demais 26: duas ou mais fórmulas iônicas/covalentes no catálogo; disponibilidade real depende das variantes/cópias.

## Candidatos pendentes
- AsCl3: Pirâmide trigonal, três ligações simples; dados experimentais NIST. Fonte: https://cccbdb.nist.gov/exp2x.asp?casno=7784341&charge=0
- AsF3: Pirâmide trigonal, três ligações simples; geometria experimental NIST. Fonte: https://cccbdb.nist.gov/expgeom2x.asp?casno=7784352&charge=0
- SbCl3: Modelo molecular simplificado, três ligações simples; espécie registrada no NIST, distinguir fase condensada. Fonte: https://webbook.nist.gov/cgi/cbook.cgi?ID=C10025919&Mask=8&Units=C
- SbH3: Pirâmide trigonal; espectroscopia e geometria experimental NIST; espécie instável, apenas representação didática. Fonte: https://cccbdb.nist.gov/exp2x.asp?casno=7803523&charge=0
- GeF4: Tetraédrica, quatro ligações simples; dados experimentais NIST. Fonte: https://cccbdb.nist.gov/exp2x.asp?casno=7783586&charge=0
- AtI: Evidência experimental indireta de monoiodeto de astato em solução; não representar como substância macroscópica estável. Fonte: https://pubmed.ncbi.nlm.nih.gov/29556053/
- AtBr: Espécie di-halogênica reportada em solução; evidência indireta em ultratraços, requer ressalva didática. Fonte: https://pmc.ncbi.nlm.nih.gov/articles/PMC6828679/

## Critérios de revisão
1. Identidade da espécie, proporção, carga, conectividade, categoria, Lewis, exceções didáticas, polaridade/geometria e evidência por fórmula. Para sólidos iônicos, representação é unidade de fórmula/rede simplificada, não molécula isolada; redes metálicas são abstrações do jogo, não garantias de ligas reais. Para espécies instáveis/radioativas, registrar natureza e evidência sem sugerir manipulação.
2. Revisão humana das 136 fórmulas (a auditoria automática não comprova existência ou classificação química). Confirmar as sete propostas individualmente. Não inventar compostos de elementos pesados por analogia; pesquisar alternativas para Be, Fr, Ra, Ga, In, Tl, Bi, Po e variantes com categorias sem receita. Revisar coerência de cada carta com suas abordagens, sem forçar todas as categorias em cada elemento.
3. Encaixe efetivo em cinco espaços: testar cada fórmula com o matcher posicional real, UIDs distintos, variantes disponíveis e neutralidade iônica. Auditar os cinco estoques progressivos oficiais e o estoque fixo de 92 do PR26, antes e depois das propostas. Testemunhos de redes distintas são composições válidas pelas regras de cinco cartas, não uma homologação de ligas reais.
4. Inventário de cobertura por elemento e variante, categorias sem utilização, montagens inviáveis e catálogos 30/35/40/45 por categoria. Meta desejada: todos os 38 elementos com pelo menos duas composições realizáveis (inclusive metálicas); registrar exceções, não ocultá-las.
5. Depois de decisão humana, criar alteração de catálogo e espelhar motor, servidor, classificação de coesão, catálogo visual, manuais e testes. Não alterar a main nem incorporar ao PR26 até revisão. A quantidade de cartas e a frequência de uso dependem de simulações posteriores.

## Decisão do mantenedor — inclusão didática (17/12/2026)
As sete propostas foram autorizadas para inclusão no catálogo em revisão do PR27. A versão da branch passa a reconhecer 143 modelos, 83 iônicos e 60 covalentes. AtI/AtBr são modelos didáticos de espécies em solução, com evidência indireta em ultratraços; registrar ressalvas no Atlas. A classificação de coesão é convenção do jogo. Os oito casos descartados anteriormente continuam excluídos. O PR26 não é alterado e a main não recebe estas inclusões até os testes e integração deliberada. O conjunto antigo de 136 modelos permanece como controle da auditoria.

## Homologação pelo mantenedor — 17/12/2026
As sete inclusões (AsCl3, AsF3, SbCl3, SbH3, GeF4, AtI, AtBr) foram homologadas pelo mantenedor para o jogo. Permanecem as ressalvas científicas registradas. A referência histórica de 136 modelos continua disponível exclusivamente para comparação experimental; o catálogo atualizado possui 143 modelos.
