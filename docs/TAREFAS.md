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
| **Compilação da interface** | 0 erros de TypeScript, bundle a sair em ~2 s | `npm run build` → 471 kB de JS, 28 kB de CSS (`8234af3`) |
| **Chassi da interface** | React Query v5 + Zustand com `persist` + axios com interceptor de 401 + proxy do Vite para `:8000` | `main.tsx`, `lib/api.ts:4-23`, `vite.config.ts:17` |
| **Navegação protegida por role** | Guards a desviar admin para `/admin`, motorista para `/driver`, e a mandar não autenticados para `/login` | `AppShell.tsx:21-49` |
| **Criação de contas a partir do painel** | O `UserManagementSidebar` usa os endpoints reais de registo e invalida as queries de utilizadores e stats | `7308bae` — antes apontava para dois `/api/admin/create-*` que não existem |
| **Painel de admin a dizer a verdade** | Tabela com o `{users, total}` real, coluna de motorista do payload plano, e «Ver Detalhes» a apontar para a linha clicada | `8234af3` — a variável do `map` tapava o utilizador autenticado, pelo que todos os detalhes eram o próprio admin |
| **Feedback visível** | Fila de toasts global (`useSyncExternalStore`) + `<Toaster>` montado uma vez | `8234af3` — cada componente tinha a sua fila em `useState`, portanto nenhum `toast()` se via |
| **Kit de interface** | shadcn/ui: `button`, `card`, `input`, `badge`, `label`, `separator` + Tailwind v4 | `src/components/ui/` |
| **Git** | Os dois PR de 18/12 fundidos; `main` == `origin/main` nos dois repositórios | `45e0276` (frontend), `7bda381` (backend); `merge-base --is-ancestor` confirma `21eda51` e `7e58fa3` |

**O que esta tabela não diz:** que o movimento exista. Há rotas, paragens, veículos e viagens na base, mas nenhuma posição entra enquanto a viagem decorre — o mapa continua a faltar (§4 de `ESTADO.md`), e o ecrã do motorista não encontra a viagem do próprio motorista (T43).

## 2. O que falta, por área

- **API:** 23 endpoints declarados, 20 montados — os três de favoritos nunca são ligados (`main.py`, T05). Sem esquemas de pedido (os ids de `trips/start` vão na *query string*), sem posse de viagem, sem `SECRET_KEY` do ambiente, sem migrações, sem testes, sem lint instalado. A conta de pendentes do painel está hardcoded a zero (`admin.py:50`, T11).
- **Interface:** compila desde 18/12. `/mapa` é 7 linhas de placeholder e `/rotas` não consome paragens — o endpoint existe e responde (`GET /api/routes/1` → `{route, stops}`, medido), mas o frontend não o usa (T23); duas implementações de favoritos a divergir (T26); URL da API não configurável (T27).
- **Fronteira entre os dois:** dois espaços de id a conviver sem tradução — o token traz `users.id`, as viagens-indexam-se por `drivers.id` (T43) — e as viagens vêm sem relações, por isso «Sem rota» e «Sem veículo» não são estado, são falta de serializador (T44).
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
| T05 | `fix(favorites): register the favorites router` | defeito | favoritos | 0,1 d | — | | aberta — 404 medido a 18/12 |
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
| T23 | `feat(rotas): list real routes with stops on the routes page` | funcionalidade | rotas | 0,5 d | T20 | **D** | aberta, **desbloqueada**: há 6 rotas na base e `GET /api/routes/1` → `{route, stops}` com 5 paragens (medido a 19/12) — o `RoutesPage` não consome nenhuma das duas |
| T24 | `fix(ui): mount the toaster so feedback is visible` | defeito | interface | 0,1 d | T20 | **D** | **feita** `8234af3` — a causa era `useToast` com fila em `useState` por componente; passou a store global + `<Toaster>` no `AppShell` |
| T25 | `fix(ui): remove the nav links that have no route` | defeito | interface | 0,1 d | — | **D** | **feita** `8234af3` — as duas ligações `/admin/user/create-*` saíram, e abriu-se a rota que faltava: `/admin/user/:userId` → `AdminUserDetail` |
| T26 | `refactor(favoritos): keep a single favorites client` | manutenção | favoritos | 0,25 d | T05 | | aberta |
| T27 | `fix(ui): read the api url from the environment` | defeito | infra-estrutura | 0,1 d | — | | aberta |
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
| T43 | `fix(viagens): translate the authenticated user into its driver row` | defeito | viagens e gps | 0,25 d | T13 | |
| T44 | `fix(api): return trip relations instead of bare ids` | defeito | viagens e gps | 0,25 d | T13 | |

As duas nasceram da semente, a 19/12, e são as primeiras a rebentar quando alguém abrir o ecrã do motorista com dados na base:

- **T43** — o token traz `users.id`; `GET /trips/active` e `/trips/history` filtram por `drivers.id`. Medido com `923100001`: `sub` = 4, ficha de motorista = 2, `?driver_id=2` devolve a viagem ativa e `?driver_id=4` devolve «Nenhuma viagem ativa». O `DriverPage` manda `user?.id`, por isso mostra sempre vazio. A tradução tem de viver no backend (derivar o motorista do token), não noutro pedido do frontend.
- **T44** — `history` e `active` devolvem o `Trip` serializado cru: `route_id`, `vehicle_id`, zero `route`, zero `vehicle`. As interfaces de `DriverPage` esperam `trip.route.name` e `trip.vehicle.plate`, pelo que as colunas ficam «Sem rota»/«Sem veículo» e o cartão de viagem ativa escreve «destino». É um serializador, não uma query nova.

## 4. Pendências que não são código

Não entram no quadro porque não se fecham em commits — GIT.md §3.

1. **Origem da posição do wawa** — telemóvel do motorista ou dispositivo no veículo. Decide T07 e T08, e tem custo de hardware. Dono: cliente. Data: antes da próxima fase.
2. **Quem publica rotas e paragens** — o levantamento de campo não existe. Sem ele, o mapa depende de mim para ter conteúdo, e isso não é sustentável depois da demo.
3. **Aprovação de motoristas** — T11 constrói o mecanismo; a regra (quem aprova, com que documentos) é do operador.
4. **Tarifas e frequências** — não há campo nenhum em `routes`. Se o cliente esperava «a que hora passa», é pedido novo, e é orçamento novo.
5. **Bilhética/pagamento** — fora deste produto (`VISAO.md` §1).

## 5. Sequência, reescrita a 19/12

A apresentação de sexta 18/12 tinha o âmbito **passageiro + admin**. O plano de 4,15 dias já não servia e foi substituído por horas; destas, as de conteúdo fecharam.

Está feito e fundido: **T01, T03** (backend `9386cc8`, `a1bb79b`, `7e58fa3`) e **T20** (frontend `7308bae`). Está feito e à espera de PR: **T13** (backend `415e1be`), **T21** (`7e2a2dd`), **T24** e **T25** (`8234af3`). Havia 53 erros e 3 routers mortos e uma base vazia; há 0 erros, uma API que responde com Bearer e seis rotas de Luanda com paragens.

O que se segue, por ordem de valor:

1. **T43 e T44 — o painel do motorista com dados dentro.** Meia hora cada um, e são defeitos novos que a semente acabou de expor: o ecrã diz «nenhuma viagem» quando há uma ativa, e escreve «Sem rota» numa viagem que tem rota. Enquanto isto viver assim, o ecrã de motorista não se mostra a ninguém.
2. **T05 — `include_router` dos favoritos.** Uma linha. Desbloqueia T26 e faz a secção de favoritos do `HomePage` deixar de dar 404.
3. **T23 — página de rotas.** Já tem com que: 6 rotas listadas e `routes/{id}` com paragens. É o ecrã que falta ao cliente para reconhecer Luanda na app.
4. **T02 — `SECRET_KEY` do ambiente.** 0,25 d, e é a única coisa desta lista que um cliente técnico pergunta.
5. **Nomes de paragem do levantamento de campo.** Não é código: é pedir ao operador a lista real e trocar o dicionário no topo de `scripts/seed_luanda.py`. Quanto mais tarde, mais gente tem a versão aproximada na memória.

Ficam declaradas, não esquecidas: **T06 e T22** (o mapa com posições simuladas — a promessa), T04, T09, T10, T11, T12, T17, T18. O mapa era a promessa; é honesto entrar na sala com as contas, o painel e as rotas, e sair com um prazo para o movimento — entrar com um mapa a meio partido é pior.

**Antes de sair do computador:** gravar a demo em vídeo. Se a sala falhar, o gravado salva a reunião.

## 6. Como este documento cresce

**Uma tarefa, uma linha.** Uma tarefa nova não se acrescenta ao texto de outra: abre-se a linha seguinte, e a anterior fica como foi entregue — é assim que se consegue dizer, daqui a seis meses, o que foi pedido e quando.

Quando uma linha entra em PR, ganha o número do PR na coluna de estado; quando o PR funde, a linha passa para §1 com a prova. **Não se apagam linhas fechadas** até ao fim da fase: o registo do que estava partido é o que impede que se volte a partir.
