const formatadorDataHora = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const formatadorData = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

function parseData(iso) {
  if (!iso) return null;
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? null : data;
}

export function formatarDataHora(iso) {
  const data = parseData(iso);
  if (!data) return '—';
  return formatadorDataHora.format(data).replace('.', '');
}

export function formatarData(iso) {
  const data = parseData(iso);
  if (!data) return '—';
  return formatadorData.format(data).replace('.', '');
}

export function normalizarCodigo(valor) {
  return String(valor || '')
    .trim()
    .toUpperCase();
}

/** Valida o código QR opcional no mesmo formato aceito pelo backend. */
export const REGEX_CODIGO_QR = /^[A-Z0-9][A-Z0-9_-]{2,63}$/;

export function iniciais(nome) {
  const partes = String(nome || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}
