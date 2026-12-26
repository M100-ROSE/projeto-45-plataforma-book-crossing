'use client';

import { useId, useState } from 'react';
import * as api from '@/lib/api';
import * as mock from '@/lib/mock';
import { executar } from '@/lib/dados';
import { normalizarCodigo, REGEX_CODIGO_QR } from '@/lib/format';

const VAZIO = { titulo: '', autor: '', codigoQR: '' };

function validar(valores) {
  const erros = {};
  const titulo = valores.titulo.trim().replace(/\s+/g, ' ');
  const autor = valores.autor.trim().replace(/\s+/g, ' ');
  const codigo = normalizarCodigo(valores.codigoQR);

  if (titulo.length < 1) erros.titulo = 'Informe o título do livro.';
  else if (titulo.length > 200) erros.titulo = 'O título pode ter até 200 caracteres.';

  if (autor.length < 1) erros.autor = 'Informe o autor do livro.';
  else if (autor.length > 120) erros.autor = 'O autor pode ter até 120 caracteres.';

  if (codigo && !REGEX_CODIGO_QR.test(codigo)) {
    erros.codigoQR = "Use de 3 a 64 caracteres: letras, números, '-' ou '_'.";
  }

  return { erros, titulo, autor, codigo };
}

export default function NewBookForm({ modo, onCriado, onAtivouDemo }) {
  const [valores, setValores] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const idBase = useId();

  const alterar = (campo) => (evento) => {
    const valor = evento.target.value;
    setValores((atual) => ({ ...atual, [campo]: valor }));
    setErros((atual) => ({ ...atual, [campo]: undefined }));
    setErroGeral(null);
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    if (enviando) return;

    const { erros: novosErros, titulo, autor, codigo } = validar(valores);
    setErros(novosErros);
    setErroGeral(null);
    if (Object.keys(novosErros).length > 0) return;

    setEnviando(true);
    try {
      const { dados, modo: novoModo } = await executar(
        modo,
        () => api.criarLivro({ titulo, autor, codigoQR: codigo || undefined }),
        () => mock.mockCriarLivro({ titulo, autor, codigoQR: codigo || undefined }),
      );
      if (novoModo === 'demo' && modo === 'api') onAtivouDemo?.();
      setValores(VAZIO);
      onCriado(dados);
    } catch (error) {
      if (error instanceof api.ApiError && error.campos) {
        setErros((atual) => ({ ...atual, ...error.campos }));
      }
      setErroGeral(api.mensagemDeErro(error, 'Não foi possível cadastrar o livro.'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="form-livro" onSubmit={enviar} noValidate aria-labelledby={`${idBase}-titulo`}>
      <div className="campo">
        <label className="campo__rotulo" htmlFor={`${idBase}-titulo-input`}>
          Título <span className="campo__obrigatorio">*</span>
        </label>
        <input
          id={`${idBase}-titulo-input`}
          className="entrada"
          type="text"
          name="titulo"
          value={valores.titulo}
          onChange={alterar('titulo')}
          maxLength={200}
          placeholder="Ex.: Dom Casmurro"
          autoComplete="off"
          required
          aria-invalid={Boolean(erros.titulo)}
          aria-describedby={erros.titulo ? `${idBase}-titulo-erro` : undefined}
        />
        {erros.titulo ? (
          <p className="campo__erro" id={`${idBase}-titulo-erro`}>
            {erros.titulo}
          </p>
        ) : null}
      </div>

      <div className="campo">
        <label className="campo__rotulo" htmlFor={`${idBase}-autor`}>
          Autor <span className="campo__obrigatorio">*</span>
        </label>
        <input
          id={`${idBase}-autor`}
          className="entrada"
          type="text"
          name="autor"
          value={valores.autor}
          onChange={alterar('autor')}
          maxLength={120}
          placeholder="Ex.: Machado de Assis"
          autoComplete="off"
          required
          aria-invalid={Boolean(erros.autor)}
          aria-describedby={erros.autor ? `${idBase}-autor-erro` : undefined}
        />
        {erros.autor ? (
          <p className="campo__erro" id={`${idBase}-autor-erro`}>
            {erros.autor}
          </p>
        ) : null}
      </div>

      <div className="campo">
        <label className="campo__rotulo" htmlFor={`${idBase}-codigo`}>
          Código QR <span className="campo__opcional">(opcional)</span>
        </label>
        <input
          id={`${idBase}-codigo`}
          className="entrada entrada--codigo"
          type="text"
          name="codigoQR"
          value={valores.codigoQR}
          onChange={alterar('codigoQR')}
          maxLength={64}
          placeholder="BC-MEU-LIVRO-01"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={Boolean(erros.codigoQR)}
          aria-describedby={erros.codigoQR ? `${idBase}-codigo-erro` : `${idBase}-codigo-dica`}
        />
        {erros.codigoQR ? (
          <p className="campo__erro" id={`${idBase}-codigo-erro`}>
            {erros.codigoQR}
          </p>
        ) : (
          <p className="campo__dica" id={`${idBase}-codigo-dica`}>
            Em branco, geramos um código <code>BC-…</code> automaticamente. Letras viram maiúsculas.
          </p>
        )}
      </div>

      {erroGeral ? (
        <p className="alerta alerta--erro" role="alert">
          {erroGeral}
        </p>
      ) : null}

      <button type="submit" className="botao botao--primario botao--bloco" disabled={enviando}>
        {enviando ? (
          <>
            <span className="spinner" aria-hidden="true" /> Cadastrando…
          </>
        ) : (
          'Cadastrar e gerar QR'
        )}
      </button>

      <p className="campo__dica">
        Ao cadastrar, você é levado para a página do livro com o QR ilustrativo e o formulário para passar
        adiante.
      </p>
    </form>
  );
}
