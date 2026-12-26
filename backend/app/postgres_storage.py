"""Repositório PostgreSQL opcional (psycopg 3).

Usado somente quando DATABASE_URL está definido E o pacote `psycopg` está
instalado (`pip install -r requirements-postgres.txt`). Caso contrário, a API
cai automaticamente para o repositório JSON.
"""
from __future__ import annotations

import json
import threading
from typing import Any

TABELA = "livros"
DDL = f"""
CREATE TABLE IF NOT EXISTS {TABELA} (
    id TEXT PRIMARY KEY,
    titulo TEXT NOT NULL,
    autor TEXT NOT NULL,
    codigo_qr TEXT NOT NULL UNIQUE,
    dono_atual TEXT,
    criado_em TEXT NOT NULL,
    historico JSONB NOT NULL DEFAULT '[]'::jsonb
)
"""


class PostgresLivrosRepository:
    """Implementação com a mesma interface de `JsonLivrosRepository`."""

    tipo = "postgresql"

    def __init__(self, database_url: str) -> None:
        import psycopg  # import tardio: dependência opcional
        from psycopg.rows import dict_row

        self._psycopg = psycopg
        self._conexao = psycopg.connect(database_url, row_factory=dict_row, connect_timeout=5)
        self._lock = threading.RLock()
        with self._lock:
            with self._conexao.cursor() as cur:
                cur.execute(DDL)
            self._conexao.commit()

    @staticmethod
    def _linha_para_livro(linha: dict[str, Any]) -> dict[str, Any]:
        historico = linha.get("historico")
        if isinstance(historico, str):
            historico = json.loads(historico)
        return {
            "id": linha["id"],
            "titulo": linha["titulo"],
            "autor": linha["autor"],
            "codigoQR": linha["codigo_qr"],
            "donoAtual": linha["dono_atual"],
            "criadoEm": linha["criado_em"],
            "historico": historico or [],
        }

    def listar(self) -> list[dict[str, Any]]:
        with self._lock:
            with self._conexao.cursor() as cur:
                cur.execute(
                    f"SELECT id, titulo, autor, codigo_qr, dono_atual, criado_em, historico "
                    f"FROM {TABELA} ORDER BY criado_em DESC"
                )
                linhas = cur.fetchall()
        return [self._linha_para_livro(linha) for linha in linhas]

    def obter(self, livro_id: str) -> dict[str, Any] | None:
        with self._lock:
            with self._conexao.cursor() as cur:
                cur.execute(
                    f"SELECT id, titulo, autor, codigo_qr, dono_atual, criado_em, historico "
                    f"FROM {TABELA} WHERE id = %s",
                    (livro_id,),
                )
                linha = cur.fetchone()
        return self._linha_para_livro(linha) if linha else None

    def buscar_por_codigo(self, codigo_qr: str) -> dict[str, Any] | None:
        with self._lock:
            with self._conexao.cursor() as cur:
                cur.execute(
                    f"SELECT id, titulo, autor, codigo_qr, dono_atual, criado_em, historico "
                    f"FROM {TABELA} WHERE codigo_qr = %s",
                    (codigo_qr,),
                )
                linha = cur.fetchone()
        return self._linha_para_livro(linha) if linha else None

    def salvar(self, livro: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            with self._conexao.cursor() as cur:
                cur.execute(
                    f"""
                    INSERT INTO {TABELA} (id, titulo, autor, codigo_qr, dono_atual, criado_em, historico)
                    VALUES (%s, %s, %s, %s, %s, %s, %s::jsonb)
                    ON CONFLICT (id) DO UPDATE SET
                        titulo = EXCLUDED.titulo,
                        autor = EXCLUDED.autor,
                        codigo_qr = EXCLUDED.codigo_qr,
                        dono_atual = EXCLUDED.dono_atual,
                        historico = EXCLUDED.historico
                    """,
                    (
                        livro["id"],
                        livro["titulo"],
                        livro["autor"],
                        livro["codigoQR"],
                        livro.get("donoAtual"),
                        livro["criadoEm"],
                        json.dumps(livro.get("historico", []), ensure_ascii=False),
                    ),
                )
            self._conexao.commit()
        return json.loads(json.dumps(livro))

    def descricao(self) -> dict[str, Any]:
        return {"tipo": "postgresql", "tabela": TABELA}

    def fechar(self) -> None:
        self._conexao.close()


def criar_repositorio(database_url: str | None = None) -> Any:
    """Escolhe PostgreSQL (DATABASE_URL + psycopg) ou JSON como fallback."""
    import logging
    import os

    logger = logging.getLogger("bookcrossing")
    url = database_url if database_url is not None else os.environ.get("DATABASE_URL", "").strip()
    if url:
        try:
            repositorio = PostgresLivrosRepository(url)
            logger.info("BookCrossing usando PostgreSQL")
            return repositorio
        except Exception as exc:  # psycopg ausente, conexão recusada etc.
            # nunca logar a URL (contém credenciais)
            logger.warning("DATABASE_URL definido, mas PostgreSQL indisponível (%s); usando JSON.", type(exc).__name__)
    return _json_repo()


def _json_repo() -> Any:
    from .storage import criar_repositorio_json

    return criar_repositorio_json()
