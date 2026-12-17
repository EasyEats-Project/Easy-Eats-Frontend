# Design system do Easy Eats

Referência visual para quem cria ou altera telas neste app. Descreve o padrão aplicado nas telas
internas (mesas, pedidos, cozinha, caixa, estoque, produtos, financeiro, relatórios e usuários), na
**sidebar**, na **barra do topo** e no **login**. Telas-modelo: **Mesas** (cards e formulário ao lado da
lista), **Caixa** (indicadores e ações), **Histórico de vendas** (tabela com filtro e paginação) e
**Dashboard** (indicadores e gráficos). O **cardápio digital** (`/cardapio`) é público e tem visual próprio,
pensado para o celular do cliente.

Os valores vivem como variáveis CSS (`--color-*`, `--radius-*`) e classes globais em
[styles.scss](src/styles.scss). Esse arquivo é a fonte da verdade: se um valor daqui divergir de lá, vale o
`styles.scss`, e este documento deve ser corrigido.

## Princípios

1. **Claro e direto.** Fundo cinza bem claro, cards brancos com borda fina, sem sombra em card e sem texto de
   apoio que não ajude a decidir ou agir.
2. **Laranja para agir.** O botão principal e o item ativo usam `--color-primary` (laranja). As demais
   ações são `btn-secundario` ou botão de ícone.
3. **Verde, azul, âmbar, vermelho e roxo são situação.** Só aparecem em selo, alerta, ícone de indicador ou
   ação destrutiva.
4. **Tudo funciona no modo escuro.** Cor sempre por variável; o tema escuro troca as variáveis em
   `:root[data-theme='escuro']`.
5. **Rápido de usar no salão.** Botões grandes o bastante para toque, ações à vista e poucos cliques entre a
   mesa e o pedido.
6. **Só o visual muda.** Redesenhar uma tela não altera rotas, regras, textos de negócio nem chamadas à API.

## Cores

### Identidade e texto

| Variável | Claro | Uso |
|---|---|---|
| `--color-primary` | `#ea580c` | Botão principal, item ativo, barras de gráfico, logo |
| `--color-primary-hover` | `#c2410c` | Hover do botão principal |
| `--color-primary-soft` | `#fff7ed` | Fundo de selo e ícone laranja |
| `--color-focus-border` | `#f97316` | Borda do campo em foco |
| `--color-primary-focus-ring` | laranja a 14% | Anel de 3px do campo em foco |
| `--color-text` | `#111827` | Texto principal, títulos e valores |
| `--color-text-secondary` | `#374151` | Rótulo de campo, célula de tabela, botão secundário |
| `--color-text-muted` | `#6b7280` | Texto de apoio, legendas, ícone em repouso |
| `--color-text-subtle` | `#9ca3af` | Cabeçalho de tabela, lista vazia, campo desabilitado |

### Superfícies e bordas

| Variável | Claro | Escuro | Uso |
|---|---|---|---|
| `--color-bg-page` | `#f7f8fa` | `#14161a` | Fundo da página |
| `--color-bg-surface` | `#ffffff` | `#1c1f26` | Card (`.painel`), modal, botão secundário |
| `--color-bg-muted` | `#f9fafb` | `#191c22` | Hover de linha de tabela |
| `--color-bg-hover` | `#f3f4f6` | `#23262d` | Hover de botão, selo neutro |
| `--color-bg-input` | `#fafafa` | `#14161a` | Fundo de campo |
| `--color-border` | `#e5e7eb` | `#2b2f38` | Borda de card, campo e tabela |
| `--color-border-soft` | `#f3f4f6` | `#252830` | Divisória entre linhas |

### Situação

Cada situação tem `-bg`, `-border` e `-text` (o roxo só `-bg` e `-text`).

| Situação | Variáveis | Onde |
|---|---|---|
| Positiva | `--color-success-*` (verde) | Mesa livre, venda finalizada, pedido finalizado, caixa aberto |
| Informação | `--color-info-*` (azul) | Pedido aberto, aviso informativo |
| Atenção | `--color-warning-*` (âmbar) | Estoque baixo, aviso que pede cuidado |
| Negativa | `--color-danger-*` (vermelho) | Erro, cancelado, estoque crítico, botão destrutivo |
| Em andamento | `--color-primary-soft` + `--color-primary` | Mesa ocupada, pedido em preparo |
| Neutra | `--color-bg-hover` + `--color-text-muted` | Sem situação definida |
| Destaque | `--color-purple-*` | Indicador sem situação, para variar a cor |

Status de pedido já têm classe com o nome do enum da API: `.badge.status-ABERTO`, `status-EM_PREPARO`,
`status-FINALIZADO` e `status-CANCELADO`.

Os grupos da sidebar têm uma cor cada (Home azul, Pedidos laranja, Cozinha âmbar, Estoque verde, Produtos
índigo, Financeiro rosa, Usuários vermelho). Essa cor fica só no ícone do grupo.

## Tipografia

Fonte **Poppins** (400 a 800), carregada do Google Fonts no [index.html](src/index.html), com `sans-serif` de
reserva.

| Papel | Tamanho | Peso | Cor |
|---|---|---|---|
| Título da página (`.topo h1`) | 26px (22px no celular) | 800 | `--color-text` |
| Valor do indicador (`.stat-valor`) | 22px | 800 | `--color-text` |
| Título de modal | 17px | 600 | `--color-text` |
| Título de card (`.painel h3`) | 15.5px | 700 | `--color-text` |
| Campo, item de lista | 14px | 400 a 600 | `--color-text` |
| Texto de apoio, botão, tabela, alerta | 13.5px | 400 a 600 | `--color-text-muted` ou `--color-text-secondary` |
| Rótulo de campo, legenda do indicador | 13px | 600 / 400 | `--color-text-secondary` / `--color-text-muted` |
| Cabeçalho de tabela | 11.5px, maiúsculas | 700 | `--color-text-subtle` |
| Selo (`.badge`) | 11px, maiúsculas | 700 | A cor da situação |

1. Só há um `h1` por tela, dentro de `.topo`.
2. Valor em coluna fica à direita com a classe `.num` (`text-align: right`, sem quebra).

## Forma, espaço e movimento

| Item | Valor |
|---|---|
| `--radius-sm` | 6px: botão de ícone |
| `--radius-md` | 7px: botão e campo |
| `--radius-lg` | 8px: card, indicador, alerta, ícone do indicador |
| `--radius-xl` | 12px: modal |
| `999px` | Selo e chip de filtro |
| Borda de card | `1px solid var(--color-border)`, sem sombra |
| Sombra | Só no que flutua: painel de notificações, menu suspenso |
| Espaço da página (`.pagina`) | `24px 28px 80px`; `20px 16px 80px` no celular |
| Espaço interno do card | `16px 18px` |
| Espaço entre cards | 16px; entre indicadores, 12px |
| Altura de controle | Campo com `10px 12px` de respiro; botão `9px 16px`; `.btn-sm` `6px 10px` |
| Transição de cor | 150ms (`0.15s ease`) |
| Troca de tela | Fade de 180ms pela View Transitions API, desligado com `prefers-reduced-motion` |

Hover muda cor de fundo, de borda ou de texto; **não** desloca nem aumenta o elemento.

## Ícones

Ícones do **Bootstrap Icons**, pela fonte carregada uma vez no `index.html`:

```html
<i class="bi bi-trash"></i>
```

1. A cor e o tamanho vêm do elemento pai (botão, `.stat-icon`, `.alerta`).
2. Um ícone por conceito: `bi-plus-circle` adicionar ou novo pedido, `bi-pencil` editar, `bi-trash` excluir,
   `bi-arrow-clockwise` atualizar, `bi-receipt` conta, `bi-bag-check` retirada, `bi-x-lg` fechar,
   `bi-exclamation-circle` erro, `bi-check-circle` sucesso.
3. Ícone decorativo ao lado de texto não precisa de rótulo. **Botão só com ícone leva `title` e
   `aria-label`.**

## Componentes

### Página e card

```html
<div class="pagina">
  <header class="topo">
    <div>
      <h1>Mesas</h1>
      <p>Uma frase que diz para que serve a tela.</p>
    </div>
    <div class="topo-acoes">...botões...</div>
  </header>

  <section class="painel">
    <h3>Título do card</h3>
    ...
  </section>
</div>
```

1. `.painel-cabecalho` coloca o título e uma ação na mesma linha.
2. `.texto-apoio` é o parágrafo de apoio dentro do card.

### Grades

| Classe | Uso |
|---|---|
| `.grid-stats` | Linha de indicadores, colunas de no mínimo 200px |
| `.grid-duas-colunas` | Dois cards lado a lado |
| `.grid-form-lista` | Formulário à esquerda e lista à direita (como em Mesas) |

As duas últimas viram uma coluna abaixo de 960px.

### Indicador

```html
<div class="stat-card">
  <div class="stat-icon verde"><i class="bi bi-check2-circle"></i></div>
  <div>
    <div class="stat-valor">{{ totalLivres() }}</div>
    <div class="stat-label">Mesas livres</div>
  </div>
</div>
```

Cores do ícone: `verde`, `azul`, `roxo`, `laranja`, `vermelho` e `amarelo`. Valor ruim leva
`.stat-valor.critico`.

### Botões

| Tipo | Classe | Uso |
|---|---|---|
| Principal | `btn btn-primario` | A ação da tela ou do formulário |
| Secundário | `btn btn-secundario` | Cancelar, atualizar, voltar, ações extras |
| Destrutivo | `btn btn-perigo` | Excluir, cancelar venda, sangria |
| Sucesso | `btn btn-sucesso` | Confirmar recebimento, finalizar venda |
| Pequeno | `+ btn-sm` | Ações dentro de card ou linha |
| Largura total | `+ btn-bloco` | Botão único de formulário estreito |
| De ícone | `btn-icone` (e `btn-icone perigo`) | Editar e excluir em linha ou card |

1. **Uma ação principal por formulário ou card.** As demais são secundárias.
2. Botão que não envia formulário leva `type="button"`.
3. Durante a gravação, desabilite e troque o texto (`Salvando...`).
4. `.acoes-form` agrupa os botões do formulário; o principal ocupa o espaço que sobra.

### Campos

```html
<div class="campo">
  <label for="numero-mesa">Número da mesa</label>
  <input id="numero-mesa" type="number" />
  <span class="erro-campo">Mensagem de erro</span>
</div>
```

1. `.campo-linha` põe dois campos lado a lado.
2. `.campo-checkbox` é o caso do checkbox; para ligar e desligar, use `app-toggle-switch`.
3. `.ajuda` é o texto de ajuda acima ou abaixo do campo.
4. `.input-padrao` aplica o estilo de campo fora de um `.campo`.
5. Senha usa `app-campo-senha`; texto com ícone usa `app-campo-texto`.

### Alertas

| Classe | Uso |
|---|---|
| `alerta alerta-erro` | Erro da API, com `role="alert"` e botão `.alerta-fechar` |
| `alerta alerta-sucesso` | Resultado de ação; some sozinho |
| `alerta alerta-aviso` | Situação que pede cuidado (caixa fechado, estoque baixo) |
| `alerta alerta-info` | Explicação sobre a tela |

O alerta fica logo abaixo do `.topo`, com ícone à esquerda e o texto em `.alerta-texto`.

### Selo de situação

```html
<span class="badge sucesso">Livre</span>
```

Variações: `sucesso`, `erro`, `aviso`, `info`, `roxo`, `laranja`, `neutro` e os `status-*` de pedido. O selo
sempre tem texto.

### Listas e tabelas

1. **Lista curta** usa `.lista` > `.linha`, com `.linha-info` (nome em `strong`, detalhe em `span`) e
   `.linha-acoes` à direita.
2. **Tabela** usa `.tabela-wrap` (rola na horizontal) > `table.tabela`. Valor na coluna `.num`; ações na
   coluna `.acoes`, alinhadas à direita.
3. **Lista vazia** usa `<p class="vazio">` dentro do `@empty`. Valor ausente é `—`.
4. **Ranking** usa `.lista-ranking` (posição, nome e quantidade).
5. **Filtro por situação** usa `.filtros` com botões em formato de chip; o atual leva `.ativo`.
6. **Filtro por período** usa `app-filtro-periodo` (hoje, 7 dias, 30 dias ou personalizado).
7. **Lista paginada** termina com `app-paginacao`, que mostra a página e o total.

### Gráfico de barras

`.grafico-barras` > `.barra-item` com `.barra-valor`, `.barra` (altura em %) e `.barra-rotulo`. A barra usa
`--color-primary`.

### Modal

```html
<div class="modal-fundo" (click)="fechar()">
  <div class="modal-caixa" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
    <h3>Cancelar venda</h3>
    <p>Explique o que vai acontecer.</p>
    <div class="acoes-form">...</div>
  </div>
</div>
```

1. Largura máxima de 420px, fundo escurecido e botões à direita.
2. Ação perigosa termina com `btn-perigo`.
3. Fecha com o botão de cancelar e com clique fora, exceto durante a gravação.

### Componentes de `src/components`

| Componente | Uso |
|---|---|
| `app-carregando` | Carregamento de tela ou de card (`texto` opcional) |
| `app-paginacao` | Rodapé de lista paginada (página a partir de 0) |
| `app-filtro-periodo` | Escolha de período para relatórios |
| `app-campo-texto`, `app-campo-senha` | Campos com ícone e mostrar senha |
| `app-toggle-switch` | Interruptor sim ou não |
| `app-modal-produto`, `app-modal-cadastro-produto` | Escolha e cadastro de produto no pedido e no catálogo |
| `app-sidebar` | Menu lateral (usado só pelo `AppLayout`) |

## Padrões de tela

| Tela | Estrutura | Modelo |
|---|---|---|
| Cadastro simples | `.grid-form-lista`: formulário em um card, lista no outro | [mesas](src/app/mesas/mesas.html), [categorias](src/app/categorias/categorias.html) |
| Operação | `.topo` com ações, `.grid-stats` e cards de ação | [caixa](src/app/caixa/caixa.html) |
| Lista com filtro | `.filtros` ou `app-filtro-periodo`, tabela e `app-paginacao` | [historico-vendas](src/app/historico-vendas/historico-vendas.html) |
| Painel | Indicadores, gráfico e ranking | [dashboard](src/app/dashboard/dashboard.html) |
| Conta | Itens, pagamentos e ações de finalizar e cancelar | [conta](src/app/conta/conta.html) |
| Cozinha | Cards grandes por pedido, legíveis de longe | [tela-cozinha](src/app/tela-cozinha/tela-cozinha.html) |
| Relatório | Filtro, indicadores e tabela; imprime sem a navegação | [caixa-relatorio](src/app/caixa-relatorio/caixa-relatorio.html) |

### Estados de toda tela

1. **Carregando**: `app-carregando` no lugar do conteúdo.
2. **Vazio**: frase em `.vazio` que diz o que fazer (`Nenhuma mesa cadastrada. Use o formulário...`).
3. **Erro**: `.alerta-erro` com a mensagem de `MensagemErroApiUtil.extrair`.
4. **Sucesso**: `.alerta-sucesso` que some em uns 4 segundos.

### Impressão

Relatórios podem ser impressos. No `@media print`, sidebar, barra do topo e tudo com `.no-print` somem, e o
tema claro é forçado. Marque botões e filtros do relatório com `.no-print`.

## Layout

| Elemento | Medida |
|---|---|
| Sidebar | 232px; recolhida, 68px. Abaixo de 680px vira gaveta de 260px aberta pelo botão do topo |
| Barra do topo | Branca, com borda inferior; tem o botão do menu, notificações e o tema |
| Conteúdo | Ocupa o resto, com o respiro de `.pagina` |

Pontos de quebra usados: **680px** (celular: gaveta, respiro menor, título menor), **900px** e **960px**
(grades viram uma coluna).

Camadas (`z-index`): painel de notificações 40, gaveta do celular 55 e 60, modal 1000.

## Modo escuro

1. O `ThemeService` grava a escolha em `localStorage` (`easyeats.tema`) e aplica `data-theme` no `<html>`.
   Sem escolha salva, segue o sistema.
2. **Cor nova vira variável** em `:root` e em `:root[data-theme='escuro']`, nunca hexadecimal no `.scss` da tela.
3. Em estilo de componente, se precisar de regra só do escuro, use `:host-context([data-theme='escuro'])`.
4. O bloco "MODO NOTURNO" no fim de `styles.scss`, com `!important`, existe só para telas antigas. Não
   acrescente nada nele: corrija a tela usando variáveis.

## Acessibilidade

1. Elemento clicável é `<a>` ou `<button>`.
2. Campo tem `<label>` ligado pelo `for`; sem rótulo visível, leva `aria-label`.
3. Situação nunca depende só da cor: o selo sempre tem texto.
4. Alerta de erro tem `role="alert"`; carregamento tem `role="status"` (já no `app-carregando`).
5. Modal tem `role="dialog"` e `aria-modal="true"`.
6. Foco visível: não remova o anel dos campos.
7. Animação respeita `prefers-reduced-motion`.

## Checklist de uma tela

1. Usa `.pagina`, `.topo` e `.painel`? O `.scss` da tela tem só o que é dela?
2. Cores vêm das variáveis `--color-*`? Nenhum hexadecimal novo? Funciona no modo escuro?
3. Só um `btn-primario` por formulário ou card? Ação perigosa usa `btn-perigo` e pede confirmação?
4. Os componentes de `src/components` foram usados antes de criar marcação nova?
5. Valores em real, à direita (`.num`)? Datas em `dd/MM/yyyy`?
6. Carregando, vazio, erro e sucesso têm aparência definida?
7. Botão só com ícone tem `title` e `aria-label`? Campo tem rótulo?
8. Conferida a 375px, 768px e no desktop, sem rolagem horizontal da página?
