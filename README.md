# Consulta de Documentos

Site estático (HTML + CSS + JavaScript puro, sem framework e sem back-end) que lê um PDF no próprio navegador, junta todo o texto interno em um bloco e procura **datas** e **identificadores** (CPF, CNPJ, CAEPF, CEI e Inscrição Estadual).

O PDF não é enviado a nenhum servidor: toda a leitura acontece no navegador de quem usa.

Documentação completa para continuidade do desenvolvimento (por pessoas ou IAs): [DOCUMENTACAO.md](DOCUMENTACAO.md).

## Estrutura

```
consulta-documentos-projeto/
├── index.html          Estrutura da página (menu lateral, telas, painéis)
├── css/
│   └── styles.css      Visual (cores em :root, tema claro/escuro, responsivo)
└── js/                 Scripts clássicos, carregados nesta ordem pelo index.html
    ├── utils.js        $(), esc(), funções de varredura (mask, ctx, meses)
    ├── pdf-extract.js  Abre o PDF com pdf.js e junta o texto de todas as páginas
    ├── dates.js        Formatos de data (DATE_RULES) e scanDates()
    ├── identifiers.js  Validação de CPF/CNPJ, scanIds() e links de consulta (LINK)
    ├── text-view.js    Quebra do texto em linhas, destaques numerados (hl) e selo "Rep."
    ├── tables.js       Tabelas de datas e identificadores, com ordenação por coluna
    └── app.js          Interface: render(), anexo, menu, painéis, balões, navegação ao texto
```

Os arquivos compartilham o mesmo escopo global. Por isso a **ordem** das tags `<script>` no `index.html` importa.

## Como rodar localmente

Para usar também a **Consulta de Homologação** (que precisa do proxy local sem CORS), rode com Node.js:

```powershell
node server.js
# depois acesse http://localhost:8080
```

Sem token configurado, o site continua funcionando localmente em paralelo (`PARALLEL = 4`) apenas para extração de datas e identificadores. É preciso internet para carregar o leitor de PDF (pdf.js, do cdnjs), a fonte (Google Fonts) e consultar a API Acessórias.

## Como publicar

Copie a pasta inteira para qualquer hospedagem estática (Netlify, Cloudflare Pages, Vercel, GitHub Pages, Nginx, Apache ou IIS). Não há etapa de compilação.

Para funcionar sem acesso ao cdnjs e ao Google Fonts (rede corporativa restrita), baixe estes arquivos para a pasta do projeto e aponte as URLs para eles:

- `pdf.min.js` e `pdf.worker.min.js` da versão 3.11.174 do pdf.js. A URL do worker está em `js/pdf-extract.js`, e a do script principal, no `index.html`.
- A fonte Plus Jakarta Sans, trocando o `<link>` do Google Fonts em `index.html` por `@font-face` no CSS.

## Como funciona a leitura

1. **Extração** (`pdf-extract.js`): o texto de cada página é montado em um bloco, e as páginas são separadas por quebra de linha. PDFs digitalizados (imagem) não têm texto e geram o alerta correspondente.
2. **Datas** (`dates.js`): cada formato é uma regra em `DATE_RULES`, com expressão regular e função de normalização. As regras rodam em ordem de prioridade, e o trecho já reconhecido é "apagado" para não ser lido duas vezes. Datas inexistentes (como 31/02/2025) são ignoradas. A data com espaços (`01 01 2025`) só gera aviso.
3. **Identificadores** (`identifiers.js`): CPF e CNPJ têm os dígitos verificadores conferidos, e sequências inválidas são descartadas. CAEPF, CEI e Inscrição Estadual são reconhecidos pela máscara ou pelo rótulo (por exemplo, `CEI:` ou `IE:`) e não têm os dígitos conferidos.
4. **Interface** (`app.js`, `tables.js`, `text-view.js`): cada ocorrência recebe um número na ordem do texto, com listas separadas para datas e identificadores. As ocorrências são destacadas no "Texto extraído" com um balão numérico. O selo "Rep." marca as repetições. As colunas das tabelas ordenam ao clicar no nome, e o Nº leva ao trecho no texto.

## Vários documentos

Em `js/app.js`, `handleFiles()` aceita até `MAX_DOCS` (20) PDFs por vez e lê até `PARALLEL` (4) ao mesmo tempo. O primeiro documento é exibido assim que fica pronto, enquanto os demais continuam sendo lidos. Durante a leitura, o menu e o conteúdo ficam bloqueados (atributo `inert`) e uma barra azul mostra o documento em leitura, a posição dele na fila e o progresso por página. Só o texto de cada PDF fica guardado em `DOCS`, e a memória de cada PDF é liberada com `pdf.destroy()`. `showDoc()` mostra o documento atual, e as setas do cartão de anexo (`#prev` e `#next`) navegam entre eles. A varredura de datas e identificadores roda de novo a cada troca. Para mudar o limite ou o paralelismo, altere as constantes `MAX_DOCS` e `PARALLEL`.

## Como estender

- **Novo formato de data:** adicione uma entrada em `DATE_RULES` (`js/dates.js`): `[nome, regex, função que devolve o texto normalizado ou falso]`. Coloque-a antes de regras mais genéricas.
- **Novo identificador:** adicione uma chamada `mask(...)` em `scanIds()` (`js/identifiers.js`), com um `add(tipo, ...)`, e uma entrada em `LINK` com o botão de consulta.
- **Cores:** altere as variáveis em `:root` no `css/styles.css`. Existem valores para o tema claro e para o escuro.

## Limitações conhecidas

- O campo "Texto extraído" exibe até 60 mil caracteres (constante `lim` em `hl()`, em `js/text-view.js`).
- Ordenação por Data é alfabética, não cronológica, e a Inscrição Estadual não tem validação de dígitos. As demais inconsistências de ordenação estão registradas na conversa de desenvolvimento.
- Não há consulta automática à Receita Federal: os botões abrem os sites oficiais e copiam o número. Uma consulta automática exigiria um back-end próprio.
