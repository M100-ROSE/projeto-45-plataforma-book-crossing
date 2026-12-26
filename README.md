# Projeto 45 — Plataforma Book Crossing

Aplicação web (EntreLivros) para rastrear livros físicos que viajam de mãos em mãos: cadastra exemplares com código QR, exibe o QR ilustrativo de cada livro, registra passagens (quem entrega, quem recebe e onde) e mantém o histórico completo de cada exemplar. O backend usa PostgreSQL quando `DATABASE_URL` está definido e o pacote `psycopg` está instalado; caso contrário, persiste em JSON local.

## Stack

| Camada | Tecnologias |
|---|---|
| Front-end | Next.js 14 (App Router, JavaScript), React 18, CSS próprio, standalone no Docker |
| Back-end | Python 3.11+ com FastAPI + Uvicorn, Pydantic (porta **8000**) |
| Persistência | PostgreSQL (opcional) ou arquivo JSON local `backend/data/livros.json` |

## Estrutura de pastas

```
projeto-45-plataforma-book-crossing/
├── README.md
├── .gitignore
├── docker-compose.yml
├── backend/
│   ├── app/                 # main.py, models.py, service.py, storage.py, postgres_storage.py, qr_svg.py, erros.py
│   ├── data/                # .gitkeep (JSON de fallback fica fora do Git)
│   ├── tests/               # pytest (DATA_FILE temporário, sem PostgreSQL)
│   ├── Dockerfile
│   ├── requirements.txt / requirements-postgres.txt / requirements-dev.txt
│   └── README.md
└── frontend/
    ├── app/                 # layout.js, page.js (catálogo), livros/[id]/page.js (detalhe), not-found.js, globals.css
    ├── components/          # Catalogo.jsx, NewBookForm.jsx, BookCard.jsx, DetalheLivro.jsx, QrCard.jsx, PassForm.jsx, HistoryList.jsx, BannerDemo.jsx
    ├── lib/                 # api.js, dados.js, mock.js, format.js
    ├── public/              # favicon.svg
    ├── Dockerfile / .dockerignore
    ├── .env.example / next.config.mjs / jsconfig.json / package.json
    └── README.md
```

## Como rodar localmente

### Back-end (porta 8000)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Documentação interativa: `http://localhost:8000/docs`. Health check: `GET http://localhost:8000/api/health`.

Testes: `pip install -r requirements-dev.txt` e depois `python -m pytest tests -q`.

Para PostgreSQL (opcional): `pip install -r requirements-postgres.txt` e defina `DATABASE_URL=postgresql://usuario:senha@localhost:5432/bookcrossing` (a tabela `livros` é criada automaticamente; se a conexão falhar, a API faz fallback para JSON).

### Front-end (porta 3000 no dev)

```powershell
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:3000`. Opcionalmente copie `.env.example` para `.env` e ajuste `NEXT_PUBLIC_API_URL` (padrão `http://localhost:8000`). Sem o backend, a interface entra em modo demonstração com dados simulados em `localStorage`.

Build de produção: `npm run build` e `npm run start`.

## Docker Compose

```powershell
docker compose up --build
```

| Serviço | Porta no host | Descrição |
|---|---|---|
| `backend` | `8000` | FastAPI/Uvicorn; `PORT=8000` |
| `frontend` | `3000` | Next.js standalone buildado com `NEXT_PUBLIC_API_URL=http://localhost:8000` |

Front em `http://localhost:3000`, API em `http://localhost:8000`. Para o caminho PostgreSQL, veja o serviço `postgres` e o `DATABASE_URL` comentados no `docker-compose.yml` (requer a imagem com `requirements-postgres.txt`).

## Variáveis de ambiente principais

| Serviço | Variável | Padrão | Descrição |
|---|---|---|---|
| backend | `PORT` | `8000` | Porta HTTP (usada no Docker) |
| backend | `DATABASE_URL` | — | String de conexão PostgreSQL (opcional; exige `psycopg`) |
| backend | `DATA_FILE` | `backend/data/livros.json` | JSON de fallback; `memoria` desativa a persistência |
| backend | `CORS_ORIGINS` | `*` | Origens permitidas, separadas por vírgula |
| frontend | `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | URL base do backend (embutida no build) |

> `NEXT_PUBLIC_API_URL` é resolvida pelo **navegador**; em Docker, `localhost` é a máquina host, então mantenha `http://localhost:8000`.

## O que foi testado

- **Back-end:** testes executados com sucesso — `python -m pytest tests -q`: **7 passando** (`DATA_FILE` temporário, sem PostgreSQL; o pacote opcional `psycopg` não estava instalado), conforme o README interno do backend.
- **Front-end:** não foi buildado nem executado (`npm install`, `npm run build`, `npm run dev` não rodaram); houve apenas conferência estática de imports/exports, sintaxe JSX e alinhamento do contrato com o backend, conforme o README interno do frontend.
- **Docker:** as imagens e o `docker compose up --build` deste repositório **não foram executados**.
- **Caminhos opcionais não exercitados:** a persistência real em PostgreSQL (`DATABASE_URL` + `psycopg`) não foi executada; o QR gerado pelo backend é um desenho pseudo-QR ilustrativo (não escaneável) e não houve validação de leitura por câmera.

## READMEs internos

- [Backend — API FastAPI](backend/README.md)
- [Frontend — EntreLivros (Next.js)](frontend/README.md)
