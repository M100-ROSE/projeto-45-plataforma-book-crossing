// Fallback simulado (modo demonstração) do BookCrossing.
// Reproduz as regras do backend e persiste os dados em localStorage.
// Usado apenas quando a API real não está acessível.

import { ApiError } from './api';

const CHAVE_STORAGE = 'entrelivros.mock.v1';
const REGEX_CODIGO = /^[A-Z0-9][A-Z0-9_-]{2,63}$/;

let memoriaEmulada = null; // usado se localStorage não estiver disponível

function temStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const teste = '__entrelivros_teste__';
    window.localStorage.setItem(teste, '1');
    window.localStorage.removeItem(teste);
    return true;
  } catch {
    return false;
  }
}

function limparTexto(valor, campo, minimo, maximo) {
  if (typeof valor !== 'string') {
    throw new ApiError(`${campo} deve ser texto`, { status: 422, codigo: 'DADOS_INVALIDOS' });
  }
  const limpo = valor.trim().replace(/\s+/g, ' ');
  if (limpo.length < minimo || limpo.length > maximo) {
    throw new ApiError(`${campo} deve ter entre ${minimo} e ${maximo} caracteres`, {
      status: 422,
      codigo: 'DADOS_INVALIDOS',
      campos: { [campo]: `${campo} deve ter entre ${minimo} e ${maximo} caracteres` },
    });
  }
  return limpo;
}

function gerarId() {
  const aleatorio = Math.floor(Math.random() * 0xffffffff)
    .toString(16)
    .padStart(8, '0');
  const tempo = Date.now().toString(16).slice(-2);
  return `${aleatorio}${tempo}`.slice(0, 10);
}

function diasAtras(dias, horas = 0) {
  return new Date(Date.now() - dias * 86400000 - horas * 3600000).toISOString();
}

function seed() {
  return {
    livros: [
      {
        id: 'domcasmur01',
        titulo: 'Dom Casmurro',
        autor: 'Machado de Assis',
        codigoQR: 'BC-DOMCAS2024',
        donoAtual: 'Marina',
        criadoEm: diasAtras(40),
        historico: [
          {
            id: 'passagem001',
            deUsuario: 'Biblioteca do Bairro',
            paraUsuario: 'Marina',
            local: 'Café Central, centro',
            quando: diasAtras(21, 3),
          },
          {
            id: 'passagem002',
            deUsuario: 'Marina',
            paraUsuario: 'Caio',
            local: 'Praça da Estação',
            quando: diasAtras(9, 5),
          },
        ],
      },
      {
        id: 'horadestrela',
        titulo: 'A Hora da Estrela',
        autor: 'Clarice Lispector',
        codigoQR: 'BC-ESTRELA01',
        donoAtual: null,
        criadoEm: diasAtras(2, 4),
        historico: [],
      },
      {
        id: 'pequenoprinc',
        titulo: 'O Pequeno Príncipe',
        autor: 'Antoine de Saint-Exupéry',
        codigoQR: 'BC-PRINCIPE7',
        donoAtual: 'Rafael',
        criadoEm: diasAtras(30),
        historico: [
          {
            id: 'passagem003',
            deUsuario: 'Rafael',
            paraUsuario: 'Júlia',
            local: 'Feira de livros usados',
            quando: diasAtras(15, 2),
          },
          {
            id: 'passagem004',
            deUsuario: 'Júlia',
            paraUsuario: 'Rafael',
            local: 'Escola Estadual Vila Nova',
            quando: diasAtras(4, 6),
          },
        ],
      },
    ],
  };
}

function clone(valor) {
  return JSON.parse(JSON.stringify(valor));
}

function carregar() {
  if (temStorage()) {
    try {
      const bruto = window.localStorage.getItem(CHAVE_STORAGE);
      if (bruto) {
        const dados = JSON.parse(bruto);
        if (dados && Array.isArray(dados.livros)) return dados;
      }
    } catch {
      // dados corrompidos: recria a partir do seed
    }
  } else if (memoriaEmulada) {
    return clone(memoriaEmulada);
  }

  const inicial = seed();
  salvar(inicial);
  return inicial;
}

function salvar(dados) {
  if (temStorage()) {
    try {
      window.localStorage.setItem(CHAVE_STORAGE, JSON.stringify(dados));
      return;
    } catch {
      // quota cheia etc.: mantém em memória
    }
  }
  memoriaEmulada = clone(dados);
}

function resumo(livro, incluirHistorico = false) {
  const dados = {
    id: livro.id,
    titulo: livro.titulo,
    autor: livro.autor,
    codigoQR: livro.codigoQR,
    donoAtual: livro.donoAtual ?? null,
    criadoEm: livro.criadoEm,
    totalPassagens: (livro.historico || []).length,
    links: {
      detalhe: `/api/livros/${livro.id}`,
      historico: `/api/livros/${livro.id}/historico`,
      qr: `/api/livros/${livro.id}/qr`,
    },
  };
  if (incluirHistorico) dados.historico = clone(livro.historico || []);
  return dados;
}

function buscarLivro(dados, id) {
  const livro = dados.livros.find((item) => item.id === id);
  if (!livro) {
    throw new ApiError(`livro "${id}" não encontrado`, { status: 404, codigo: 'LIVRO_NAO_ENCONTRADO' });
  }
  return livro;
}

// Atraso curto para a UI exercitar estados de carregamento também no modo demonstração.
function esperar(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// MARK: - Operações (espelham os endpoints /api)

export async function mockListarLivros() {
  await esperar(180);
  const dados = carregar();
  const itens = [...dados.livros]
    .sort((a, b) => (a.criadoEm < b.criadoEm ? 1 : -1))
    .map((livro) => resumo(livro));
  return { total: itens.length, itens };
}

export async function mockCriarLivro({ titulo, autor, codigoQR }) {
  await esperar();
  const dados = carregar();

  const tituloLimpo = limparTexto(titulo, 'titulo', 1, 200);
  const autorLimpo = limparTexto(autor, 'autor', 1, 120);

  let codigo = null;
  if (typeof codigoQR === 'string' && codigoQR.trim()) {
    codigo = codigoQR.trim().toUpperCase();
    if (!REGEX_CODIGO.test(codigo)) {
      const msg = "codigoQR deve ter de 3 a 64 caracteres entre letras, números, '-' e '_'";
      throw new ApiError(msg, { status: 422, codigo: 'DADOS_INVALIDOS', campos: { codigoQR: msg } });
    }
  }

  const id = gerarId();
  if (!codigo) codigo = `BC-${id.toUpperCase()}`;

  const existente = dados.livros.find((item) => item.codigoQR === codigo);
  if (existente) {
    throw new ApiError('já existe um livro com este codigoQR', {
      status: 409,
      codigo: 'CODIGO_QR_EM_USO',
      detalhes: { livroId: existente.id },
    });
  }

  const livro = {
    id,
    titulo: tituloLimpo,
    autor: autorLimpo,
    codigoQR: codigo,
    donoAtual: null,
    criadoEm: new Date().toISOString(),
    historico: [],
  };
  dados.livros.push(livro);
  salvar(dados);
  return resumo(livro, true);
}

export async function mockObterLivro(id) {
  await esperar(120);
  const dados = carregar();
  return resumo(buscarLivro(dados, id));
}

export async function mockObterHistorico(id) {
  await esperar(140);
  const dados = carregar();
  const livro = buscarLivro(dados, id);
  const historico = clone(livro.historico || []);
  return {
    livroId: livro.id,
    titulo: livro.titulo,
    donoAtual: livro.donoAtual ?? null,
    totalPassagens: historico.length,
    historico,
  };
}

export async function mockPassarLivro(id, { deUsuario, paraUsuario, local }) {
  await esperar();
  const dados = carregar();
  const livro = buscarLivro(dados, id);

  const de = limparTexto(deUsuario, 'deUsuario', 1, 80);
  const para = limparTexto(paraUsuario, 'paraUsuario', 1, 80);
  const localLimpo = limparTexto(local, 'local', 1, 120);

  if (de === para) {
    throw new ApiError('deUsuario e paraUsuario devem ser diferentes', {
      status: 422,
      codigo: 'MESMO_USUARIO',
      campos: { paraUsuario: 'Escolha uma pessoa diferente de quem está entregando.' },
    });
  }
  if (livro.donoAtual !== null && livro.donoAtual !== de) {
    throw new ApiError(`o livro está com "${livro.donoAtual}"; quem entrega deve ser o dono atual`, {
      status: 409,
      codigo: 'USUARIO_NAO_POSSUI',
      detalhes: { donoAtual: livro.donoAtual },
    });
  }

  const passagem = {
    id: gerarId(),
    deUsuario: de,
    paraUsuario: para,
    local: localLimpo,
    quando: new Date().toISOString(),
  };
  livro.donoAtual = para;
  livro.historico = [...(livro.historico || []), passagem];
  salvar(dados);

  return {
    livroId: livro.id,
    titulo: livro.titulo,
    donoAtual: livro.donoAtual,
    totalPassagens: livro.historico.length,
    passagem: clone(passagem),
  };
}

export async function mockObterQrSvg(id) {
  await esperar(100);
  const dados = carregar();
  const livro = buscarLivro(dados, id);
  return gerarQrIlustrativo(livro.codigoQR);
}

export async function mockResetar() {
  const inicial = seed();
  salvar(inicial);
  memoriaEmulada = clone(inicial);
  return clone(inicial);
}

export function mockQuantidadeLivros() {
  return carregar().livros.length;
}

// MARK: - QR ilustrativo (pseudo-QR determinístico, NÃO escaneável)

function hashFnv(texto) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function gerarQrIlustrativo(codigo) {
  const modulos = 21;
  const celula = 10;
  const margem = 3;
  const lado = (modulos + margem * 2) * celula;

  let estado = hashFnv(`BC|${codigo}`) || 0x9e3779b9;
  const proximo = () => {
    estado ^= (estado << 13) >>> 0;
    estado >>>= 0;
    estado ^= estado >>> 17;
    estado ^= (estado << 5) >>> 0;
    estado >>>= 0;
    return estado;
  };

  const ehFinder = (linha, coluna) =>
    (linha < 7 && coluna < 7) ||
    (linha < 7 && coluna >= modulos - 7) ||
    (linha >= modulos - 7 && coluna < 7);

  const retangulo = (coluna, linha, largura = 1, altura = 1) => {
    const x = (coluna + margem) * celula;
    const y = (linha + margem) * celula;
    return `M${x} ${y}h${largura * celula}v${altura * celula}h${-largura * celula}z`;
  };

  let caminho = '';

  // Padrões localizadores (cantos): anel 7x7 + centro 3x3
  const finders = [
    [0, 0],
    [modulos - 7, 0],
    [0, modulos - 7],
  ];
  for (const [coluna, linha] of finders) {
    caminho += retangulo(coluna, linha, 7, 7);
    caminho += retangulo(coluna + 2, linha + 2, 3, 3);
  }

  // Módulos de dados pseudo-aleatórios, determinísticos por código
  for (let linha = 0; linha < modulos; linha += 1) {
    for (let coluna = 0; coluna < modulos; coluna += 1) {
      if (ehFinder(linha, coluna)) continue;
      const valor = proximo();
      if ((valor & 3) !== 0) {
        caminho += retangulo(coluna, linha);
      }
    }
  }

  const codigoSeguro = String(codigo).replace(/[<>&"]/g, '');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" width="${lado}" height="${lado}" role="img" aria-label="Código QR ilustrativo ${codigoSeguro}">`,
    `<rect width="${lado}" height="${lado}" rx="20" fill="#fbf6ea"/>`,
    `<path d="${caminho}" fill="#1f3d2b"/>`,
    `<rect x="${(margem + 9) * celula}" y="${(margem + 9) * celula}" width="${3 * celula}" height="${3 * celula}" rx="4" fill="#b4552d"/>`,
    '</svg>',
  ].join('');
}
