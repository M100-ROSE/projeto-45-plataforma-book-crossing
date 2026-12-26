'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as api from '@/lib/api';
import * as mock from '@/lib/mock';
import { executar } from '@/lib/dados';
import { formatarData, iniciais } from '@/lib/format';
import BannerDemo from './BannerDemo';
import HistoryList from './HistoryList';
import PassForm from './PassForm';
import QrCard from './QrCard';

export default function DetalheLivro({ id }) {
  const router = useRouter();

  const [modo, setModo] = useState('api');
  const [livro, setLivro] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  const [qrSvg, setQrSvg] = useState(null);
  const [qrCarregando, setQrCarregando] = useState(true);
  const [qrErro, setQrErro] = useState(null);
  const [qrTentativa, setQrTentativa] = useState(0);

  // Livro + histórico (sempre tenta a API quando forcarApi = true; cai para o mock se offline)
  const carregarTudo = useCallback(
    async ({ forcarApi = false } = {}) => {
      setCarregando(true);
      setErro(null);
      setNaoEncontrado(false);
      try {
        const base = forcarApi ? 'api' : modo;
        const [rLivro, rHistorico] = await Promise.all([
          executar(
            base,
            () => api.obterLivro(id),
            () => mock.mockObterLivro(id),
          ),
          executar(
            base,
            () => api.obterHistorico(id),
            () => mock.mockObterHistorico(id),
          ),
        ]);
        setModo(rLivro.modo);
        setLivro(rLivro.dados);
        setHistorico(Array.isArray(rHistorico.dados?.historico) ? rHistorico.dados.historico : []);
      } catch (error) {
        if (error instanceof api.ApiError && error.status === 404) {
          setNaoEncontrado(true);
          setErro(error.message);
          setLivro(null);
          setHistorico([]);
        } else {
          setErro(api.mensagemDeErro(error, 'Não foi possível carregar o livro.'));
        }
      } finally {
        setCarregando(false);
      }
    },
    [id, modo],
  );

  // Troca de id: limpa o estado antes de carregar o novo livro.
  useEffect(() => {
    setLivro(null);
    setHistorico([]);
    setModo('api');
    setQrSvg(null);
    setQrErro(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    carregarTudo({ forcarApi: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, tentativa]);

  // QR em SVG (carregado separadamente para não bloquear o restante da página)
  useEffect(() => {
    let ativo = true;
    setQrCarregando(true);
    setQrErro(null);

    (async () => {
      try {
        const { dados } = await executar(
          modo,
          () => api.obterQrSvg(id),
          () => mock.mockObterQrSvg(id),
        );
        if (!ativo) return;
        if (typeof dados === 'string' && dados.includes('<svg')) {
          setQrSvg(dados);
        } else {
          setQrSvg(null);
          setQrErro('A API não retornou um SVG válido para o QR.');
        }
      } catch (error) {
        if (ativo) setQrErro(api.mensagemDeErro(error, 'Não foi possível carregar o QR.'));
      } finally {
        if (ativo) setQrCarregando(false);
      }
    })();

    return () => {
      ativo = false;
    };
  }, [id, modo, qrTentativa]);

  const qrDataUrl = useMemo(() => {
    if (!qrSvg) return null;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`;
  }, [qrSvg]);

  // Atualização silenciosa após uma passagem (não mexe nos estados de carregamento/erro da página)
  const atualizar = useCallback(async () => {
    try {
      const [rLivro, rHistorico] = await Promise.all([
        executar(
          modo,
          () => api.obterLivro(id),
          () => mock.mockObterLivro(id),
        ),
        executar(
          modo,
          () => api.obterHistorico(id),
          () => mock.mockObterHistorico(id),
        ),
      ]);
      setModo(rLivro.modo);
      setLivro(rLivro.dados);
      setHistorico(Array.isArray(rHistorico.dados?.historico) ? rHistorico.dados.historico : []);
    } catch {
      // mantém os dados atuais; o erro da ação já é exibido no formulário
    }
  }, [id, modo]);

  const restaurarDemo = async () => {
    try {
      await mock.mockResetar();
    } catch {
      // ignora falha ao limpar o armazenamento local
    }
    router.push('/');
  };

  // ----- Carregando (primeira carga) -----
  if (carregando && !livro) {
    return (
      <div className="detalhe">
        <Link href="/" className="voltar">
          ← Voltar ao catálogo
        </Link>
        <div className="painel detalhe-esqueleto" aria-busy="true" aria-label="Carregando livro">
          <div className="esqueleto esqueleto--linha esqueleto--curta" />
          <div className="esqueleto esqueleto--titulo" />
          <div className="esqueleto esqueleto--linha" />
          <div className="esqueleto esqueleto--linha esqueleto--curta" />
        </div>
      </div>
    );
  }

  // ----- Erro / não encontrado -----
  if (!livro) {
    return (
      <div className="detalhe">
        <Link href="/" className="voltar">
          ← Voltar ao catálogo
        </Link>
        <div className="estado" role="alert">
          <p className="estado__icone" aria-hidden="true">
            {naoEncontrado ? '🔍' : '⚠️'}
          </p>
          <h1 className="estado__titulo">
            {naoEncontrado ? 'Livro não encontrado' : 'Não foi possível carregar o livro'}
          </h1>
          <p className="estado__texto">{erro || 'Tente novamente em instantes.'}</p>
          <div className="estado__acoes">
            {!naoEncontrado ? (
              <button
                type="button"
                className="botao botao--primario botao--pequeno"
                onClick={() => setTentativa((valor) => valor + 1)}
                disabled={carregando}
              >
                {carregando ? 'Tentando…' : 'Tentar novamente'}
              </button>
            ) : null}
            <Link href="/" className="botao botao--secundario botao--pequeno">
              Ir para o catálogo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const temDono = Boolean(livro.donoAtual);
  const totalPassagens = livro.totalPassagens ?? historico.length;

  return (
    <article className="detalhe">
      <Link href="/" className="voltar">
        ← Voltar ao catálogo
      </Link>

      <BannerDemo
        modo={modo}
        onTentarApi={() => setTentativa((valor) => valor + 1)}
        onRestaurar={restaurarDemo}
        tentando={carregando}
      />

      <header className="painel detalhe-cabecalho">
        <div className="detalhe-cabecalho__principal">
          <p className="hero__selo">Livro em circulação</p>
          <h1 className="detalhe-titulo">{livro.titulo}</h1>
          <p className="detalhe-autor">por {livro.autor}</p>
          <p className="detalhe-dono">
            <span className={`chip ${temDono ? 'chip--dono' : 'chip--livre'}`}>
              <span className="chip__avatar" aria-hidden="true">
                {temDono ? iniciais(livro.donoAtual) : '?'}
              </span>
              {temDono ? `Está com ${livro.donoAtual}` : 'Aguardando o primeiro leitor'}
            </span>
          </p>
        </div>

        <dl className="detalhe-fichas">
          <div className="ficha">
            <dt>Passagens</dt>
            <dd>{totalPassagens}</dd>
          </div>
          <div className="ficha">
            <dt>Cadastrado em</dt>
            <dd>{formatarData(livro.criadoEm)}</dd>
          </div>
          <div className="ficha">
            <dt>Identificador</dt>
            <dd>
              <code>{livro.id}</code>
            </dd>
          </div>
        </dl>
      </header>

      <div className="layout-detalhe">
        <div className="detalhe-coluna">
          <QrCard
            codigo={livro.codigoQR}
            dataUrl={qrDataUrl}
            carregando={qrCarregando}
            erro={qrErro}
            onTentarNovamente={() => setQrTentativa((valor) => valor + 1)}
          />
          <PassForm
            modo={modo}
            livro={livro}
            onPassado={atualizar}
            onConflito={atualizar}
            onAtivouDemo={() => setModo('demo')}
          />
        </div>

        <div className="detalhe-coluna">
          <HistoryList historico={historico} />
        </div>
      </div>
    </article>
  );
}
