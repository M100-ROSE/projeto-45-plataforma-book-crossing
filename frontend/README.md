# EntreLivros — Frontend da Plataforma BookCrossing

Interface web em **Next.js 14 (App Router, JavaScript)** para cadastrar livros físicos, exibir o QR ilustrativo de cada exemplar, registrar passagens de mão em mão e consultar o histórico completo. Tema editorial claro (creme, verde-floresta e terracota), responsivo, em pt-BR e com estados de carregando, vazio e erro.

## Requisitos
- Node.js 18.17+ (o Docker usa Node 20)
- Backend do projeto rodando em `http://localhost:8000` (opcional: sem ele a interface entra em modo demonstração)

## Como rodar
```bash
cd frontend
npm install
npm run dev          # http://localhost:3000
```
Build de produção:
```bash
npm run build
npm run start
```

## Variáveis de ambiente
| Variável | Padrão | Descrição |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | URL base da API (sem `/api` e sem barra final). Defina em `frontend/.env` (veja `.env.example`). |

> `NEXT_PUBLIC_API_URL` é embutida no bundle do cliente **no momento do build**. No Docker, passe-a como build arg (`--build-arg NEXT_PUBLIC_API_URL=...`).

## Integração com o backend
Contrato real consumido (alinhado ao `backend/` do projeto):

| Método | Rota | Uso na interface |
|---|---|---|
| GET | `/api/livros` | Catálogo `{total, itens:[LivroResumo]}` |
| POST | `/api/livros` | Cadastro `{titulo, autor, codigoQR?}` (código opcional; o backend gera `BC-<ID>`) |
| GET | `/api/livros/:id` | Cabeçalho do livro no detalhe |
| GET | `/api/livros/:id/historico` | Linha do tempo de passagens `{livroId, titulo, donoAtual, totalPassagens, historico[]}` |
| POST | `/api/livros/:id/passar` | Passagem `{deUsuario, paraUsuario, local}` → `{livroId, titulo, donoAtual, totalPassagens, passagem}` |
| GET | `/api/livros/:id/qr` | SVG do QR (`image/svg+xml`), exibido via `<img src="data:image/svg+xml,...">` |

### Regras refletidas na interface
- **Título** 1–200 e **autor** 1–120 caracteres (espaços normalizados).
- **codigoQR** opcional: normalizado para maiúsculas e validado por `^[A-Z0-9][A-Z0-9_-]{2,63}$`.
- **deUsuario** e **paraUsuario**: 1–80 caracteres, precisam ser diferentes (`422 MESMO_USUARIO`).
- **local**: 1–120 caracteres.
- Só o **dono atual** pode passar o livro adiante (`409 USUARIO_NAO_POSSUI`). Quando o livro tem dono, o campo "Quem está entregando" fica somente leitura; sem dono, a primeira passagem aceita qualquer nome. Em caso de conflito, a página recarrega o dono e pede confirmação.
- O QR do backend é um desenho **ilustrativo pseudo-QR, não escaneável** — a interface avisa isso e oferece o código em texto com botão de copiar.
- Erros de domínio (`{erro:{codigo,mensagem,detalhes?}}`) e validação do FastAPI (`{detail:[{loc,msg}]}`) são extraídos e exibidos por campo (`titulo`, `autor`, `codigoQR`, `deUsuario`, `paraUsuario`, `local`) ou como alerta geral.
- Código QR duplicado → `409 CODIGO_QR_EM_USO`.

## Fallback simulado (modo demonstração)
Se a API estiver inacessível (erro de rede/timeout ou 5xx), a interface passa para o **modo demonstração** (`lib/mock.js`):
- reproduz as mesmas regras e mensagens de erro do backend (unicidade de código, dono atual, mesmo usuário, limites de tamanho);
- persiste livros e passagens em `localStorage` (`entrelivros.mock.v1`), com três livros de exemplo na primeira execução;
- gera um pseudo-QR SVG determinístico localmente (também não escaneável);
- exibe um banner verde com **Tentar conectar à API** e **Restaurar demonstração**.

Erros 4xx vindos da API real (validação/domínio) **não** acionam o fallback. Livros criados no modo demonstração existem só no navegador; ao reconectar, o catálogo volta a exibir os dados reais.

## Estrutura
```
frontend/
├── app/
│   ├── layout.js             # html lang="pt-BR", header, rodapé, metadata
│   ├── globals.css           # tema editorial, componentes, responsividade
│   ├── page.js               # catálogo + cadastro (home)
│   ├── not-found.js          # 404
│   └── livros/[id]/page.js   # detalhe do livro (QR, passagem, histórico)
├── components/
│   ├── Catalogo.jsx          # hero, métricas, busca, estados e fallback
│   ├── NewBookForm.jsx       # cadastro com validação por campo
│   ├── BookCard.jsx          # cartão de livro do catálogo
│   ├── BannerDemo.jsx        # aviso do modo demonstração
│   ├── DetalheLivro.jsx      # carga do livro/histórico/QR e orquestração
│   ├── QrCard.jsx            # QR SVG, código e copiar
│   ├── PassForm.jsx          # passar adiante com validação e erros de domínio
│   └── HistoryList.jsx       # linha do tempo de passagens
├── lib/
│   ├── api.js                # cliente HTTP, ApiError, extração de erros
│   ├── dados.js              # executar(modo, chamadaApi, chamadaMock)
│   ├── mock.js               # fallback local + pseudo-QR SVG
│   └── format.js             # datas pt-BR, código, iniciais
├── public/favicon.svg
├── next.config.mjs           # output: 'standalone'
├── jsconfig.json             # alias @/* → raiz
├── Dockerfile / .dockerignore
├── .env.example / .gitignore
└── README.md
```

## Páginas
- **`/` — Catálogo**: hero com métricas (livros cadastrados, em circulação, passagens), formulário de cadastro (título, autor, código opcional) que redireciona para a página do livro criado, busca por título/autor/código/leitor, grade de cartões com lombada colorida, chip do dono atual e total de passagens. Estados: esqueleto de carregamento, vazio, sem resultados, erro com tentar novamente.
- **`/livros/[id]` — Detalhe**: cabeçalho com título, autor, dono atual, passagens, data e identificador; cartão do QR (carregamento/erro isolados + copiar código); formulário "Passar adiante"; histórico em linha do tempo. Livro inexistente → estado "Livro não encontrado" com link para o catálogo. Atualizações após cada passagem são silenciosas (sem piscar a página).

## Acessibilidade
- HTML semântico (`header`, `nav`, `main`, `section` com `aria-labelledby`, `article`, `ol`, `dl`), `lang="pt-BR"` e link "Pular para o conteúdo".
- Labels associados, `aria-invalid`/`aria-describedby` nos campos, erros com `role="alert"`, sucesso com `aria-live="polite"`, contagem de resultados e banner com `aria-live`.
- Foco visível (`:focus-visible`), alvos de toque confortáveis, contraste AA no tema claro, respeito a `prefers-reduced-motion`.
- Responsivo: duas colunas no desktop, empilhado em telas menores; grade do catálogo colapsa para uma coluna em celulares.

## Docker
```bash
docker build -t entrelivros-frontend --build-arg NEXT_PUBLIC_API_URL=http://localhost:8000 .
docker run --rm -p 3000:3000 entrelivros-frontend
```
Multi-stage (Node 20 Alpine): `npm install` → `next build` (standalone) → imagem final enxuta rodando `node server.js`. Atenção: dentro do container, `localhost` é o próprio container; use a URL acessível do backend a partir do navegador (ex.: `http://localhost:8000` se o backend estiver publicado na máquina host).

## O que foi verificado
- Conferência manual de imports/exports, sintaxe JSX e nomes de classes CSS usadas pelos componentes.
- Alinhamento dos campos, rotas, códigos de erro e limites com o backend real (`backend/app/models.py`, `service.py`, `main.py`, `README.md`).
- JSONs (`package.json`, `jsconfig.json`, `Contents.json` não se aplica) revisados manualmente.

## O que NÃO foi executado
- `npm install`, `npm run dev`, `npm run build` / `next build` e testes automatizados.
- Build da imagem Docker e teste de integração ao vivo com o backend.
