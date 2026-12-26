"""Regras de negócio do BookCrossing: cadastro de livros e passagem de mãos em mãos."""
from __future__ import annotations

import os
import uuid
from typing import Any

from .erros import ErroDominio
from .models import LivroEntrada, PassagemEntrada
from .storage import agora_iso


def _resumo_livro(livro: dict[str, Any], incluir_historico: bool = False) -> dict[str, Any]:
    livro_id = livro["id"]
    dados: dict[str, Any] = {
        "id": livro_id,
        "titulo": livro["titulo"],
        "autor": livro["autor"],
        "codigoQR": livro["codigoQR"],
        "donoAtual": livro.get("donoAtual"),
        "criadoEm": livro["criadoEm"],
        "totalPassagens": len(livro.get("historico", [])),
        "links": {
            "detalhe": f"/api/livros/{livro_id}",
            "historico": f"/api/livros/{livro_id}/historico",
            "qr": f"/api/livros/{livro_id}/qr",
        },
    }
    if incluir_historico:
        dados["historico"] = list(livro.get("historico", []))
    return dados


class ServicoBookCrossing:
    def __init__(self, repositorio: Any) -> None:
        self.repo = repositorio

    def _obter_ou_erro(self, livro_id: str) -> dict[str, Any]:
        livro = self.repo.obter(livro_id)
        if livro is None:
            raise ErroDominio(404, "LIVRO_NAO_ENCONTRADO", f'livro "{livro_id}" não encontrado')
        return livro

    def health(self) -> dict[str, Any]:
        return {
            "status": "ok",
            "servico": "plataforma-book-crossing",
            "versao": "1.0.0",
            "porta": int(os.environ.get("PORT", "8000")),
            "armazenamento": self.repo.descricao(),
            "totalLivros": len(self.repo.listar()),
        }

    def listar_livros(self) -> dict[str, Any]:
        livros = self.repo.listar()
        itens = [_resumo_livro(livro) for livro in livros]
        return {"total": len(itens), "itens": itens}

    def criar_livro(self, entrada: LivroEntrada) -> dict[str, Any]:
        livro_id = uuid.uuid4().hex[:10]
        codigo = entrada.codigoQR or f"BC-{livro_id.upper()}"
        existente = self.repo.buscar_por_codigo(codigo)
        if existente is not None:
            raise ErroDominio(
                409,
                "CODIGO_QR_EM_USO",
                "já existe um livro com este codigoQR",
                {"livroId": existente["id"]},
            )
        livro = {
            "id": livro_id,
            "titulo": entrada.titulo,
            "autor": entrada.autor,
            "codigoQR": codigo,
            "donoAtual": None,
            "criadoEm": agora_iso(),
            "historico": [],
        }
        self.repo.salvar(livro)
        return _resumo_livro(livro, incluir_historico=True)

    def obter_livro(self, livro_id: str) -> dict[str, Any]:
        return _resumo_livro(self._obter_ou_erro(livro_id), incluir_historico=False)

    def passar(self, livro_id: str, entrada: PassagemEntrada) -> dict[str, Any]:
        livro = self._obter_ou_erro(livro_id)
        if entrada.deUsuario == entrada.paraUsuario:
            raise ErroDominio(422, "MESMO_USUARIO", "deUsuario e paraUsuario devem ser diferentes")
        dono_atual = livro.get("donoAtual")
        if dono_atual is not None and dono_atual != entrada.deUsuario:
            raise ErroDominio(
                409,
                "USUARIO_NAO_POSSUI",
                f'o livro está com "{dono_atual}"; quem entrega deve ser o dono atual',
                {"donoAtual": dono_atual},
            )
        passagem = {
            "id": uuid.uuid4().hex[:10],
            "deUsuario": entrada.deUsuario,
            "paraUsuario": entrada.paraUsuario,
            "local": entrada.local,
            "quando": agora_iso(),
        }
        livro["donoAtual"] = entrada.paraUsuario
        livro.setdefault("historico", []).append(passagem)
        self.repo.salvar(livro)
        return {
            "livroId": livro["id"],
            "titulo": livro["titulo"],
            "donoAtual": livro["donoAtual"],
            "totalPassagens": len(livro["historico"]),
            "passagem": passagem,
        }

    def historico(self, livro_id: str) -> dict[str, Any]:
        livro = self._obter_ou_erro(livro_id)
        historico = list(livro.get("historico", []))
        return {
            "livroId": livro["id"],
            "titulo": livro["titulo"],
            "donoAtual": livro.get("donoAtual"),
            "totalPassagens": len(historico),
            "historico": historico,
        }

    def obter_codigo_qr(self, livro_id: str) -> str:
        livro = self._obter_ou_erro(livro_id)
        return livro["codigoQR"]
