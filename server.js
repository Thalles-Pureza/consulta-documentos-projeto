// Micro-servidor local stateless para servir o site e repassar chamadas à API do Acessórias (sem CORS).
// Nenhuma informação (PDF, token ou resposta da API) é gravada em disco ou registrada em logs.

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const TARGET_URL = 'https://api.acessorias.com/econtinuo';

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

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function handleProxy(req, res) {
  try {
    const body = await readBody(req);
    const headers = {};
    if (req.headers['authorization']) headers['Authorization'] = req.headers['authorization'];
    if (req.headers['content-type']) headers['Content-Type'] = req.headers['content-type'];

    const upstream = await fetch(TARGET_URL, {
      method: 'POST',
      headers,
      body
    });

    const respText = await upstream.text();
    const ct = upstream.headers.get('content-type') || 'application/json; charset=utf-8';
    res.writeHead(upstream.status, { 'Content-Type': ct });
    res.end(respText);
  } catch (err) {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ Erro: 'Falha no proxy local ao comunicar com a API.' }));
  }
}

function handleStatic(req, res) {
  const urlPath = (req.url || '/').split('?')[0];
  const relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, relPath);

  // Proteção contra path traversal fora da pasta do projeto
  if (!fullPath.startsWith(ROOT + path.sep) && fullPath !== path.join(ROOT, 'index.html')) {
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
  const urlPath = (req.url || '/').split('?')[0];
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
    console.log(`Servidor local stateless rodando em http://localhost:${PORT}`);
  });
}

module.exports = { server, handleProxy, handleStatic };
