import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="estado" style={{ marginTop: '48px' }}>
      <p className="estado__icone" aria-hidden="true">
        📖
      </p>
      <h1 className="estado__titulo">Página não encontrada</h1>
      <p className="estado__texto">O endereço que você tentou abrir não existe ou foi movido.</p>
      <div className="estado__acoes">
        <Link href="/" className="botao botao--primario botao--pequeno">
          Voltar ao catálogo
        </Link>
      </div>
    </div>
  );
}
