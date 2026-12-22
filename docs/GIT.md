# Fluxo Git, Portões Locais e Entregas

Vale para os **dois repositórios**: `Meu-Wawa-app` (interface) e `Meu-Wawa-app-backend` (API). O projeto é um produto só, logo um trabalho só — mas vive em dois ramos de dois repositórios, e é isso que §2 resolve.

---

## 1. Portões locais obrigatórios (não há CI)

Não existe GitHub Actions em nenhum dos repositórios. **Tudo corre nesta máquina antes de abrir PR**, e o resultado escreve-se no corpo do PR.

**Interface** — estes três já existem e correm hoje:

```bash
npx tsc -b                 # 0 erros desde `7308bae` (eram 53)
npm run lint               # 6 erros, todos anteriores a 18/12 — ver nota abaixo
npm run build              # tsc -b + vite build — o único que prova que há bundle
```

A decomposição, medida a 22/12: 2 são a regra `react-refresh/only-export-components` em `components/ui/badge.tsx:46` e `button.tsx:58` — ficheiros do shadcn, que exportam tipos de propósito; 2 são `no-explicit-any` nos `catch` de `App.tsx:18` e `LoginPage.tsx:58`; 1 é o `catch (e)` de `App.tsx:19` com `e` nunca usado; 1 é o `loginSchema` de `LoginPage.tsx:11`, declarado e só usado como tipo, porque o formulário valida pelas regras do `register()` e não pelo `zodResolver`. **Nenhum bloqueia o build**, e é o build que se apresenta. Ficam como dívida: os de `App.tsx` morrem com T30, o resto com T29. Eram 8 antes de 19/12; os dois de `RegisterPage` desapareceram com a reescrita de `b693718`, que passou a validar pelo `zodResolver`.

**API** — atenção: o `.venv` só tem `uvicorn` instalado. **Não há `ruff`, `pytest`, `mypy` nem `alembic`**, pelo que não se pode jurar por portões que não existem. Até à [T14](TAREFAS.md) e [T15](TAREFAS.md), o portão é:

```bash
.venv/Scripts/python.exe -m compileall app      # apanha NameError de import ao nível do ficheiro
.venv/Scripts/python.exe -m uvicorn app.main:app --port 8899
# e correr a prova do §8 do ESTADO.md: os 6 endpoints de referência
```

**Nomear um portão que não corre é pior do que não o ter**: cria a confiança falsa que depois se paga na sala do cliente.

## 2. Ramos e commits

| Ramo | Sai de | Entra em | Uso |
|---|---|---|---|
| `main` | — | — | Tronco. Sempre demonstrável. |
| `tarefa/<num>-<nome>` | `main` | `main` | Um trabalho por vez, nos **dois** repositórios quando o trabalho atravessa a fronteira |
| `demo/<YYYY.MM.DD>` | `main` | — | Congela o estado apresentado ao cliente (ver §5) |

- **A regra dos dois repositórios:** um trabalho que toca API e interface usa **o mesmo nome de ramo nos dois** (`tarefa/07-gps-post`). Sem isto, dez minutos depois não se sabe que ramo do backend pertence a que ramo do frontend — e é exactamente assim que o `fase-2/3/4` de hoje apanhou três fases dentro do mesmo nome.
- **Nomes de ramo:** inglês, minúsculas, hífenes, descrevem *o quê*, nunca quem.
- **Staging explícito:** `git add <caminho>`. Nunca `git add .` nem `git add -A` — com `.venv/`, `node_modules/` e `dist/` a viverem nestas pastas, um `-A` é um acidente à espera.
- **Commits:** `tipo(âmbito): o que muda`, inglês, imperativo, sem ponto final. Tipos: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `build`, `ci`, `chore`. Um commit por ideia; o corpo explica **porquê** e, quando for um `fix`, a consequência do defeito. Sem atribuição de IA.
- **Âmbitos deste projeto:** `auth`, `veiculos`, `rotas`, `viagens`, `mapa`, `favoritos`, `admin`, `ui`, `api`, `seed`, `docs`, `build`.
- **Actualizar ramo:** `git fetch origin && git merge origin/main`. Nunca `rebase` em ramo já publicado.
- Antes de qualquer cirurgia (`reset`, `checkout --`, `clean`, `stash`): `git status` e `git log --oneline @{u}..HEAD` primeiro. **Nada nesta secção autoriza apagar trabalho que ainda não está no `origin`.**

## 3. Tarefas e etiquetas

As tarefas vivem em [TAREFAS.md](TAREFAS.md) enquanto não houver issues no GitHub. Quando passarem, **o número do issue é o número da tarefa**, e o `MW-xx` do documento passa a viver no corpo do issue como referência antiga.

- **Título:** formato de commit, em inglês, igual ao de um PR — `fix(vehicles): validate plate and capacity on create`.
- **O âmbito entre parênteses não é decoração:** é dele que sai a etiqueta, e por isso escreve-se sempre.
- **Corpo (pt-PT):** o que está mal e o que se vê, a consequência, e **o que fecha a tarefa**. Números medidos, não estimados (`53 erros de tsc`, não «vários erros»).
- **Uma tarefa é trabalho de código.** O que se resolve na base de dados, no servidor ou numa decisão do cliente não é tarefa: é pendência, e vai para o §6 do VISAO.md ou para o §4 do TAREFAS.md com dono e data.
- **Sem lista de ficheiros** no corpo — envelhece no primeiro rebase.

### As etiquetas, em três dimensões

| Espécie | Quando |
|---|---|
| `defeito` | o sistema faz mal o que faz (`fix`) |
| `funcionalidade` | o sistema ainda não faz (`feat`) |
| `desempenho` | faz o que deve, devagar demais (`perf`) |
| `manutenção` | arrumação, refactor ou provas (`chore`, `refactor`, `test`) |
| `documentação` | documentação do repositório (`docs`) |

**Gestão** — derivada do âmbito do título: `auth`, `veículos`, `rotas`, `viagens e gps`, `mapa`, `favoritos`, `admin`, `interface`, `infra-estrutura`, `dados-semente`.

| Natureza | Quando |
|---|---|
| `urgente` | trava a demo, e vai à frente do resto |
| `bloqueia demo` | sem isto não há apresentação — subtipo de `urgente` que se escreve no corpo |
| `decisão de produto` | precisa de uma decisão do cliente ou da direção antes de ser código |
| `dívida` | sabe-se que está mal, não se corrige esta semana |
| `depende de aprovação` | só avança depois de outra tarefa entrar |

## 4. Pull Requests e revisão

- **Base sempre `main`.** Nunca um ramo de tarefa como base de outro: se o ramo base for apagado, o GitHub fecha os PRs dependentes.
- **Trabalho que atravessa os dois repositórios são dois PRs**, um em cada, com o link do outro na primeira linha do corpo. Fundem-se os dois ou nenhum: a interface que chama uma API que ainda não entrou mostra uma demo partida.
- **`Closes #N`** só fecha a issue no merge com `main`.
- **Título:** formato de commit, em inglês.
- **Corpo (pt-PT), os três pontos, sempre, por iniciativa própria:**
  1. **O que muda para quem usa** — o comportamento novo, não a lista de ficheiros.
  2. **O que foi verificado a correr** — os portões do §1 com o resultado real, e o que se fez à mão. Se nada foi corrido, diz-se «não verificado».
  3. **O que fica por fazer** — a seguir, o que este PR não fecha, e em que tarefa vive.
- Uma revisão que pede correções entra como **commits novos**, sem reescrever histórico já revisto.

## 5. Entregas e o estado apresentado

Para uma apresentação a cliente, o que importa não é uma versão: é **poder voltar ao exato estado que o cliente viu.**

```bash
git checkout main && git pull
git merge --no-ff tarefa/04-mapa-simulado
git tag -a demo/2026-12-22 -m "Apresentacao Meu Wawa — posicoes simuladas"
git push origin main --follow-tags
```

Os dois repositórios levam **a mesma etiqueta**. Se o cliente pedir «aquela versão de quinta-feira», é isto que responde; `fase-2/3/4` não responde.

## 6. Nunca versionar

- `.env` e segredos — só `.env.example` com chaves vazias. O `SECRET_KEY` do backend é o caso de escola ([T02](TAREFAS.md)).
- Artefactos: `.venv/`, `node_modules/`, `dist/`, `__pycache__/`, `meu_wawa.db` e qualquer `.db`.
- Os scripts locais de uma vez (`check_*.py`, `test_login*.py`) — já ignorados em `d5b24be`. O que vale entra reescrito em `backend/scripts/` ou em testes a sério.
- **Dados reais de pessoas.** Telefones de motoristas, placas reais, capturas com clientes verdadeiros: nada disto entra em seed, teste ou screenshot de PR. Semente é fictícia e diz-lo (`seed/` com nomes de teste), porque um dia este produto vai ter dados de pessoas que se deslocam, e isso é rastreável.

## 7. Advertências desta máquina

- Os dois repositórios vivem dentro de `OneDrive/Documents`. **OneDrive compete com Node e Python por ficheiros**: `npm install` e builds longos correm em segundo plano com timeout explícito, e não se faz `git reset --hard` enquanto a sincronização está a decorrer.
- Não há `gh` instalado nesta máquina: PRs e issues abrem-se no navegador, ou instala-se o CLI com autorização expressa.
- Nenhum dos repositórios deve ser apagado e re-clonado para «resetear» o estado — é assim que trabalho local não enviado desaparece. Primeiro `git log --oneline @{u}..HEAD`, depois decidir.
