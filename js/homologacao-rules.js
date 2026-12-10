/* ---------- Homologação Acessórias: configuração, regras editáveis e classificador ---------- */

// Variável de controle do aviso de possível entrega real (true = exibe confirmação; false = não exibe)
let avisoEntrega = false;

// Parâmetros operacionais da consulta na API
const HOMOLOG_CONFIG = {
  intervalMs: 700,                  // intervalo entre o início de cada envio em lote quando há token ativo
  timeoutMs: 30000,                 // tempo máximo de espera por tentativa (ms)
  maxRetries: 3,                    // tentativas em caso de timeout antes de marcar Indeterminado
  maxFileBytes: 30 * 1024 * 1024    // limite de 30 megabytes para envio pela API com token ativo
};

// Lista editável de regras: ordem importa (da mais específica para a mais genérica).
// Os textos são normalizados (sem acentos) antes da comparação com `pattern`.
const HOMOLOG_RULES = [
  {
    id: 'A_PROCESSADO',
    classe: 'A',
    subtipo: 'A_PROCESSADO',
    field: 'msg',
    pattern: /Entrega\s+(?:re)?processada\s+com\s+sucesso/i,
    homologado: true,
    status: 'homologado',
    titulo: 'Homologado',
    orientacao: 'Documento reconhecido e homologado no sistema Acessórias.'
  },
  {
    id: 'A_GENERICO',
    classe: 'A',
    subtipo: 'A_MSG',
    field: 'msg',
    pattern: /\S+/,
    homologado: true,
    status: 'homologado',
    titulo: 'Homologado',
    orientacao: 'Documento reconhecido e homologado no sistema Acessórias.'
  },
  {
    id: 'B_ILEGIVEL',
    classe: 'B',
    subtipo: 'B_ILEGIVEL',
    field: 'Erro',
    pattern: /^Ilegivel$/i,
    homologado: null,
    status: 'imagem',
    titulo: 'PDF imagem / ilegível',
    orientacao: 'O robô não conseguiu ler o texto do PDF. Reemita o arquivo em PDF pesquisável (ex.: "Extrair para PDF" ou "Salvar como").'
  },
  {
    id: 'B_NAO_IDENTIFICADO',
    classe: 'B',
    subtipo: 'B_NAO_IDENTIFICADO',
    field: 'Erro',
    pattern: /(?:nIdentificado:|Arquivo\s+nao\s+identificado)/i,
    homologado: false,
    status: 'nao_homologado',
    titulo: 'Não homologado',
    orientacao: 'Documento legível, mas não reconhecido pela base do robô. Solicite a homologação ao Suporte.'
  },
  {
    id: 'C1_COMPETENCIA',
    classe: 'C',
    subtipo: 'C1',
    field: 'Erro',
    pattern: /Impossivel\s+definir\s+a\s+competencia\s+atraves\s+do\s+documento\s*\[([^\]]+)\]/i,
    homologado: true,
    status: 'homologado',
    titulo: 'Homologado',
    orientacao: 'Documento homologado no sistema Acessórias.'
  },
  {
    id: 'C2_CADASTRO',
    classe: 'C',
    subtipo: 'C2',
    field: 'Erro',
    pattern: /Cadastro\s*(.*?)\s*inexistente/i,
    homologado: true,
    status: 'homologado',
    titulo: 'Homologado',
    orientacao: 'Documento homologado no sistema Acessórias.'
  },
  {
    id: 'C3_JA_REALIZADA',
    classe: 'C',
    subtipo: 'C3',
    field: 'Erro',
    pattern: /Entrega\s*\[.+?\]\s*ja\s+realizada\s+na\s+Comp\./i,
    homologado: true,
    status: 'homologado',
    titulo: 'Homologado',
    orientacao: 'Documento homologado no sistema Acessórias.'
  },
  {
    id: 'C4_DEMANDA_INEXISTENTE',
    classe: 'C',
    subtipo: 'C4',
    field: 'Erro',
    pattern: /Entrega\s*\[.+?\]\s*inexistente\s*\[Comp\./i,
    homologado: true,
    status: 'homologado',
    titulo: 'Homologado',
    orientacao: 'Documento homologado no sistema Acessórias.'
  },
  {
    id: 'C5_SEM_OBRIGACAO',
    classe: 'C',
    subtipo: 'C5',
    field: 'Erro',
    pattern: /Favor\s+indicar\s+obrigacao\s+correspondente\s+ao\s+tipo/i,
    homologado: true,
    status: 'homologado',
    titulo: 'Homologado',
    orientacao: 'Documento homologado no sistema Acessórias.'
  },
  {
    id: 'C6_EMPRESA_SEM_OBRIGACAO',
    classe: 'C',
    subtipo: 'C6',
    field: 'Erro',
    pattern: /Empresa\s+.+?\s+nao\s+possui\s+a\s+obrigacao/i,
    homologado: true,
    status: 'homologado',
    titulo: 'Homologado',
    orientacao: 'Documento homologado no sistema Acessórias.'
  }
];

function normHomologText(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function buildMissingLocalHint(localCtx) {
  if (!localCtx) return '';
  const faltando = [];
  if (localCtx.datesCount === 0) faltando.push('data válida');
  if (localCtx.idsCount === 0) faltando.push('identificador (CPF/CNPJ/CAEPF/CEI/IE)');
  if (!faltando.length) return '';
  return ' Atenção: na leitura local não foi encontrado(a) ' + faltando.join(' nem ') + ', o que pode impedir o processamento automático.';
}

function classifyHomolog(apiRes, localCtx) {
  const ctx = localCtx || {};
  const hasText = typeof ctx.text === 'string' ? ctx.text.trim().length > 0 : true;

  // 1. Falhas técnicas (Classe D)
  if (!apiRes || apiRes.errorType === 'timeout') {
    return {
      classe: 'D',
      subtipo: 'D_TIMEOUT',
      status: 'indeterminado',
      homologado: null,
      tokenInvalido: false,
      bordaCinza: true,
      titulo: 'Indeterminado',
      orientacao: 'Tempo esgotado ao consultar a API após ' + HOMOLOG_CONFIG.maxRetries + ' tentativas. Tente novamente.',
      motivoInterno: 'timeout'
    };
  }

  if (apiRes.errorType === 'network') {
    return {
      classe: 'D',
      subtipo: 'D_REDE',
      status: 'indeterminado',
      homologado: null,
      tokenInvalido: false,
      bordaCinza: true,
      titulo: 'Indeterminado',
      orientacao: 'Falha de rede ao comunicar com o serviço de homologação.',
      motivoInterno: 'network_error'
    };
  }

  if (apiRes.status === 401 || apiRes.status === 403) {
    return {
      classe: 'D',
      subtipo: 'D_AUTH',
      status: 'indeterminado',
      homologado: null,
      tokenInvalido: true,
      bordaCinza: true,
      titulo: 'Token inválido',
      orientacao: 'Não foi possível consultar a homologação porque o token informado é inválido ou expirou.',
      motivoInterno: 'http_' + apiRes.status
    };
  }

  let data = apiRes.data;
  if (!data && typeof apiRes.rawText === 'string' && apiRes.rawText.trim()) {
    try {
      data = JSON.parse(apiRes.rawText);
    } catch (e) {
      return {
        classe: 'D',
        subtipo: 'D_PARSE',
        status: 'indeterminado',
        homologado: null,
        tokenInvalido: false,
        bordaCinza: true,
        titulo: 'Indeterminado',
        orientacao: 'A resposta da API não pôde ser interpretada.',
        motivoInterno: 'invalid_json'
      };
    }
  }

  if (!data || (apiRes.status && apiRes.status >= 400 && !data.Erro && !data.msg)) {
    return {
      classe: 'D',
      subtipo: 'D_HTTP',
      status: 'indeterminado',
      homologado: null,
      tokenInvalido: false,
      bordaCinza: true,
      titulo: 'Indeterminado',
      orientacao: 'Erro técnico na resposta do servidor (HTTP ' + (apiRes.status || '?') + ').',
      motivoInterno: 'http_' + (apiRes.status || 'unknown')
    };
  }

  // 2. Aplicação da tabela de regras editável (Classes A, B, C)
  for (const rule of HOMOLOG_RULES) {
    const rawVal = data[rule.field];
    if (typeof rawVal !== 'string' || !rawVal.trim()) continue;
    const normVal = normHomologText(rawVal);
    if (!rule.pattern.test(normVal)) continue;

    // Cruzamento específico da Classe B com a leitura local do PDF
    if (rule.subtipo === 'B_NAO_IDENTIFICADO' && !hasText) {
      return {
        classe: 'B',
        subtipo: 'B_IMAGEM',
        status: 'imagem',
        homologado: null,
        tokenInvalido: false,
        bordaCinza: false,
        titulo: 'PDF imagem / ilegível',
        orientacao: 'Nenhum texto foi extraído do PDF localmente e o robô não identificou o documento. Reemita em PDF pesquisável.',
        motivoInterno: rawVal
      };
    }

    const extraHint = rule.homologado === true ? buildMissingLocalHint(ctx) : '';
    return {
      classe: rule.classe,
      subtipo: rule.subtipo,
      status: rule.status,
      homologado: rule.homologado,
      tokenInvalido: false,
      bordaCinza: false,
      titulo: rule.titulo,
      orientacao: rule.orientacao + extraHint,
      motivoInterno: rawVal
    };
  }

  // 3. Erro desconhecido não mapeado na tabela de regras
  return {
    classe: 'D',
    subtipo: 'D_DESCONHECIDO',
    status: 'indeterminado',
    homologado: null,
    tokenInvalido: false,
    bordaCinza: true,
    titulo: 'Indeterminado',
    orientacao: 'Retorno da API não reconhecido pelas regras configuradas.',
    motivoInterno: String(data.Erro || data.msg || '')
  };
}
