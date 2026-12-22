# 2 — Estado real, medido

**Estado: o frontend compila, a autenticação responde, a base de demonstração tem conteúdo e o mapa move-se por simulação; o que falta é vê-lo num browser e o GPS real.** Medido a 22 de Dezembro de 2026, neste computador, com os comandos do §8 — não é impressão nem memória de revisão anterior. Cada número é reprodutível; se correres o §8 e sair diferente, o documento é que está velho.

Reexecutado a 19/12 depois dos `fix` de 18/12 (frontend `8234af3`, backend `7e58fa3` + semente `415e1be`) e de novo a 22/12 com T06+T22 no ramo `tarefa/06-22-mapa-simulado`. As linhas que estavam vermelhas no §2 e no §3 têm agora a prova da medição nova, e o que ficou por trás delas está escrito como ficou.

Este documento existe para uma coisa: que a conversa com o cliente parta do que está construído e não do que está desenhado.

---

## 1. Veredicto em três linhas

1. `npm run build` **passa** — 0 erros de TypeScript, `dist/` com 643 kB de JS e 49 kB de CSS (era 482 kB / 33 kB; os ~160 kB e ~16 kB são o Leaflet e os seus tiles CSS). Havia 53 erros em 9 ficheiros; a demo voltou a existir a 18/12 (`7308bae`). Não há suite de testes em nenhum dos repositórios: `npm run lint` devolve 6 erros, todos anteriores a este ramo e nenhum em ficheiro meu (verificado ficheiro a ficheiro); `test_login*.py` no backend são scripts com 0 asserções. Os portões reais são o compilador, o bundle e as probes de HTTP.
2. A API responde com um `Authorization: Bearer`: `GET /api/vehicles` → 200 com 15 veículos, `GET /api/routes` → 200 com 6 rotas, `GET /api/trips/history` → 200 com 2 viagens **sem pedir `driver_id`**, `POST /api/auth/passenger/register` com só telefone → 200 `role: "passenger"`, `POST /api/favorites/1` → 201, token inválido → **401** (era 500). Medido ao vivo contra uma cópia descartável da base. Os favoritos deixaram de ser 404 (`689f105`). **Medido a 22/12 com o serviço a correr na base real: os catálogos exigem token — `vehicles`, `routes`, `favorites` e `trips/positions` devolvem 401 sem ele.** Um visitante deslogado não vê rotas nenhuma, e a frase que o `RoutesPage` lhe mostra («Sem conta procuras à vontade») é falsa contra esta API; ou se abrem os `GET` de leitura, ou se corrige o texto.
3. A promessa central do produto — ver o wawa a mover-se — **existe desde 22/12, como simulação declarada** (§4): `GET /api/trips/positions` e `/mapa` em Leaflet com polling de 5 s. O que não existe é a prova visual: nenhum browser foi aberto a esta versão do mapa, e nenhuma posição real entra enquanto a viagem decorre.


## 2. Backend, provado ao vivo

23 endpoints declarados (`grep -c '^@router\.\(get\|post\|put\|patch\|delete\)' app/api/*.py`), dos quais **20 montados**: o `/openapi.json` do servidor a correr declara 21 operações — 20 de API e mais `/health`. Os três que faltam são, exactamente, os três de favoritos. O estado abaixo não é lido do código: é a resposta de HTTP obtida contra `uvicorn` a correr, depois dos fixes de 18/12 e **com a semente de 19/12 dentro da base** — por isso os totais deixaram de ser `[]`.

| Router | Declarados | Estado provado |
|---|---|---|
| `/api/auth` | 4 | **Funciona.** `POST /login` → 200 com token; `GET /me` → 200. |
| `/api/admin` | 2 | **Funciona, com uma excepção mentirosa.** `GET /users` e `GET /stats` → 200 com Bearer, e o `total` do `/users` é `{users:[…], total:n}` — não um array. Mas `stats.pending_drivers` conta `User.status == "pending"` (`admin.py:50`), e `UserStatus` só tem `active`/`inactive`/`suspended`: **o número é 0 para sempre**. A aprovação pendente vive em `Driver.status` (`models/user.py:40-44`), que a query nem usa. T11. |
| `/api/vehicles` | 5 | **Responde com dados.** `GET /api/vehicles` → 200 com os **15 veículos** da semente; sem token → 401. Estava 422 sem param, 500 com ele. |
| `/api/routes` | 4 | **Responde com dados.** `GET /api/routes` → 200 com as **6 rotas**; `GET /api/routes/1` → 200 com `{route, stops}` e as 5 paragens. |
| `/api/trips` | 5 | **Meio.** `GET /trips/history` → 200 com 2 viagens e `GET /trips/active` → 200 `{active: true}` **sem nenhum `driver_id` na query** — a tradução do token para a ficha de motorista já lá está (`45d7844`). `start` e `eta/{trip_id}` ainda não foram provados por HTTP depois disto. Continuam a pedir ids pela *query string* (T10), e `finish` não valida posse (T09): ver «Dois espaços de ids» abaixo. |
| `/api/favorites` | 3 | **Montados a 19/12** (`689f105`): `GET /api/favorites` → 200 `{favorites, total}`, `POST`/`DELETE /api/favorites/{route_id}` → 201/200. Antes: 404 — `main.py` importava e nunca incluía. |

Dois espaços de ids, medidos a 19/12 com a conta de demonstração `923100001` e **fechados no ramo `tarefa/43-44-viagem-do-motorista`** (backend `45d7844`, frontend `fc4995e`):

- ~~**O `driver_id` que a API pede não é o id do utilizador autenticado.**~~ O token deste motorista tem `sub: "4"` (`users.id` 4), mas as viagens estão indexadas por `drivers.id` — a ficha desse utilizador é o motorista **2**. **Corrigido (T43):** `resolve_driver` deriva a ficha do token e o `DriverPage` deixou de mandar id nenhum. Prova re-executada a 19/12 contra `:8899`: `GET /api/trips/active` sem parâmetros → `{active: true, trip: {… "driver_id": 2 …}}`; um motorista a pedir `?driver_id=1` continua a receber a sua viagem.
- ~~**As viagens vêm sem relações.**~~ `history` e `active` devolviam o `Trip` pelado (`route_id`, `vehicle_id`). **Corrigido (T44):** `serialize_trip` embute `route` (`id`, `name`, `origin`, `destination`) e `vehicle` (`id`, `plate`, `model`, `capacity`). Prova: as 2 viagens do histórico trazem a chave `route` — antes o JSON não tinha nenhuma.

Falta-lhes a posse (T09) e continuam a aceitar ids pela *query string* (T10).

O que estava por trás dos 500, e o que se fez:

- ~~`core/security.py` não importava `User` nem `JWTError`.~~ **Corrigido** em `9386cc8`. Prova: token inválido → **401** (antes 500); sem token → 401.
- ~~`core/security.py:40` declarava `credentials` sem anotação, e o FastAPI resolvia-o como *query param* obrigatório — o token na URL.~~ **Corrigido** em `a1bb79b`: passou a `Depends(bearer_scheme)`. Nota de execução: a primeira tentativa anotou `HTTPAuthorizationCredentials` e rebentou com `AttributeError` — com `auto_error=True` o esquema injecta a *string* do token, não o objecto.
- ~~`api/trips.py` usava `datetime`/`timezone` e `RouteStop` sem os importar.~~ **Corrigido** em `7e58fa3`; removeu-se também o import duplicado de `require_roles`, que lá estava nas linhas 6 e 8.
- ~~`app/main.py` importa `favorites` duas vezes (`main.py:4` e `main.py:42`) e **nunca lhe chama `include_router`** — daí o 404.~~ **Corrigido** em `689f105`: uma `include_router`, um import. Ficou lá mais uma coisa que parecia uma linha e não era: `favorites.py` usava `User`, `Route` e `FavoriteRoute` sem os importar, e só não rebentava porque o Python 3.14 atrasa a resolução das anotações.

Nota de leitura, medida ficheiro a ficheiro: **há duas implementações de autenticação no mesmo produto.** `routes.py:5`, `trips.py:8` e `vehicles.py:6` usam o `require_roles` de `core/security.py`; `admin.py:5` usa o de `api/deps.py:41`, e `auth.py:5` e `favorites.py:5` usam o `get_current_user` de `deps.py:13`. Hoje as duas funcionam — mas `deps.py:33` recusa contas suspensas e a de `security.py` não, pelo que um utilizador suspenso passa nos três routers do primeiro grupo. É isso que T04 tem de resolver, e não é cosmético. Nota menor e reveladora: `vehicles.py` importa `require_roles` duas vezes (`:6` e `:8`, a segunda como `auth_require_roles`) — os dois módulos de auth estão no mesmo ficheiro.

Prova de que o token saiu da URL, medida no `/openapi.json` de 18/12: já não existe nenhum parâmetro `credentials`; os parâmetros de query que restam são filtros legítimos (`brand`, `plate`, `origin`, `destination`…) **e ids de corpo mal colocado** — `POST /api/trips/start` recebe `vehicle_id` e `route_id` pela query string, que é precisamente a queixa de T10 (o `driver_id` de `start` saiu com T43, derivado do token). Token inválido → **401** (era 500).


## 3. Frontend, medido pelo compilador

`npx tsc --noEmit -p tsconfig.app.json` → **0 erros**. Estavam 53 distribuídos por 9 ficheiros; `npm run build` produz `dist/` (482 kB de JS, 33 kB de CSS). Fechado em `7308bae` na branche `tarefa/20-build-green`, com −395/+246 linhas — limpar foi sobretudo tirar código que não fazia nada.

Do que parte os 53, e como:

| Ficheiro | Erros | Causa |
|---|---|---|
| `pages/DriverPage.tsx` | 13 | `off` usado sem ser desstruturado; `history.length` sem verificação; o estado `driverLocation` subscrevia-se e nunca se renderizava. |
| `pages/RegisterPage.tsx` | 9 | `me` lido no `catch` onde não existia; `name="..."` repetido em 6 inputs a colidir com o `{...register("...")}`. |
| `pages/AdminDashboard.tsx` | 6 | `navigate()` durante o render; imports nunca usados; mutações cujos endpoints não existem. |
| `hooks/use-socket.ts` | 6 | Além dos erros, estava funcionalmente partido: despachava `CustomEvent` com `detail` enquanto os listeners liam `e.data`, e o `off` nunca removia nada. Reescrito com um `Map` de listeners e `on()` a devolver unsubscribe. |
| `components/admin/UserManagementSidebar.tsx` | 6 | `api` sem import; `useMutation` **depois** de um `return` condicional — viola as Rules of Hooks e por isso o componente nem compilava como JSX. |
| `pages/AppShell.tsx` / `HomePage.tsx` / `LoginPage.tsx` / `MapaPage.tsx` | 13 | imports nunca usados (`cn`, `Link`, `useLocation`, `UserCircle2`, `useToast`, `useState`). |

Para lá da compilação — o que se aproveitou a tocar nisto e o que continua:

- **Reparado neste commit:** o `AdminDashboard` tratava a resposta de `admin/users` — que é `{ users: [...] }` — como se fosse o array. A tabela dizia sempre «nenhum usuário», com utilizadores a existir. Agora faz *unwrap*. Eram dois os sítios onde se criava um utilizador a partir do painel, e ambos apontavam para `/api/admin/create-passenger` e `/api/admin/create-driver`, **que não existem no backend**: passaram a usar os endpoints reais de registo (`auth/passenger/register`, `auth/driver/register`) e a invalidar as queries de `admin:users` e `admin:stats`.
- ~~**Prefixo duplo.**~~ `lib/api.ts:4` já traz `baseURL: "/api"`; `DriverPage.tsx` escrevia `/api/trips/...` e os dois somados davam `/api/api/trips/...` → 404. **Corrigido** em `7e2a2dd`: os quatro pedidos da página de motorista passaram a `trips/active`, `trips/history`, `trips/start`, `trips/{id}/finish`. Confirmação ao vivo da causa: o log do `uvicorn` de 18/12 tinha centenas de 404 a `…/history`. O ecrã mostrava «nenhuma viagem» por outro motivo — os dois espaços de ids de §2, corrigidos em `45d7844`/`fc4995e`.
- ~~**O formulário do motorista não estava ligado.**~~ `fc4995e`: os dois `select` têm agora `register(..., {valueAsNumber: true})` — antes era `name="vehicle_id"` sem registo, `handleSubmit` entregava `{}` e o `POST` morria no 422. As opções vêm de `/api/routes` e `/api/vehicles`, e `start`/`finish` invalidam `["trips"]` e dão *toast*.
- **Sem `strict`.** `tsconfig.app.json` não declara `"strict": true`, logo não há `strictNullChecks`. Os 53 erros apareceram *apesar* da configuração frouxa. Ligar `strict` antes de limpar o resto multiplicaria o trabalho — deixar para depois da entrega, e dizer isto ao cliente como dívida, não como detalhe (T31).
- ~~**Duas implementações de favoritos** a divergir: `store/auth.ts:44-82` faz `POST /favorites` com corpo `{routeId}`, `services/favorites.ts:18` faz `POST /favorites/{id}` sem corpo.~~ **Resolvido** em `b693718`: a versão errada da store saiu (não era chamada por ninguém e apontava para um endpoint que não existe), e `RoutesPage` passou a usar `services/favorites.ts`. Falta o `check` — o endpoint não existe no router, por isso a função que o chamava foi apagada em vez de reparada (T26 encolheu para isto).
- ~~**`<Toaster>` nunca é renderizado.**~~ **Corrigido** em `8234af3`, e a causa não era a falta do componente: `useToast` guardava a fila em `useState` dentro de cada componente, pelo que cada `toast()` escrevia numa fila que ninguém lia. Passou a um módulo com `useSyncExternalStore` (`hooks/use-toast.ts`) e há um `components/ui/toaster.tsx` montado uma única vez no `AppShell`. Sem dependências novas.
- ~~**Duas ligações do cabeçalho sem rota.**~~ **Corrigido** em `8234af3`: `AppShell.tsx` apontava para `/admin/user/create-passenger` e `/admin/user/create-driver`, que não têm `<Route>` nenhuma nem endpoint correspondente no backend — o catch-all devolvia o utilizador a `/`, que parece uma app partida. As ligações saíram (criar contas já se faz no `UserManagementSidebar`) e abriu-se a que faltava: `/admin/user/:userId` → `AdminUserDetail.tsx`, com os dados da própria query `admin:users`. Aproveitou-se para medir o painel inteiro, e a tabela mentia de três maneiras: tratava `{users:[…]}` como array (dizia «nenhum usuário» com contas a existir), lia um `driver` aninhado que a API nunca devolve, e o `map(user => …)` tapava o utilizador autenticado — **«Ver Detalhes» apontava sempre para o próprio admin**. Os três em `8234af3`.
- **`LoginPage`/`RegisterPage` inventam o utilizador.** Depois do login gravam `id: 1, email: "", phone: ""` e vão buscar o resto a `fetch("/api/auth/me")` fora do interceptor, com `catch` que engole tudo. Funciona porque o papel vem da resposta; o resto fica a zero até o `/me` responder.
- **Lint:** `npm run lint` dá **8 erros**, todos anteriores a 18/12 e nenhum travador — o `npm run build` não corre ESLint. Estão decompostos em GIT.md §1: 2 do shadcn, 3 `any` em `catch`, 2 schemas zod mortos, 1 `catch (e)` em `App.tsx`. Os de `App.tsx` morrem com T30, o resto é T29.
- **Token em `localStorage`** (`lib/api.ts:11`, `store/auth.ts` com `persist`) — acessível a XSS. Nota para a secção de segurança, não para esta fase.


## 4. A promessa central: movimento simulado, GPS real por fazer

Reescrito a 22/12, depois de T06 e T22 fecharem no ramo `tarefa/06-22-mapa-simulado`. O mapa existe e mexe-se por interpolação; o GPS real continua sem entrar no produto. Prova em três pontos:

1. **Escrita:** `api/trips.py` ainda é o único sítio que cria `Location` em runtime, e fá-lo **uma vez** no arranque da viagem. Desde 22/12 essa linha nasce na primeira paragem da rota, não em `(0.0, 0.0)` — provado numa cópia da base: viagem 7 de R6 com `start_latitude=-8.9503, start_longitude=13.2761` (Camama), quando antes caía no Golfo da Guiné. Durante a viagem não entra posição nenhuma.
2. **Contrato:** `GET /api/trips/positions` (24 operações em 21 caminhos `/api`, contado no `openapi.json` a 22/12) responde `{simulated: true, speed_up: 20, method, total, positions[]}`, e cada posição traz `latitude`, `longitude`, `progress`, `next_stop`, `path` e `length_km` para a viagem ativa. Interpola ao longo das paragens ordenadas por `order`, a 30 km/h, em ida e volta, com o tempo multiplicado por 20 porque a 30 km/h reais o marcador anda 42 m entre actualizações. Continua a não haver `POST` de posição: a simulação *deriva* do `started_at`, não recebe nada do veículo.
3. **Interface:** `MapaPage.tsx` passou de placeholder a Leaflet + tiles OpenStreetMap, polyline por viagem, pino HTML (`.wawa-pin`, sem assets), popup com matrícula, modelo e paragem seguinte, `fitBounds` no primeiro dados e polling de 5 s com `transition: transform 1.4s linear`. `leaflet` e `react-leaflet` já estavam declarados no `package.json` desde `63c4f21` — só não estavam em `node_modules`. O `hooks/use-socket.ts` continua a apontar para um WebSocket que não existe (T08).

**O que ainda não foi provado:** nada disto foi *visto*. Os gates são `tsc -b` com 0 erros, `npm run build` a 642,90 kB e os 6 erros de lint antigos, mais o HTTP medido três vezes a 5 s (`progress` 0,41 → 0,45 → 0,50). Tiles a carregar, o pino a mover-se num browser e o popup ficam por verificar — é a primeira pendência da lista em §7.

**Custo honesto de cada caminho, a partir de agora:**

| Caminho | Dias | O que se ganha |
|---|---|---|
| Ver o mapa renderizado e gravar a demo em vídeo | 0,25 | A promessa deixada acima passa de compilada a mostrada. |
| Ingest GPS real (`POST /trips/{id}/location` validado) + WebSocket (T07, T08) | 3-4 | O produto verdadeiro, e o `simulated: true` sai do payload. |

A escolha tomada continua a ser simular e declarar a simulação no próprio contrato. Ver §7.

### O que a semente deu, e o que não dá

`backend/scripts/seed_luanda.py` (`415e1be`, T13, **fundido** — PR #3 no frontend `a1e989e`, PR #2 no backend `9beb68a`) carrega **6 rotas, 29 paragens, 15 veículos, 4 motoristas e 4 viagens** — uma ativa — e é re-executável. Os nomes das paragens vêm da memória de quem escreveu o script, não de levantamento de campo; quando o cliente trouxer o levantamento, corrige-se o dicionário no topo do ficheiro e corre-se outra vez.

Da semente vem a geometria que o mapa desenha: as 29 paragens com coordenadas são a policotónica onde T06 interpola. **Uma viagem ativa é pouco para uma sala** — o mapa mostra um marcador. Ter 2 ou 3 viagens ativas é decisão de dados (refazer a viagem 1 como ativa, ou iniciar mais no ecrã do motorista), não de código.

## 5. Segurança, o que pesa e o que fica

Pesa para a apresentação (e é barato):

- `core/config.py:9` — `SECRET_KEY: str = "CHANGE_ME_IN_PRODUCTION"`, e `get_settings` está decorado com `@lru_cache` (`config.py:17`), portanto a chave congela. **Não existe `.env`.** Com a chave pública no código, qualquer pessoa forja um token de admin.
- `api/create_admin.py:14` — password `admin123` escrita no script.

A semente de demonstração (`415e1be`) foi escrita a pensar nisto e não acrescenta nada à lista: **sem `SEED_PASSWORD` no ambiente não cria contas**, diz que ficaram por criar, e nunca imprime uma palavra-passe. Corre-se com uma palavra-passe tua e o `seed_accounts` re-escreve o `password_hash` dos telefones que cria — é o desenho, para que as contas de demo nunca pertencem a quem escreveu o script.

Fechado a 18/12, e sai da lista de dívida:

- ~~Token como query param.~~ `a1bb79b` passou o `require_roles` para `Depends(bearer_scheme)`; a autenticação lê-se agora do cabeçalho `Authorization`.

Fica para o sprint seguinte, declarado como dívida:

- **Sem verificação de posse:** `trips.py:89-95` termina o `trip_id` que lhe derem, seja de quem for — o `require_roles("driver")` prova que és motorista, não que a viagem é tua (T09). O `driver_id` arbitrário da query **deixou de chegar**: `active` e `history` ignoram-no para motorista e só um admin o usa (`resolve_driver` em `45d7844`), pelo que um motorista já não lê o histórico de outro.
- `main.py:31` com CORS fechado a `localhost:5173` e `allow_credentials` — vai partir no primeiro URL de demonstração fora desta máquina.
- Sem refresh nem revogação de tokens; sem rate limiting em `/api/auth/login`.
- **Duas implementações de autenticação** (§2): `deps.py:33` recusa contas suspensas, `security.py` não — um utilizador suspenso continua a passar em `routes.py`, `trips.py` e `vehicles.py` (T04).

## 6. Git e higiene

- **Os dois PR de 18/12 estão fundidos.** `main` == `origin/main` nos dois repositórios — frontend `45e0276` (PR #2, T20), backend `7bda381` (PR #1, T01+T03). Verificado que contêm mesmo o trabalho: `git merge-base --is-ancestor` responde *sim* a `21eda51` no frontend e a `7e58fa3` no backend, e o conteúdo corrigido está no `main` fundido (`bearer_scheme` em `security.py:15`, `Depends(bearer_scheme)` em `:44`). O `compileall` do backend fundido dá 0.
- **O trabalho de 19/12 vive em `tarefa/13-seed-luanda`, nos dois repositórios, com o mesmo nome** — é a convenção de GIT.md §2 para o que atravessa a fronteira. Frontend: `7e2a2dd` (T21) + `8234af3` (T24, T25, painel de admin). Backend: `415e1be` (T13). Nada disto estava empurrado à hora desta medição.
- Ramos ainda vivos depois das fusões: `main`, `fase-1`, `fase-2/3/4`, `tarefa/20-build-green`, `tarefa/01-auth-imports` (+ `origin/login-page` só no frontend). Os dois ramos de tarefa fundidos não se apagam sem medir primeiro — GIT.md §4.
- Commits anteriores: `"Add files via upload"`, `"1 — Fundação 2 — Autenticação 3 — Veículos + Rotas 4 — Viagens + GPS"`. Não contam o que mudou.
- Os dois README são templates. `backend/README.md` descreve Node/Express e `localhost:3000` num projeto FastAPI; o do frontend é o boilerplate do Vite, ainda com secções de configuração de ESLint que não correspondem a este `eslint.config.js`.
- `requirements.txt:6-9` sem versões fixadas; `python-multipart` listado e não usado.
- Falta em ambos: testes, CI, Dockerfile, `.env.example`, migrações (Alembic), registo de erros estruturado.
- Remotos configurados e a existir: `github.com/Alexandre-Andre-301/Meu-Wawa-app` e `…/Meu-Wawa-app-backend`. **Não há CI em nenhum dos dois**, e o `gh` não está instalado nesta máquina — as tarefas vivem em `docs/TAREFAS.md` até passarem a issues.

## 7. Estado do plano, reescrito a 19/12

A apresentação estava marcada para **sexta 18/12** com o âmbito **passageiro + admin**. O ecrã de motorista estava fora dessa lista e deixou de ter de estar: o prefixo duplo caiu em `7e2a2dd`, os dois espaços de id e o serializador caíram em `45d7844`/`fc4995e`, e a interface passou a ser mobile com a identidade do produto (`2b728b1`). O que separa isto de «pronto a mostrar» não é código, é exercício: nenhum clique foi testado num browser com viewport real nesta máquina. A lista completa, com dependências e etiquetas, está em [TAREFAS.md](TAREFAS.md).

| # | Tarefa | Estado a 19/12 | Sem isto |
|---|---|---|---|
| 1 | Limpar os erros de TypeScript (T20) | **Feita e fundida** — `7308bae`, 0 erros, bundle a sair | Não havia build, logo não havia demo. |
| 2 | Imports da autenticação (T01, T03) | **Feita e fundida** — `9386cc8`, `a1bb79b`, `7e58fa3` | A API dava 500 e o token ia na URL. |
| 3 | **Semente de Luanda (T13)** | **Feita** — `415e1be`, 6 rotas / 29 paragens / 15 veículos / 4 motoristas / 4 viagens, provada por HTTP | Um painel com zeros não se apresenta. |
| 4 | Desarmar a navegação (T21, T24, T25) | **Feita** — `7e2a2dd`, `8234af3` | O cliente clicava «Criar Passageiro» e voltava à página inicial; os toasts não se viam. |
| 5 | `include_router` de favoritos (T05) | **Feita** — `689f105`, provada por HTTP na cópia da base | Era o que tornava a conta de passageiro inútil: não havia como guardar uma rota. |
| 6 | Mapa com posições simuladas (T06 + T22) | **Feita a 22/12** — ramo `tarefa/06-22-mapa-simulado`; contrato provado por HTTP três vezes, interface só por `build` | Era a promessa comprada pelo cliente; o que falta agora é vê-la, não construí-la. |
| 7 | `SECRET_KEY` do ambiente (T02) | Por fazer, 0,25 d | Um cliente técnico pergunta, e a resposta é má. |
| 8 | Espaços de id das viagens (T43) e serializador de viagem (T44) | **Feita** — backend `45d7844`, frontend `fc4995e`; provado ao vivo sem `driver_id` na query | O ecrã de motorista mostrava «nenhuma viagem» e «Sem rota» com dados na base. |
| 9 | Identidade visual + mobile, com T23 dentro (T45) | **Feita em `2b728b1`**, com as cores medidas por histograma dos PNGs e o *computed style* relido no browser | Não é a demo do cliente: sem isto a app parece um esboço genérico. |
| 10 | Exercitar os fluxos num browser real | **Por fazer** | Iniciar/terminar viagem, passos do registo e filtros de rotas não foram clicados; a identidade foi medida por estilo calculado, não por pixels de uma janela. |

**O ponto 8 deixou de ser recomendação — está feito.** O que vale mais agora é o ponto 10, aumentado: abrir o `dist` (ou o dev em `:5173`) num browser com janela de telemóvel e clicar os caminhos — **ver o `/mapa` a mover-se**, iniciar e terminar viagem, registo em dois passos, guardar rota. Meia hora, e é a diferença entre «compila e mede» e «funciona».

Fora de alcance por decisão e não por esquecimento: WebSocket, ingest GPS real, aprovação de motoristas, migrações, testes automatizados, `strict` no TypeScript, deploy público. O token em header Bearer, que era desta lista, foi feito a 18/12. O mapa, que era desta lista, foi feito a 22/12 como simulação declarada.

**Recomendação que vale mais do que qualquer um dos pontos acima:** ensaiar e gravar a demo em vídeo antes de entrar na sala. Se algo falhar ao vivo, um gravado bate um em directo partido, e não há cliente que repare se o plano é honesto.

## 8. Como voltar a medir

```powershell
# Frontend — contagem de erros por ficheiro. Hoje nao imprime nada: era 53, sao 0.
cd "C:\Users\alexa\OneDrive\Documents\Meu-Wawa-app"
npx tsc --noEmit -p tsconfig.app.json 2>&1 | Select-String "error TS" | ForEach-Object { ($_ -split '\(')[0] } | Group-Object | Sort-Object Count -Descending | Format-Table Count, Name
npm run build
```

```powershell
# Backend — quantos endpoints existem e quantos estao montados
cd "C:\Users\alexa\OneDrive\Documents\Meu-Wawa-app-backend\backend"
(Select-String -Path app\api\*.py -Pattern '^@router\.(get|post|put|patch|delete)').Count   # 24 declarados (22/12)

# Semente de demonstracao. Idempotente: a segunda execucao nao cria nada.
# Sem SEED_PASSWORD carrega rotas, paragens e veiculos e recusa-se a criar contas.
$env:SEED_PASSWORD = "<a tua>"
.venv\Scripts\python.exe scripts\seed_luanda.py          # 6 rotas / 29 paragens / 15 veiculos / 4 motoristas / 4 viagens
# .venv\Scripts\python.exe scripts\seed_luanda.py --reset   # apaga O QUE O PROPRIO SCRIPT criou (rotas da lista, placas LD-, telefones seedados) e recria

.venv\Scripts\python.exe -m uvicorn app.main:app --port 8899 --host 127.0.0.1
# noutro terminal (o login e com "identifier", nao "email"):
$tok = (Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8899/api/auth/login -ContentType "application/json" -Body '{"identifier":"admin@meuwawa.com","password":"admin123"}').access_token
$h = @{Authorization = "Bearer $tok"}
function Probe($p) { try { $r = Invoke-WebRequest "http://127.0.0.1:8899$p" -Headers $h -UseBasicParsing; "$($r.StatusCode)  $p" } catch { "$($_.Exception.Response.StatusCode.value__)  $p" } }
Probe /api/vehicles        # 200, 15 veiculos   (antes: 422 sem param, 500 com ?credentials=)
Probe /api/routes          # 200, 6 rotas
Probe /api/routes/1        # 200, {route, stops} com 5 paragens
Probe /api/admin/users     # 200, {users, total}
Probe /api/trips/active?driver_id=2   # 200 {active: true}  — com token de ADMIN, que ainda pode pedir o motorista que quiser
Probe /api/favorites       # 200 {favorites: [], total: 0}  — montado em 689f105 (antes 404)
Probe /api/trips/positions # 200 {simulated, speed_up, method, total, positions} — T06, 22/12
# A prova de que o mapa se mexe e a mesma three vezes, a 5 s de distancia: o progress muda.
1..3 | ForEach-Object { (Invoke-RestMethod http://127.0.0.1:8899/api/trips/positions -Headers $h).positions | Select-Object trip_id, progress, next_stop | Format-Table -HideTableHeaders; Start-Sleep 5 }
# Medido a 22/12: progress 0,41 -> 0,45 -> 0,50 e next_stop "Morro Bento" -> "Avenida 21 de Janeiro"
Probe /api/vehicles        # sem header: 401. Token lixo: 401 (antes era 500)
# Com o token do MOTORISTA seedado (923100001) ja nao ha driver_id na query — e a prova de T43/T44:
$dtok = (Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8899/api/auth/login -ContentType "application/json" -Body '{"identifier":"923100001","password":"<a tua SEED_PASSWORD>"}').access_token
Invoke-RestMethod -Uri http://127.0.0.1:8899/api/trips/active -Headers @{Authorization = "Bearer $dtok"}   # active: true, trip.driver_id = 2 (nao 4), trip.route.name e trip.vehicle.plate preenchidos
Invoke-RestMethod -Uri http://127.0.0.1:8899/api/trips/history -Headers @{Authorization = "Bearer $dtok"}  # 2 viagens, cada uma com route e vehicle
Invoke-RestMethod -Uri "http://127.0.0.1:8899/api/trips/active?driver_id=1" -Headers @{Authorization = "Bearer $dtok"}  # continua a dar a viagem do 2: motorista nao le o de outro
# Operacoes montadas, do esquema do proprio servidor:
(Invoke-RestMethod http://127.0.0.1:8899/openapi.json).paths.PSObject.Properties | ForEach-Object { $_.Value.PSObject.Properties.Name } | Measure-Object | % Count   # 24 operacoes em 21 caminhos (22/12)
# ja nao deve aparecer nenhum "credentials" com "in": "query" no openapi.json
```
