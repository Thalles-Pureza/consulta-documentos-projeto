const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const TARGET_URL = 'https://api.acessorias.com/econtinuo';
const MAX_BODY_BYTES = 25 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

/**
 * Carrega variáveis de um arquivo .env local sem sobrescrever variáveis já definidas no ambiente.
 */
function loadDotEnv(envPath = path.join(ROOT, '.env')) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

function getServerToken() {
  return (process.env.ACESSORIAS_API_TOKEN || '').trim();
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Arquivo excede o limite de 25 MB.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function forwardToAcessorias(body, contentType, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(TARGET_URL);
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Length': body.length
    };
    if (contentType) headers['Content-Type'] = contentType;

    const up = https.request({
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname + url.search,
      method: 'POST',
      headers,
      timeout: 20000
    }, upRes => {
      const chunks = [];
      upRes.on('data', c => chunks.push(c));
      upRes.on('end', () => {
        resolve({
          status: upRes.statusCode || 502,
          contentType: upRes.headers['content-type'] || 'application/json; charset=utf-8',
          body: Buffer.concat(chunks)
        });
      });
    });
    up.on('timeout', () => up.destroy(new Error('Tempo limite excedido ao consultar a API Acessórias.')));
    up.on('error', reject);
    up.write(body);
    up.end();
  });
}

function createAppServer() {
  return http.createServer(async (req, res) => {
    const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);

    if (req.method === 'GET' && reqPath === '/api/config') {
      return sendJson(res, 200, { hasServerToken: Boolean(getServerToken()) });
    }

    if (req.method === 'POST' && reqPath === '/api/econtinuo') {
      const headerAuth = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
      const token = getServerToken() || headerAuth;
      if (!token) {
        return sendJson(res, 401, { error: 'Token de usuário não configurado no servidor nem na requisição.' });
      }
      try {
        const body = await readBody(req);
        const upstream = await forwardToAcessorias(body, req.headers['content-type'], token);
        res.writeHead(upstream.status, { 'Content-Type': upstream.contentType });
        return res.end(upstream.body);
      } catch (err) {
        return sendJson(res, 502, { error: err.message || 'Falha ao consultar a API Acessórias.' });
      }
    }

    const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    const fp = path.resolve(ROOT, rel);
    if (!fp.startsWith(ROOT) || path.basename(fp).startsWith('.env')) {
      res.writeHead(403);
      return res.end('Acesso negado');
    }

    fs.readFile(fp, (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end('Not found');
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
      res.end(data);
    });
  });
}

if (require.main === module) {
  loadDotEnv();
  const port = Number(process.env.PORT) || 8080;
  createAppServer().listen(port, '127.0.0.1', () => {
    console.log(`Servidor rodando em http://localhost:${port} (token no ambiente: ${getServerToken() ? 'configurado' : 'ausente'})`);
  });
}

module.exports = { createAppServer, loadDotEnv, getServerToken, TARGET_URL };
