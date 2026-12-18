# 2 — Estado real, medido

**Estado: o frontend não compila e 18 dos 24 endpoints da API não respondem.** Medido a 18 de Dezembro de 2026, neste computador, com os comandos do §8 — não é impressão nem memória de revisão anterior. Cada número é reprodutível; se correres o §8 e sair diferente, o documento é que está velho.

Este documento existe para uma coisa: que a conversa com o cliente parta do que está construído e não do que está desenhado.

---

## 1. Veredicto em três linhas

1. `npm run build` **falha** — 53 erros de TypeScript em 9 ficheiros. Não há bundle, portanto não há demo para mostrar.
2. A API arranca e o login funciona, mas **vehicles, routes e trips estão todos mortos**: 422 sem o param, 500 com ele.
3. A promessa central do produto — ver o wawa a mover-se — **não existe em nenhuns dos dois repositórios**, nem partida nem chegada.

## 2. Backend, provado ao vivo

24 endpoints declarados (`grep "@router\." app/api/`). O estado abaixo não é lido do código: é a resposta de HTTP obtida contra `uvicorn` a correr, com uma conta admin real na base `meu_wawa.db`.

| Router | Endpoints | Estado provado |
|---|---|---|
| `/api/auth` | 4 | **Funciona.** `POST /login` → 200 com token; `GET /me` → 200. |
| `/api/admin` | 2 | **Funciona.** `GET /users` → 200 com Bearer. |
| `/api/vehicles` | 5 | **Morto.** 422 sem param, **500** com `?credentials=<token>`. |
| `/api/routes` | 4 | **Morto.** 422 sem param, **500** com ele. |
| `/api/trips` | 5 | **Morto.** Idem. |
| `/api/favorites` | 3 | **404 — não existe.** |

A causa dos 500 é uma linha de esquecimento em cada ficheiro:

- `core/security.py:3` a `:9` não importa `User`, mas usa-o em `security.py:66`; e não importa `JWTError`, mas apanha-o em `security.py:59`. Consequência: **um token inválido devolve 500 em vez de 401.**
- `core/security.py:40` declara `credentials` **sem anotação de tipo**. O FastAPI não adivinha: resolve como *query param* obrigatório. Prova disso, do `openapi.json` do próprio servidor: `{"name": "credentials", "in": "query", "required": true}`. O esquema público da API documenta o token na URL.
- `api/trips.py` usa `datetime`/`timezone` (`:68`, `:79`, `:107`) e `RouteStop` (`:174`) sem os importar.
- `app/main.py` importa `favorites` duas vezes (`main.py:4` e `main.py:42`) e **nunca lhe chama `include_router`** — daí o 404.

Nota de leitura: `vehicles.py`, `routes.py`, `trips.py` usam o `require_roles` de `core/security.py`; `admin.py` e `favorites.py` usam o de `api/deps.py:41`. **São duas implementações de autenticação no mesmo produto**, e só uma funciona. É por isto que a tabela acima tem duas linhas verdes e três vermelhas, e não o contrário.

## 3. Frontend, medido pelo compilador

`npx tsc --noEmit -p tsconfig.app.json` → **53 erros**. Distribuição por ficheiro:

| Ficheiro | Erros | O que parte |
|---|---|---|
| `pages/DriverPage.tsx` | 13 | `off` usado sem ser desstruturado de `useSocket`; `history.length` sem verificação de `null`. |
| `pages/RegisterPage.tsx` | 9 | `me` usado no `catch` onde não existe (`:59`); `name` repetido em 6 objectos; string onde se espera o tipo do role. |
| `pages/AdminDashboard.tsx` | 6 | `navigate()` chamado durante o render (`:39-41`). |
| `hooks/use-socket.ts` | 6 | Chamado com 0 argumentos quando pede 1; listeners que nunca se desligam porque `on`/`off` criam closures novas a cada chamada. |
| `components/admin/UserManagementSidebar.tsx` | 6 | `api` usado sem import (`:48`, `:54`); `useMutation` depois de um `return` condicional — viola as Rules of Hooks. |
| `pages/AppShell.tsx` | 5 | — |
| `pages/HomePage.tsx` | 4 | — |
| `pages/LoginPage.tsx` | 3 | — |
| `pages/MapaPage.tsx` | 1 | `useState` importado e não usado. |

Para lá da compilação:

- **Prefixo duplo.** `lib/api.ts:4` já traz `baseURL: "/api"`; `DriverPage.tsx:40,52,63` e `AdminDashboard.tsx:66,73` escrevem `/api/trips/...`. Resultado: pedidos a `/api/api/trips/...` → 404 mesmo depois de tudo compilar.
- **Sem `strict`.** `tsconfig.app.json` não declara `"strict": true`, logo não há `strictNullChecks`. Os 53 erros aparecem *apesar* da configuração frouxa. Ligar `strict` antes delimpar o resto multiplicaria o trabalho — deixar para depois da entrega, e dizer isto ao cliente como dívida, não como detalhe.
- **Duas implementações de favoritos** a divergir: `store/auth.ts:44-82` faz `POST /favorites` com corpo `{routeId}`, `services/favorites.ts:18` faz `POST /favorites/{id}` sem corpo. Só a segunda é consumida (`HomePage.tsx:18`).
- **`<Toaster>` nunca é renderizado.** Os `toast()` de `AppShell.tsx:57` e do `AdminDashboard` disparam para parte nenhuma: o utilizador não vê retorno.
- **Token em `localStorage`** (`lib/api.ts:11`, `store/auth.ts` com `persist`) — acessível a XSS. Nota para a secção de segurança, não para hoje.

## 4. A promessa central não está construída

Não há um só centímetro de GPS no produto. Prova em três pontos:

1. **Escrita:** `api/trips.py:75-80` é o único sítio que cria `Location`, e fá-lo com `latitude=0.0, longitude=0.0` no instante do arranque. Nunca mais escreve.
2. **Contrato:** não existe endpoint para receber posição — os 24 endpoints listados no §2 não têm nenhum `POST` de localização. O `GET /api/trips/eta/{id}` existe, mas calcula sobre coordenadas que nunca mudam.
3. **Tempo real:** não há WebSocket nem SSE no backend. O `hooks/use-socket.ts` do frontend liga a um servidor que não existe; `MapaPage.tsx` são 9 linhas de placeholder, com `leaflet` instalado e nunca usado.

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

Fica para o sprint seguinte, declarado como dívida:

- Token como query param (§2) — fica em logs de proxy e histórico de navegador.
- **Sem verificação de posse:** `trips.py:87-94` termina o `trip_id` que lhe derem, seja de quem for; `trips.py:120-127` e `:137-141` aceitam `driver_id` arbitrário, pelo que um motorista lê o histórico de outro.
- `main.py:31` com CORS fechado a `localhost:5173` e `allow_credentials` — vai partir no primeiro URL de demonstração fora desta máquina.
- Sem refresh nem revogação de tokens; sem rate limiting em `/api/auth/login`.

## 6. Git e higiene

- **A tree está limpa desde hoje:** `2cb0944` no frontend (dashboard admin, mapa, favoritos — 12 ficheiros que estavam fora do git) e `d5b24be` no backend (rotas admin e favoritos; os ~19 scripts de raiz passaram a ignorados). Os dois commits estão em `fase-2/3/4` e **cada repo está 1 commit à frente do `origin`** — o trabalho ainda não está no GitHub.
- Ramos existentes nos dois repositórios: `main`, `fase-1`, `fase-2/3/4` (o atual). O frontend tem mais `origin/login-page`, que não tem equivalente local.
- Commits anteriores: `"Add files via upload"`, `"1 — Fundação 2 — Autenticação 3 — Veículos + Rotas 4 — Viagens + GPS"`. Não contam o que mudou.
- Os dois README são templates. `backend/README.md` descreve Node/Express e `localhost:3000` num projeto FastAPI; o do frontend é o boilerplate do Vite, ainda com secções de configuração de ESLint que não correspondem a este `eslint.config.js`.
- `requirements.txt:6-9` sem versões fixadas; `python-multipart` listado e não usado.
- Falta em ambos: testes, CI, Dockerfile, `.env.example`, migrações (Alembic), registo de erros estruturado.
- Remotos configurados e a existir: `github.com/Alexandre-Andre-301/Meu-Wawa-app` e `…/Meu-Wawa-app-backend`. **Não há CI em nenhum dos dois**, e o `gh` não está instalado nesta máquina — as tarefas vivem em `docs/TAREFAS.md` até passarem a issues.

## 7. Ordem de trabalho até à apresentação

Este §7 é o resumo. A lista completa, com dependências, etiquetas e o que fica fora de alcance, está em [TAREFAS.md](TAREFAS.md).

| # | Tarefa | Tempo | Sem isto |
|---|---|---|---|
| 1 | Limpar os 53 erros de TypeScript | 0,5 dia | Não há build. |
| 2 | Imports do backend + `include_router` de favorites + tirar `/api/api/` | 0,5 dia | A aplicação mostra dados vazios ou erros. |
| 3 | Seed de Luanda: 6-8 rotas com paragens reais, 15 veículos, 3 motoristas | 0,5 dia | A app parece partida, não em construção. |
| 4 | Mapa com posições **simuladas**, por polling | 1 dia | Não há demo do produto, há demo de CRUD. |
| 5 | Desarmar a navegação: ligações sem rota, `RegisterPage`, `<Toaster>` | 0,5 dia | O cliente clica e vê um sítio vazio. |
| 6 | `SECRET_KEY` a vir do ambiente, a falhar ao arrancar se for o default | 0,25 dia | Um cliente técnico pergunta, e a resposta é má. |

Fora de alcance desta semana, por decisão e não por esquecimento: WebSocket, ingest GPS real, aprovação de motoristas, migrações, testes automatizados, `strict` no TypeScript, token em header Bearer, deploy público.

**Recomendação que vale mais do que qualquer um dos pontos acima:** ensaiar e gravar a demo em vídeo. Se algo falhar na sala, um gravado bate um em direto partido, e não há cliente que repare se o plano é honesto.

## 8. Como voltar a medir

```powershell
# Frontend — contagem de erros por ficheiro
cd "C:\Users\alexa\OneDrive\Documents\Meu-Wawa-app"
npx tsc --noEmit -p tsconfig.app.json 2>&1 | Select-String "error TS" | ForEach-Object { ($_ -split '\(')[0] } | Group-Object | Sort-Object Count -Descending | Format-Table Count, Name
npm run build
```

```powershell
# Backend — arrancar e provar os endpoints
cd "C:\Users\alexa\OneDrive\Documents\Meu-Wawa-app-backend\backend"
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8899 --host 127.0.0.1
# noutro terminal:
$tok = (Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8899/api/auth/login -ContentType "application/json" -Body '{"identifier":"admin@meuwawa.com","password":"admin123"}').access_token
Invoke-WebRequest http://127.0.0.1:8899/api/vehicles -Headers @{Authorization="Bearer $tok"}      # 422
Invoke-WebRequest "http://127.0.0.1:8899/api/vehicles?credentials=$tok"                            # 500
Invoke-WebRequest http://127.0.0.1:8899/api/favorites -Headers @{Authorization="Bearer $tok"}     # 404
Invoke-WebRequest http://127.0.0.1:8899/api/admin/users -Headers @{Authorization="Bearer $tok"}   # 200
Invoke-WebRequest http://127.0.0.1:8899/openapi.json                                              # credentials "in": "query"
```
