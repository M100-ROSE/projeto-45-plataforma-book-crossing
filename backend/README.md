# Backend — Plataforma BookCrossing

API FastAPI (Python) para rastrear livros físicos que viajam de mãos em mãos: cadastro com código QR, registro de passagens e histórico completo.

## Requisitos
- Python 3.11+ (testado em 3.14)
- PostgreSQL é **opcional**

## Instalação e execução
```bash
cd backend
python -m venv .venv && .venv\Scripts\activate    # Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port %PORT%        # padrão 8000
```
Docs em `http://localhost:8000/docs`.

### Armazenamento
- **Sem `DATABASE_URL`** (padrão): JSON em `backend/data/livros.json` (`DATA_FILE` altera o caminho; `DATA_FILE=memoria` = só memória).
- **Com `DATABASE_URL`**: usa PostgreSQL se o pacote opcional `psycopg` estiver instalado (`pip install -r requirements-postgres.txt`). A tabela `livros` é criada automaticamente. Se a conexão falhar (ou `psycopg` faltar), a API registra um aviso **sem expor credenciais** e faz fallback para JSON.

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `8000` | Porta informada em `/api/health` e usada no Docker |
| `DATABASE_URL` | — | String de conexão PostgreSQL (ex.: `postgresql://user:senha@host:5432/bookcrossing`) |
| `DATA_FILE` | `backend/data/livros.json` | Arquivo JSON de fallback; `memoria` desativa persistência |
| `CORS_ORIGINS` | `*` | Origens permitidas separadas por vírgula |

## Regras de negócio
- Ao cadastrar sem `codigoQR`, gera `BC-<ID_EM_MAIÚSCULAS>`. Códigos são normalizados para maiúsculas e únicos (`409 CODIGO_QR_EM_USO`).
- Um livro começa sem dono (`donoAtual: null`). A **primeira passagem** pode ser feita por qualquer `deUsuario`.
- Nas passagens seguintes, `deUsuario` precisa ser o `donoAtual`; senão `409 USUARIO_NAO_POSSUI` (com `detalhes.donoAtual`).
- `deUsuario` e `paraUsuario` devem ser diferentes (`422 MESMO_USUARIO`).
- Cada passagem registra `{id, deUsuario, paraUsuario, local, quando}` no histórico e atualiza `donoAtual = paraUsuario`.

## Rotas
| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/health` | `{status, servico, versao, porta, armazenamento:{tipo,...}, totalLivros}` |
| GET | `/api/livros` | `{total, itens:[LivroResumo]}` (mais recentes primeiro) |
| POST | `/api/livros` | Corpo `{titulo, autor, codigoQR?}`. Retorna `201` com o livro incluindo `historico`. |
| GET | `/api/livros/{id}` | `LivroResumo` |
| POST | `/api/livros/{id}/passar` | Corpo `{deUsuario, paraUsuario, local}`. Retorna `201` com `{livroId, titulo, donoAtual, totalPassagens, passagem}`. |
| GET | `/api/livros/{id}/historico` | `{livroId, titulo, donoAtual, totalPassagens, historico[]}` (ordem cronológica) |
| GET | `/api/livros/{id}/qr` | SVG do código (`image/svg+xml`), header `X-Codigo-QR`. Desenho determinístico pseudo-QR estilizado (não é QR escaneável). |

### LivroResumo
```json
{
  "id": "a1b2c3d4e5",
  "titulo": "Dom Casmurro",
  "autor": "Machado de Assis",
  "codigoQR": "BC-A1B2C3D4E5",
  "donoAtual": "Bruno",
  "criadoEm": "2026-12-26T12:00:00.000Z",
  "totalPassagens": 1,
  "links": {
    "detalhe": "/api/livros/a1b2c3d4e5",
    "historico": "/api/livros/a1b2c3d4e5/historico",
    "qr": "/api/livros/a1b2c3d4e5/qr"
  }
}
```
`POST /api/livros` inclui também `historico: []`.

### Erros
Erros de domínio: `{"erro":{"codigo":"...","mensagem":"...","detalhes?":...}}`
- `404 LIVRO_NAO_ENCONTRADO`, `409 CODIGO_QR_EM_USO`, `409 USUARIO_NAO_POSSUI`, `422 MESMO_USUARIO`
- Validação de entrada usa o formato padrão do FastAPI (`422 {"detail":[...]}`).

## Testes
```bash
pip install -r requirements-dev.txt
python -m pytest tests -q
```
Os testes usam um `DATA_FILE` temporário e não precisam de PostgreSQL.

## Docker
```bash
docker build -t bookcrossing-backend .
docker run --rm -p 8000:8000 bookcrossing-backend
# com PostgreSQL:
# docker run --rm -p 8000:8000 -e DATABASE_URL=postgresql://... bookcrossing-backend
```
