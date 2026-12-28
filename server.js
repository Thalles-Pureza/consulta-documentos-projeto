// Servidor HTTP para hospedagem unificada (estáticos + proxy /api/econtinuo + sessão HttpOnly).
// Nenhuma informação (PDF, token ou resposta da API) é gravada em disco ou registrada em logs.

const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const TARGET_URL = 'https://api.acessorias.com/econtinuo';
const SESSION_COOKIE = 'cd_sid';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas
const MAX_UPLOAD_BYTES = 30 * 1024 * 1024 + 256 * 1024; // 30 MB + margem para cabeçalhos multipart
const MAX_JSON_BYTES = 16 * 1024;           // 16 KB
const RATE_WINDOW_MS = 60 * 1000;           // 1 minuto
const RATE_MAX_REQ = 60;                    // 60 req/min por IP

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const CSP_HEADER = "default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://api.acessorias.com;";

const SESSIONS = new Map();
const RATE_MAP = new Map();

function cleanupExpired() {
  const now = Date.now();
  for (const [sid, s] of SESSIONS) {
    if (s.expiresAt <= now) SESSIONS.delete(sid);
  }
  for (const [ip, r] of RATE_MAP) {
    if (r.resetAt <= now) RATE_MAP.delete(ip);
  }
}

function getClientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(req) {
  const now = Date.now();
  const ip = getClientIp(req);
  let entry = RATE_MAP.get(ip);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + RATE_WINDOW_MS };
    RATE_MAP.set(ip, entry);
  }
  entry.count++;
  return entry.count <= RATE_MAX_REQ;
}

function parseCookies(req) {
  const out = {};
  const raw = String(req.headers.cookie || '');
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function getSession(req) {
  const cookies = parseCookies(req);
  const sid = cookies[SESSION_COOKIE];
  if (!sid) return null;
  const sess = SESSIONS.get(sid);
  if (!sess || sess.expiresAt <= Date.now()) {
    if (sess) SESSIONS.delete(sid);
    return null;
  }
  return { sid, ...sess };
}

function isHttps(req) {
  return Boolean(req.socket.encrypted || String(req.headers['x-forwarded-proto'] || '').toLowerCase() === 'https');
}

function buildCookie(sid, maxAgeSec, secure) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(sid)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSec}`
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(JSON.stringify(data));
}

function readBody(req, maxBytes) {
  const len = Number(req.headers['content-length']);
  if (Number.isFinite(len) && len > maxBytes) {
    return Promise.reject(Object.assign(new Error('Arquivo excede o limite permitido.'), { statusCode: 413 }));
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', c => {
      total += c.length;
      if (total > maxBytes) {
        req.destroy();
        reject(Object.assign(new Error('Arquivo excede o limite permitido.'), { statusCode: 413 }));
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function handleSession(req, res) {
  if (req.method === 'GET') {
    const sess = getSession(req);
    return sendJson(res, 200, { active: Boolean(sess) });
  }
  if (req.method === 'DELETE') {
    const sess = getSession(req);
    if (sess) SESSIONS.delete(sess.sid);
    return sendJson(res, 200, { active: false }, {
      'Set-Cookie': buildCookie('', 0, isHttps(req))
    });
  }
  if (req.method === 'POST') {
    if (!checkRateLimit(req)) {
      return sendJson(res, 429, { Erro: 'Muitas tentativas. Aguarde um minuto.' });
    }
    try {
      const raw = await readBody(req, MAX_JSON_BYTES);
      const parsed = JSON.parse(raw.toString('utf8') || '{}');
      const token = String(parsed.token || '').trim();
      if (!token) {
        return sendJson(res, 400, { Erro: 'Token não informado.' });
      }
      const prev = getSession(req);
      if (prev) SESSIONS.delete(prev.sid);
      const sid = crypto.randomBytes(32).toString('hex');
      SESSIONS.set(sid, { token, expiresAt: Date.now() + SESSION_TTL_MS });
      return sendJson(res, 200, { active: true }, {
        'Set-Cookie': buildCookie(sid, Math.floor(SESSION_TTL_MS / 1000), isHttps(req))
      });
    } catch (err) {
      return sendJson(res, err.statusCode || 400, { Erro: err.message || 'Requisição inválida.' });
    }
  }
  res.writeHead(405);
  res.end('Método não permitido');
}

async function handleProxy(req, res) {
  if (!checkRateLimit(req)) {
    return sendJson(res, 429, { Erro: 'Limite de requisições excedido. Aguarde um minuto.' });
  }
  const sess = getSession(req);
  const authHeader = sess ? `Bearer ${sess.token}` : req.headers['authorization'];
  if (!authHeader) {
    return sendJson(res, 401, { Erro: 'Sessão ausente ou expirada. Informe seu token.' });
  }
  try {
    const body = await readBody(req, MAX_UPLOAD_BYTES);
    const headers = { Authorization: authHeader };
    if (req.headers['content-type']) headers['Content-Type'] = req.headers['content-type'];

    const upstream = await fetch(TARGET_URL, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(30000)
    });

    const respText = await upstream.text();
    const ct = upstream.headers.get('content-type') || 'application/json; charset=utf-8';
    res.writeHead(upstream.status, { 'Content-Type': ct, 'Cache-Control': 'no-store' });
    res.end(respText);
  } catch (err) {
    const status = err.statusCode || 502;
    sendJson(res, status, { Erro: err.message || 'Falha no proxy local ao comunicar com a API.' });
  }
}

function isAllowedPublicPath(relPath) {
  if (relPath === 'index.html' || relPath === 'favicon.svg') return true;
  return /^(css|js|vendor)\//.test(relPath);
}

function handleStatic(req, res) {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, relPath);

  if (!fullPath.startsWith(ROOT + path.sep) && fullPath !== path.join(ROOT, 'index.html')) {
    res.writeHead(403);
    return res.end('Acesso negado');
  }
  const normRel = path.relative(ROOT, fullPath).replace(/\\/g, '/');
  if (!isAllowedPublicPath(normRel)) {
    res.writeHead(403);
    return res.end('Acesso negado');
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('404');
    }
    const ext = path.extname(fullPath).toLowerCase();
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
    if (ext === '.html') headers['Content-Security-Policy'] = CSP_HEADER;
    res.writeHead(200, headers);
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  cleanupExpired();
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/api/session') {
    return handleSession(req, res);
  }
  if (req.method === 'POST' && urlPath === '/api/econtinuo') {
    return handleProxy(req, res);
  }
  if (req.method === 'GET' || req.method === 'HEAD') {
    return handleStatic(req, res);
  }
  res.writeHead(405);
  res.end('Método não permitido');
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT} (http://localhost:${PORT})`);
  });
}

module.exports = { server, handleProxy, handleStatic, handleSession, SESSIONS };
