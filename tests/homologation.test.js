const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {interpretHomologation,ACESSORIAS_URL}=require('../js/homologation.js');

test('sem token retorna estado bloqueado com atalho',()=>{
  const r=interpretHomologation({hasToken:false,hasDates:true,hasIds:true,hasText:true});
  assert.equal(r.state,'locked');
  assert.equal(r.message,'Adicione seu token de usuário para fazer esta verificação');
  assert.equal(r.showShortcut,true);
});

test('documento homologado pela API retorna ok',()=>{
  const r=interpretHomologation({hasToken:true,apiOk:true,homologated:true,apiMessage:'Homologado',hasDates:true,hasIds:true,hasText:true});
  assert.equal(r.state,'ok');
  assert.equal(r.message,'Documento está homologado');
  assert.equal(r.showShortcut,false);
});

test('arquivo não identificado com datas e identificadores válidos retorna hábil para homologação',()=>{
  const r=interpretHomologation({hasToken:true,apiOk:true,apiMessage:'Arquivo não identificado',hasDates:true,hasIds:true,hasText:true});
  assert.equal(r.state,'warn');
  assert.match(r.message,/não está homologado.*hábil para ser encaminhado ao setor de homologação/i);
});

test('arquivo não identificado com texto legível e sem datas nem identificadores orienta ambos',()=>{
  const r=interpretHomologation({hasToken:true,apiOk:true,apiMessage:'Arquivo não identificado',hasDates:false,hasIds:false,hasText:true});
  assert.equal(r.state,'bad');
  assert.match(r.message,/datas e identificadores válidos/i);
});

test('arquivo não identificado com datas mas sem identificadores orienta somente identificadores',()=>{
  const r=interpretHomologation({hasToken:true,apiOk:true,apiMessage:'Arquivo não identificado',hasDates:true,hasIds:false,hasText:true});
  assert.equal(r.state,'warn');
  assert.match(r.message,/identificadores válidos/i);
  assert.doesNotMatch(r.message,/datas/i);
});

test('arquivo não identificado com identificadores mas sem datas orienta somente datas',()=>{
  const r=interpretHomologation({hasToken:true,apiOk:true,apiMessage:'Arquivo não identificado',hasDates:false,hasIds:true,hasText:true});
  assert.equal(r.state,'warn');
  assert.match(r.message,/datas válidas/i);
  assert.doesNotMatch(r.message,/identificadores/i);
});

test('arquivo não identificado sem texto extraível orienta reemissão de PDF imagem',()=>{
  const r=interpretHomologation({hasToken:true,apiOk:true,apiMessage:'Arquivo não identificado',hasDates:false,hasIds:false,hasText:false});
  assert.equal(r.state,'bad');
  assert.match(r.message,/PDF de tipo imagem/i);
  assert.match(r.message,/Salvar como/i);
  assert.match(r.message,/Extrair para PDF/i);
});

test('smoke & segurança: estrutura HTML, URL da API e ausência de token hardcoded',()=>{
  assert.equal(ACESSORIAS_URL,'https://api.acessorias.com/econtinuo');
  const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  assert.match(html,/id="btnToken"/);
  assert.match(html,/id="tokModal"/);
  assert.match(html,/id="tH"/);
  assert.match(html,/id="hShortcut"/);
  assert.ok(html.indexOf('js/homologation.js')<html.indexOf('js/app.js'));
  const src=fs.readFileSync(path.join(__dirname,'..','js','homologation.js'),'utf8');
  assert.doesNotMatch(src,/Bearer\s+[A-Za-z0-9._-]{10,}/);
});

const http=require('node:http');
const {createAppServer}=require('../server.js');

test('servidor: /api/config não expõe o token e .env é bloqueado com 403',async ()=>{
  const prev=process.env.ACESSORIAS_API_TOKEN;
  process.env.ACESSORIAS_API_TOKEN='segredo-teste-123';
  const srv=createAppServer();
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  try{
    const {port}=srv.address();
    const cfgRes=await fetch(`http://127.0.0.1:${port}/api/config`);
    assert.equal(cfgRes.status,200);
    const cfgText=await cfgRes.text();
    assert.doesNotMatch(cfgText,/segredo-teste-123/);
    assert.deepEqual(JSON.parse(cfgText),{hasServerToken:true});

    const envRes=await fetch(`http://127.0.0.1:${port}/.env`);
    assert.equal(envRes.status,403);
  }finally{
    srv.close();
    if(prev===undefined)delete process.env.ACESSORIAS_API_TOKEN;
    else process.env.ACESSORIAS_API_TOKEN=prev;
  }
});

test('servidor: /api/econtinuo retorna 401 quando não há token configurado',async ()=>{
  const prev=process.env.ACESSORIAS_API_TOKEN;
  delete process.env.ACESSORIAS_API_TOKEN;
  const srv=createAppServer();
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  try{
    const {port}=srv.address();
    const res=await fetch(`http://127.0.0.1:${port}/api/econtinuo`,{method:'POST'});
    assert.equal(res.status,401);
  }finally{
    srv.close();
    if(prev!==undefined)process.env.ACESSORIAS_API_TOKEN=prev;
  }
});

test('resposta HTTP 200 com campo Erro não é tratada como homologada',()=>{
  const r=interpretHomologation({
    hasToken:true,
    apiOk:false,
    apiError:'Necessário infomar todos os campos obrigatórios.',
    apiMessage:'Necessário infomar todos os campos obrigatórios.',
    hasDates:true,
    hasIds:true,
    hasText:true
  });
  assert.equal(r.state,'bad');
  assert.equal(r.message,'Necessário infomar todos os campos obrigatórios.');
});
