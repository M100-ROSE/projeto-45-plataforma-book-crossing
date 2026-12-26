'use client';

import { useEffect, useRef, useState } from 'react';

export default function QrCard({ codigo, dataUrl, carregando, erro, onTentarNovamente }) {
  const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState(false);
  const timerRef = useRef(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const copiar = async () => {
    setErroCopia(false);
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        throw new Error('Área de transferência indisponível');
      }
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiado(false), 2200);
    } catch {
      setErroCopia(true);
    }
  };

  return (
    <section className="painel qr-painel" aria-labelledby="titulo-qr">
      <div className="secao__cabecalho secao__cabecalho--compacto">
        <div>
          <p className="painel__sobretitulo">Para colar na capa</p>
          <h2 className="painel__titulo" id="titulo-qr">
            Código QR
          </h2>
        </div>
      </div>

      <div className="qr-caixa">
        {carregando ? (
          <div className="qr-carregando" role="status" aria-live="polite">
            <span className="spinner spinner--escuro" aria-hidden="true" />
            <span>Gerando QR…</span>
          </div>
        ) : erro ? (
          <div className="qr-erro" role="alert">
            <p>{erro}</p>
            <button type="button" className="botao botao--secundario botao--pequeno" onClick={onTentarNovamente}>
              Tentar novamente
            </button>
          </div>
        ) : dataUrl ? (
          <img
            className="qr-imagem"
            src={dataUrl}
            alt={`Código QR ilustrativo do livro, com o código ${codigo}`}
            width="270"
            height="270"
          />
        ) : null}
      </div>

      <div className="qr-codigo-linha">
        <div>
          <p className="qr-codigo-rotulo">Código do livro</p>
          <p className="qr-codigo">{codigo}</p>
        </div>
        <button type="button" className="botao botao--secundario botao--pequeno" onClick={copiar}>
          {copiado ? 'Copiado!' : 'Copiar código'}
        </button>
      </div>

      <p className="qr-aviso" role="status" aria-live="polite">
        {erroCopia
          ? 'Não foi possível copiar automaticamente. Selecione o código e copie manualmente.'
          : copiado
            ? 'Código copiado para a área de transferência.'
            : 'O QR é um desenho ilustrativo gerado pelo backend (não é escaneável); use o código impresso para identificar o livro.'}
      </p>
    </section>
  );
}
