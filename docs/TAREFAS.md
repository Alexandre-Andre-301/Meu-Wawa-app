# 3 — Mapa do trabalho: feito, falta, tarefas

Medido a 18 de Dezembro de 2026 nos dois repositórios, com a API a correr (`ESTADO.md` §8). A coluna **prova** de §1 não é opinião: é a resposta de HTTP ou o número do compilador. Convenções de etiquetas e títulos em [GIT.md](GIT.md).

---

## 1. O que já está feito e se aguenta

| Peça | Estado | Prova |
|---|---|---|
| **Registo e login** | Os três caminhos respondem: `POST /auth/passenger/register`, `POST /auth/driver/register`, `POST /auth/login` (com `identifier`), `GET /auth/me` | 200 ao vivo, token emitido e aceite em `/api/auth/me` |
| **Hashing de palavra-passe** | bcrypt com `checkpw` protegido | `core/security.py:14-22`, login a validar |
| **Painel de administração (API)** | `GET /admin/users` e `GET /admin/stats` protegidos por role | 200 ao vivo com Bearer — é o único `require_roles` que funciona |
| **Modelo de dados** | 9 tabelas com relações: `users`, `drivers`, `vehicles`, `routes`, `route_stops`, `trips`, `locations`, `favorite_routes`, `saved_places` | `app/models/`, e a base local `meu_wawa.db` |
| **Contrato de posições** | `Location(trip_id, latitude, longitude, timestamp)` existe e é escrito no arranque da viagem | `models/trip.py:45-53`, `api/trips.py:75-80` |
| **Chassi da interface** | React Query + Zustand com `persist` + axios com interceptor de 401 + proxy do Vite para `:8000` | `main.tsx`, `lib/api.ts:4-23`, `vite.config.ts:17` |
| **Navegação protegida por role** | Guards a desviar admin para `/admin`, motorista para `/driver`, e a mandar não autenticados para `/login` | `AppShell.tsx:21-49` |
| **Kit de interface** | shadcn/ui: `button`, `card`, `input`, `badge`, `label`, `separator` + Tailwind v4 | `src/components/ui/` |
| **Git** | Remotos nos dois repositórios, `main` como tronco, trabalho de hoje commitado | `2cb0944`, `d5b24be` |

**O que esta tabela não diz:** que alguma coisa disto chega ao utilizador. Nada compila no frontend, e a caminho do mapa não há dados. Está feito o esqueleto, não o produto.

## 2. O que falta, por área

- **API:** 18 dos 24 endpoints não respondem (imports em falta, router de favoritos nunca ligado, token como query param); sem validação de pedido, sem posse de viagem, sem `SECRET_KEY` do ambiente, sem migrações, sem seed, sem testes, sem lint instalado.
- **Interface:** 53 erros de compilação; `/mapa` e `/rotas` são placeholders de 9 linhas; duas implementações de favoritos a divergir; toasts invisíveis; URL da API não configurável.
- **O produto (o que o cliente comprou):** não há GPS a entrar nem a sair. Ver `VISAO.md` §1 e `ESTADO.md` §4.

## 3. Tarefas

`tempo` é trabalho focado, não calendário. **`D` = bloqueia a demo.**

### API (`Meu-Wawa-app-backend`)

| ID | Título | Espécie | Gestão | Tempo | Depende | D |
|---|---|---|---|---|---|---|
| T01 | `fix(api): import User and JWTError in the role dependency` | defeito | auth | 0,25 d | — | **D** |
| T02 | `fix(api): load secret key from env and refuse the default at boot` | defeito | auth | 0,25 d | — | |
| T03 | `fix(api): read the bearer token from the Authorization header` | defeito | auth | 0,25 d | T01 | **D** |
| T04 | `refactor(api): collapse the two require_roles implementations into one` | manutenção | auth | 0,5 d | T03 | |
| T05 | `fix(favorites): register the favorites router` | defeito | favoritos | 0,1 d | — | |
| T06 | `feat(viagens): serve interpolated positions along the route stops` | funcionalidade | viagens e gps | 0,5 d | T13 | **D** |
| T07 | `feat(viagens): accept GPS updates for an active trip` | funcionalidade | viagens e gps | 0,5 d | T01 | |
| T08 | `feat(viagens): broadcast trip positions over a websocket` | funcionalidade | viagens e gps | 1 d | T07 | |
| T09 | `fix(viagens): check trip ownership before finish, history and active` | defeito | viagens e gps | 0,5 d | T01 | |
| T10 | `feat(api): declare request schemas for vehicles, routes and trips` | manutenção | veículos | 0,5 d | T04 | |
| T11 | `feat(admin): approve or reject a pending driver` | funcionalidade | admin | 0,5 d | — | |
| T12 | `perf(api): paginate the vehicle, route and user lists` | desempenho | infra-estrutura | 0,5 d | — | |
| T13 | `feat(seed): add Luanda routes, stops, vehicles and fake drivers` | funcionalidade | dados-semente | 0,5 d | — | **D** |
| T14 | `build(api): add ruff and pytest to the environment` | manutenção | infra-estrutura | 0,25 d | — | |
| T15 | `test(api): cover the six reference endpoints with a client suite` | manutenção | infra-estrutura | 1 d | T14 | |
| T16 | `build(api): introduce Alembic and stop creating the schema at boot` | manutenção | infra-estrutura | 0,5 d | — | |
| T17 | `fix(api): take allowed origins from configuration` | defeito | infra-estrutura | 0,25 d | — | |
| T18 | `build(api): pin the remaining requirements` | manutenção | infra-estrutura | 0,1 d | — | |

### Interface (`Meu-Wawa-app`)

| ID | Título | Espécie | Gestão | Tempo | Depende | D |
|---|---|---|---|---|---|---|
| T20 | `fix(ui): clear the 53 TypeScript errors blocking the build` | defeito | interface | 0,5 d | — | **D** |
| T21 | `fix(ui): stop doubling the api prefix in trip and admin calls` | defeito | interface | 0,1 d | T20 | **D** |
| T22 | `feat(mapa): render the vehicle map with polled positions` | funcionalidade | mapa | 1 d | T20, T06 | **D** |
| T23 | `feat(rotas): list real routes with stops on the routes page` | funcionalidade | rotas | 0,5 d | T20 | **D** |
| T24 | `fix(ui): mount the toaster so feedback is visible` | defeito | interface | 0,1 d | T20 | **D** |
| T25 | `fix(ui): remove the nav links that have no route` | defeito | interface | 0,1 d | — | **D** |
| T26 | `refactor(favoritos): keep a single favorites client` | manutenção | favoritos | 0,25 d | T05 | |
| T27 | `fix(ui): read the api url from the environment` | defeito | infra-estrutura | 0,1 d | — | |
| T28 | `feat(ui): add error boundary and loading and empty states` | funcionalidade | interface | 0,5 d | T20 | |
| T29 | `build(ui): add vitest and a test script` | manutenção | infra-estrutura | 0,5 d | T20 | |
| T30 | `chore(ui): remove the dead App and AdminPage modules` | manutenção | interface | 0,1 d | — | |
| T31 | `build(ui): enable strict TypeScript` | manutenção | interface | 1 d | T20 | dívida |

### Atravessa os dois

| ID | Título | Espécie | Gestão | Tempo | Depende | D |
|---|---|---|---|---|---|---|
| T40 | `docs: replace both template readmes with the real stack` | documentação | docs | 0,25 d | T20 | |
| T41 | `docs: write the data model and the decisions record` | documentação | docs | 0,5 d | — | |
| T42 | `build: add a dockerfile and a deployment target for the demo` | manutenção | infra-estrutura | 1 d | T17, T27 | |

## 4. Pendências que não são código

Não entram no quadro porque não se fecham em commits — GIT.md §3.

1. **Origem da posição do wawa** — telemóvel do motorista ou dispositivo no veículo. Decide T07 e T08, e tem custo de hardware. Dono: cliente. Data: antes da próxima fase.
2. **Quem publica rotas e paragens** — o levantamento de campo não existe. Sem ele, o mapa depende de mim para ter conteúdo, e isso não é sustentável depois da demo.
3. **Aprovação de motoristas** — T11 constrói o mecanismo; a regra (quem aprova, com que documentos) é do operador.
4. **Tarifas e frequências** — não há campo nenhum em `routes`. Se o cliente esperava «a que hora passa», é pedido novo, e é orçamento novo.
5. **Bilhética/pagamento** — fora deste produto (`VISAO.md` §1).

## 5. Sequência para esta semana

O subconjunto marcado `D` soma **3,8 dias** (T01, T03, T06, T13, T20, T21, T22, T23, T24, T25). Acrescentando T02, T05 e T23 à sequência de baixo, o plano chega aos **4,15** — e uma semana de 5 dias sem folga é uma semana em que a demo se quebra na sala.

Por ordem de valor, não por ID:

1. **T01 e T20 primeiro, e nothing else** — sem API a responder e sem bundle não há nada para mostrar, e todo o resto depende disto. (0,75 d)
2. **T21, T25, T24** — ligações partidas e feedback invisível são o que o cliente repara primeiro. (0,3 d)
3. **T13** — seed de Luanda. Metade do impacto visual por uma fracção do custo. (0,5 d)
4. **T06 + T22** — o mapa com posições simuladas. É a demo. (1,5 d)
5. **T23** — a página de rotas a sério. (0,5 d)
6. **T02, T03, T05** — o mínimo de decoro técnico se houver um informático na sala. (0,6 d)

**Cortar sem dó se o tempo apertar:** T23, depois T05, depois T22 reduzido a marcadores estáticos num mapa carregado. Nunca cortar T01, T20, T21, T25 nem T13 — são o esqueleto da demo.

**Ficam fora desta semana, e isso diz-se ao cliente:** T08, T15, T16, T29, T42, T31.

## 6. Como este documento cresce

**Uma tarefa, uma linha.** Uma tarefa nova não se acrescenta ao texto de outra: abre-se a linha seguinte, e a anterior fica como foi entregue — é assim que se consegue dizer, daqui a seis meses, o que foi pedido e quando.

Quando uma linha entra em PR, ganha o número do PR na coluna de estado; quando o PR funde, a linha passa para §1 com a prova. **Não se apagam linhas fechadas** até ao fim da fase: o registo do que estava partido é o que impede que se volte a partir.
