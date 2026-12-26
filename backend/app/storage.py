"""Repositório JSON (arquivo local) para livros e histórico de passagens."""
from __future__ import annotations

import json
import os
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DIRETORIO_DADOS = Path(__file__).resolve().parent.parent / "data"


def agora_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def caminho_dados_padrao() -> Path:
    return Path(os.environ.get("DATA_FILE") or (DIRETORIO_DADOS / "livros.json"))


class JsonLivrosRepository:
    """Persistência em JSON com lock de thread e escrita atômica."""

    tipo = "json"

    def __init__(self, caminho: str | Path | None = None) -> None:
        self.caminho: Path | None = Path(caminho) if caminho else None
        self._lock = threading.RLock()
        self._livros: dict[str, dict[str, Any]] = {}
        self._carregar()

    def _carregar(self) -> None:
        if self.caminho is None or not self.caminho.exists():
            return
        try:
            bruto = json.loads(self.caminho.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return
        itens = bruto.get("livros", {}) if isinstance(bruto, dict) else {}
        if isinstance(itens, dict):
            self._livros = itens

    def _persistir(self) -> None:
        if self.caminho is None:
            return
        self.caminho.parent.mkdir(parents=True, exist_ok=True)
        temporario = self.caminho.with_suffix(self.caminho.suffix + ".tmp")
        temporario.write_text(
            json.dumps({"livros": self._livros}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        os.replace(temporario, self.caminho)

    def listar(self) -> list[dict[str, Any]]:
        with self._lock:
            return sorted(
                (json.loads(json.dumps(livro)) for livro in self._livros.values()),
                key=lambda livro: livro.get("criadoEm", ""),
                reverse=True,
            )

    def obter(self, livro_id: str) -> dict[str, Any] | None:
        with self._lock:
            livro = self._livros.get(livro_id)
            return json.loads(json.dumps(livro)) if livro else None

    def buscar_por_codigo(self, codigo_qr: str) -> dict[str, Any] | None:
        with self._lock:
            for livro in self._livros.values():
                if livro.get("codigoQR") == codigo_qr:
                    return json.loads(json.dumps(livro))
            return None

    def salvar(self, livro: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            self._livros[livro["id"]] = json.loads(json.dumps(livro))
            self._persistir()
            return json.loads(json.dumps(livro))

    def descricao(self) -> dict[str, Any]:
        return {"tipo": "json", "arquivo": self.caminho.name if self.caminho else "memoria"}


def criar_repositorio_json() -> JsonLivrosRepository:
    """DATA_FILE="memoria" desativa a persistência em disco."""
    valor = os.environ.get("DATA_FILE", "").strip()
    if valor.lower() == "memoria":
        return JsonLivrosRepository(None)
    return JsonLivrosRepository(caminho_dados_padrao())
