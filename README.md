<div align="center">
  <img src="assets/brand/valentia.svg" alt="Valentia" width="320">

  <h1>O jogo das ligações químicas</h1>

  <p>Estratégia, cartas e aprendizagem de Química.</p>
  <p><strong>2 a 6 jogadores · Ensino Médio · Versões digital e física</strong></p>
</div>

## Sobre o Valentia

Valentia é um jogo educativo de cartas que transforma o estudo das ligações químicas em uma experiência de estratégia, tomada de decisões e construção de formações. Seu nome remete à valência dos elementos, representada também na identidade visual por uma referência à notação de Lewis.

Destinado especialmente ao ensino de Química no primeiro ano do Ensino Médio, o jogo combina a identificação de elementos, a interpretação dos elétrons de valência e o reconhecimento das ligações metálicas, iônicas e covalentes. Pode ser utilizado como atividade de aprendizagem, revisão ou prática em sala de aula.

A proposta lúdica tem como inspiração o jogo Camelios, com regras, conteúdos químicos, identidade visual e implementação próprios.

## O jogo em números

| Característica | Composição oficial |
| --- | ---: |
| Participantes | 2 a 6 |
| Estoque completo | 156 cartas |
| Variantes de cartas | 100 |
| Elementos químicos | 38 |
| Famílias periódicas | 7 (1A a 7A) |
| Modelos covalentes | 53 |
| Modelos iônicos | 83 |
| Categorias de ligação | 3 |

Além dos 136 modelos iônicos e covalentes, o jogo contempla a formação de redes metálicas.

## As cartas

<div align="center">
  <img src="assets/cartas/1A/frentes/001-02.webp" alt="Carta de hidrogênio" width="23%">
  <img src="assets/cartas/4A/frentes/006-C-1-direita.webp" alt="Carta de carbono" width="23%">
  <img src="assets/cartas/6A/frentes/008-O-1-direita.webp" alt="Carta de oxigênio" width="23%">
</div>

As frentes apresentam elementos químicos e representações de seus elétrons de valência. As variantes permitem explorar diferentes arranjos didáticos de ligação. Os versos funcionam como pistas estratégicas:

| Verso | Informação disponível antes da revelação |
| --- | --- |
| Simples | Uma família possível |
| Duplo | Duas famílias possíveis |
| Enigmático | Qualquer uma das sete famílias |

O estoque completo possui 52 cartas de cada classe de verso. A classe do verso não determina a ordem de ligação química.

## Como jogar

O objetivo convencional é conquistar um ponto em cada uma das três categorias: metálica, iônica e covalente.

1. Prepare o baralho de acordo com a quantidade de participantes.
2. A cada turno, distribua a carta fechada e a carta aberta aos destinatários escolhidos, seguindo a sequência do jogo.
3. Incorpore as cartas às áreas de construção compatíveis com suas possibilidades químicas.
4. Confirme formações válidas para conquistar pontos. A rede metálica exige cinco cartas metálicas compatíveis; as formações iônicas e covalentes seguem os modelos homologados.
5. Administre os riscos de saturação, excesso eletrônico e duplicidade. O destinatário da carta aberta pode realizar uma transferência opcional entre categorias compatíveis antes de incorporá-la, dentro das condições do jogo.

A partida termina normalmente com a conquista das três categorias. O esgotamento do monte e a segunda reciclagem têm regras específicas de encerramento e desempate.

Consulte o manual interativo em **Como jogar** para conhecer todas as etapas, exceções e exemplos. As regras resumidas aqui não substituem o manual completo.

### Preparação do baralho

| Jogadores | Cartas ativas | Simples | Duplos | Enigmáticos | Fora da partida |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 99 | 33 | 33 | 33 | 57 |
| 3 | 105 | 35 | 35 | 35 | 51 |
| 4 | 111 | 37 | 37 | 37 | 45 |
| 5 | 120 | 40 | 40 | 40 | 36 |
| 6 | 156 | 52 | 52 | 52 | 0 |

A composição é progressiva e fixa, não uma retirada aleatória de cartas. Na versão física, consulte o [inventário oficial V2](docs/baralhos-progressivos-v2.md) para identificar as cartas, variantes e versos correspondentes. A reserva externa não participa da reciclagem.

## Experiência digital

| Recurso | Descrição |
| --- | --- |
| Mesa local | Partidas de 2 a 6 jogadores no mesmo dispositivo. |
| Mesa online | Criação de salas e ingresso por convite em dispositivos diferentes. |
| Arena | Mesa com apresentação tridimensional, áreas de formação e animações de jogo, adaptada a desktop e mobile. |
| Baralho | Consulta às cartas oficiais e suas características. |
| Como jogar | Manual interativo com oito módulos e demonstrações passo a passo. |
| Atlas de Formações | Consulta visual às formações e aos modelos químicos utilizados no jogo. |
| Laboratório | Ambiente de prática e montagem de formações com as cartas. |
| Aprendizagem | Conteúdo complementar de Química. |

A versão física segue a mesma proposta pedagógica, com materiais imprimíveis, regras e preparação do baralho. O acesso direto aos materiais físicos pelo menu está em revisão no [PR #21](https://github.com/quimicaifbacampusvca/valentia/pull/21).

## Objetivos pedagógicos

- Identificar símbolos, famílias e elétrons de valência dos elementos.
- Diferenciar ligações metálicas, iônicas e covalentes.
- Interpretar representações de Lewis e as regras do dueto e do octeto, incluindo exceções.
- Compreender proporções de unidades de fórmula e modelos de compartilhamento de elétrons.
- Desenvolver raciocínio estratégico, argumentação e aprendizagem colaborativa.

As formações são modelos didáticos: a montagem de cartas não constitui demonstração da geometria, fase, estabilidade ou existência de uma espécie química real. Redes metálicas e unidades de fórmula iônicas não devem ser confundidas com moléculas discretas.

## Executar localmente

**Requisitos:** Node.js 22 ou superior, Python 3 e navegador moderno.

```bash
git clone https://github.com/quimicaifbacampusvca/valentia.git
cd valentia
npm start
```

Abra [http://localhost:8000](http://localhost:8000). O modo local não depende de uma sala online.

### Testes e publicação

```bash
npm test
npm run build
npm run preview
```

O build estático gera a pasta `dist/`. A prévia do pacote também utiliza a porta 8000; encerre o servidor anterior antes de iniciá-la. Para verificar a formatação, use `npm run format:check`; para formatar, use `npm run format`.

A publicação do cliente é configurada por GitHub Actions e GitHub Pages a partir da branch `main`. O modo online utiliza uma infraestrutura Supabase independente, com autenticação anônima, persistência de salas e validação de ações no servidor. A execução local do cliente não provisiona o backend; a homologação de uma versão online requer verificação separada do serviço real. Não inclua chaves administrativas no código do navegador.

## Organização do projeto

| Caminho | Finalidade |
| --- | --- |
| `*.html` | Páginas do jogo e ambientes de aprendizagem |
| `src/domain/` | Regras de domínio e modelos químicos |
| `src/arena.js` | Controle e apresentação da arena |
| `src/ui/` e `src/styles/` | Interface, animações e estilos responsivos |
| `assets/brand/` e `assets/cartas/` | Identidade visual e artes das cartas |
| `data/` | Dados utilizados pelo jogo |
| `supabase/functions/valentia-room/` | Serviço de salas |
| `database/` | Definições de banco de dados |
| `tests/` e `scripts/` | Testes e ferramentas de desenvolvimento |
| `.github/workflows/` | Integração contínua, inspeção visual e publicação |
| `docs/` | Especificações e registros técnicos |

Tecnologias: HTML, CSS, JavaScript (módulos ES), SVG, WebP, Node.js, Supabase e GitHub Actions.

## Validação

A especificação progressiva V2 registra 6.461 partidas simuladas com 14 perfis estratégicos e 150 testes automatizados aprovados. A revisão de interface incluiu baterias em Chromium, Firefox e WebKit e inspeção em diferentes resoluções de desktop e dispositivos móveis.

Esses resultados apoiam a avaliação do motor, do balanceamento e da interface; não substituem a avaliação pedagógica com estudantes nem comprovam, por si só, a disponibilidade da implantação online.

- [Inventário e composição progressiva V2](docs/baralhos-progressivos-v2.md)
- [Regras de preparação](docs/rules.md)
- [Arquitetura e engenharia de software](docs/architecture.md)
- [Histórico da infraestrutura online](docs/online.md)
- [Revisão geral de interface — PR #19](https://github.com/quimicaifbacampusvca/valentia/pull/19)
- [Inspeção visual — PR #20](https://github.com/quimicaifbacampusvca/valentia/pull/20)

Alguns documentos técnicos preservam registros históricos do protótipo. Para a composição atual, prevalece a especificação V2; para as mecânicas, consulte o manual interativo e o motor vigente.

## Autoria

**Thiago Weslei** — concepção e desenvolvimento do Valentia.

Este repositório não apresenta, na raiz, um arquivo `LICENSE` com termos de licenciamento. A disponibilidade do código e dos materiais não implica autorização automática para reprodução ou redistribuição.
