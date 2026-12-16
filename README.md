<div align="center">

<img src=".github/midia/valentia-logo-oficial.svg" width="320" alt="Valentia">

# Valentia · O jogo das ligações químicas

**Escolha. Conecte. Conquiste.**

[**Jogar no navegador**](https://quimicaifbacampusvca.github.io/valentia/) · [Apresentação ilustrada](.github/README.md) · [Como jogar](https://quimicaifbacampusvca.github.io/valentia/regras.html)

</div>

Valentia é um jogo educativo de cartas para 2 a 6 participantes, em versões digital e física. A estratégia de distribuição e construção de formações transforma o estudo de elétrons de valência e ligações metálicas, iônicas e covalentes em uma experiência coletiva de aprendizagem.

## Conheça as cartas

<p align="center">
<img src="assets/cartas/1A/frentes/001-02.webp" width="23%" alt="Carta de hidrogênio">
<img src="assets/cartas/4A/frentes/006-C-1-direita.webp" width="23%" alt="Carta de carbono">
<img src="assets/cartas/6A/frentes/008-O-1-direita.webp" width="23%" alt="Carta de oxigênio">
</p>

O baralho oficial possui **156 cartas, 100 variantes e 38 elementos**, distribuídos por sete famílias periódicas. O catálogo contempla 53 formações covalentes, 83 iônicas e a formação de redes metálicas.

| Participantes | 2 | 3 | 4 | 5 | 6 |
|---|---:|---:|---:|---:|---:|
| Cartas ativas | 99 | 105 | 111 | 120 | 156 |

Consulte o [inventário V2](docs/baralhos-progressivos-v2.md) para selecionar as variantes e os versos exatos na preparação física.

## Abrir e jogar

- [Mesa local](https://quimicaifbacampusvca.github.io/valentia/local.html): compartilhe o mesmo dispositivo.
- [Mesa online](https://quimicaifbacampusvca.github.io/valentia/online.html?modo=criar): crie uma sala e convide os demais jogadores.
- [Baralho](https://quimicaifbacampusvca.github.io/valentia/baralho.html), [Atlas de Formações](https://quimicaifbacampusvca.github.io/valentia/formacoes.html), [Laboratório](https://quimicaifbacampusvca.github.io/valentia/laboratorio.html) e [Aprendizagem](https://quimicaifbacampusvca.github.io/valentia/aprendizagem.html): consulte, explore e pratique.

A arena possui apresentação tridimensional e organização adaptada a desktop e mobile. Veja as [evidências da inspeção visual em seis resoluções](https://github.com/quimicaifbacampusvca/valentia/actions/runs/49605223684) e a [apresentação ilustrada](.github/README.md).

## Rodar no seu computador

```bash
git clone https://github.com/quimicaifbacampusvca/valentia.git
cd valentia
python3 -m http.server 8000
```

Abra http://localhost:8000. Para jogar localmente, basta um navegador moderno e um servidor HTTP estático; Node.js 22 ou superior é necessário para os testes e o build.

```bash
npm test
npm run build
npm run preview
```

A prévia utiliza a porta 8000: encerre o servidor anterior antes de iniciá-la. O build gera `dist/`. A publicação do cliente por GitHub Pages está configurada em `.github/workflows/pages.yml`; a [execução de 15/12/2026](https://github.com/quimicaifbacampusvca/valentia/actions/runs/49615652979) concluiu testes, build e deploy com sucesso. O multiplayer depende do serviço Supabase configurado, cuja disponibilidade precisa ser verificada separadamente.

## Estrutura

| Caminho | Finalidade |
|---|---|
| Páginas HTML, `src/ui/`, `src/styles/` | Interface responsiva |
| `src/domain/`, `src/arena.js` | Domínio, regras e arena |
| `assets/`, `data/` | Marca, cartas e dados |
| `supabase/functions/valentia-room/`, `database/` | Serviço de salas e banco |
| `scripts/`, `tests/`, `.github/workflows/` | Desenvolvimento, testes e entrega |
| `docs/` | Especificações e registros |

## Documentação e limites

[Apresentação ilustrada](.github/README.md) · [Regras de preparação](docs/rules.md) · [Inventário oficial V2](docs/baralhos-progressivos-v2.md) · [Arquitetura](docs/architecture.md) · [Infraestrutura online](docs/online.md).

A especificação V2 registra 6.461 partidas simuladas, 14 perfis estratégicos e 150 testes automatizados aprovados. Esses resultados não substituem avaliação pedagógica com estudantes. Os modelos químicos são representações didáticas, não demonstrações de geometria, fase ou estabilidade de espécies reais. Alguns documentos técnicos preservam etapas históricas; para composição, prevalece V2, e para mecânicas, o motor e o manual interativo atuais.

## Créditos e direitos

Concepção e desenvolvimento: **Thiago Weslei**. Inspiração lúdica: Camelios.

Não há arquivo LICENSE na raiz; a disponibilidade do código e das artes não concede automaticamente direitos de reprodução ou redistribuição.
