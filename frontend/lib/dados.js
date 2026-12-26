import { ApiError, ehFalhaDeConexao } from './api';

/**
 * Executa uma chamada à API real e, se a falha for de conexão (ou 5xx),
 * repete a operação no modo demonstração. Retorna `{ dados, modo }`,
 * onde `modo` é 'api' ou 'demo'.
 *
 * Erros de domínio/validação (4xx) NÃO acionam o fallback — são propagados.
 *
 * @param {'api'|'demo'} modoAtual
 * @param {() => Promise<any>} chamadaApi
 * @param {() => Promise<any>} chamadaMock
 */
export async function executar(modoAtual, chamadaApi, chamadaMock) {
  if (modoAtual === 'demo') {
    return { dados: await chamadaMock(), modo: 'demo' };
  }
  try {
    return { dados: await chamadaApi(), modo: 'api' };
  } catch (error) {
    if (ehFalhaDeConexao(error)) {
      return { dados: await chamadaMock(), modo: 'demo' };
    }
    throw error;
  }
}

export function ehErroDeConexao(error) {
  return ehFalhaDeConexao(error);
}

export { ApiError };

export const MENSAGEM_DEMO =
  'A API não está conectada; os dados exibidos são de demonstração e ficam salvos apenas neste navegador.';
