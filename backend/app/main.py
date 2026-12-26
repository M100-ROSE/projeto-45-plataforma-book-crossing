"""API BookCrossing: rastreia livros físicos que viajam de mãos em mãos."""
from __future__ import annotations

import logging
import os
from typing import Any

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .erros import ErroDominio
from .models import LivroEntrada, PassagemEntrada
from .postgres_storage import criar_repositorio
from .qr_svg import gerar_svg
from .service import ServicoBookCrossing

logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"))
logger = logging.getLogger("bookcrossing")

VERSAO = "1.0.0"
SERVICO = "plataforma-book-crossing"

app = FastAPI(
    title="BookCrossing — Plataforma de Livros Viajantes",
    version=VERSAO,
    description="Cadastre livros físicos com código QR e registre cada passagem de mão em mão.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

servico = ServicoBookCrossing(criar_repositorio())


@app.exception_handler(ErroDominio)
async def tratar_erro_dominio(_request: Request, erro: ErroDominio) -> JSONResponse:
    corpo: dict[str, Any] = {"codigo": erro.codigo, "mensagem": erro.mensagem}
    if erro.detalhes is not None:
        corpo["detalhes"] = erro.detalhes
    return JSONResponse(status_code=erro.status, content={"erro": corpo})


def _obter_ou_404(livro_id: str) -> dict[str, Any]:
    return servico.obter_livro(livro_id)


@app.get("/", tags=["meta"])
def raiz() -> dict[str, Any]:
    return {
        "servico": SERVICO,
        "versao": VERSAO,
        "rotas": [
            "GET /api/health",
            "GET /api/livros",
            "POST /api/livros",
            "GET /api/livros/{id}",
            "POST /api/livros/{id}/passar",
            "GET /api/livros/{id}/historico",
            "GET /api/livros/{id}/qr",
        ],
    }


@app.get("/api/health", tags=["meta"])
def health() -> dict[str, Any]:
    return servico.health()


@app.get("/api/livros", tags=["livros"])
def listar_livros() -> dict[str, Any]:
    return servico.listar_livros()


@app.post("/api/livros", status_code=201, tags=["livros"])
def criar_livro(entrada: LivroEntrada) -> dict[str, Any]:
    return servico.criar_livro(entrada)


@app.get("/api/livros/{livro_id}", tags=["livros"])
def detalhar_livro(livro_id: str) -> dict[str, Any]:
    return _obter_ou_404(livro_id)


@app.post("/api/livros/{livro_id}/passar", status_code=201, tags=["passagens"])
def passar_livro(livro_id: str, entrada: PassagemEntrada) -> dict[str, Any]:
    return servico.passar(livro_id, entrada)


@app.get("/api/livros/{livro_id}/historico", tags=["passagens"])
def historico_livro(livro_id: str) -> dict[str, Any]:
    return servico.historico(livro_id)


@app.get(
    "/api/livros/{livro_id}/qr",
    tags=["livros"],
    response_class=Response,
    responses={200: {"content": {"image/svg+xml": {}}}},
)
def qr_livro(livro_id: str) -> Response:
    codigo = servico.obter_codigo_qr(livro_id)
    return Response(
        content=gerar_svg(codigo),
        media_type="image/svg+xml; charset=utf-8",
        headers={
            "Content-Disposition": f'inline; filename="livro-{livro_id}.svg"',
            "Cache-Control": "no-store",
            "X-Codigo-QR": codigo,
        },
    )
