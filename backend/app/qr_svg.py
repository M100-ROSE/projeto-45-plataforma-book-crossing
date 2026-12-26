"""Gerador de SVG estilizado (pseudo-QR determinístico) para o código do livro."""
from __future__ import annotations

import hashlib

TAMANHO = 25
BORDA = 4
COR = "#1B1B1B"
FUNDO = "#FFFFFF"


def _matriz(codigo: str) -> list[list[bool]]:
    n = TAMANHO
    matriz = [[False] * n for _ in range(n)]

    def reservado(r: int, c: int) -> bool:
        return (
            (r < 8 and c < 8)
            or (r < 8 and c >= n - 8)
            or (r >= n - 8 and c < 8)
            or r == 6
            or c == 6
        )

    def marcador(r0: int, c0: int) -> None:
        for dr in range(7):
            for dc in range(7):
                borda_ = dr in (0, 6) or dc in (0, 6)
                centro = 2 <= dr <= 4 and 2 <= dc <= 4
                matriz[r0 + dr][c0 + dc] = borda_ or centro

    marcador(0, 0)
    marcador(0, n - 7)
    marcador(n - 7, 0)
    for i in range(8, n - 8):
        matriz[6][i] = i % 2 == 0
        matriz[i][6] = i % 2 == 0

    fluxo = hashlib.sha256(("bookcrossing:" + codigo).encode("utf-8")).digest()
    indice = 0
    for r in range(n):
        for c in range(n):
            if reservado(r, c):
                continue
            if indice > 0 and indice % 8 == 0:
                fluxo = hashlib.sha256(fluxo + codigo.encode("utf-8")).digest()
            matriz[r][c] = bool((fluxo[(indice // 8) % len(fluxo)] >> (indice % 8)) & 1)
            indice += 1

    largura = n + 2 * BORDA
    saida = [[False] * largura for _ in range(largura)]
    for r in range(n):
        for c in range(n):
            saida[r + BORDA][c + BORDA] = matriz[r][c]
    return saida


def gerar_svg(codigo: str) -> str:
    """Gera um SVG (viewBox em módulos) com o padrão visual do código informado."""
    matriz = _matriz(codigo)
    lado = len(matriz)
    caminho: list[str] = []
    for r, linha in enumerate(matriz):
        c = 0
        while c < lado:
            if linha[c]:
                inicio = c
                while c < lado and linha[c]:
                    c += 1
                caminho.append(f"M{inicio} {r}h{c - inicio}v1h-{c - inicio}z")
            else:
                c += 1
    codigo_escapado = (
        codigo.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {lado} {lado + 3}" '
        f'shape-rendering="crispEdges" role="img" aria-label="Código QR de {codigo_escapado}">'
        f'<title>{codigo_escapado}</title>'
        f'<rect width="{lado}" height="{lado}" fill="{FUNDO}"/>'
        f'<path fill="{COR}" d="{"".join(caminho)}"/>'
        f'<text x="{lado / 2:.1f}" y="{lado + 2}" font-family="monospace" font-size="2" '
        f'text-anchor="middle" fill="{COR}">{codigo_escapado}</text>'
        f"</svg>"
    )
