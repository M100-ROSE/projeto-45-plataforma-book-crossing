export default function BannerDemo({ modo, onTentarApi, onRestaurar, tentando = false }) {
  if (modo !== 'demo') return null;

  return (
    <div className="banner-demo" role="status" aria-live="polite">
      <p className="banner-demo__texto">
        <strong>Modo demonstração.</strong> A API não está conectada; os dados exibidos são simulados e ficam
        salvos apenas neste navegador.
      </p>
      <div className="banner-demo__acoes">
        {onTentarApi ? (
          <button
            type="button"
            className="botao botao--pequeno botao--escuro"
            onClick={onTentarApi}
            disabled={tentando}
          >
            {tentando ? 'Tentando conectar…' : 'Tentar conectar à API'}
          </button>
        ) : null}
        {onRestaurar ? (
          <button
            type="button"
            className="botao botao--pequeno botao--fantasma-escuro"
            onClick={onRestaurar}
            disabled={tentando}
          >
            Restaurar demonstração
          </button>
        ) : null}
      </div>
    </div>
  );
}
