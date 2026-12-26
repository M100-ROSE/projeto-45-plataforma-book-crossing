import Link from 'next/link';
import './globals.css';

export const metadata = {
  title: {
    default: 'EntreLivros — BookCrossing',
    template: '%s · EntreLivros',
  },
  description:
    'Cadastre livros, gere o código QR para colar na capa e acompanhe cada passagem de mão em mão.',
  icons: { icon: '/favicon.svg' },
};

export const viewport = {
  themeColor: '#1f3d2b',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        <a className="pular-link" href="#conteudo">
          Pular para o conteúdo
        </a>

        <header className="site-header">
          <div className="site-header__inner">
            <Link href="/" className="marca" aria-label="EntreLivros — página inicial">
              <span className="marca__icone" aria-hidden="true">
                <svg viewBox="0 0 64 64" width="34" height="34" focusable="false">
                  <rect width="64" height="64" rx="14" fill="#1f3d2b" />
                  <path d="M14 18c7-2.5 12-2.5 18 1v28c-6-3.5-11-3.5-18-1V18Z" fill="#f7f1e3" />
                  <path d="M50 18c-7-2.5-12-2.5-18 1v28c6-3.5 11-3.5 18-1V18Z" fill="#e9dcc0" />
                  <path d="M32 19v28" stroke="#b4552d" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </span>
              <span className="marca__texto">
                Entre<strong>Livros</strong>
              </span>
            </Link>

            <nav className="nav" aria-label="Navegação principal">
              <Link href="/">Catálogo</Link>
              <Link href="/#cadastrar">Cadastrar livro</Link>
            </nav>
          </div>
        </header>

        <main id="conteudo" className="pagina" tabIndex={-1}>
          {children}
        </main>

        <footer className="rodape">
          <p>
            EntreLivros · BookCrossing comunitário — livros físicos rastreados por código QR, de mão em mão.
          </p>
        </footer>
      </body>
    </html>
  );
}
