# Convenções de design de código

Instruções para agentes que leem, alteram ou revisam código neste repositório. Aplique-as
em toda proposta, implementação e revisão. São **orientações de um guia vivo**, não regras
imutáveis: quando uma delas não fizer sentido no caso concreto, siga a intenção e explique a
decisão.

## Contexto do projeto

**Easy Eats (web)**: sistema de gestão de restaurante (projeto de faculdade). A equipe do salão lança
pedidos por mesa ou retirada, a cozinha acompanha a fila, o caixa recebe os pagamentos e a gestão cuida de
estoque, produtos, financeiro, relatórios e usuários. O app também serve o **cardápio digital** público
(`/cardapio`), aberto pelo QR Code, sem login.

Conversa com **uma única API**, em outro repositório:

| API | Configuração | Local | Responsável por |
|---|---|---|---|
| Easy Eats API (`Easy-Eats-Api-2`, Spring Boot) | `environment.apiUrl` | `http://localhost:8080` | Tudo: login, mesas, pedidos, vendas, caixa, estoque, produtos, usuários, cardápio e WhatsApp |

O [BACKEND_COMPATIBILIDADE.md](BACKEND_COMPATIBILIDADE.md) lista cada tela com os endpoints que ela usa.
Em produção, `environment.prod.ts` aponta para a API publicada no Railway.

| Item | Valor |
|---|---|
| Framework | Angular 21 com **componentes standalone** (sem NgModule) e **sem zone.js** (`provideZonelessChangeDetection`) |
| Linguagem | TypeScript 5.9 com `strict` e `strictTemplates` |
| Interface | SCSS com um design system global em [styles.scss](src/styles.scss); sem biblioteca de componentes |
| Ícones e fonte | Bootstrap Icons e Poppins, pelo CDN no [index.html](src/index.html) |
| Estado e HTTP | Signals e `HttpClient` com `Observable` (RxJS 7) |
| Bibliotecas | `qrcode` (QR Code do cardápio) |
| Testes | Vitest (`@angular/build:unit-test`) com `jsdom` |
| Idioma | `LOCALE_ID` = `pt-BR`, já registrado em [app.config.ts](src/app/app.config.ts) |

Comandos principais:

| Ação | Comando |
|---|---|
| Instalar dependências | `npm ci` |
| Subir em `http://localhost:5173` (com a API no ar) | `npm start` |
| Rodar os testes | `npm test` |
| Build de produção | `npm run build` |
| Formatar os arquivos alterados | `npx prettier --write <arquivos>` |

O `ng serve` usa a porta **5173** e escuta em `0.0.0.0` (ver [angular.json](angular.json)). No Docker, o
app é servido pelo Nginx na porta 4200.

O repositório fica no GitHub, com a branch principal `main`. As entregas são **pull requests**.
**Quem faz commit, push e merge é o usuário**: o agente cria a branch e edita os arquivos, sem commitar, e
pergunta antes.

## Intenção

Toda mudança deve:

1. Facilitar a leitura e a manutenção do código.
2. Reduzir complexidade desnecessária.
3. Melhorar a colaboração entre desenvolvedores.
4. Deixar espaço para a evolução contínua do design.

## Tamanho de PRs

1. **Mudança pequena e focada**: cada PR resolve um problema específico.
2. **Quebrar o que cresceu**: se a entrega ficou grande, divida em partes revisáveis antes de
   seguir.
3. **Revisão como critério**: prefira o recorte que for mais fácil de revisar, entender e corrigir.
4. **A API vai antes**: a tela que depende de endpoint novo só entra em `main` depois que o endpoint estiver
   na `master` da API. Tela sem API fica fora das rotas (veja o comentário em
   [app.routes.ts](src/app/app.routes.ts)).

| Evitar | Preferir |
|---|---|
| Um PR que mistura feature, refatoração e correção | Um PR por problema |
| Acumular etapas até "terminar tudo" | Entregar cada etapa funcional separadamente |
| Reformatar o arquivo inteiro junto com a mudança | Tocar só nas linhas da mudança |

## Trabalho iterativo

1. **Incremental**: avance em passos pequenos e verificáveis.
2. **Quando a mudança ficar complexa**:
   1. Extraia a **menor parte funcional possível**.
   2. Deixe-a pronta para o usuário commitar.
   3. Se fizer sentido, sugira um PR.
   4. Continue a partir daí.
3. **Objetivo**: reduzir risco, antecipar feedback e evitar grandes reescritas.

## Arquitetura

| Pasta | Conteúdo |
|---|---|
| `src/app/auth/` | `AuthService`, `authGuard`, `loginGuard`, `perfilGuard` e o interceptor |
| `src/app/layout/` | `AppLayout`: sidebar, barra do topo e área de conteúdo |
| `src/app/<tela>/` | Uma pasta por tela: componente, template, estilo, serviço e teste (`mesas/`, `caixa/`, `vendas/`...) |
| `src/app/utils/` | `MensagemErroApiUtil`, `PeriodoUtil`, formatação de CPF e telefone |
| `src/app/theme/` | `ThemeService` (modo claro e escuro) |
| `src/components/` | Componentes reutilizados: `app-carregando`, `app-paginacao`, `app-sidebar`, `app-campo-texto`... |
| `src/environments/` | `apiUrl` local e de produção |
| `src/styles.scss` | Tokens e classes globais (ver [design.md](design.md)) |

Imports usam caminho relativo (não há aliases no `tsconfig.json`).

### Forma de uma tela

| Arquivo | Responsabilidade | Modelo |
|---|---|---|
| `<tela>.ts` / `.html` / `.scss` | Componente, template e só o estilo próprio da tela | [mesas](src/app/mesas) |
| `<recurso>.service.ts` | Todas as chamadas HTTP do recurso, com os tipos | [mesa.service.ts](src/app/mesas/mesa.service.ts), [venda.service.ts](src/app/vendas/venda.service.ts) |
| `<tela>.spec.ts` | Teste do componente com o serviço simulado | [mesas.spec.ts](src/app/mesas/mesas.spec.ts) |
| Rota em [app.routes.ts](src/app/app.routes.ts) | `loadComponent`, `title` e, se for de gestão, `perfilGuard` | `dashboard` |
| Item em [sidebar.ts](src/components/sidebar/sidebar.ts) | Menu, com `perfis` quando restrito | grupo `Pedidos` |

1. **Chamada HTTP só no serviço**, com `const API_URL = \`${environment.apiUrl}/<recurso>\`` e retorno tipado.
   Componente não monta URL.
2. **O serviço traduz a API para a tela.** O formato do backend fica em uma interface `Api<Recurso>`, e o
   `mapear` entrega o tipo da tela (`flativo: 'S'` vira `ativa: true`). Quando a API devolve só o id, o
   serviço completa o nome (como `VendaService.comNomes`).
3. **Resposta 204 vem sem corpo**: trate `null` como lista vazia (`mesas ?? []`).
4. **Parâmetro opcional vazio não vai na URL**: monte o `HttpParams` ignorando `null`, `undefined` e `''`,
   como a função `parametros` de `venda.service.ts`.
5. **Paginação é da API**: envie `pagina` (começa em **0**) e `tamanho`, e leia `PaginaDto` (`itens`,
   `total`). Use `app-paginacao`.
6. **Datas para a API** em `yyyy-MM-dd` com `PeriodoUtil.paraIso`. `toISOString()` converte para UTC e pode
   trocar o dia à noite.
7. **Tela nova entra em dois lugares**: rota (com `title`) e item na sidebar. Rota de gestão leva
   `canActivate: [perfilGuard(PERFIS_GESTAO)]` **e** `perfis: PERFIS_GESTAO` no menu.
8. **Depois de gravar, recarregue a lista** chamando o `carregar()` da tela.

### Componentes e estado

1. **Componente standalone** com `imports` explícitos, `inject()` em vez de construtor e template em arquivo
   `.html`.
2. **Todo estado lido no template é `signal`, e o derivado é `computed`.** O app é zoneless: valor comum
   alterado num `subscribe` **não atualiza a tela**. Carregando, erro, sucesso e listas são sempre signal.
3. **Em componente novo, use `input()` e `output()`**, como em `app-paginacao`. Os mais antigos
   (`app-sidebar`, `app-carregando`) usam `@Input`/`@Output`.
4. **Template com `@if`, `@for` (com `track`) e `@switch`**; não use `*ngIf`/`*ngFor`.
5. **Formulário**: as telas usam `FormsModule` com `ngModel` em formulário curto. Formulário longo ou com
   muita validação pode usar formulário reativo tipado.
6. **Antes de criar um componente, procure em `src/components`** e no [design.md](design.md).

### Sessão e perfis

1. **Sessão só pelo `AuthService`**: o token e o usuário ficam no `sessionStorage` (`easyeats.token`,
   `easyeats.usuario`). Nenhum outro arquivo os acessa.
2. **O login** é `POST /auth/login` em `x-www-form-urlencoded` e devolve o JWT em texto. O perfil vem das roles
   do token: `ADMINISTRADOR`, `GERENTE` ou `FUNCIONARIO` (`perfilDasRoles`).
3. **O interceptor já envia o `Authorization`.** Não monte o cabeçalho à mão. Em 401, ou 403 com token vencido,
   ele encerra a sessão e volta ao login. Um 403 com token válido é erro comum da requisição.
4. **Toda rota interna fica dentro do `AppLayout`**, com o `authGuard`. Rota pública (como `/cardapio`) fica
   fora dele.
5. **Esconder na tela não é segurança.** O guard e o menu só escondem. Quem protege é a API (caixa, vendas e
   WhatsApp já validam o perfil lá).
6. **Nunca exponha segredo**: token e senha (inclusive a senha do gerente no cancelamento) não vão para
   `console`, mensagem de erro nem URL.

### Erros, carregando e mensagens

1. **Toda mensagem de erro da API passa por `MensagemErroApiUtil.extrair(erro, 'texto de reserva')`.** Ele lê
   o `{ erro, campos }` do backend e avisa quando o servidor está fora do ar (status 0).
2. **Erro e sucesso ficam em signals da tela** (`erro`, `sucesso`) e aparecem no topo como `.alerta`. O
   sucesso some sozinho depois de uns segundos.
3. **Carregamento de dados** usa `<app-carregando texto="...">`. Ação em andamento desabilita o botão e troca
   o texto (`Salvando...`).
4. **Exclusão e cancelamento pedem confirmação.** As telas usam `confirm()` ou um `.modal-fundo`; ação
   perigosa usa `btn-perigo`.
5. **`error` que só faz `console`** deixa o usuário sem retorno: sempre mostre a mensagem.

### Interface e estilo

**Antes de criar ou alterar a aparência de uma tela, leia [design.md](design.md)**: tokens, classes,
ícones, componentes e telas-modelo.

1. **Use as classes globais** de `styles.scss` (`.pagina`, `.topo`, `.painel`, `.btn`, `.alerta`, `.badge`,
   `.campo`, `.tabela`). O `.scss` da tela guarda só o que é dela.
2. **Cor sempre por variável** (`var(--color-primary)`), nunca hexadecimal no `.scss` da tela: é o que faz o
   modo escuro funcionar.
3. **Valor e data em formato brasileiro**: `currency: 'BRL'` e `date: 'dd/MM/yyyy'` (o `LOCALE_ID` já é
   `pt-BR`).
4. **Enum da API pelo mapa de rótulos** do serviço (`STATUS_VENDA_LABEL`, `FORMA_PAGAMENTO_LABEL`).
5. **Limite de tamanho**: o estilo de um componente avisa em 6 kB e falha em 10 kB; o pacote inicial avisa em
   800 kB e falha em 1,5 MB.

## Nomenclatura

**Identificadores e textos em português.** O código fala a língua do negócio: `carregar`, `salvar`,
`novoPedido`, `totalOcupadas`. Termos técnicos ficam em inglês quando já é assim (`signal`, `computed`,
`routes`, `guard`).

1. **Expressar intenção, não implementação**: o nome diz o que o elemento faz e por que existe.
2. **Nunca genérico ou ambíguo**: evite `obj`, `lista`, `dados`, `aux` quando existe um nome do domínio.
3. **Nunca abreviar**, exceto as siglas (`CPF`, `CNPJ`, `PIX`, `API`).
4. **Vocabulário fixo**, igual ao da API: mesa, pedido (comanda), venda (a conta), pagamento, caixa,
   suprimento, sangria, produto, categoria, ingrediente, estoque, ficha técnica. Perfis: Administrador,
   Gerente e Funcionário.
5. **Pastas em kebab-case** (`historico-vendas/`). Arquivos de tela novos seguem o nome da pasta
   (`mesas.ts`, `mesas.html`); serviço termina em `.service.ts`. Há arquivos antigos em camelCase
   (`cadastroProduto.ts`) e fora do padrão (`component.fila.ts`): não renomeie de carona.
6. **Seletor com prefixo `app-`.** Classe do componente sem o sufixo `Component` em tela nova (`Mesas`,
   `Login`), como a maioria.
7. **Verbos do serviço**: `listar`, `buscarPorId`, `criar`, `atualizar`, `excluir`, e o verbo da ação quando
   não é CRUD (`finalizar`, `cancelar`, `registrarPagamento`).

| Evitar | Preferir |
|---|---|
| `getData()`, `processar()` | `carregar()`, `finalizar()` |
| `Observable<any>`, `dados: any` | `Observable<Mesa[]>`, `venda: Venda` |
| `'http://localhost:8080/mesa'` no componente | `API_URL` no serviço, com `environment.apiUrl` |
| `carregando = false` alterado no `subscribe` | `carregando = signal(false)` |

## Testes

Há testes em Vitest ao lado dos arquivos (`*.spec.ts`): telas, serviços, rotas e utilitários.

1. **Teste o que foi alterado**: regra de tela nova vem com teste. Siga [mesas.spec.ts](src/app/mesas/mesas.spec.ts):
   `TestBed` com `provideRouter([])`, serviços simulados com `vi.fn()` e `of(...)`, e `await fixture.whenStable()`.
2. **Rota nova usada em `routerLink` ou `navigate`** entra na lista de
   [app.routes.spec.ts](src/app/app.routes.spec.ts).
3. **`npm test` e `npm run build` precisam passar** antes de pedir o PR.
4. **Verifique rodando o app**: `npm start` com a API no ar. Confira carregando, vazio, erro da API, os três
   perfis, o modo escuro e a tela no celular.
5. **Dados fictícios** nos testes e na verificação.
6. **Diga o que não foi verificado**: escreva no PR o que foi conferido à mão e o que não foi.

## Comentários

1. **Código autoexplicativo primeiro**: nomes e estrutura devem dispensar comentários sempre que possível.
2. **Comente o que não for imediatamente claro**, explicando o porquê, não o quê.
3. **Registre decisões importantes**, especialmente comportamento da API (204 sem corpo, 403 com token válido,
   página a partir de 0).
4. **Serviço e componente reutilizado têm JSDoc** dizendo o que fazem e quais endpoints usam.
5. **Comentário em português.**

## Design e melhorias

1. **Atenção ao design**: identifique melhorias possíveis no código que está sendo alterado.
2. **Só no escopo**: aplique apenas melhorias **diretamente relacionadas** à mudança em andamento.
3. **Sem refatoração ampla no meio de uma entrega**. Há legado conhecido que não deve ser corrigido de
   carona:
   - telas sem API mantidas no projeto e fora das rotas (comandas, clientes, fidelidade, cupons, fornecedores,
     delivery, superadmin...);
   - o tipo `Funcionalidade`, `isOperador()` e `temFuncionalidade()` no `AuthService`, só por compatibilidade;
   - `constructor` com injeção e `@Input`/`@Output` em serviços e componentes antigos;
   - cores fixas em `.scss` de telas antigas, com os ajustes de modo escuro em `!important` no fim de
     `styles.scss`;
   - nomes de arquivo fora do padrão e o `README.md` genérico do Angular CLI;
   - `confirm()` nativo em vez de um modal próprio.
4. **Dependência nova é decisão**: antes de instalar, veja se Angular, RxJS ou um utilitário de
   `src/app/utils` resolve. Não atualize Angular ou bibliotecas dentro de outra entrega.
5. **Fora do escopo, sinalize ao usuário** o problema e a proposta, sem aplicar sem pedido.

## Formatação de código

O Prettier está configurado em [package.json](package.json), mas não há lint nem CI.

1. **Indentação de 2 espaços**, aspas simples, ponto e vírgula e linha de até 100 colunas (ver
   [.editorconfig](.editorconfig)).
2. **Rode o Prettier nos arquivos novos.** Em arquivo existente, confira o diff: se ele reformatar linhas
   alheias à mudança, formate à mão só o que alterou.
3. **Tipe o que é novo** em vez de usar `any`; `const` e `readonly` por padrão.
4. **Linha em branco entre blocos**: separe declarações, condicionais, o passo principal e o `return`.
5. **Arquivos em UTF-8**, com acentos corretos.

## Commits e branches

1. **Mensagem em português, no padrão Conventional Commits**, curta e minúscula: `feat(venda): conta da mesa`,
   `fix(rotas): registra conta/:id`.
2. **Branch a partir de `main`**: `feat/<descricao_em_snake_case>` ou `fix/<descricao>`. Quando a entrega
   também muda a API, use o mesmo nome nos dois repositórios.
3. **Não commite direto em `main`** nem faça force push.
4. **Não versione** `dist/`, `node_modules/` nem `.angular/`. Alteração em `package-lock.json`, só junto de
   mudança de dependência.
5. **O usuário é quem commita, faz push e dá merge.** O agente deixa as alterações prontas e pergunta.

## Evolução deste documento

1. Este guia pode (e deve) ser questionado e será revisado com o tempo.
2. Ao encontrar uma orientação que conflite com o caso real, **aponte o conflito** e sugira o ajuste em vez
   de ignorá-lo em silêncio.

## Checklist rápido

Antes de propor ou concluir uma mudança, verifique:

1. A mudança resolve um problema específico e cabe num PR pequeno? O endpoint que ela usa já está na API?
2. A chamada HTTP está no serviço, tipada, com `environment.apiUrl`? O formato da API é traduzido no serviço?
3. Tela nova tem rota com `title`, item na sidebar e, se for de gestão, `perfilGuard` e `perfis`?
4. O estado lido no template é signal (o app é zoneless)?
5. O erro usa `MensagemErroApiUtil.extrair` com texto de reserva? Exclusão pede confirmação?
6. As classes globais e as variáveis `--color-*` foram usadas, conforme o `design.md`? O modo escuro funciona?
7. Valores e datas em formato brasileiro? Nenhuma data passou por `toISOString()`?
8. Os nomes estão em português, com o vocabulário do domínio?
9. `npm test` e `npm run build` passam? O que foi conferido à mão (e o que não foi) está no PR?
10. Alguma melhoria ou dependência nova saiu do escopo? Sinalize em vez de aplicar.
