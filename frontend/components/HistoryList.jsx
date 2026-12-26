import { formatarDataHora, iniciais } from '@/lib/format';

export default function HistoryList({ historico, carregando = false }) {
  const lista = Array.isArray(historico) ? historico : [];

  return (
    <section className="painel" aria-labelledby="titulo-historico">
      <div className="secao__cabecalho secao__cabecalho--compacto">
        <div>
          <p className="painel__sobretitulo">Linha do tempo</p>
          <h2 className="painel__titulo" id="titulo-historico">
            Histórico de passagens
          </h2>
        </div>
        {carregando ? <span className="spinner spinner--escuro" aria-hidden="true" /> : null}
      </div>

      {lista.length === 0 ? (
        carregando ? (
          <div className="timeline-esqueleto" aria-hidden="true">
            <div className="esqueleto esqueleto--linha" />
            <div className="esqueleto esqueleto--linha esqueleto--curta" />
          </div>
        ) : (
          <div className="estado estado--compacto">
            <p className="estado__icone" aria-hidden="true">
              🕰️
            </p>
            <h3 className="estado__titulo">Nenhuma passagem registrada</h3>
            <p className="estado__texto">
              Quando alguém passar este livro adiante, a passagem aparece aqui com data, local e as duas
              pessoas envolvidas.
            </p>
          </div>
        )
      ) : (
        <ol className="timeline">
          {lista.map((passagem, indice) => (
            <li className="timeline__item" key={passagem.id || `${passagem.quando}-${indice}`}>
              <span className="timeline__marcador" aria-hidden="true">
                {indice + 1}
              </span>
              <div className="timeline__conteudo">
                <p className="timeline__rota">
                  <span className="timeline__pessoa">
                    <span className="chip__avatar" aria-hidden="true">
                      {iniciais(passagem.deUsuario)}
                    </span>
                    {passagem.deUsuario}
                  </span>
                  <span className="timeline__seta" aria-hidden="true">
                    →
                  </span>
                  <span className="sr-only">entregou para</span>
                  <span className="timeline__pessoa timeline__pessoa--destaque">
                    <span className="chip__avatar chip__avatar--terracota" aria-hidden="true">
                      {iniciais(passagem.paraUsuario)}
                    </span>
                    {passagem.paraUsuario}
                  </span>
                </p>
                <p className="timeline__local">
                  <span aria-hidden="true">📍</span> {passagem.local}
                </p>
                <p className="timeline__quando">
                  <time dateTime={passagem.quando}>{formatarDataHora(passagem.quando)}</time>
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
