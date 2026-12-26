'use client';

import { useEffect, useId, useState } from 'react';
import * as api from '@/lib/api';
import * as mock from '@/lib/mock';
import { executar } from '@/lib/dados';

export default function PassForm({ modo, livro, onPassado, onAtivouDemo, onConflito }) {
  const idBase = useId();
  const donoAtual = livro.donoAtual || '';

  const [de, setDe] = useState(donoAtual);
  const [para, setPara] = useState('');
  const [local, setLocal] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [sucesso, setSucesso] = useState(null);
  const [enviando, setEnviando] = useState(false);

  // Troca de livro: limpa todo o formulário.
  useEffect(() => {
    setDe(livro.donoAtual || '');
    setPara('');
    setLocal('');
    setErros({});
    setErroGeral(null);
    setSucesso(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livro.id]);

  // O dono mudou (passagem registrada ou conflito): sincroniza quem entrega.
  useEffect(() => {
    setDe(livro.donoAtual || '');
  }, [livro.donoAtual]);

  const alterar = (setter, campo) => (evento) => {
    setter(evento.target.value);
    setErros((atual) => ({ ...atual, [campo]: undefined }));
    setErroGeral(null);
  };

  function validar() {
    const errosNovos = {};
    const deLimpo = (donoAtual || de).trim().replace(/\s+/g, ' ');
    const paraLimpo = para.trim().replace(/\s+/g, ' ');
    const localLimpo = local.trim().replace(/\s+/g, ' ');

    if (!deLimpo) errosNovos.deUsuario = 'Informe quem está entregando o livro.';
    else if (deLimpo.length > 80) errosNovos.deUsuario = 'Use no máximo 80 caracteres.';

    if (!paraLimpo) errosNovos.paraUsuario = 'Informe quem vai receber o livro.';
    else if (paraLimpo.length > 80) errosNovos.paraUsuario = 'Use no máximo 80 caracteres.';
    else if (deLimpo && paraLimpo === deLimpo) {
      errosNovos.paraUsuario = 'Escolha uma pessoa diferente de quem está entregando.';
    }

    if (!localLimpo) errosNovos.local = 'Informe onde a troca aconteceu.';
    else if (localLimpo.length > 120) errosNovos.local = 'Use no máximo 120 caracteres.';

    return { errosNovos, deLimpo, paraLimpo, localLimpo };
  }

  const enviar = async (evento) => {
    evento.preventDefault();
    if (enviando) return;

    setSucesso(null);
    const { errosNovos, deLimpo, paraLimpo, localLimpo } = validar();
    setErros(errosNovos);
    setErroGeral(null);
    if (Object.keys(errosNovos).length > 0) return;

    setEnviando(true);
    try {
      const { dados, modo: novoModo } = await executar(
        modo,
        () =>
          api.passarLivro(livro.id, {
            deUsuario: deLimpo,
            paraUsuario: paraLimpo,
            local: localLimpo,
          }),
        () =>
          mock.mockPassarLivro(livro.id, {
            deUsuario: deLimpo,
            paraUsuario: paraLimpo,
            local: localLimpo,
          }),
      );
      if (novoModo === 'demo' && modo === 'api') onAtivouDemo?.();
      setPara('');
      setLocal('');
      setErros({});
      setSucesso({
        de: dados.passagem?.deUsuario || deLimpo,
        para: dados.passagem?.paraUsuario || paraLimpo,
        local: dados.passagem?.local || localLimpo,
        donoAtual: dados.donoAtual || paraLimpo,
      });
      await onPassado?.(dados);
    } catch (error) {
      if (error instanceof api.ApiError) {
        if (error.campos) setErros((atual) => ({ ...atual, ...error.campos }));
        if (error.codigo === 'USUARIO_NAO_POSSUI') {
          setErroGeral(
            `${error.message}. Atualizamos o dono atual — confira quem está entregando antes de tentar de novo.`,
          );
          await onConflito?.();
        } else {
          setErroGeral(api.mensagemDeErro(error, 'Não foi possível registrar a passagem.'));
        }
      } else {
        setErroGeral(api.mensagemDeErro(error, 'Não foi possível registrar a passagem.'));
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="painel" aria-labelledby="titulo-passar">
      <p className="painel__sobretitulo">Próxima pessoa</p>
      <h2 className="painel__titulo" id="titulo-passar">
        Passar adiante
      </h2>
      <p className="painel__descricao">
        {donoAtual
          ? `O livro está com ${donoAtual}. Só quem está com ele pode registrá-lo para a próxima pessoa.`
          : 'Este livro ainda não tem dono: a primeira passagem pode ser registrada por qualquer pessoa.'}
      </p>

      <form className="form-passagem" onSubmit={enviar} noValidate>
        <div className="form-linha">
          <div className="campo">
            <label className="campo__rotulo" htmlFor={`${idBase}-de`}>
              Quem está entregando <span className="campo__obrigatorio">*</span>
            </label>
            {donoAtual ? (
              <>
                <input
                  id={`${idBase}-de`}
                  className="entrada"
                  type="text"
                  value={donoAtual}
                  readOnly
                  aria-describedby={`${idBase}-de-dica`}
                />
                <p className="campo__dica" id={`${idBase}-de-dica`}>
                  Dono atual do livro (não editável).
                </p>
              </>
            ) : (
              <>
                <input
                  id={`${idBase}-de`}
                  className="entrada"
                  type="text"
                  value={de}
                  onChange={alterar(setDe, 'deUsuario')}
                  maxLength={80}
                  placeholder="Ex.: Ana Souza"
                  autoComplete="off"
                  aria-invalid={Boolean(erros.deUsuario)}
                  aria-describedby={erros.deUsuario ? `${idBase}-de-erro` : undefined}
                />
                {erros.deUsuario ? (
                  <p className="campo__erro" id={`${idBase}-de-erro`}>
                    {erros.deUsuario}
                  </p>
                ) : null}
              </>
            )}
          </div>

          <div className="campo">
            <label className="campo__rotulo" htmlFor={`${idBase}-para`}>
              Quem vai receber <span className="campo__obrigatorio">*</span>
            </label>
            <input
              id={`${idBase}-para`}
              className="entrada"
              type="text"
              value={para}
              onChange={alterar(setPara, 'paraUsuario')}
              maxLength={80}
              placeholder="Ex.: Bruno Lima"
              autoComplete="off"
              aria-invalid={Boolean(erros.paraUsuario)}
              aria-describedby={erros.paraUsuario ? `${idBase}-para-erro` : undefined}
            />
            {erros.paraUsuario ? (
              <p className="campo__erro" id={`${idBase}-para-erro`}>
                {erros.paraUsuario}
              </p>
            ) : null}
          </div>
        </div>

        <div className="campo">
          <label className="campo__rotulo" htmlFor={`${idBase}-local`}>
            Onde aconteceu a troca <span className="campo__obrigatorio">*</span>
          </label>
          <input
            id={`${idBase}-local`}
            className="entrada"
            type="text"
            value={local}
            onChange={alterar(setLocal, 'local')}
            maxLength={120}
            placeholder="Ex.: Café da praça, centro"
            autoComplete="off"
            aria-invalid={Boolean(erros.local)}
            aria-describedby={erros.local ? `${idBase}-local-erro` : undefined}
          />
          {erros.local ? (
            <p className="campo__erro" id={`${idBase}-local-erro`}>
              {erros.local}
            </p>
          ) : null}
        </div>

        {erroGeral ? (
          <p className="alerta alerta--erro" role="alert">
            {erroGeral}
          </p>
        ) : null}

        {sucesso ? (
          <p className="alerta alerta--sucesso" role="status" aria-live="polite">
            <strong>Passagem registrada!</strong> {sucesso.de} → {sucesso.para}, em {sucesso.local}. Agora o
            livro está com {sucesso.donoAtual}.
          </p>
        ) : null}

        <button type="submit" className="botao botao--primario botao--bloco" disabled={enviando}>
          {enviando ? (
            <>
              <span className="spinner" aria-hidden="true" /> Registrando passagem…
            </>
          ) : (
            'Registrar passagem'
          )}
        </button>
      </form>
    </section>
  );
}
