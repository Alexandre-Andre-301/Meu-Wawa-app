# 1 — Visão do produto

**Estado: esqueleto. Nenhuma fluxo ponta a ponta funciona hoje.** Escrito a 18 de Dezembro de 2026 por leitura do código que está nos dois repositórios e por prova ao vivo contra a API a correr em `127.0.0.1:8899`. O que cada afirmação custa em dias está no [ESTADO.md](ESTADO.md); onde uma conclusão depende de uma decisão que não é técnica, está dito no §6 e não aqui.

## Os documentos desta pasta

| | |
|---|---|
| [01](VISAO.md) | Visão do produto, actores, conceitos e ecrãs |
| [02](ESTADO.md) | Estado real, medido |
| [03](TAREFAS.md) | Mapa do feito e do que falta, em tarefas |
| [04](GIT.md) | Fluxo git, portões locais e entregas |
| 05 | Modelo de dados — *por escrever* |
| 06 | Decisões tomadas — *por escrever* |
| 07 | Guião da apresentação — *por escrever* |

---

## 1. O que é o Meu Wawa

O wawa — o minibus de carreira fixa — é o transporte público de facto em Luanda. Não há horário publicado nem posição conhecida: sabe-se que a rota existe, não se sabe onde a carrinha está.

O Meu Wawa promete responder a uma pergunta só: **quando é que o meu wawa passa?** À volta dela, três coisas:

1. O **passageiro** vê as rotas, guarda as suas favoritas e, no mapa, as posições dos veículos daquela rota.
2. O **motorista** declara o início e o fim da viagem e, no percurso, vai enviando a posição.
3. O **administrador** (o operador da carreira, ou a entidade que a tutela) gere a frota, as rotas e as contas de motorista.

Não é um aplicativo de pagamento, não emite bilhetes, não tem nada a ver com o PIGA. Se o cliente pedir bilhética, isso é um produto diferente e tem de ser orçamentado como tal.

## 2. Actores

| Actor | O que a interface lhe mostra hoje | O que o produto lhe promete |
|---|---|---|
| **Passageiro** (`role="passenger"`) | Página inicial com pesquisa de rotas e favoritos, a compilar desde `7308bae`; `/mapa` é um placeholder de 7 linhas (`MapaPage.tsx`) e `/rotas` idem. Com a base vazia, não há rota a mostrar. | Ver posições em tempo real, favoritar rotas, receber ETA. |
| **Motorista** (`role="driver"`) | `/driver` compila, mas as chamadas saem para `/api/api/trips/...` (T21) e falham. Fora do âmbito da demo de hoje. | Iniciar e terminar viagem, enviar posição. |
| **Administrador** (`role="admin"`) | `/admin` compila e lista utilizadores e estatísticas reais; os dois caminhos de criação de conta foram ligados aos endpoints que existem (`7308bae`). Não há aprovação de motoristas nem gestão de frota na interface. | Criar contas, aprovar motoristas, gerir frota e rotas. |

**A conta `admin` é uma pessoa, não três perfis.** `Driver.status` tem `pending`/`approved` (`models/user.py:60`) mas **não existe endpoint de aprovação**: criar um motorista aprova-o. Se o cliente quer filtrar quem entra na frota, é trabalho novo, não configuração. Ver §6.

## 3. Conceitos

| Termo | O que é neste produto |
|---|---|
| **Wawa / veículo** (`vehicles`) | Uma carrinha: matrícula única, marca, modelo, capacidade (14 por omissão), `has_space`, estado. Pertence a zero ou um motorista (`driver_id`). |
| **Rota** (`routes`) | Uma carreira com nome, origem, destino e estado. **Não tem tarifa, frequência nem sentido.** |
| **Paragem** (`route_stops`) | Ponto com nome, latitude, longitude e ordem dentro da rota. É o único lugar do sistema onde há coordenadas reais e a peça de onde o mapa tem de sair. |
| **Viagem** (`trips`) | Uma execução de uma rota por um motorista num veículo, com `started_at`/`ended_at`, estado, e coordenadas de partida e chegada. |
| **Localização** (`locations`) | Um ponto GPS de uma viagem. **A tabela existe; nenhuma linha tem coordenadas verdadeiras** — ver [ESTADO.md](ESTADO.md) §4. |
| **Favorito** (`favorite_routes`) | Ligação passageiro↔rota. Modelo criado, endpoints escritos, **router nunca ligado** — o `/api/favorites` responde 404. |
| **Lugar guardado** (`saved_places`) | Morada pessoal do utilizador com coordenadas. **Nada no produto a usa**: nenhum endpoint a toca. Existe no esquema e mais nada. |

## 4. O que cada ecrã é

| Rota | Ficheiro | Estado |
|---|---|---|
| `/` | `HomePage.tsx` (90 linhas) | Pesquisa de rotas a funcionar; a lista de favoritos tem estados de carregamento, vazio e erro desde `7308bae`. Mas depende de `/api/favorites`, que é 404 (T05) — em demo mostra o estado de erro. |
| `/routes` | `RoutesPage.tsx` (9 linhas) | Placeholder. Texto literal: «As rotas serão listadas aqui.» |
| `/mapa` | `MapaPage.tsx` (7 linhas) | Placeholder. `leaflet` e `react-leaflet` estão instalados e `.leaflet-container` no CSS, mas nada é importado. |
| `/login` | `LoginPage.tsx` | O único ecrã com hipótese de funcionar. 3 erros por corrigir. |
| `/register` | `RegisterPage.tsx` | 9 erros, entre eles `me` fora de scope no `catch` (`RegisterPage.tsx:59`) e `name` declarado duas vezes em seis sítios. |
| `/driver` | `DriverPage.tsx` | Não compila (13 erros) e, quando compilasse, chamaria `/api/api/trips/...` — ver [ESTADO.md](ESTADO.md) §3. |
| `/admin` | `AdminDashboard.tsx` | Não compila (6 erros). Chama `navigate()` durante o render (`AdminDashboard.tsx:39-41`). |
| — | `App.tsx` | **Código morto**: nunca é importado; o ponto de entrada é `main.tsx`. |
| — | `AdminPage.tsx` | **Código morto**: importado em `AppShell.tsx:14` mas nunca renderizado. |

Duas ligações do menu — `AppShell.tsx:97` e `:100` — apontam para `/admin/user/create-passenger` e `/admin/user/create-driver`, **que não têm `<Route>`**. Caem no catch-all `AppShell.tsx:142` e devolvem o utilizador à página inicial sem explicação. O formulário que existia no painel foi ligado aos endpoints reais de registo em `7308bae`; estas duas ligações do cabeçalho são o que resta do caminho partido (T25).

## 5. Stack, e onde vive cada coisa

- **API**: Python + FastAPI + SQLAlchemy 2.0 + SQLite, JWT (`python-jose`) e bcrypt. Raiz: `Meu-Wawa-app-backend/backend/`. 23 endpoints declarados, 20 montados; os três que faltam são os de favoritos, nunca ligados em `main.py`. Os dados é que não existem: a base local não tem seed, por isso tudo responde `[]`.
- **Interface**: React 19 + TypeScript + Vite + Tailwind + shadcn/ui, React Query, Zustand com `persist`, axios, react-router. Raiz: `Meu-Wawa-app/`.
- O axios tem `baseURL: "/api"` (`lib/api.ts:4`) e o Vite faz proxy de `/api` para `127.0.0.1:8000` (`vite.config.ts:17`). **Em produção não há nenhum `.env`:** a URL do backend não é configurável.
- Não há **testes** em nenhum dos dois repositórios, nem **CI**, nem **Dockerfile**, nem **migrações** (o esquema nasce de `create_all`, `main.py:24-26`).

## 6. Decisões que não são técnicas

Estas não se resolvem em código, e a apresentação não fica melhor por fingir que sim:

1. **Quem é o cliente da demo** — o operador da carreira ou a entidade tutelar? Muda o ecrã que se mostra primeiro, e muda se o painel de administrador precisa de multi-empresa.
2. **De onde vem a posição do wawa** — telemóvel do motorista (bateria, dados, e o motorista é quem dispara a viagem), ou dispositivo no veículo (hardware, contrato, custo). Nada no código decide isto; o §4 do ESTADO.md mede o que custa cada caminho.
3. **Quem publica rotas e paragens** — hoje qualquer utilizador autenticado cria paragens com `require_roles("admin")`, mas não há seed nem ferramenta de levantamento. Sem pessoas a desenhar rotas, o mapa fica vazio independentemente do código.
4. **O que se diz ao cliente sobre tempo real** — ver [ESTADO.md](ESTADO.md) §7. Recomendação: posições simuladas, declaradas como simuladas, com a ingest real marcada como sprint seguinte.
