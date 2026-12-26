'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as api from '@/lib/api';
import * as mock from '@/lib/mock';
import { executar } from '@/lib/dados';
import BannerDemo from './BannerDemo';
import BookCard from './BookCard';
import NewBookForm from './NewBookForm';

export default function Catalogo() {
  const router = useRouter();
  const [modo, setModo] = useState('api');
  const [livros, setLivros] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [carregado, setCarregado] = useState(false);
  const [erro, setErro] = useState(null);
  const [filtro, setFiltro] = useState('');

  const carregar = useCallback(
    async ({ forcarApi = false } = {}) => {
      setCarregando(true);
      setErro(null);
      try {
        const { dados, modo: novoModo } = await executar(
          forcarApi ? 'api' : modo,
          () => api.listarLivros(),
          () => mock.mockListarLivros(),
        );
        setModo(novoModo);
        setLivros(Array.isArray(dados?.itens) ? dados.itens : []);
      } catch (error) {
        setErro(api.mensagemDeErro(error, 'Não foi possível carregar o catálogo.'));
      } finally {
        setCarregando(false);
        setCarregado(true);
      }
    },
    [modo],
  );

  // Carga inicial: tenta a API real e cai para o modo demonstração se necessário.
  useEffect(() => {
    carregar({ forcarApi: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const restaurarDemo = async () => {
    setCarregando(true);
    setErro(null);
    try {
      await mock.mockResetar();
      const dados = await mock.mockListarLivros();
      setModo('demo');
      setLivros(Array.isArray(dados?.itens) ? dados.itens : []);
    } catch (error) {
      setErro(api.mensagemDeErro(error, 'Não foi possível restaurar a demonstração.'));
    } finally {
      setCarregando(false);
      setCarregado(true);
    }
  };

  const metricas = useMemo(() => {
    const totalPassagens = livros.reduce((soma, livro) => soma + (livro.totalPassagens || 0), 0);
    const emCirculacao = livros.filter((livro) => Boolean(livro.donoAtual)).length;
    return { total: livros.length, totalPassagens, emCirculacao };
  }, [livros]);

  const livrosFiltrados = useMemo(() => {
    const termo = filtro.trim().toLowerCase();
    if (!termo) return livros;
    return livros.filter((livro) =>
      [livro.titulo, livro.autor, livro.codigoQR, livro.donoAtual || ''].some((campo) =>
        String(campo).toLowerCase().includes(termo),
      ),
    );
  }, [livros, filtro]);

  const tentarNovamente = () => carregar({ forcarApi: modo === 'api' });

  let conteudo;
  if (!carregado && carregando) {
    conteudo = (
      <div className="grade-livros" aria-busy="true" aria-label="Carregando catálogo">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="esqueleto esqueleto--card" aria-hidden="true" />
        ))}
      </div>
    );
  } else if (erro && livros.length === 0) {
    conteudo = (
      <div className="estado" role="alert">
        <p className="estado__icone" aria-hidden="true">
          📚
        </p>
        <h3 className="estado__titulo">Não foi possível carregar o catálogo</h3>
        <p className="estado__texto">{erro}</p>
        <button type="button" className="botao botao--secundario" onClick={tentarNovamente} disabled={carregando}>
          {carregando ? 'Tentando…' : 'Tentar novamente'}
        </button>
      </div>
    );
  } else if (livros.length === 0) {
    conteudo = (
      <div className="estado">
        <p className="estado__icone" aria-hidden="true">
          🌱
        </p>
        <h3 className="estado__titulo">Nenhum livro cadastrado ainda</h3>
        <p className="estado__texto">
          Seja a primeira pessoa a colocar um livro em circulação: use o formulário de cadastro.
        </p>
      </div>
    );
  } else if (livrosFiltrados.length === 0) {
    conteudo = (
      <div className="estado">
        <p className="estado__icone" aria-hidden="true">
          🔎
        </p>
        <h3 className="estado__titulo">Nenhum livro encontrado</h3>
        <p className="estado__texto">
          Nada corresponde a “{filtro.trim()}”. Tente outro título, autor, código ou nome de leitor.
        </p>
        <button type="button" className="botao botao--secundario" onClick={() => setFiltro('')}>
          Limpar busca
        </button>
      </div>
    );
  } else {
    conteudo = (
      <>
        {erro ? (
          <p className="alerta alerta--erro" role="alert">
            {erro}{' '}
            <button type="button" className="link-botao" onClick={tentarNovamente} disabled={carregando}>
              Tentar novamente
            </button>
          </p>
        ) : null}

        <p className="catalogo__contagem" aria-live="polite">
          {livrosFiltrados.length === livros.length
            ? `${livros.length} ${livros.length === 1 ? 'livro' : 'livros'}`
            : `${livrosFiltrados.length} de ${livros.length} livros`}
          {carregando ? ' • atualizando…' : ''}
        </p>

        <div className="grade-livros">
          {livrosFiltrados.map((livro, indice) => (
            <BookCard key={livro.id} livro={livro} indice={indice} />
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <section className="hero" aria-labelledby="titulo-hero">
        <p className="hero__selo">BookCrossing comunitário</p>
        <h1 className="hero__titulo" id="titulo-hero">
          Livros que viajam <em>de mão em mão</em>.
        </h1>
        <p className="hero__texto">
          Cadastre um exemplar, cole o QR na capa e registre cada passagem. O histórico mostra para onde cada
          livro foi — e quem está lendo agora.
        </p>
        <dl className="hero__metricas" aria-label="Resumo do catálogo">
          <div className="metrica">
            <dt className="metrica__rotulo">Livros cadastrados</dt>
            <dd className="metrica__valor">{carregado ? metricas.total : '—'}</dd>
          </div>
          <div className="metrica">
            <dt className="metrica__rotulo">Em circulação</dt>
            <dd className="metrica__valor">{carregado ? metricas.emCirculacao : '—'}</dd>
          </div>
          <div className="metrica">
            <dt className="metrica__rotulo">Passagens registradas</dt>
            <dd className="metrica__valor">{carregado ? metricas.totalPassagens : '—'}</dd>
          </div>
        </dl>
      </section>

      <BannerDemo
        modo={modo}
        onTentarApi={() => carregar({ forcarApi: true })}
        onRestaurar={restaurarDemo}
        tentando={carregando}
      />

      <div className="layout-catalogo">
        <section className="painel" id="cadastrar" aria-labelledby="titulo-cadastro">
          <p className="painel__sobretitulo">Novo exemplar</p>
          <h2 className="painel__titulo" id="titulo-cadastro">
            Cadastre um livro
          </h2>
          <p className="painel__descricao">
            Leva menos de um minuto. O código e o QR são gerados na hora para você colar na capa.
          </p>
          <NewBookForm
            modo={modo}
            onCriado={(livro) => router.push(`/livros/${livro.id}`)}
            onAtivouDemo={() => setModo('demo')}
          />
        </section>

        <section className="catalogo" aria-labelledby="titulo-catalogo">
          <div className="secao__cabecalho">
            <div>
              <p className="painel__sobretitulo">Em movimento</p>
              <h2 className="secao__titulo" id="titulo-catalogo">
                Catálogo
              </h2>
            </div>
            <div className="busca">
              <label className="sr-only" htmlFor="busca-livros">
                Buscar no catálogo por título, autor, código ou leitor
              </label>
              <input
                id="busca-livros"
                className="entrada entrada--busca"
                type="search"
                placeholder="Buscar por título, autor ou código"
                value={filtro}
                onChange={(evento) => setFiltro(evento.target.value)}
              />
            </div>
          </div>

          {conteudo}
        </section>
      </div>
    </>
  );
}
