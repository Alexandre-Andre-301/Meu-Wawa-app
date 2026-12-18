# 2 — Estado real, medido

**Estado: o frontend compila e a autenticação da API responde; o que falta é conteúdo e o mapa.** Medido a 18 de Dezembro de 2026, neste computador, com os comandos do §8 — não é impressão nem memória de revisão anterior. Cada número é reprodutível; se correres o §8 e sair diferente, o documento é que está velho.

Reexecutado depois dos `fix` de hoje: frontend `7308bae` (T20), backend `9386cc8` + `a1bb79b` + `7e58fa3` (T01, T03). As linhas que estavam vermelhas no §2 e no §3 têm agora a prova da medição nova, e o que ficou por trás delas está escrito como ficou.

Este documento existe para uma coisa: que a conversa com o cliente parta do que está construído e não do que está desenhado.

---

## 1. Veredicto em três linhas

1. `npm run build` **passa** — 0 erros de TypeScript, 1965 módulos, `dist/` com 467 kB de JS. Havia 53 erros em 9 ficheiros; a demo voltou a existir a 18/12 (`7308bae`).
2. A API responde com um `Authorization: Bearer`: `GET /api/vehicles` → 200 `[]`, `GET /api/routes` → 200 `[]`, token inválido → **401** (era 500). Medido ao vivo. O `/api/favorites` continua **404** — falta o `include_router` (T05).
3. A promessa central do produto — ver o wawa a mover-se — **continua a não existir** em nenhuns dos dois repositórios. O build verde não moveu um centímetro nisto (§4), e sem seed (§6) as listas todas respondem vazias: a app compila e mostra ecrãs sem nada.


## 2. Backend, provado ao vivo

23 endpoints declarados (`grep -c '^@router\.\(get\|post\|put\|patch\|delete\)' app/api/*.py`), dos quais **20 montados**: o `/openapi.json` do servidor a correr declara 21 operações — 20 de API e mais `/health`. Os três que faltam são, exactamente, os três de favoritos. O estado abaixo não é lido do código: é a resposta de HTTP obtida contra `uvicorn` a correr, depois dos fixes de 18/12.

| Router | Declarados | Estado provado |
|---|---|---|
| `/api/auth` | 4 | **Funciona.** `POST /login` → 200 com token; `GET /me` → 200. |
| `/api/admin` | 2 | **Funciona.** `GET /users` e `GET /stats` → 200 com Bearer. |
| `/api/vehicles` | 5 | **Responde.** `GET /api/vehicles` → 200 `[]` com Bearer; sem token → 401. Estava 422 sem param, 500 com ele. Lista vazia: não há seed (T13). |
| `/api/routes` | 4 | **Responde.** `GET /api/routes` → 200 `[]`. Idem. |
| `/api/trips` | 5 | **Meio.** Os nomes em falta (`datetime`, `timezone`, `RouteStop`) foram importados em `7e58fa3` e o interpretador confirma que resolvem; `start` e `eta/{trip_id}` ainda não foram provados por HTTP porque não há viagem na base. `GET /trips/active` → **422** com token válido: pede `driver_id` como *query param* obrigatório, não deriva o motorista do token (T10). |
| `/api/favorites` | 3 | **404 — não montados.** `main.py` importa e nunca inclui. |

O que estava por trás dos 500, e o que se fez:

- ~~`core/security.py` não importava `User` nem `JWTError`.~~ **Corrigido** em `9386cc8`. Prova: token inválido → **401** (antes 500); sem token → 401.
- ~~`core/security.py:40` declarava `credentials` sem anotação, e o FastAPI resolvia-o como *query param* obrigatório — o token na URL.~~ **Corrigido** em `a1bb79b`: passou a `Depends(bearer_scheme)`. Nota de execução: a primeira tentativa anotou `HTTPAuthorizationCredentials` e rebentou com `AttributeError` — com `auto_error=True` o esquema injecta a *string* do token, não o objecto.
- ~~`api/trips.py` usava `datetime`/`timezone` e `RouteStop` sem os importar.~~ **Corrigido** em `7e58fa3`; removeu-se também o import duplicado de `require_roles`, que lá estava nas linhas 6 e 8.
- `app/main.py` importa `favorites` duas vezes (`main.py:4` e `main.py:42`) e **nunca lhe chama `include_router`** — daí o 404. Continua por fazer (T05, 0,1 d).

Nota de leitura, medida ficheiro a ficheiro: **há duas implementações de autenticação no mesmo produto.** `routes.py:5`, `trips.py:8` e `vehicles.py:6` usam o `require_roles` de `core/security.py`; `admin.py:5` usa o de `api/deps.py:41`, e `auth.py:5` e `favorites.py:5` usam o `get_current_user` de `deps.py:13`. Hoje as duas funcionam — mas `deps.py:33` recusa contas suspensas e a de `security.py` não, pelo que um utilizador suspenso passa nos três routers do primeiro grupo. É isso que T04 tem de resolver, e não é cosmético. Nota menor e reveladora: `vehicles.py` importa `require_roles` duas vezes (`:6` e `:8`, a segunda como `auth_require_roles`) — os dois módulos de auth estão no mesmo ficheiro.

Prova de que o token saiu da URL, medida no `/openapi.json` de hoje: já não existe nenhum parâmetro `credentials`; os parâmetros de query que restam são filtros legítimos (`brand`, `plate`, `origin`, `destination`…) **e ids de corpo mal colocado** — `POST /api/trips/start` recebe `driver_id`, `vehicle_id` e `route_id` pela query string, que é precisamente a queixa de T10. Token inválido → **401** (era 500).


## 3. Frontend, medido pelo compilador

`npx tsc --noEmit -p tsconfig.app.json` → **0 erros**. Estavam 53 distribuídos por 9 ficheiros; `npm run build` produz `dist/` (1965 módulos, 467 kB de JS, 27 kB de CSS). Fechado em `7308bae` na branche `tarefa/20-build-green`, com −395/+246 linhas — limpar foi sobretudo tirar código que não fazia nada.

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
- **Prefixo duplo.** `lib/api.ts:4` já traz `baseURL: "/api"`; `DriverPage.tsx:40,52,63` escrevem `/api/trips/...`. Os dois somados dão `/api/api/trips/...` → 404. Confirmação ao vivo, no log do `uvicorn` de hoje: centenas de 404 em pedidos a `…/history`, vindos de uma sessão do browser que ainda estava aberta. Continua por fazer (T21).
- **Sem `strict`.** `tsconfig.app.json` não declara `"strict": true`, logo não há `strictNullChecks`. Os 53 erros apareceram *apesar* da configuração frouxa. Ligar `strict` antes de limpar o resto multiplicaria o trabalho — deixar para depois da entrega, e dizer isto ao cliente como dívida, não como detalhe (T31).
- **Duas implementações de favoritos** a divergir: `store/auth.ts:44-82` faz `POST /favorites` com corpo `{routeId}`, `services/favorites.ts:18` faz `POST /favorites/{id}` sem corpo. Só a segunda é consumida (T26, e depende de T05).
- **`<Toaster>` nunca é renderizado.** Os `toast()` de `AppShell.tsx:57` disparam para parte nenhuma: o utilizador não vê retorno (T24).
- **Duas ligações do cabeçalho sem rota.** `AppShell.tsx:97,100` apontam para `/admin/user/create-passenger` e `/admin/user/create-driver`; não há `<Route>` para nenhuma, e o catch-all `:142` manda o utilizador para `/` — parece que a app rebentou (T25).
- **`LoginPage`/`RegisterPage` inventam o utilizador.** Depois do login gravam `id: 1, email: "", phone: ""` e vão buscar o resto a `fetch("/api/auth/me")` fora do interceptor, com `catch` que engole tudo. Funciona porque o papel vem da resposta; o resto fica a zero até o `/me` responder.
- **Lint:** `npm run lint` dá **8 erros**, todos anteriores a hoje e nenhum travador — o `npm run build` não corre ESLint. Estão decompostos em GIT.md §1: 2 do shadcn, 3 `any` em `catch`, 2 schemas zod mortos, 1 `catch (e)` em `App.tsx`. Os de `App.tsx` morrem com T30, o resto é T29.
- **Token em `localStorage`** (`lib/api.ts:11`, `store/auth.ts` com `persist`) — acessível a XSS. Nota para a secção de segurança, não para hoje.


## 4. A promessa central não está construída

Não há um só centímetro de GPS no produto. Prova em três pontos:

1. **Escrita:** `api/trips.py` é o único sítio que cria `Location`, e fá-lo com `latitude=0.0, longitude=0.0` no instante do arranque (`trips.py:75-80`, depois do import de `7e58fa3` estas linhas deixaram de rebentar — passaram a escrever zeros). Nunca mais escreve.
2. **Contrato:** não existe endpoint para receber posição — dos 23 declarados no §2 não há nenhum `POST` de localização. O `GET /api/trips/eta/{trip_id}` existe, mas calcula sobre coordenadas que nunca mudam (e só com paragem e posição na base, o que exige T13).
3. **Tempo real:** não há WebSocket nem SSE no backend. O `hooks/use-socket.ts` do frontend liga a um servidor que não existe — foi reescrito e hoje liga de verdade, mas para lado nenhum; `MapaPage.tsx` é um placeholder de 7 linhas, com `leaflet` instalado e nunca usado.

**Custo honesto de cada caminho:**

| Caminho | Dias | O que se ganha |
|---|---|---|
| Simular posições ao longo das `route_stops` + polling de 3-5s | 1 | Mapa a mover-se. Demo convincente, e diz-se que é ambiente de demonstração. |
| Ingest GPS real (`POST` validado) + WebSocket | 3-4 | O produto verdadeiro. Não cabe nesta semana sem cortar a apresentação inteira. |

A escolha tomada foi simular e declarar a simulação. Ver §7.

## 5. Segurança, o que pesa e o que fica

Pesa para a apresentação (e é barato):

- `core/config.py:9` — `SECRET_KEY: str = "CHANGE_ME_IN_PRODUCTION"`, e `get_settings` está decorado com `@lru_cache` (`config.py:17`), portanto a chave congela. **Não existe `.env`.** Com a chave pública no código, qualquer pessoa forja um token de admin.
- `api/create_admin.py:14` — password `admin123` escrita no script.

Fechado hoje, e sai da lista de dívida:

- ~~Token como query param.~~ `a1bb79b` passou o `require_roles` para `Depends(bearer_scheme)`; a autenticação lê-se agora do cabeçalho `Authorization`.

Fica para o sprint seguinte, declarado como dívida:

- **Sem verificação de posse:** `trips.py:87-94` termina o `trip_id` que lhe derem, seja de quem for; `trips.py:120-127` e `:137-141` aceitam `driver_id` arbitrário, pelo que um motorista lê o histórico de outro.
- `main.py:31` com CORS fechado a `localhost:5173` e `allow_credentials` — vai partir no primeiro URL de demonstração fora desta máquina.
- Sem refresh nem revogação de tokens; sem rate limiting em `/api/auth/login`.
- **Duas implementações de autenticação** (§2): `deps.py:33` recusa contas suspensas, `security.py` não — um utilizador suspenso continua a passar em `routes.py`, `trips.py` e `vehicles.py` (T04).

## 6. Git e higiene

- **O trabalho está no GitHub.** Em ambos os repositórios `main` == `origin/main` (frontend `7e25bd8`, backend `d5b24be`) — o *fast-forward* de `main` foi feito e empurrado, portanto o que havia por commitar e por enviar já não depende deste computador. Medido com `git status -sb` e `git branch -a`, não lembrado.
- **O trabalho de hoje vive em ramos de tarefa, ainda só locais:** frontend `tarefa/20-build-green` → `7308bae` (T20); backend `tarefa/01-auth-imports` → `9386cc8` + `a1bb79b` + `7e58fa3` (T01, T03). Nenhum dos dois foi empurrado nem tem PR — ver GIT.md §2.
- Ramos existentes nos dois repositórios: `main`, `fase-1`, `fase-2/3/4` + o ramo de tarefa acima. O frontend tem mais `origin/login-page`, que não tem equivalente local.
- Commits anteriores: `"Add files via upload"`, `"1 — Fundação 2 — Autenticação 3 — Veículos + Rotas 4 — Viagens + GPS"`. Não contam o que mudou.
- Os dois README são templates. `backend/README.md` descreve Node/Express e `localhost:3000` num projeto FastAPI; o do frontend é o boilerplate do Vite, ainda com secções de configuração de ESLint que não correspondem a este `eslint.config.js`.
- `requirements.txt:6-9` sem versões fixadas; `python-multipart` listado e não usado.
- Falta em ambos: testes, CI, Dockerfile, `.env.example`, migrações (Alembic), registo de erros estruturado.
- Remotos configurados e a existir: `github.com/Alexandre-Andre-301/Meu-Wawa-app` e `…/Meu-Wawa-app-backend`. **Não há CI em nenhum dos dois**, e o `gh` não está instalado nesta máquina — as tarefas vivem em `docs/TAREFAS.md` até passarem a issues.

## 7. Estado do plano à porta da demo

A apresentação é **hoje, sexta 18/12**, e o âmbito escolhido foi **passageiro + admin**. O ecrã de motorista fica fora da sala: compila desde `7308bae`, mas as chamadas dele levam o prefixo duplo (`/api/api/trips/...`, T21) e rebentariam à frente do cliente. A lista completa, com dependências e etiquetas, está em [TAREFAS.md](TAREFAS.md).

| # | Tarefa | Estado hoje de manhã | Sem isto |
|---|---|---|---|
| 1 | Limpar os erros de TypeScript (T20) | **Feita** — `7308bae`, 0 erros, bundle a sair | Não havia build, logo não havia demo. |
| 2 | Imports da autenticação (T01, T03) | **Feita** — `9386cc8`, `a1bb79b`, `7e58fa3` | A API dava 500 e o token ia na URL. |
| 3 | **Seed de Luanda (T13)** | **Por fazer — é isto que resta de mais barato** | A app compila e responde, mas todas as listas vêm `[]`. Um painel com zeros não se apresenta. |
| 4 | Desarmar a navegação (T21, T24, T25) | Por fazer, ~0,3 d | O cliente clica «Criar Passageiro» e volta para a página inicial; os toasts não se vêem. |
| 5 | `include_router` de favoritos (T05) | Por fazer, 0,1 d | `/api/favorites` é 404 e a secção de favoritos do `HomePage` fica em erro. |
| 6 | Mapa com posições simuladas (T06 + T22) | **Cortado** — são 1,5 d e não cabem hoje | Não há demo do produto; há demo de contas e painel. Diz-se ao cliente, com o custo honesto do §4. |
| 7 | `SECRET_KEY` do ambiente (T02) | Por fazer, 0,25 d | Um cliente técnico pergunta, e a resposta é má. |

**Se só houver tempo para uma coisa, é o ponto 3.** Uma demo com seis rotas, paragens e motoristas seedados conta uma história; com a base vazia, conta que está em construção.

Fora de alcance por decisão e não por esquecimento: WebSocket, ingest GPS real, aprovação de motoristas, migrações, testes automatizados, `strict` no TypeScript, deploy público. O token em header Bearer, que era desta lista, foi feito hoje.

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
(Select-String -Path app\api\*.py -Pattern '^@router\.(get|post|put|patch|delete)').Count   # 23 declarados
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8899 --host 127.0.0.1
# noutro terminal (o login e com "identifier", nao "email"):
$tok = (Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8899/api/auth/login -ContentType "application/json" -Body '{"identifier":"admin@meuwawa.com","password":"admin123"}').access_token
$h = @{Authorization = "Bearer $tok"}
function Probe($p) { try { $r = Invoke-WebRequest "http://127.0.0.1:8899$p" -Headers $h -UseBasicParsing; "$($r.StatusCode)  $p" } catch { "$($_.Exception.Response.StatusCode.value__)  $p" } }
Probe /api/vehicles        # 200  (antes: 422 sem param, 500 com ?credentials=)
Probe /api/routes          # 200
Probe /api/admin/users     # 200
Probe /api/trips/active    # 422  — pede driver_id como query param (T10)
Probe /api/favorites       # 404  — o router nunca e montado (T05)
Probe /api/vehicles        # sem header: 401. Token lixo: 401 (antes era 500)
# Operacoes montadas, do esquema do proprio servidor:
(Invoke-RestMethod http://127.0.0.1:8899/openapi.json).paths.PSObject.Properties | ForEach-Object { $_.Value.PSObject.Properties.Name } | Measure-Object | % Count   # 21
# ja nao deve aparecer nenhum "credentials" com "in": "query" no openapi.json
```
