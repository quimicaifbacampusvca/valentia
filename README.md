<div align="center">

<img src=".github/midia/valentia-logo-oficial.svg" width="340" alt="Valentia">

# Valentia · O jogo das ligações químicas

**Escolha. Conecte. Conquiste.**

[**Jogar no navegador**](https://quimicaifbacampusvca.github.io/valentia/) · [Como jogar](https://quimicaifbacampusvca.github.io/valentia/regras.html) · [Material físico](https://drive.google.com/drive/folders/1XnhamfRmGmANY4WsoYh8577819WsHaHE)

<p>
<img src="assets/cartas/1A/frentes/001-02.webp" width="23%" alt="Hidrogênio">
<img src="assets/cartas/4A/frentes/006-C-1-direita.webp" width="23%" alt="Carbono">
<img src="assets/cartas/6A/frentes/008-O-1-direita.webp" width="23%" alt="Oxigênio">
</p>

**2 a 6 jogadores · 156 cartas · 38 elementos · 136 modelos iônicos e covalentes**

Versão digital para computador e celular · Versão física para impressão

</div>

## Conheça o Valentia

Valentia é um jogo educativo de estratégia e cartas inspirado na valência dos elementos. Os jogadores interpretam pistas, distribuem cartas e constroem ligações metálicas, iônicas e covalentes. A notação de Lewis está presente na identidade visual e nas cartas.

O jogo foi concebido para estudantes do primeiro ano do Ensino Médio e professores de Química, podendo ser utilizado também em revisões e atividades de argumentação científica.

## Como jogar

1. Escolha uma partida local ou online, com 2 a 6 jogadores.
2. Distribua as cartas dos montes fechado e aberto seguindo a sequência do turno e escolhendo seus destinatários.
3. Incorpore as cartas às categorias compatíveis e valide as formações.
4. Conquiste um ponto metálico, um iônico e um covalente para vencer pela condição convencional.

O manual interativo explica a distribuição, a realocação limitada, a saturação, a duplicidade, o descarte, a reciclagem e as condições de encerramento.

### Três categorias de ligação

| Categoria | Objetivo |
|---|---|
| Metálica | Confirmar uma rede de cinco cartas metálicas compatíveis, por convenção do jogo. |
| Iônica | Construir uma proporção de unidade de fórmula homologada. |
| Covalente | Construir formações compatíveis com os modelos de Lewis e as exceções adotadas. |

As cartas conquistadas ficam bloqueadas para realocação. As formações são modelos didáticos, não demonstrações da geometria, fase, estabilidade ou existência de espécies reais.

### O verso também é estratégia

<table>
<tr>
<td width="33%" align="center"><img src="assets/cartas/1A/versos/simples-1A.webp" width="150" alt="Verso simples"><br><b>Simples</b><br>Uma família possível</td>
<td width="33%" align="center"><img src="assets/cartas/1A/versos/duplo-1A-2A.webp" width="150" alt="Verso duplo"><br><b>Duplo</b><br>Duas famílias possíveis</td>
<td width="33%" align="center"><img src="assets/cartas/1A/versos/enigmatico.webp" width="150" alt="Verso enigmático"><br><b>Enigmático</b><br>Sete famílias possíveis</td>
</tr>
</table>

O baralho reúne 100 variantes de 38 elementos de sete famílias periódicas. O catálogo contém 53 modelos covalentes, 83 iônicos e redes metálicas.

## Explore o jogo

| Ambiente | Finalidade |
|---|---|
| [Mesa local](https://quimicaifbacampusvca.github.io/valentia/local.html) | Jogar no mesmo dispositivo. |
| [Mesa online](https://quimicaifbacampusvca.github.io/valentia/online.html?modo=criar) | Criar uma sala e convidar colegas. |
| [Baralho](https://quimicaifbacampusvca.github.io/valentia/baralho.html) | Consultar as cartas oficiais. |
| [Como jogar](https://quimicaifbacampusvca.github.io/valentia/regras.html) | Aprender as regras com exemplos interativos. |
| [Atlas de Formações](https://quimicaifbacampusvca.github.io/valentia/formacoes.html) | Explorar os modelos de ligação. |
| [Laboratório](https://quimicaifbacampusvca.github.io/valentia/laboratorio.html) | Treinar a montagem de formações. |
| [Aprendizagem](https://quimicaifbacampusvca.github.io/valentia/aprendizagem.html) | Revisar conceitos de Química. |

A Arena utiliza uma apresentação tridimensional no desktop e uma vista superior adaptada aos dispositivos móveis.

## Da tela para a mesa

O estoque físico possui 156 cartas: 52 simples, 52 duplas e 52 enigmáticas.

| Jogadores | Cartas ativas | Simples | Duplas | Enigmáticas | Fora da partida |
|---:|---:|---:|---:|---:|---:|
| 2 | 99 | 33 | 33 | 33 | 57 |
| 3 | 105 | 35 | 35 | 35 | 51 |
| 4 | 111 | 37 | 37 | 37 | 45 |
| 5 | 120 | 40 | 40 | 40 | 36 |
| 6 | 156 | 52 | 52 | 52 | 0 |

A retirada de cartas não é aleatória. Utilize o [inventário oficial V2](docs/baralhos-progressivos-v2.md) para selecionar as variantes e os versos corretos. A reserva externa não entra na reciclagem.

Os manuais e as cartas para impressão estão disponíveis pelo [material físico](https://drive.google.com/drive/folders/1XnhamfRmGmANY4WsoYh8577819WsHaHE), também acessível pelo menu de regras do jogo. O acesso depende das permissões do Drive.

## Rodar localmente

```bash
git clone https://github.com/quimicaifbacampusvca/valentia.git
cd valentia
python3 -m http.server 8000
```

Abra http://localhost:8000. O multiplayer depende do serviço Supabase. Para validar e gerar a versão estática, use Node.js 22 ou superior:

```bash
npm test
npm run build
```

O build gera `dist/`, publicado pelo GitHub Pages. A documentação técnica e os estudos estão em [desenvolvimento](https://github.com/quimicaifbacampusvca/valentia/tree/desenvolvimento); as baterias completas de simulação e inspeção visual estão em [testes](https://github.com/quimicaifbacampusvca/valentia/tree/testes).

## Créditos e direitos

Concepção e desenvolvimento: **Thiago Weslei**. Inspiração lúdica: Camelios.

A disponibilidade do código e das artes não concede automaticamente direitos de reprodução ou redistribuição. Não há arquivo LICENSE na raiz.

<div align="center">

**Feito para quem ensina e aprende Química.**

</div>
