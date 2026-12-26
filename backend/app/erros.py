"""Erros de domínio da API BookCrossing."""
from __future__ import annotations

from typing import Any


class ErroDominio(Exception):
    """Erro com status HTTP, código legível por máquina e mensagem."""

    def __init__(self, status: int, codigo: str, mensagem: str, detalhes: Any = None) -> None:
        super().__init__(mensagem)
        self.status = status
        self.codigo = codigo
        self.mensagem = mensagem
        self.detalhes = detalhes
