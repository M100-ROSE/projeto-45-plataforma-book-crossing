"""Schemas de entrada da API BookCrossing."""
from __future__ import annotations

import re

from pydantic import BaseModel, Field, field_validator

_REGEX_CODIGO = re.compile(r"^[A-Z0-9][A-Z0-9_-]{2,63}$")


def _limpar_texto(valor: str, campo: str, minimo: int, maximo: int) -> str:
    if not isinstance(valor, str):
        raise ValueError(f"{campo} deve ser texto")
    limpo = " ".join(valor.split())
    if len(limpo) < minimo or len(limpo) > maximo:
        raise ValueError(f"{campo} deve ter entre {minimo} e {maximo} caracteres")
    return limpo


class LivroEntrada(BaseModel):
    titulo: str = Field(min_length=1, max_length=200)
    autor: str = Field(min_length=1, max_length=120)
    codigoQR: str | None = Field(default=None, description="Opcional; gerado automaticamente se omitido")

    @field_validator("titulo")
    @classmethod
    def validar_titulo(cls, valor: str) -> str:
        return _limpar_texto(valor, "titulo", 1, 200)

    @field_validator("autor")
    @classmethod
    def validar_autor(cls, valor: str) -> str:
        return _limpar_texto(valor, "autor", 1, 120)

    @field_validator("codigoQR")
    @classmethod
    def validar_codigo(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        codigo = valor.strip().upper()
        if not codigo:
            return None
        if not _REGEX_CODIGO.match(codigo):
            raise ValueError("codigoQR deve ter de 3 a 64 caracteres entre letras, números, '-' e '_'")
        return codigo


class PassagemEntrada(BaseModel):
    deUsuario: str = Field(min_length=1, max_length=80, description="Quem está entregando o livro")
    paraUsuario: str = Field(min_length=1, max_length=80, description="Quem está recebendo o livro")
    local: str = Field(min_length=1, max_length=120, description="Onde a troca aconteceu")

    @field_validator("deUsuario")
    @classmethod
    def validar_de(cls, valor: str) -> str:
        return _limpar_texto(valor, "deUsuario", 1, 80)

    @field_validator("paraUsuario")
    @classmethod
    def validar_para(cls, valor: str) -> str:
        return _limpar_texto(valor, "paraUsuario", 1, 80)

    @field_validator("local")
    @classmethod
    def validar_local(cls, valor: str) -> str:
        return _limpar_texto(valor, "local", 1, 120)
