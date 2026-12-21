/* ---------- Homologação Acessórias: token, sanitização de PDF, envio e consulta em lote ---------- */

const HOMOLOG_ENDPOINT = '/api/econtinuo';
const SESSION_ENDPOINT = '/api/session';
const CNPJ_TESTE_PADRAO = 'ML.R1G.YEG/0001-50';
const ROTACAO_MAX_DOCS = 10;

// Quando true e o PDF tiver texto extraído, gera um PDF em memória substituindo todos os identificadores por dados de teste
let usarPdfSanitizado = true;
let HOMOLOG_TOKEN_INVALID = false;
let HOMOLOG_SESSION_ACTIVE = false;

// Estado em memória da sessão: reinicia automaticamente ao fechar ou recarregar a página,
// e rotaciona a cada ROTACAO_MAX_DOCS (10) documentos consultados.
let HOMOLOG_SESSION_IDS = null;
let HOMOLOG_SESSION_COUNT = 0;

function getHomologToken() {
  return '';
}

async function initHomologSession(fetchImpl) {
  const fn = fetchImpl || fetch;
  try {
    const resp = await fn(SESSION_ENDPOINT, { method: 'GET', credentials: 'same-origin', cache: 'no-store' });
    if (resp.ok) {
      const data = await resp.json();
      HOMOLOG_SESSION_ACTIVE = Boolean(data && data.active);
    } else {
      HOMOLOG_SESSION_ACTIVE = false;
    }
  } catch (e) {
    HOMOLOG_SESSION_ACTIVE = false;
  }
  return HOMOLOG_SESSION_ACTIVE;
}

async function setHomologToken(token, fetchImpl) {
  const clean = String(token || '').trim();
  const fn = fetchImpl || fetch;
  HOMOLOG_TOKEN_INVALID = false;
  if (!clean) {
    await clearHomologToken(fn);
    return '';
  }
  const resp = await fn(SESSION_ENDPOINT, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: clean })
  });
  HOMOLOG_SESSION_ACTIVE = resp.ok;
  return resp.ok ? clean : '';
}

async function clearHomologToken(fetchImpl) {
  const fn = fetchImpl || fetch;
  HOMOLOG_TOKEN_INVALID = false;
  HOMOLOG_SESSION_ACTIVE = false;
  try {
    await fn(SESSION_ENDPOINT, { method: 'DELETE', credentials: 'same-origin' });
  } catch (e) {}
}

function hasHomologToken() {
  return HOMOLOG_SESSION_ACTIVE;
}

// Gera um CNPJ alfanumérico matematicamente válido (IN RFB nº 2.229/2024) localmente,
// garantindo pelo menos 3 letras A–Z na raiz para não colidir com CNPJs numéricos tradicionais.
function gerarCnpjAlfaTeste() {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const root = [];
  for (let i = 0; i < 3; i++) {
    root.push(letters[Math.floor(Math.random() * letters.length)]);
  }
  for (let i = 3; i < 8; i++) {
    root.push(chars[Math.floor(Math.random() * chars.length)]);
  }
  for (let i = root.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [root[i], root[j]] = [root[j], root[i]];
  }
  const base = root.join('') + '0001';
  const vals = [...base].map(c => c.charCodeAt(0) - 48);
  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, ...w1];
  const calcDv = (arr, w) => {
    const r = arr.reduce((s, x, idx) => s + x * w[idx], 0) % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = calcDv(vals, w1);
  const d2 = calcDv([...vals, d1], w2);
  const full = base + String(d1) + String(d2);
  return typeof fCNPJ === 'function' ? fCNPJ(full) : full;
}

function randDigits(len) {
  let s = '';
  for (let i = 0; i < len; i++) s += Math.floor(Math.random() * 10);
  return s;
}

// Gera um CPF numericamente válido (11 dígitos) para testes.
function gerarCpfTeste() {
  let base = randDigits(9);
  while (/^(\d)\1+$/.test(base)) base = randDigits(9);
  const calc = (arr, factor) => {
    let sum = 0;
    for (let i = 0; i < arr.length; i++) sum += Number(arr[i]) * (factor - i);
    return (sum * 10) % 11 % 10;
  };
  const d1 = calc(base, 10);
  const d2 = calc(base + String(d1), 11);
  const full = base + String(d1) + String(d2);
  return typeof fCPF === 'function' ? fCPF(full) : full;
}

// Gera CAEPF fictício no formato 000.000.000/000-00.
function gerarCaepfTeste() {
  const d = '9' + randDigits(13);
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}/${d.slice(9, 12)}-${d.slice(12, 14)}`;
}

// Gera CEI fictício no formato 00.000.00000/00.
function gerarCeiTeste() {
  const d = '9' + randDigits(11);
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 10)}/${d.slice(10, 12)}`;
}

// Gera Inscrição Estadual numérica fictícia (12 dígitos).
function gerarIeTeste() {
  return '9' + randDigits(11);
}

function criarConjuntoIdsTeste() {
  return {
    CNPJ: gerarCnpjAlfaTeste(),
    CPF: gerarCpfTeste(),
    CAEPF: gerarCaepfTeste(),
    CEI: gerarCeiTeste(),
    'Inscrição Estadual': gerarIeTeste()
  };
}

function resetIdsTesteSessao() {
  HOMOLOG_SESSION_IDS = null;
  HOMOLOG_SESSION_COUNT = 0;
}

// Retorna o conjunto atual de identificadores de teste e rotaciona a cada 10 documentos verificados.
function obterIdsTesteParaDocumento() {
  if (!HOMOLOG_SESSION_IDS || HOMOLOG_SESSION_COUNT >= ROTACAO_MAX_DOCS) {
    HOMOLOG_SESSION_IDS = criarConjuntoIdsTeste();
    HOMOLOG_SESSION_COUNT = 0;
  }
  HOMOLOG_SESSION_COUNT++;
  return HOMOLOG_SESSION_IDS;
}

// Substitui todos os identificadores reconhecidos (CNPJ, CPF, CAEPF, CEI e IE numérica) pelos equivalentes de teste.
function substituirIdentificadoresNoTexto(text, testIds) {
  if (typeof text !== 'string' || !text) return '';
  const mapa = typeof testIds === 'string'
    ? { CNPJ: testIds }
    : (testIds || criarConjuntoIdsTeste());

  if (typeof scanIds === 'function') {
    const { ids } = scanIds(text);
    const alvos = ids
      .filter(x => mapa[x.type] && !(x.type === 'Inscrição Estadual' && String(x.digits).toUpperCase() === 'ISENTO'))
      .sort((a, b) => b.pos - a.pos);
    if (!alvos.length) return text;
    let out = text;
    for (const item of alvos) {
      out = out.slice(0, item.pos) + mapa[item.type] + out.slice(item.pos + item.len);
    }
    return out;
  }

  return text.replace(/(?<!\d)\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}(?!\d)/g, mapa.CNPJ || CNPJ_TESTE_PADRAO);
}

// Mantida por compatibilidade: delega para substituirIdentificadoresNoTexto.
function substituirCnpjNoTexto(text, cnpjTeste) {
  return substituirIdentificadoresNoTexto(text, { CNPJ: cnpjTeste || CNPJ_TESTE_PADRAO });
}

// Escapa caracteres especiais de string literal PDF e converte para Latin-1 simples (WinAnsi)
function pdfEscapeText(str) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    const ch = code <= 255 ? str[i] : ' ';
    if (ch === '\\' || ch === '(' || ch === ')') out += '\\' + ch;
    else if (code >= 32) out += ch;
    else out += ' ';
  }
  return out;
}

// Quebra o texto em linhas de até maxCols caracteres para caber na página A4
function pdfWrapLines(text, maxCols) {
  const cols = maxCols || 90;
  const rawLines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
  const lines = [];
  for (const raw of rawLines) {
    if (raw.length <= cols) {
      lines.push(raw);
      continue;
    }
    let rest = raw;
    while (rest.length > cols) {
      let cut = rest.lastIndexOf(' ', cols);
      if (cut <= 0) cut = cols;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut).trimStart();
    }
    if (rest) lines.push(rest);
  }
  return lines.length ? lines : [''];
}

// Gera um arquivo PDF 1.4 mínimo válido em memória contendo o texto fornecido
function criarPdfBytes(text) {
  const lines = pdfWrapLines(text, 88);
  const linesPerPage = 50;
  const pages = [];
  for (let i = 0; i < lines.length; i += linesPerPage) {
    pages.push(lines.slice(i, i + linesPerPage));
  }

  const objects = [];
  // 1: Catalog, 2: Pages, 3: Font
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  const pageIds = [];
  const baseObjId = 4;
  for (let p = 0; p < pages.length; p++) {
    pageIds.push(baseObjId + p * 2);
  }
  objects.push('2 0 obj\n<< /Type /Pages /Kids [' + pageIds.map(id => id + ' 0 R').join(' ') + '] /Count ' + pageIds.length + ' >>\nendobj\n');
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n');

  for (let p = 0; p < pages.length; p++) {
    const pageId = baseObjId + p * 2;
    const contentId = pageId + 1;
    const streamLines = ['BT', '/F1 10 Tf', '40 780 Td', '14 TL'];
    pages[p].forEach((ln, idx) => {
      const escaped = pdfEscapeText(ln);
      streamLines.push(idx === 0 ? `(${escaped}) Tj` : `T* (${escaped}) Tj`);
    });
    streamLines.push('ET');
    const stream = streamLines.join('\n');

    objects.push(`${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`);
    objects.push(`${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`);
  }

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function criarPdfComTexto(text) {
  const bytes = criarPdfBytes(text);
  return new Blob([bytes], { type: 'application/pdf' });
}

function prepararArquivoParaHomolog(file, extractedText, testIds) {
  if (usarPdfSanitizado && typeof extractedText === 'string' && extractedText.trim().length > 0) {
    const ids = testIds || obterIdsTesteParaDocumento();
    const cleanText = substituirIdentificadoresNoTexto(extractedText, ids);
    return {
      blob: criarPdfComTexto(cleanText),
      name: (file && file.name) || 'documento.pdf',
      sanitizado: true
    };
  }
  return {
    blob: file,
    name: (file && file.name) || 'documento.pdf',
    sanitizado: false
  };
}

async function enviarUmaTentativa(blob, fileName, token, fetchImpl, timeoutMs) {
  const fn = fetchImpl || fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const fd = new FormData();
    fd.append('arquivo', blob, fileName || 'documento.pdf');
    const reqInit = {
      method: 'POST',
      credentials: 'same-origin',
      body: fd,
      signal: ctrl.signal
    };
    if (token) reqInit.headers = { Authorization: 'Bearer ' + token };
    const resp = await fn(HOMOLOG_ENDPOINT, reqInit);
    const rawText = await resp.text();
    return { status: resp.status, rawText, errorType: null };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return { status: 0, rawText: '', errorType: 'timeout' };
    }
    return { status: 0, rawText: '', errorType: 'network' };
  } finally {
    clearTimeout(timer);
  }
}

async function consultarHomologacaoItem(file, localCtx, opts) {
  const options = opts || {};
  const token = options.token !== undefined ? options.token : '';
  const fetchImpl = options.fetchImpl || fetch;
  const timeoutMs = options.timeoutMs || HOMOLOG_CONFIG.timeoutMs;
  const maxRetries = options.maxRetries || HOMOLOG_CONFIG.maxRetries;

  if (!token && !HOMOLOG_SESSION_ACTIVE) {
    return classifyHomolog({ status: 401, rawText: '' }, localCtx);
  }

  const prep = prepararArquivoParaHomolog(file, localCtx && localCtx.text, options.testIds || options.cnpjTeste);
  let apiRes = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    apiRes = await enviarUmaTentativa(prep.blob, prep.name, token, fetchImpl, timeoutMs);
    if (apiRes.errorType !== 'timeout') break;
  }

  const result = classifyHomolog(apiRes, localCtx);
  if (result.tokenInvalido) {
    HOMOLOG_TOKEN_INVALID = true;
    HOMOLOG_SESSION_ACTIVE = false;
  }
  result.sanitizado = prep.sanitizado;
  return result;
}

async function consultarLoteHomolog(items, callbacks, opts) {
  const options = opts || {};
  const intervalMs = options.intervalMs !== undefined ? options.intervalMs : HOMOLOG_CONFIG.intervalMs;
  const delayFn = options.delayFn || (ms => new Promise(r => setTimeout(r, ms)));
  const results = [];

  for (let i = 0; i < items.length; i++) {
    const start = Date.now();
    const item = items[i];
    if (callbacks && callbacks.onStart) callbacks.onStart(i, item);

    const res = await consultarHomologacaoItem(item.file, item.localCtx, options);
    results.push(res);
    if (callbacks && callbacks.onDone) callbacks.onDone(i, item, res);

    if (i < items.length - 1 && intervalMs > 0) {
      const elapsed = Date.now() - start;
      const wait = Math.max(0, intervalMs - elapsed);
      if (wait > 0) await delayFn(wait);
    }
  }
  return results;
}
