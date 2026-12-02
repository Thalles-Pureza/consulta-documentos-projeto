/* ---------- Homologação (API Acessórias / e-Contínuo) ---------- */
const ACESSORIAS_URL='https://api.acessorias.com/econtinuo';
const PROXY_URL='/api/econtinuo';
const TOKEN_KEY='acessorias_api_token';
let SERVER_CONFIG={hasProxy:false,hasServerToken:false};

async function initServerConfig(){
  try{
    const res=await fetch('/api/config');
    if(res.ok){
      const data=await res.json();
      SERVER_CONFIG={hasProxy:true,hasServerToken:Boolean(data&&data.hasServerToken)};
    }
  }catch(e){}
  return SERVER_CONFIG;
}

function getApiToken(){
  try{return (localStorage.getItem(TOKEN_KEY)||'').trim();}catch(e){return '';}
}
function setApiToken(tok){
  try{
    const clean=(tok||'').trim();
    if(clean)localStorage.setItem(TOKEN_KEY,clean);
    else localStorage.removeItem(TOKEN_KEY);
  }catch(e){}
}

/**
 * Interpreta o retorno da API Acessórias combinado com os dados extraídos localmente.
 * @param {object} p
 * @param {boolean} p.hasToken - Se há token de usuário configurado.
 * @param {string} [p.apiMessage] - Mensagem/texto retornado pela API.
 * @param {boolean} [p.apiOk] - Se a requisição HTTP retornou sucesso.
 * @param {boolean} [p.homologated] - Flag explícita de homologação, se presente no JSON.
 * @param {boolean} p.hasDates - Se há ao menos uma data válida extraída.
 * @param {boolean} p.hasIds - Se há ao menos um identificador válido extraído.
 * @param {boolean} p.hasText - Se o PDF possui texto extraível (não é vazio/imagem).
 * @param {string} [p.error] - Mensagem de erro de rede/CORS/HTTP.
 */
function interpretHomologation(p){
  if(!p.hasToken){
    return {
      state:'locked',
      message:'Adicione seu token de usuário para fazer esta verificação',
      showShortcut:true
    };
  }
  if(p.error){
    return {
      state:'bad',
      message:p.error,
      showShortcut:false
    };
  }
  const msg=String(p.apiMessage||'');
  const notFound=/arquivo\s+n[ãa]o\s+identificado/i.test(msg);

  if(notFound){
    if(!p.hasText){
      return {
        state:'bad',
        message:'O documento em questão não é legível por estar em PDF de tipo imagem, sendo necessária a reemissão por opções como "Salvar como" ou "Extrair para PDF" para a consulta.',
        showShortcut:false
      };
    }
    if(p.hasDates&&p.hasIds){
      return {
        state:'warn',
        message:'Documento não está homologado, mas está hábil para ser encaminhado ao setor de homologação.',
        showShortcut:false
      };
    }
    if(!p.hasDates&&!p.hasIds){
      return {
        state:'bad',
        message:'Documento não está homologado e precisa da inclusão de campos fixos com datas e identificadores válidos para que seja homologado.',
        showShortcut:false
      };
    }
    const missing=!p.hasDates?'datas válidas':'identificadores válidos';
    return {
      state:'warn',
      message:`Documento não está homologado e precisa da inclusão de campos fixos com ${missing} para que seja homologado.`,
      showShortcut:false
    };
  }

  if(p.apiError&&!notFound){
    return {
      state:'bad',
      message:p.apiError,
      showShortcut:false
    };
  }

  if(p.homologated===true||(p.apiOk&&!/n[ãa]o\s+(est[áa]\s+)?homologado/i.test(msg))){
    return {
      state:'ok',
      message:'Documento está homologado',
      showShortcut:false
    };
  }

  return {
    state:'bad',
    message:'Documento não está homologado',
    showShortcut:false
  };
}

async function queryAcessoriasApi(file,token){
  const fd=new FormData();
  fd.append('file',file,file.name);
  const url=SERVER_CONFIG.hasProxy?PROXY_URL:ACESSORIAS_URL;
  const headers={};
  if(token)headers['Authorization']=`Bearer ${token}`;
  const res=await fetch(url,{
    method:'POST',
    headers,
    body:fd
  });
  const raw=await res.text();
  let data=null;
  try{data=JSON.parse(raw);}catch(e){}
  const apiError=data?(data.Erro||data.erro||data.error||''):'';
  const apiMessage=data?(data.message||data.mensagem||data.status||data.detail||apiError||raw):raw;
  const homologated=data&&(data.homologado===true||data.status==='homologado');
  return {apiOk:res.ok&&!apiError,status:res.status,apiMessage,apiError,homologated};
}

if(typeof module!=='undefined'&&module.exports){
  module.exports={interpretHomologation,ACESSORIAS_URL,PROXY_URL,TOKEN_KEY};
}
