const fs = require('fs');
const path = require('path');
const assert = require('assert');

// Carrega os scripts clássicos exatamente como o navegador faz (escopo global compartilhado)
const root = path.resolve(__dirname, '..');
const store = {};
const mockStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};

const code = ['js/utils.js', 'js/identifiers.js', 'js/homologacao-rules.js', 'js/homologacao-api.js']
  .map(f => fs.readFileSync(path.join(root, f), 'utf8'))
  .join('\n') +
  '\nreturn { esc, cpfOk, cnpjOk, fCNPJ, scanIds, avisoEntrega, HOMOLOG_CONFIG, HOMOLOG_RULES, normHomologText, classifyHomolog, CNPJ_TESTE_PADRAO, getHomologToken, initHomologSession, setHomologToken, clearHomologToken, hasHomologToken, gerarCnpjAlfaTeste, gerarCpfTeste, gerarCaepfTeste, gerarCeiTeste, gerarIeTeste, criarConjuntoIdsTeste, resetIdsTesteSessao, obterIdsTesteParaDocumento, substituirIdentificadoresNoTexto, substituirCnpjNoTexto, criarPdfBytes, prepararArquivoParaHomolog, consultarHomologacaoItem, consultarLoteHomolog };';

const api = new Function('document', 'localStorage', code)({
  createElement: () => ({}),
  querySelector: () => ({})
}, mockStorage);

// Simulador da API https://api.acessorias.com/econtinuo com amostras reais coletadas
function simulateApi(scenario) {
  const responses = {
    A_processado: {
      status: 200,
      rawText: '{"msg":"Entrega processada com sucesso! [RELATORIOS - Obriga\\u00e7\\u00e3o nova de novo]","pathFolder":"Fiscal\\/10\\/RELATORIOS\\/2026\\/09\\/doc.pdf"}'
    },
    A_reprocessado: {
      status: 200,
      rawText: '{"msg":"Entrega reprocessada com sucesso! [RELATORIOS - Obriga\\u00e7\\u00e3o nova de novo]","pathFolder":"Fiscal\\/10\\/RELATORIOS\\/2026\\/09\\/doc.pdf"}'
    },
    B_ilegivel: {
      status: 200,
      rawText: '{"Erro":"Ileg\\u00edvel"}'
    },
    B_nao_identificado: {
      status: 200,
      rawText: '{"Erro":"Arquivo nao identificado, entre em contato com o suporte."}'
    },
    B_legado_nIdentificado: {
      status: 200,
      rawText: '{"Erro":"nIdentificado: Arquivo nao identificado, entre em contato com o suporte"}'
    },
    C1_T: {
      status: 200,
      rawText: '{"Erro":"Impossivel definir a competencia atraves do documento [T]."}'
    },
    C1_1: {
      status: 200,
      rawText: '{"Erro":"Impossivel definir a competencia atraves do documento [1]."}'
    },
    C1_D: {
      status: 200,
      rawText: '{"Erro":"Impossivel definir a competencia atraves do documento [D]."}'
    },
    C1_V: {
      status: 200,
      rawText: '{"Erro":"Impossivel definir a competencia atraves do documento [V]."}'
    },
    C2_com_id: {
      status: 200,
      rawText: '{"Erro":"Cadastro 10.764.327\\/0001-93 inexistente."}'
    },
    C2_sem_id: {
      status: 200,
      rawText: '{"Erro":"Cadastro  inexistente."}'
    },
    C3_ja_realizada: {
      status: 200,
      rawText: '{"Erro":"Entrega [RELATORIOS para 10.557.523\\/0002-78] ja realizada na Comp. 09\\/2026."}'
    },
    C4_demanda_inexistente: {
      status: 200,
      rawText: '{"Erro":"Entrega [RELATORIOS para 10.557.523\\/0002-78] inexistente [Comp. 09\\/2026]."}'
    },
    C5_sem_obrigacao: {
      status: 200,
      rawText: '{"Erro":"Favor indicar obrigacao correspondente ao tipo RELATORIOS."}'
    },
    C6_empresa_sem_obrigacao: {
      status: 200,
      rawText: '{"Erro":"Empresa 10.557.523\\/0002-78 nao possui a obrigacao RELATORIOS."}'
    },
    D_auth_401: {
      status: 401,
      rawText: '{"Erro":"Token invalido"}'
    },
    D_auth_403: {
      status: 403,
      rawText: ''
    },
    D_timeout: {
      errorType: 'timeout'
    },
    D_network: {
      errorType: 'network'
    },
    D_invalid_json: {
      status: 200,
      rawText: '<html>502 Bad Gateway</html>'
    },
    D_http_500: {
      status: 500,
      rawText: '{"detail":"Erro interno"}'
    },
    D_desconhecido: {
      status: 200,
      rawText: '{"Erro":"Mensagem nova nao catalogada"}'
    }
  };
  return responses[scenario];
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
}

// 1. Configuração inicial
test('Configuração padrão avisoEntrega e HOMOLOG_CONFIG', () => {
  assert.strictEqual(api.avisoEntrega, false);
  assert.strictEqual(api.HOMOLOG_CONFIG.intervalMs, 0);
  assert.strictEqual(api.HOMOLOG_CONFIG.maxRetries, 3);
  assert.strictEqual(api.HOMOLOG_CONFIG.maxFileBytes, 30 * 1024 * 1024);
  assert.ok(Array.isArray(api.HOMOLOG_RULES) && api.HOMOLOG_RULES.length >= 10);
});

// 2. Classe A
test('Classe A - Entrega processada com sucesso', () => {
  const res = api.classifyHomolog(simulateApi('A_processado'), { text: 'abc', datesCount: 1, idsCount: 1 });
  assert.strictEqual(res.classe, 'A');
  assert.strictEqual(res.homologado, true);
  assert.strictEqual(res.status, 'homologado');
  assert.strictEqual(res.bordaCinza, false);
});

test('Classe A - Entrega reprocessada com sucesso', () => {
  const res = api.classifyHomolog(simulateApi('A_reprocessado'), { text: 'abc', datesCount: 1, idsCount: 1 });
  assert.strictEqual(res.classe, 'A');
  assert.strictEqual(res.homologado, true);
});

// 3. Classe B
test('Classe B - Ilegível retornado pela API', () => {
  const res = api.classifyHomolog(simulateApi('B_ilegivel'), { text: '', datesCount: 0, idsCount: 0 });
  assert.strictEqual(res.classe, 'B');
  assert.strictEqual(res.subtipo, 'B_ILEGIVEL');
  assert.strictEqual(res.status, 'imagem');
  assert.strictEqual(res.homologado, null);
});

test('Classe B - Não identificado COM texto local => Não homologado', () => {
  const res = api.classifyHomolog(simulateApi('B_nao_identificado'), { text: 'Texto extraído do PDF', datesCount: 1, idsCount: 1 });
  assert.strictEqual(res.classe, 'B');
  assert.strictEqual(res.subtipo, 'B_NAO_IDENTIFICADO');
  assert.strictEqual(res.status, 'nao_homologado');
  assert.strictEqual(res.homologado, false);
});

test('Classe B - Não identificado SEM texto local => PDF imagem', () => {
  const res = api.classifyHomolog(simulateApi('B_nao_identificado'), { text: '   ', datesCount: 0, idsCount: 0 });
  assert.strictEqual(res.classe, 'B');
  assert.strictEqual(res.subtipo, 'B_IMAGEM');
  assert.strictEqual(res.status, 'imagem');
  assert.strictEqual(res.homologado, null);
});

test('Classe B - Formato legado nIdentificado', () => {
  const res = api.classifyHomolog(simulateApi('B_legado_nIdentificado'), { text: 'Texto', datesCount: 1, idsCount: 1 });
  assert.strictEqual(res.classe, 'B');
  assert.strictEqual(res.homologado, false);
});

// 4. Classe C (todas indicam homologado: true)
['C1_T', 'C1_1', 'C1_D', 'C1_V'].forEach(sc => {
  test('Classe ' + sc + ' => Homologado com aviso de data faltante quando datesCount=0', () => {
    const res = api.classifyHomolog(simulateApi(sc), { text: 'Texto', datesCount: 0, idsCount: 1 });
    assert.strictEqual(res.classe, 'C');
    assert.strictEqual(res.subtipo, 'C1');
    assert.strictEqual(res.homologado, true);
    assert.ok(res.orientacao.includes('data válida'));
  });
});

test('Classe C2 com CNPJ => Homologado', () => {
  const res = api.classifyHomolog(simulateApi('C2_com_id'), { text: 'Texto', datesCount: 1, idsCount: 1 });
  assert.strictEqual(res.classe, 'C');
  assert.strictEqual(res.subtipo, 'C2');
  assert.strictEqual(res.homologado, true);
});

test('Classe C2 sem identificador (dois espaços) => Homologado + alerta de falta de identificador', () => {
  const res = api.classifyHomolog(simulateApi('C2_sem_id'), { text: 'Texto', datesCount: 0, idsCount: 0 });
  assert.strictEqual(res.classe, 'C');
  assert.strictEqual(res.subtipo, 'C2');
  assert.strictEqual(res.homologado, true);
  assert.ok(res.orientacao.includes('data válida'));
  assert.ok(res.orientacao.includes('identificador'));
});

['C3_ja_realizada', 'C4_demanda_inexistente', 'C5_sem_obrigacao', 'C6_empresa_sem_obrigacao'].forEach(sc => {
  test('Classe ' + sc + ' => Homologado', () => {
    const res = api.classifyHomolog(simulateApi(sc), { text: 'Texto', datesCount: 1, idsCount: 1 });
    assert.strictEqual(res.classe, 'C');
    assert.strictEqual(res.homologado, true);
  });
});

// 5. Classe D (falhas técnicas)
test('Classe D - Token inválido (401/403)', () => {
  const r401 = api.classifyHomolog(simulateApi('D_auth_401'));
  assert.strictEqual(r401.classe, 'D');
  assert.strictEqual(r401.tokenInvalido, true);
  assert.strictEqual(r401.bordaCinza, true);
  assert.strictEqual(r401.homologado, null);

  const r403 = api.classifyHomolog(simulateApi('D_auth_403'));
  assert.strictEqual(r403.tokenInvalido, true);
});

test('Classe D - Timeout após 3 tentativas => Indeterminado com borda cinza', () => {
  const res = api.classifyHomolog(simulateApi('D_timeout'));
  assert.strictEqual(res.classe, 'D');
  assert.strictEqual(res.subtipo, 'D_TIMEOUT');
  assert.strictEqual(res.status, 'indeterminado');
  assert.strictEqual(res.bordaCinza, true);
  assert.strictEqual(res.homologado, null);
  assert.ok(res.orientacao.includes('3 tentativas'));
});

test('Classe D - Erro de rede, JSON inválido, HTTP 500 e erro desconhecido', () => {
  ['D_network', 'D_invalid_json', 'D_http_500', 'D_desconhecido'].forEach(sc => {
    const res = api.classifyHomolog(simulateApi(sc));
    assert.strictEqual(res.classe, 'D');
    assert.strictEqual(res.status, 'indeterminado');
    assert.strictEqual(res.bordaCinza, true);
    assert.strictEqual(res.homologado, null);
  });
});

// 6. Segurança (XSS)
test('Segurança - esc() neutraliza HTML/JS malicioso', () => {
  const safe = api.esc('<script>alert("xss")</script>');
  assert.strictEqual(safe.includes('<script>'), false);
  assert.ok(safe.includes('&lt;script&gt;'));
});

// 7. Fase 2: Sessão HttpOnly (não armazena token em localStorage)
test('Fase 2 - Token não é armazenado em localStorage', () => {
  assert.strictEqual(api.hasHomologToken(), false);
  assert.strictEqual(api.getHomologToken(), '');
  assert.strictEqual(mockStorage.getItem('cd_homolog_token'), null);
});

// 8. Fase 2: Gerador offline de CNPJ alfanumérico e substituição no texto
test('Fase 2 - Gerador offline de CNPJ alfanumérico válido com >= 3 letras e substituição', () => {
  assert.strictEqual(api.cnpjOk('MLR1GYEG000150'), true);
  for (let i = 0; i < 20; i++) {
    const gerado = api.gerarCnpjAlfaTeste();
    const limpo = gerado.replace(/[^A-Z0-9]/g, '');
    const letras = (limpo.match(/[A-Z]/g) || []).length;
    assert.strictEqual(limpo.length, 14);
    assert.ok(letras >= 3, 'Esperado pelo menos 3 letras no CNPJ gerado: ' + gerado);
    assert.strictEqual(api.cnpjOk(limpo), true);
  }
  const orig = 'Empresa 11.222.333/0001-81 emitiu em 05/03/2024.';
  const sub = api.substituirCnpjNoTexto(orig);
  assert.ok(sub.includes(api.CNPJ_TESTE_PADRAO));
  assert.strictEqual(sub.includes('11.222.333/0001-81'), false);
});

// 8b. Geradores e substituição de CPF, CAEPF, CEI, IE + rotatividade a cada 10 docs
test('Fase 3 - Geradores de CPF/CAEPF/CEI/IE, substituição completa e rotatividade a cada 10 docs', () => {
  for (let i = 0; i < 10; i++) {
    const cpf = api.gerarCpfTeste();
    assert.strictEqual(api.cpfOk(cpf.replace(/\D/g, '')), true);
    assert.match(cpf, /^\d{3}\.\d{3}\.\d{3}-\d{2}$/);
    assert.match(api.gerarCaepfTeste(), /^\d{3}\.\d{3}\.\d{3}\/\d{3}-\d{2}$/);
    assert.match(api.gerarCeiTeste(), /^\d{2}\.\d{3}\.\d{5}\/\d{2}$/);
    assert.match(api.gerarIeTeste(), /^\d{12}$/);
  }

  const ids = api.criarConjuntoIdsTeste();
  const texto = 'CNPJ 11.222.333/0001-81 CPF 529.982.247-25 CAEPF 123.456.789/001-01 CEI 12.345.67890/12 IE: 123456789012 e IE: ISENTO';
  const limpo = api.substituirIdentificadoresNoTexto(texto, ids);
  assert.strictEqual(limpo.includes('11.222.333/0001-81'), false);
  assert.strictEqual(limpo.includes('529.982.247-25'), false);
  assert.strictEqual(limpo.includes('123.456.789/001-01'), false);
  assert.strictEqual(limpo.includes('12.345.67890/12'), false);
  assert.strictEqual(limpo.includes('123456789012'), false);
  assert.ok(limpo.includes(ids.CNPJ));
  assert.ok(limpo.includes(ids.CPF));
  assert.ok(limpo.includes(ids.CAEPF));
  assert.ok(limpo.includes(ids.CEI));
  assert.ok(limpo.includes(ids['Inscrição Estadual']));
  assert.ok(limpo.includes('ISENTO'));
  const somenteIsento = api.scanIds('IE: ISENTO e Inscrição Estadual: ISENTO');
  assert.strictEqual(somenteIsento.ids.length, 0);

  // Rotatividade: mesmos IDs nos 10 primeiros docs, novos IDs no 11º e após reset de sessão
  api.resetIdsTesteSessao();
  const primeiro = api.obterIdsTesteParaDocumento();
  for (let d = 2; d <= 10; d++) {
    assert.strictEqual(api.obterIdsTesteParaDocumento(), primeiro);
  }
  const decimoPrimeiro = api.obterIdsTesteParaDocumento();
  assert.notStrictEqual(decimoPrimeiro, primeiro);
  api.resetIdsTesteSessao();
  const novaSessao = api.obterIdsTesteParaDocumento();
  assert.notStrictEqual(novaSessao, decimoPrimeiro);
});

// 9. Fase 2: Geração de PDF mínimo válido em memória
test('Fase 2 - criarPdfBytes gera estrutura PDF 1.4 válida', () => {
  const bytes = api.criarPdfBytes('Relatorio teste\nCNPJ ML.R1G.YEG/0001-50');
  const txt = Buffer.from(bytes).toString('latin1');
  assert.ok(txt.startsWith('%PDF-1.4'));
  assert.ok(txt.includes('%%EOF'));
  assert.ok(txt.includes('ML.R1G.YEG/0001-50'));
});

// 10. Fase 2 (assíncronos): 3 tentativas em timeout e lote sem cooldown entre consultas
(async () => {
  let attempts = 0;
  const timeoutFetch = () => {
    attempts++;
    const err = new Error('Aborted');
    err.name = 'AbortError';
    return Promise.reject(err);
  };
  const rTimeout = await api.consultarHomologacaoItem(
    new Blob(['pdf'], { type: 'application/pdf' }),
    { text: 'Documento 11.222.333/0001-81', datesCount: 1, idsCount: 1 },
    { token: 'tok', fetchImpl: timeoutFetch, timeoutMs: 50, maxRetries: 3 }
  );
  assert.strictEqual(attempts, 3);
  assert.strictEqual(rTimeout.subtipo, 'D_TIMEOUT');
  assert.strictEqual(rTimeout.bordaCinza, true);
  passed++;

  const delays = [];
  const okFetch = async () => ({
    status: 200,
    text: async () => '{"Erro":"Cadastro ML.R1G.YEG/0001-50 inexistente."}'
  });
  const lote = await api.consultarLoteHomolog(
    [
      { file: new Blob(['a']), localCtx: { text: 'doc 1', datesCount: 1, idsCount: 1 } },
      { file: new Blob(['b']), localCtx: { text: 'doc 2', datesCount: 1, idsCount: 1 } }
    ],
    null,
    {
      token: 'tok',
      fetchImpl: okFetch,
      delayFn: async ms => { delays.push(ms); }
    }
  );
  assert.strictEqual(lote.length, 2);
  assert.strictEqual(lote[0].homologado, true);
  assert.strictEqual(delays.length, 0);
  const appSrc = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  assert.strictEqual(appSrc.includes('HOMOLOG_CONFIG.intervalMs'), false);
  assert.ok(appSrc.includes('PARALLEL=2'));
  assert.ok(appSrc.includes('pdfs.filter(f=>f.size>maxBytes)'));
  assert.ok(appSrc.includes('showSizeModal('));
  passed++;

  // 11. Fase 3: Log sem Alertas, cores ok/bad/cinza e legenda de falta de token
  const logBox = { innerHTML: '' };
  const logClear = { onclick: null };
  const logCode = ['js/utils.js', 'js/dates.js', 'js/identifiers.js', 'js/log.js']
    .map(f => fs.readFileSync(path.join(root, f), 'utf8'))
    .join('\n') + '\nreturn { logAdd, drawLog };';
  const logApi = new Function('document', 'localStorage', logCode)(
    {
      createElement: () => ({}),
      querySelector: q => (q === '#logBox' ? logBox : q === '#logClear' ? logClear : {})
    },
    mockStorage
  );
  logApi.logAdd({
    name: 'relatorio.pdf',
    text: '05/03/2024 11.222.333/0001-81',
    homolog: { homologado: true, motivoInterno: 'Fiscal/10/pathFolder_secreto' }
  });
  logApi.logAdd({
    name: 'so_espacos_sem_token.pdf',
    text: 'Data 01 01 2025 apenas com espacos e sem id'
  });
  logApi.logAdd({
    name: 'nao_homolog.pdf',
    text: 'Texto qualquer',
    homolog: { homologado: false, motivoInterno: 'Arquivo nao identificado' }
  });
  logApi.logAdd({
    name: 'pesado.pdf',
    tooLarge: true
  });
  logApi.drawLog();
  const savedLog = mockStorage.getItem('cd_log') || '';
  assert.ok(logBox.innerHTML.includes('Arquivo muito grande. Não foi processado.'));
  assert.ok(savedLog.includes('"hom":"homologado"'));
  assert.ok(savedLog.includes('"hom":"nao_homologado"'));
  assert.strictEqual(savedLog.includes('pathFolder_secreto'), false);
  assert.strictEqual(logBox.innerHTML.includes('alerta'), false);
  assert.ok(logBox.innerHTML.includes('<span class="lg ok">1 data</span>'));
  assert.ok(logBox.innerHTML.includes('<span class="lg ok">1 identificador</span>'));
  assert.ok(logBox.innerHTML.includes('<span class="lg bad">0 datas</span>'));
  assert.ok(logBox.innerHTML.includes('<span class="lg bad">0 identificadores</span>'));
  assert.ok(logBox.innerHTML.includes('<span class="lg ok">Homologado</span>'));
  assert.ok(logBox.innerHTML.includes('<span class="lg bad">Não homologado</span>'));
  assert.ok(logBox.innerHTML.includes('Sem token'));
  assert.ok(logBox.innerHTML.includes('Devido à falta de token salvo durante a consulta, não foi possível validar essa informação'));
  assert.strictEqual(logBox.innerHTML.includes('title="Devido'), false);
  passed++;

  // 12. Segurança: PDF.js local (4.8.69), isEvalSupported: false, CSP sem unsafe-eval e MIME .mjs
  assert.ok(fs.existsSync(path.join(root, 'vendor', 'pdfjs', 'pdf.mjs')));
  assert.ok(fs.existsSync(path.join(root, 'vendor', 'pdfjs', 'pdf.worker.mjs')));
  const pdfExtSrc = fs.readFileSync(path.join(root, 'js', 'pdf-extract.js'), 'utf8');
  assert.ok(pdfExtSrc.includes('isEvalSupported:false'));
  assert.strictEqual(pdfExtSrc.includes('cdnjs.cloudflare.com'), false);
  const htmlSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(htmlSrc.includes('Content-Security-Policy'));
  assert.ok(htmlSrc.includes('id="sizeModal"'));
  assert.ok(htmlSrc.includes('Cada arquivo pode ter no máximo 30 MB. Ajuste ou comprima:'));
  assert.strictEqual(htmlSrc.includes('unsafe-eval'), false);
  assert.strictEqual(htmlSrc.includes('cdnjs.cloudflare.com'), false);
  const srvSrc = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  assert.ok(srvSrc.includes("'.mjs'"));
  assert.ok(srvSrc.includes('Content-Security-Policy'));
  assert.ok(srvSrc.includes('30 * 1024 * 1024 + 256 * 1024'));
  assert.ok(appSrc.includes('pdfs.filter(f=>f.size<=maxBytes)'));
  passed++;

  // 13. Servidor: sessão HttpOnly (/api/session), allowlist e ciclo completo do front-end
  const { server } = require(path.join(root, 'server.js'));
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  try {
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}`;

    // Front-end helpers (sem localStorage)
    let cookieJar = '';
    const sessionFetch = async (url, init = {}) => {
      const headers = { ...(init.headers || {}) };
      if (cookieJar) headers.Cookie = cookieJar;
      const resp = await fetch(`${base}${url}`, { ...init, headers });
      const sc = resp.headers.get('set-cookie');
      if (sc) cookieJar = sc.split(';')[0];
      return resp;
    };
    const saved = await api.setHomologToken('  tok-sessao-123  ', sessionFetch);
    assert.strictEqual(saved, 'tok-sessao-123');
    assert.strictEqual(api.hasHomologToken(), true);
    assert.strictEqual(api.getHomologToken(), '');
    assert.strictEqual(mockStorage.getItem('cd_homolog_token'), null);
    assert.strictEqual(await api.initHomologSession(sessionFetch), true);
    await api.clearHomologToken(sessionFetch);
    assert.strictEqual(api.hasHomologToken(), false);
    assert.strictEqual(await api.initHomologSession(sessionFetch), false);

    // Atributos de segurança do cookie
    const createRes = await fetch(`${base}/api/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'tok-sessao-456' })
    });
    assert.strictEqual(createRes.status, 200);
    const setCookie = createRes.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('cd_sid='));
    assert.ok(setCookie.includes('HttpOnly'));
    assert.ok(setCookie.includes('SameSite=Lax'));
    assert.strictEqual(setCookie.includes('tok-sessao-456'), false);

    const cookiePair = setCookie.split(';')[0];
    const checkRes = await fetch(`${base}/api/session`, { headers: { Cookie: cookiePair } });
    const checkJson = await checkRes.json();
    assert.strictEqual(checkJson.active, true);

    const delRes = await fetch(`${base}/api/session`, { method: 'DELETE', headers: { Cookie: cookiePair } });
    assert.strictEqual(delRes.status, 200);
    const checkAfter = await (await fetch(`${base}/api/session`, { headers: { Cookie: cookiePair } })).json();
    assert.strictEqual(checkAfter.active, false);

    // Allowlist de arquivos estáticos
    const blockedSrv = await fetch(`${base}/server.js`);
    assert.strictEqual(blockedSrv.status, 403);
    const blockedPkg = await fetch(`${base}/package.json`);
    assert.strictEqual(blockedPkg.status, 403);
  } finally {
    server.close();
  }
  passed++;

  console.log(`Todos os ${passed} testes das Fases 1, 2 e 3 passaram com sucesso!`);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
