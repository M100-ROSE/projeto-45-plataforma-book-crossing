import Link from 'next/link';
import { formatarData, iniciais } from '@/lib/format';

export default function BookCard({ livro, indice = 0 }) {
  const temDono = Boolean(livro.donoAtual);
  const passagens = livro.totalPassagens ?? 0;

  return (
    <article className="livro-card" data-variante={indice % 3}>
      <Link href={`/livros/${livro.id}`} className="livro-card__link">
        <span className="livro-card__lombada" aria-hidden="true" />
        <div className="livro-card__corpo">
          <p className="livro-card__codigo">{livro.codigoQR}</p>
          <h3 className="livro-card__titulo">{livro.titulo}</h3>
          <p className="livro-card__autor">{livro.autor}</p>

          <div className="livro-card__rodape">
            <span className={`chip ${temDono ? 'chip--dono' : 'chip--livre'}`}>
              <span className="chip__avatar" aria-hidden="true">
                {temDono ? iniciais(livro.donoAtual) : '?'}
              </span>
              {temDono ? `Com ${livro.donoAtual}` : 'Aguardando 1º leitor'}
            </span>
            <span className="livro-card__passagens">
              {passagens === 0 ? 'Sem passagens' : passagens === 1 ? '1 passagem' : `${passagens} passagens`}
            </span>
          </div>

          <p className="livro-card__data">Cadastrado em {formatarData(livro.criadoEm)}</p>
        </div>
      </Link>
    </article>
  );
}
