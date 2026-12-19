# 3 — Mapa do trabalho: feito, falta, tarefas

Medido a 19 de Dezembro de 2026 nos dois repositórios, com a API a correr e a semente dentro (`ESTADO.md` §8). A coluna **prova** de §1 não é opinião: é a resposta de HTTP ou o número do compilador. Convenções de etiquetas e títulos em [GIT.md](GIT.md).

---

## 1. O que já está feito e se aguenta

| Peça | Estado | Prova |
|---|---|---|
| **Registo e login** | Os três caminhos respondem: `POST /auth/passenger/register`, `POST /auth/driver/register`, `POST /auth/login` (com `identifier`), `GET /auth/me` | 200 ao vivo, token emitido e aceite em `/api/auth/me` |
| **Hashing de palavra-passe** | bcrypt com `checkpw` protegido | `core/security.py:14-22`, login a validar |
| **Autenticação por cabeçalho** | O `require_roles` lê o Bearer do `Authorization`, e um token inválido devolve 401 | `a1bb79b`; medido no `openapi.json` — já não há `credentials` na query; token lixo → 401 |
| **Painel de administração (API)** | `GET /admin/users` e `GET /admin/stats` protegidos por role | 200 ao vivo com Bearer |
| **Veículos e rotas (API)** | `GET /api/vehicles` e `GET /api/routes` respondem | 200 com 15 veículos e 6 rotas ao vivo — mortos até 17/12, religados por `9386cc8`, com conteúdo desde `415e1be` |
| **Semente de demonstração** | `scripts/seed_luanda.py`: 6 rotas, 29 paragens, 15 veículos, 4 motoristas, 4 viagens (uma ativa), re-executável | `415e1be`; 3ª execução não cria nada; login do motorista seedado → JWT; `/api/trips/history?driver_id=2` → 200 com 2 viagens |
| **Modelo de dados** | 9 tabelas com relações: `users`, `drivers`, `vehicles`, `routes`, `route_stops`, `trips`, `locations`, `favorite_routes`, `saved_places` | `app/models/`, e a base local `meu_wawa.db` |
| **Contrato de posições** | `Location(trip_id, latitude, longitude, timestamp)` existe e é escrito no arranque da viagem | `models/trip.py:45-53`, `api/trips.py:75-80` |
| **Compilação da interface** | 0 erros de TypeScript, bundle a sair em ~3 s | `npm run build` → 482 kB de JS, 33 kB de CSS (`2b728b1`) |
| **Chassi da interface** | React Query v5 + Zustand com `persist` + axios com interceptor de 401 + proxy do Vite para `:8000` | `main.tsx`, `lib/api.ts:4-23`, `vite.config.ts:17` |
| **Navegação protegida por role** | Guards a desviar admin para `/admin`, motorista para `/driver`, e a mandar não autenticados para `/login` | `AppShell.tsx:21-49` |
| **Criação de contas a partir do painel** | O `UserManagementSidebar` usa os endpoints reais de registo e invalida as queries de utilizadores e stats | `7308bae` — antes apontava para dois `/api/admin/create-*` que não existem |
| **Painel de admin a dizer a verdade** | Tabela com o `{users, total}` real, coluna de motorista do payload plano, e «Ver Detalhes» a apontar para a linha clicada | `8234af3` — a variável do `map` tapava o utilizador autenticado, pelo que todos os detalhes eram o próprio admin |
| **Feedback visível** | Fila de toasts global (`useSyncExternalStore`) + `<Toaster>` montado uma vez | `8234af3` — cada componente tinha a sua fila em `useState`, portanto nenhum `toast()` se via |
| **Kit de interface** | shadcn/ui: `button`, `card`, `input`, `badge`, `label`, `separator` + Tailwind v4 | `src/components/ui/` |
| **Conta de passageiro** | `/register` distingue passageiro de motorista; o passageiro é um passo, entra com telefone **ou** email, e a conta serve para alguma coisa: `Rotas` guarda favoritos | `b693718` + backend `689f105` — provado por HTTP numa cópia da base: registo só com telefone → `role: passenger`; `POST /api/favorites/1` → 201; o `GET` devolve a rota com nome, origem e destino |
| **Git** | Os dois PR de 18/12 fundidos; `main` == `origin/main` nos dois repositórios | `45e0276` (frontend), `7bda381` (backend); `merge-base --is-ancestor` confirma `21eda51` e `7e58fa3` |

**O que esta tabela não diz:** que o movimento exista. Há rotas, paragens, veículos e viagens na base, o painel do motorista já encontra a viagem do próprio (T43, T44), mas nenhuma posição entra enquanto a viagem decorre — o mapa continua a faltar (§4 de `ESTADO.md`).

## 2. O que falta, por área

- **API:** 23 operações montadas em 20 caminhos `/api`, contadas no `openapi.json` do próprio app a 19/12 — os três favoritos estavam declarados e nunca ligados (`main.py`, T05). Sem esquemas de pedido (os ids de `trips/start` vão na *query string*), sem posse de viagem, sem `SECRET_KEY` do ambiente, sem migrações, sem testes, sem lint instalado. A conta de pendentes do painel está hardcoded a zero (`admin.py:50`, T11).
- **Interface:** compila desde 18/12 e já tem a identidade do produto nas cinco páginas de demo (`2b728b1`); `/mapa` é 7 linhas de placeholder. O painel de admin ainda assenta no `Card` antigo, não no `.wawa-card`.
- **Fronteira entre os dois:** os dois espaços de id passaram a ter tradução — `resolve_driver` deriva a ficha de motorista do token e só um admin pede o de outro (T43, `45d7844`) — e as viagens vêm com `route` e `vehicle` embutidos (T44). O que continua na fronteira é a posse: `POST /trips/{id}/finish` termina o id que lhe derem (T09).
- **O produto (o que o cliente comprou):** não há GPS a entrar nem a sair. Rotas, paragens, veículos, motoristas e viagens já existem na base desde `415e1be` — mas são dados de demonstração, com nomes de paragem aproximados à espera do levantamento de campo. Ver `VISAO.md` §1 e `ESTADO.md` §4.

## 3. Tarefas

`tempo` é trabalho focado, não calendário. **`D` = bloqueia a demo.** A coluna **Estado** é o que já se fechou, com o commit; `aberta` significa que continua como foi medida, não que ninguém olhou para ela e deu por bem.

### API (`Meu-Wawa-app-backend`)

| ID | Título | Espécie | Gestão | Tempo | Depende | D | Estado |
|---|---|---|---|---|---|---|---|
| T01 | `fix(api): import User and JWTError in the role dependency` | defeito | auth | 0,25 d | — | **D** | **feita** `9386cc8` |
| T02 | `fix(api): load secret key from env and refuse the default at boot` | defeito | auth | 0,25 d | — | | aberta |
| T03 | `fix(api): read the bearer token from the Authorization header` | defeito | auth | 0,25 d | T01 | **D** | **feita** `a1bb79b` + `7e58fa3` |
| T04 | `refactor(api): collapse the two require_roles implementations into one` | manutenção | auth | 0,5 d | T03 | | aberta — e hoje com prova nova: `deps.py:33` recusa contas suspensas, `security.py` não |
| T05 | `fix(favorites): register the favorites router` | defeito | favoritos | 0,1 d | — | | **feita** `689f105` — não era uma linha: além do `include_router`, faltavam `User`, `Route` e `FavoriteRoute` importados em `favorites.py`. `GET /api/favorites` → 200, `POST /api/favorites/1` → 201, provado numa cópia da base |
| T06 | `feat(viagens): serve interpolated positions along the route stops` | funcionalidade | viagens e gps | 0,5 d | T13 | **D** | cortada da demo de 18/12 — T13 fechou a dependência a 19/12 |
| T07 | `feat(viagens): accept GPS updates for an active trip` | funcionalidade | viagens e gps | 0,5 d | T01 | | aberta |
| T08 | `feat(viagens): broadcast trip positions over a websocket` | funcionalidade | viagens e gps | 1 d | T07 | | fora desta semana |
| T09 | `fix(viagens): check trip ownership before finish, history and active` | defeito | viagens e gps | 0,5 d | T01 | | aberta |
| T10 | `feat(api): declare request schemas for vehicles, routes and trips` | manutenção | veículos | 0,5 d | T04 | | aberta — confirmado no `openapi.json`: `driver_id`, `vehicle_id` e `route_id` de `POST /trips/start` são query params |
| T11 | `feat(admin): approve or reject a pending driver` | funcionalidade | admin | 0,5 d | — | | aberta — e com um defeito medido a montar antes: `admin.py:50` conta `User.status == "pending"`, valor que `UserStatus` não tem, logo `pending_drivers` é **0 para sempre**. A aprovação vive em `Driver.status` (`models/user.py:40-44`) |
| T12 | `perf(api): paginate the vehicle, route and user lists` | desempenho | infra-estrutura | 0,5 d | — | | aberta |
| T13 | `feat(seed): add Luanda routes, stops, vehicles and fake drivers` | funcionalidade | dados-semente | 0,5 d | — | **D** | **feita** `415e1be` — 6 rotas, 29 paragens, 15 veículos, 4 motoristas, 4 viagens; idempotente; os nomes das paragens são aproximados e o levantamento de campo do cliente substitui-os |
| T14 | `build(api): add ruff and pytest to the environment` | manutenção | infra-estrutura | 0,25 d | — | | aberta |
| T15 | `test(api): cover the six reference endpoints with a client suite` | manutenção | infra-estrutura | 1 d | T14 | | fora desta semana |
| T16 | `build(api): introduce Alembic and stop creating the schema at boot` | manutenção | infra-estrutura | 0,5 d | — | | fora desta semana |
| T17 | `fix(api): take allowed origins from configuration` | defeito | infra-estrutura | 0,25 d | — | | aberta |
| T18 | `build(api): pin the remaining requirements` | manutenção | infra-estrutura | 0,1 d | — | | aberta |

### Interface (`Meu-Wawa-app`)

| ID | Título | Espécie | Gestão | Tempo | Depende | D | Estado |
|---|---|---|---|---|---|---|---|
| T20 | `fix(ui): clear the 53 TypeScript errors blocking the build` | defeito | interface | 0,5 d | — | **D** | **feita** `7308bae` — 0 erros, bundle a sair |
| T21 | `fix(ui): stop doubling the api prefix in trip and admin calls` | defeito | interface | 0,1 d | T20 | **D** | **feita** `7e2a2dd` — os quatro pedidos de `DriverPage` perderam o `/api` explícito |
| T22 | `feat(mapa): render the vehicle map with polled positions` | funcionalidade | mapa | 1 d | T20, T06 | **D** | cortada da demo de 18/12 |
| T23 | `feat(rotas): list real routes with stops on the routes page` | funcionalidade | rotas | 0,5 d | T20 | **D** | **feita** `2b728b1` — 6 rotas listadas, filtro de origem/destino no cliente (o endpoint não aceita filtros) com normalização sem acentos, e «Ver paragens» a ler `GET /api/routes/{id}` |
| T24 | `fix(ui): mount the toaster so feedback is visible` | defeito | interface | 0,1 d | T20 | **D** | **feita** `8234af3` — a causa era `useToast` com fila em `useState` por componente; passou a store global + `<Toaster>` no `AppShell` |
| T25 | `fix(ui): remove the nav links that have no route` | defeito | interface | 0,1 d | — | **D** | **feita** `8234af3` — as duas ligações `/admin/user/create-*` saíram, e abriu-se a rota que faltava: `/admin/user/:userId` → `AdminUserDetail` |
| T26 | `refactor(favoritos): keep a single favorites client` | manutenção | favoritos | 0,25 d | T05 | | **feita** `b693718` — saiu da store o `POST /favorites` com `{routeId}` (endpoint inexistente, nunca chamado) e saiu `isRouteFavorite`, que apontava para `/favorites/check/{id}`; fica `services/favorites.ts` como cliente único |
| T46 | `feat(registo): let a passenger create an account` | defeito | interface | 0,25 d | T05 | **D** | **feita** `b693718` — `/register` só conhecia `registerDriver`, pelo que qualquer conta criada na app nascia motorista pendente. Agora há interruptor Passageiro \| Motorista, o passageiro é um passo, e `Rotas` ganhou o botão Guardar |
| T27 | `fix(ui): read the api url from the environment` | defeito | infra-estrutura | 0,1 d | — | | **feita em partes** — `vite.config.ts` lê `VITE_API_TARGET` para o proxy de `server` **e** `preview`, com o `/ws` derivado do mesmo valor. O axios continua com `baseURL: "/api"` (mesma origem), por isso um deploy fora do proxy precisa de T42 |
| T28 | `feat(ui): add error boundary and loading and empty states` | funcionalidade | interface | 0,5 d | T20 | | parcialmente — o `AdminDashboard` e o `HomePage` ganharam estados de carregamento/vazio/erro; falta o resto |
| T29 | `build(ui): add vitest and a test script` | manutenção | infra-estrutura | 0,5 d | T20 | | fora desta semana |
| T30 | `chore(ui): remove the dead App and AdminPage modules` | manutenção | interface | 0,1 d | — | | aberta |
| T31 | `build(ui): enable strict TypeScript` | manutenção | interface | 1 d | T20 | dívida | fora desta semana |

### Atravessa os dois

| ID | Título | Espécie | Gestão | Tempo | Depende | D |
|---|---|---|---|---|---|---|
| T40 | `docs: replace both template readmes with the real stack` | documentação | docs | 0,25 d | T20 | |
| T41 | `docs: write the data model and the decisions record` | documentação | docs | 0,5 d | — | |
| T42 | `build: add a dockerfile and a deployment target for the demo` | manutenção | infra-estrutura | 1 d | T17, T27 | |
| T43 | `fix(viagens): translate the authenticated user into its driver row` | defeito | viagens e gps | 0,25 d | T13 | **feita** — backend `45d7844`, frontend `fc4995e` |
| T44 | `fix(api): return trip relations instead of bare ids` | defeito | viagens e gps | 0,25 d | T13 | **feita** — backend `45d7844` |
| T45 | `style(ui): dress the demo in the measured wawa identity` | demo | interface | 0,5 d | T13 | **feita** — frontend `2b728b1`, com T23 dentro |

As duas primeiras nasceram da semente, a 19/12, e rebentavam assim que alguém abrisse o ecrã do motorista com dados na base. Estão fechadas no ramo `tarefa/43-44-viagem-do-motorista`, ainda sem PR fundido:

- **T43** — o token traz `users.id`; as viagens indexam-se por `drivers.id`. Medido com `923100001`: `sub` = 4, ficha de motorista = 2. `resolve_driver(db, current, driver_id)` em `api/trips.py` deriva a ficha do token para motorista, e só um admin pode pedir outro `driver_id`. O `DriverPage` deixou de mandar id nenhum. Provado ao vivo em 19/12: `GET /api/trips/active` sem parâmetros devolve `driver_id: 2` com a viagem; um motorista a pedir `?driver_id=1` continua a receber a sua.
- **T44** — `serialize_trip` passou a embutir `route` (`id`, `name`, `origin`, `destination`) e `vehicle` (`id`, `plate`, `model`, `capacity`) em `active`, `history` e `start`. Provado ao vivo: as 2 viagens do histórico vêm com a chave `route` preenchida; antes eram zero ocorrências de `"route"` no JSON.
- **T45** — a identidade saiu dos PNGs que fixeste, medidos por histograma (papel `#f9f9f9`, amarelo `#ffd100`, vermelho `#bb0027`, tinta `#1a1c1c`, bordas `#000`), e virou tokens + `.wawa-card`/`.wawa-band`/`.wawa-title`/`.wawa-select`. Chassi mobile (cabecalho fixo, `max-w-md`, 3 tabs em baixo), rotas com paragens (T23), registo em dois passos. O que **não** foi exercitado: cliques e submissões — o browser desta máquina não deu viewport real sem o painel aberto.

## 4. Pendências que não são código

Não entram no quadro porque não se fecham em commits — GIT.md §3.

1. **Origem da posição do wawa** — telemóvel do motorista ou dispositivo no veículo. Decide T07 e T08, e tem custo de hardware. Dono: cliente. Data: antes da próxima fase.
2. **Quem publica rotas e paragens** — o levantamento de campo não existe. Sem ele, o mapa depende de mim para ter conteúdo, e isso não é sustentável depois da demo.
3. **Aprovação de motoristas** — T11 constrói o mecanismo; a regra (quem aprova, com que documentos) é do operador.
4. **Tarifas e frequências** — não há campo nenhum em `routes`. Se o cliente esperava «a que hora passa», é pedido novo, e é orçamento novo.
5. **Bilhética/pagamento** — fora deste produto (`VISAO.md` §1).

## 5. Sequência, reescrita a 19/12

A apresentação de sexta 18/12 tinha o âmbito **passageiro + admin**. O plano de 4,15 dias já não servia e foi substituído por horas; destas, as de conteúdo fecharam.

Está feito e fundido: **T01, T03** (backend `9386cc8`, `a1bb79b`, `7e58fa3`) e **T20** (frontend `7308bae`). Está feito e à espera de PR: **T13** (backend `415e1be`), **T21** (`7e2a2dd`), **T24** e **T25** (`8234af3`), **T43**, **T44** (backend `45d7844`, frontend `fc4995e`) e **T45** com T23 dentro (frontend `2b728b1`, ramo `test-demo` apontado para o mesmo ponto), **T05** (backend `689f105`) e **T46** com T26 dentro (frontend `b693718`). Havia 53 erros e 3 routers mortos e uma base vazia; há 0 erros, uma API que responde com Bearer, 23 operações montadas e seis rotas de Luanda com paragens.

O que se segue, por ordem de valor:

1. **Abrir os PR de 43/44/45/46 e fundir.** O ramo `tarefa/43-44-viagem-do-motorista` está nos dois repositórios, em cima de `tarefa/13-seed-luanda` (ainda por fundir): a base do PR tem de ser esse ramo até a semente entrar no `main`.
2. **Exercitar os fluxos num browser a sério.** A identidade foi medida por `computed style` e o contrato de passageiro por HTTP, mas nenhum clique correu: criar conta de passageiro, guardar uma rota, iniciar viagem, terminar, avançar do passo 1 para o 2 do registo de motorista. É o que falta para dizer «a demo está pronta».
3. **T02 — `SECRET_KEY` do ambiente.** 0,25 d, e é a única coisa desta lista que um cliente técnico pergunta.
4. **Nomes de paragem do levantamento de campo.** Não é código: é pedir ao operador a lista real e trocar o dicionário no topo de `scripts/seed_luanda.py`. Quanto mais tarde, mais gente tem a versão aproximada na memória.

Ficam declaradas, não esquecidas: **T06 e T22** (o mapa com posições simuladas — a promessa), T04, T09, T10, T11, T12, T17, T18. O mapa era a promessa; é honesto entrar na sala com as contas, o painel e as rotas, e sair com um prazo para o movimento — entrar com um mapa a meio partido é pior.

**Antes de sair do computador:** gravar a demo em vídeo. Se a sala falhar, o gravado salva a reunião.

## 6. Como este documento cresce

**Uma tarefa, uma linha.** Uma tarefa nova não se acrescenta ao texto de outra: abre-se a linha seguinte, e a anterior fica como foi entregue — é assim que se consegue dizer, daqui a seis meses, o que foi pedido e quando.

Quando uma linha entra em PR, ganha o número do PR na coluna de estado; quando o PR funde, a linha passa para §1 com a prova. **Não se apagam linhas fechadas** até ao fim da fase: o registo do que estava partido é o que impede que se volte a partir.
