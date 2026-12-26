// Cliente HTTP da API EntreLivros (backend FastAPI do projeto 45).
// URL base definida em NEXT_PUBLIC_API_URL (padrão http://localhost:8000).

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, codigo = null, detalhes = null, campos = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.codigo = codigo;
    this.detalhes = detalhes;
    this.campos = campos;
  }
}

/** Falha de conexão/timeout ou erro interno do servidor → habilita o modo demonstração. */
export function ehFalhaDeConexao(error) {
  return error instanceof ApiError && (error.status === 0 || error.status >= 500);
}

export function mensagemDeErro(error, fallback = 'Não foi possível concluir a operação.') {
  if (error instanceof ApiError) return error.message || fallback;
  if (error?.name === 'AbortError') return 'A operação demorou demais. Tente novamente.';
  return error?.message || fallback;
}

function extrairErro(payload, status) {
  if (payload && typeof payload === 'object') {
    // Erros de domínio: { erro: { codigo, mensagem, detalhes? } }
    if (payload.erro && typeof payload.erro === 'object') {
      return {
        message: payload.erro.mensagem || payload.erro.message || `A API respondeu com erro ${status}.`,
        codigo: payload.erro.codigo || null,
        detalhes: payload.erro.detalhes ?? null,
        campos: null,
      };
    }
    // Validação padrão do FastAPI: { detail: [{ loc, msg }] }
    if (Array.isArray(payload.detail)) {
      const campos = {};
      const partes = [];
      for (const item of payload.detail) {
        const campo = Array.isArray(item?.loc) ? item.loc[item.loc.length - 1] : null;
        const msg = item?.msg || 'valor inválido';
        partes.push(campo ? `${campo}: ${msg}` : msg);
        if (campo) campos[campo] = msg;
      }
      return {
        message: partes.length ? `Dados inválidos — ${partes.join('; ')}` : 'Dados inválidos.',
        codigo: null,
        detalhes: payload.detail,
        campos,
      };
    }
    if (typeof payload.detail === 'string') {
      return { message: payload.detail, codigo: null, detalhes: null, campos: null };
    }
    if (typeof payload.erro === 'string') {
      return { message: payload.erro, codigo: null, detalhes: null, campos: null };
    }
  }
  return { message: `A API respondeu com erro ${status}.`, codigo: null, detalhes: null, campos: null };
}

async function request(path, { method = 'GET', body, timeout = 9000, aceitar = 'json' } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const headers = { Accept: aceitar === 'svg' ? 'image/svg+xml' : 'application/json' };
  let payload;

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: payload,
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!response.ok) {
      let errorPayload = null;
      try {
        errorPayload = await response.json();
      } catch {
        errorPayload = null;
      }
      const { message, codigo, detalhes, campos } = extrairErro(errorPayload, response.status);
      throw new ApiError(message, { status: response.status, codigo, detalhes, campos });
    }

    if (aceitar === 'svg') {
      return await response.text();
    }
    if (response.status === 204) return null;
    const tipo = response.headers.get('content-type') || '';
    if (tipo.includes('application/json')) return await response.json();
    const texto = await response.text();
    return texto || null;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError') {
      throw new ApiError('A API demorou para responder. Verifique se o backend está rodando.', { status: 0 });
    }
    throw new ApiError('Não foi possível conectar à API. Verifique se o backend está rodando.', { status: 0 });
  } finally {
    clearTimeout(timer);
  }
}

const enc = (id) => encodeURIComponent(String(id));

export function listarLivros() {
  return request('/api/livros');
}

export function criarLivro({ titulo, autor, codigoQR }) {
  const body = { titulo, autor };
  if (codigoQR) body.codigoQR = codigoQR;
  return request('/api/livros', { method: 'POST', body });
}

export function obterLivro(id) {
  return request(`/api/livros/${enc(id)}`);
}

export function obterHistorico(id) {
  return request(`/api/livros/${enc(id)}/historico`);
}

export function passarLivro(id, { deUsuario, paraUsuario, local }) {
  return request(`/api/livros/${enc(id)}/passar`, {
    method: 'POST',
    body: { deUsuario, paraUsuario, local },
  });
}

export function obterQrSvg(id) {
  return request(`/api/livros/${enc(id)}/qr`, { aceitar: 'svg' });
}
