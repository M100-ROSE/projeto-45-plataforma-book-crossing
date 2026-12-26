"""Testes de integração da API BookCrossing (repositório JSON temporário)."""
from __future__ import annotations

import os
import tempfile
from pathlib import Path

from fastapi.testclient import TestClient

os.environ.pop("DATABASE_URL", None)
os.environ["DATA_FILE"] = str(Path(tempfile.gettempdir()) / "projeto45-livros-teste.json")
if Path(os.environ["DATA_FILE"]).exists():
    Path(os.environ["DATA_FILE"]).unlink()

from app.main import app  # noqa: E402

cliente = TestClient(app)


def _criar_livro(**extra):
    corpo = {"titulo": "Dom Casmurro", "autor": "Machado de Assis", **extra}
    return cliente.post("/api/livros", json=corpo)


def _passar(livro_id, de, para, local="Café Central"):
    return cliente.post(
        f"/api/livros/{livro_id}/passar",
        json={"deUsuario": de, "paraUsuario": para, "local": local},
    )


def test_health_usa_json_com_fallback():
    r = cliente.get("/api/health")
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["status"] == "ok"
    assert corpo["servico"] == "plataforma-book-crossing"
    assert corpo["armazenamento"]["tipo"] == "json"
    assert corpo["totalLivros"] == 0


def test_criar_listar_e_detalhar_livro():
    r = _criar_livro()
    assert r.status_code == 201
    livro = r.json()
    assert len(livro["id"]) == 10
    assert livro["codigoQR"] == f"BC-{livro['id'].upper()}"
    assert livro["donoAtual"] is None
    assert livro["totalPassagens"] == 0
    assert livro["historico"] == []

    lista = cliente.get("/api/livros").json()
    assert lista["total"] == 1
    assert lista["itens"][0]["id"] == livro["id"]
    assert "historico" not in lista["itens"][0]

    detalhe = cliente.get(f"/api/livros/{livro['id']}")
    assert detalhe.status_code == 200
    assert detalhe.json()["titulo"] == "Dom Casmurro"


def test_codigo_qr_customizado_unico_e_validacao():
    r = _criar_livro(titulo="1984", autor="George Orwell", codigoQR="bc-1984")
    assert r.status_code == 201
    assert r.json()["codigoQR"] == "BC-1984"

    duplicado = _criar_livro(titulo="Outro", autor="Alguém", codigoQR="BC-1984")
    assert duplicado.status_code == 409
    assert duplicado.json()["erro"]["codigo"] == "CODIGO_QR_EM_USO"

    assert _criar_livro(titulo="", autor="X").status_code == 422
    assert _criar_livro(titulo="X", autor="").status_code == 422
    assert _criar_livro(codigoQR="ab").status_code == 422
    assert _criar_livro(codigoQR="com espaço!").status_code == 422


def test_fluxo_de_passagens_e_historico():
    livro = _criar_livro(titulo="O Pequeno Príncipe", autor="Antoine de Saint-Exupéry").json()
    livro_id = livro["id"]

    # primeira passagem: livro sem dono, qualquer deUsuario pode iniciar o rastro
    p1 = _passar(livro_id, "Ana", "Bruno", "Banco da praça")
    assert p1.status_code == 201
    assert p1.json()["donoAtual"] == "Bruno"
    assert p1.json()["totalPassagens"] == 1
    assert p1.json()["passagem"]["deUsuario"] == "Ana"
    assert p1.json()["passagem"]["paraUsuario"] == "Bruno"
    assert p1.json()["passagem"]["local"] == "Banco da praça"
    assert p1.json()["passagem"]["quando"]

    # Ana tenta passar de novo, mas o livro está com Bruno
    erro = _passar(livro_id, "Ana", "Carla")
    assert erro.status_code == 409
    assert erro.json()["erro"]["codigo"] == "USUARIO_NAO_POSSUI"
    assert erro.json()["erro"]["detalhes"]["donoAtual"] == "Bruno"

    # mesmo usuário não pode entregar para si
    mesmo = _passar(livro_id, "Bruno", "Bruno")
    assert mesmo.status_code == 422
    assert mesmo.json()["erro"]["codigo"] == "MESMO_USUARIO"

    p2 = _passar(livro_id, "Bruno", "Carla", "Biblioteca municipal")
    assert p2.status_code == 201
    assert p2.json()["donoAtual"] == "Carla"
    assert p2.json()["totalPassagens"] == 2

    hist = cliente.get(f"/api/livros/{livro_id}/historico")
    assert hist.status_code == 200
    corpo = hist.json()
    assert corpo["donoAtual"] == "Carla"
    assert corpo["totalPassagens"] == 2
    assert [p["paraUsuario"] for p in corpo["historico"]] == ["Bruno", "Carla"]
    assert corpo["historico"][1]["deUsuario"] == "Bruno"

    detalhe = cliente.get(f"/api/livros/{livro_id}").json()
    assert detalhe["donoAtual"] == "Carla"
    assert detalhe["totalPassagens"] == 2

    assert _passar(livro_id, "Carla", "Davi").json()["totalPassagens"] == 3


def test_validacao_de_passagem_e_404():
    livro = _criar_livro().json()
    url = f"/api/livros/{livro['id']}/passar"

    assert cliente.post(url, json={"deUsuario": "Ana"}).status_code == 422
    assert cliente.post(url, json={"deUsuario": "", "paraUsuario": "Bia", "local": "X"}).status_code == 422
    assert cliente.post(url, json={"deUsuario": "Ana", "paraUsuario": "Bia", "local": " "}).status_code == 422

    assert cliente.get("/api/livros/naoexiste").status_code == 404
    assert cliente.get("/api/livros/naoexiste/historico").status_code == 404
    assert cliente.get("/api/livros/naoexiste/qr").status_code == 404
    assert _passar("naoexiste", "Ana", "Bia").status_code == 404


def test_qr_svg_do_livro():
    livro = _criar_livro(titulo="A Hora da Estrela", autor="Clarice Lispector").json()
    r = cliente.get(f"/api/livros/{livro['id']}/qr")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("image/svg+xml")
    assert r.headers["x-codigo-qr"] == livro["codigoQR"]
    assert r.text.startswith("<svg")
    assert r.text.rstrip().endswith("</svg>")
    assert "<path" in r.text
    # determinístico
    assert cliente.get(f"/api/livros/{livro['id']}/qr").text == r.text


def test_persistencia_json_apos_reiniciar_repositorio():
    from app.storage import JsonLivrosRepository, caminho_dados_padrao

    livro = _criar_livro(titulo="Persistente", autor="Teste").json()
    recarregado = JsonLivrosRepository(caminho_dados_padrao())
    assert recarregado.obter(livro["id"])["titulo"] == "Persistente"
