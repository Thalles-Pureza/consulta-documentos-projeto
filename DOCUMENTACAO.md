# Consulta de Documentos — documentação completa para continuidade

Este documento permite que qualquer pessoa ou IA continue o desenvolvimento do projeto exatamente de onde parou. Leia na ordem. As seções 2, 3 e 14 são as mais importantes para quem vai editar o código.

---

## 1. O que é o projeto

Site estático (HTML + CSS + JavaScript puro, sem framework e sem back-end) para consulta de documentos. O usuário anexa um ou mais **PDFs** (até 20). O site, dentro do próprio navegador:

1. abre cada PDF, junta todo o texto interno em um bloco único;
2. procura **datas** em vários formatos e **identificadores** (CPF, CNPJ, CAEPF, CEI, Inscrição Estadual);
3. mostra o resultado em cartões, alertas, tabelas ordenáveis e no texto extraído com trechos destacados e numerados;
4. mantém um log das últimas 20 leituras.

Nenhum PDF é enviado a servidor algum. O visual segue o do **Sistema Acessórias** (print de referência enviado pelo usuário: barra lateral azul-marinho, logo circular dourado, fundo cinza claro, cartões com ícones azuis e rótulos verdes), modernizado.

O produto nasceu de um pedido do usuário para "uma site para consulta de documentos". O usuário também usa a API do Sistema Acessórias (api.acessorias.com), e uma integração futura foi mencionada como possibilidade, mas **não foi pedida nem iniciada**.

---

## 2. Regras de colaboração com o usuário (aprendidas na conversa)

- **Idioma:** sempre português do Brasil, em todas as respostas, textos de interface e comentários.
- **Nível do usuário:** tem base de programação e entende a lógica, mas se descreve como leigo em APIs e integração. Prefere **explicações detalhadas**, com passo a passo.
- **Seja honesto sobre o que foi testado.** Todos os testes feitos até aqui foram de lógica em Node (ver seção 15). **Nada foi testado em navegador real.** Diga isso sempre que entregar uma alteração visual ou de interação.
- **Quando o usuário pede para listar inconsistências e não preveni-las, apenas liste** (foi o caso da ordenação das tabelas, seção 14). Não corrija sem pedido.
- **Quando o usuário pede só uma explicação, não altere o código** (foi o caso do limite de documentos simultâneos).
- Interprete pedidos ambíguos com a opção mais razoável, **declare a interpretação** e ofereça a alternativa (seção 13 lista todas as interpretações adotadas).
- Os textos exatos pedidos pelo usuário (seção 12) devem ser mantidos literalmente.
- Mantenha as cores já definidas (seção 7). O usuário pediu explicitamente "modernizar mantendo as cores".

---

## 3. Estado atual e pendências

### Pronto e entregue
Tudo o que está descrito nas seções 5 a 12 e no histórico da seção 16.

### Pedido recente, estado incerto: "Ver mais" nas tabelas
O usuário pediu (em outra ferramenta, o Google Antigravity, e compartilhou uma captura de tela):

> "Faça com que os campos de Datas Identificadas e identificadores e consulta na receita federal exibam somente os 3 primeiros encontrados, disponibilizando um botão de Ver Mais logo abaixo e centralizado na aba para carregar os próximos 10"

O agente do Antigravity respondeu que não conseguiu aplicar a edição (os trechos a substituir não foram encontrados) e indicou "1 file changed +28 −6" em `js/tables.js`. **Pode haver uma edição parcial em `tables.js`.** Antes de continuar:

1. compare `js/tables.js` com a versão do zip original (`consulta-documentos-projeto.zip`) ou com `git diff`;
2. se estiver quebrado ou incompleto, restaure o original e implemente de novo;
3. **reescreva as funções `drawDates()` e `drawIds()` inteiras**, em vez de trocar trechos (as linhas desse arquivo são muito longas e contêm HTML em template literals, o que faz buscas de texto falharem).

Requisitos desse recurso, conforme o pedido e as decisões já tomadas:
- cada tabela mostra apenas os **3 primeiros** itens, **depois** de aplicar a ordenação escolhida;
- botão **"Ver mais"** abaixo da tabela, centralizado, que mostra mais **10** itens por clique e some quando todos estiverem visíveis (sugestão: exibir também "Mostrando X de Y");
- guardar a quantidade visível separadamente para datas e identificadores; voltar a 3 ao exibir outro documento (`render()` em `app.js`) e ao mudar a ordenação;
- manter inalterados: colunas, números (Nº), selo "Rep.", clique do Nº que leva ao texto extraído;
- atenção: o clique no Nº procura a marca `#m-d-N` ou `#m-i-N` no texto, que existe para todos os itens, mesmo os ocultos pela paginação, então continua funcionando.
- a frase "e consulta na receita federal" do pedido refere-se ao painel "Identificadores e consulta na Receita Federal", ou seja, a tabela de identificadores.

### Sugestões ainda não pedidas (não implementar sem confirmação)
Corrigir as inconsistências da seção 14, OCR para PDFs digitalizados, hospedar pdf.js e a fonte localmente, back-end para consulta automática na Receita e integração com a API do Acessórias, e um teste no navegador de tudo (seção 15).

---

## 4. Onde está o código

Existem **duas representações do mesmo código**:

| Representação | Onde | Observação |
|---|---|---|
| Arquivo único | Artefato publicado em https://claude.ai/artifact/VcC4oe8bcTHq4J8RSms7Tn (arquivo `consulta-documentos.html`) | Fonte original durante o desenvolvimento no ambiente do Claude. |
| Projeto dividido | `consulta-documentos-projeto/` (entregue em zip) | Gerado a partir do arquivo único cortando em marcadores. **Quem continuar fora do ambiente do Claude (por exemplo, no Antigravity) deve tratar esta pasta como a fonte da verdade.** |

O projeto dividido foi gerado por um script que corta o `<script>` principal nos comentários-marcadores:

```
/* ---------- Extração              -> js/pdf-extract.js
/* ---------- Utilitários de varredura -> js/utils.js (junto com o início do script: $ e esc)
/* ---------- Datas ----------      -> js/dates.js
/* ---------- Identificadores ----------  -> js/identifiers.js (junto com "Consulta na Receita Federal": LINK)
/* ---------- Texto com destaques   -> js/text-view.js
/* ---------- Tabelas ordenáveis    -> js/tables.js
/* ---------- Log de leituras       -> js/log.js
/* ---------- Tela ----------       -> js/app.js
```

Se alguém voltar a editar o arquivo único, o projeto dividido precisa ser regenerado (e vice-versa). Para reconstruir o arquivo único, basta colocar o conteúdo de `css/styles.css` em um `<style>` e concatenar os JS, **na ordem da seção 6**, em um `<script>`.

---

## 5. Stack, dependências e restrições

- HTML, CSS e JavaScript clássicos. **Sem módulos ES, sem bundler, sem npm.**
- **pdf.js 3.11.174** carregado de `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js` (tag no `<head>`). O worker é criado por um Blob com `importScripts("…/pdf.worker.min.js")` (em `js/pdf-extract.js`, variável `workerUrl`).
- **Fonte:** Plus Jakarta Sans via Google Fonts (`<link>` no `<head>`), com fallback `system-ui, sans-serif`.
- **Requer internet** para pdf.js e a fonte (a menos que sejam hospedados localmente).
- **Armazenamento:** apenas `localStorage` com a chave `cd_log` (log de leituras). Sempre dentro de `try/catch`.
- **Restrições do ambiente publicado no claude.ai** (importante se for republicar lá): scripts externos só de cdnjs.cloudflare.com, cdn.jsdelivr.net/npm, cdn.tailwindcss.com e code.jquery.com; estilos externos só do Google Fonts; **requisições `fetch` para outros sites são bloqueadas**. Por isso a consulta automática de CNPJ (BrasilAPI) foi **removida**.
- Compatibilidade: usa recursos modernos (`inert`, `:has()`, `color-mix()`, lookbehind em regex, `matchAll`). Navegadores atuais.

---

## 6. Estrutura de arquivos e ordem de carga

```
consulta-documentos-projeto/
├── index.html          estrutura (menu, telas, painéis) + <script> na ordem abaixo
├── README.md           guia curto de uso e publicação
├── DOCUMENTACAO.md     este arquivo
├── css/styles.css      todo o visual (tokens em :root, tema claro/escuro, responsivo)
└── js/                 scripts clássicos, escopo global compartilhado
    1 utils.js              $(), esc(), mask(), ctx(), MES/NM/MESES, vd(), yok(), p2()
    2 pdf-extract.js        extract(file,onPage)
    3 dates.js              DATE_RULES, scanDates(t)
    4 identifiers.js        cpfOk, cnpjOk, fCPF, fCNPJ, scanIds(t), LINK
    5 homologacao-rules.js  avisoEntrega, HOMOLOG_CONFIG, HOMOLOG_RULES, classifyHomolog()
    6 homologacao-api.js    token (localStorage), gerarCnpjAlfaTeste(), PDF sanitizado, fila 1,7s
    7 text-view.js          LS, wrapLines, lineAt, rp, hl
    8 tables.js             DATES/IDS, SORT, KEYS, cmp, sorted, th, drawDates, drawIds
    9 log.js                LOG, logSave, summary, logAdd, drawLog, botão "Limpar log"
   10 app.js                setState, tokenUi, homologUi, render, leitura em lote, navegação, teclado
```

**A ordem das tags `<script>` importa**: todos compartilham o escopo global (funções e `let/const` de topo). Os scripts ficam no fim do `<body>`, depois do DOM. `log.js` e `app.js` executam código no carregamento (leem o DOM e o `localStorage`).

Tamanhos aproximados: `index.html` 11 KB, `styles.css` 12 KB, `app.js` 11 KB, demais 1 a 4 KB cada.

---

## 7. Identidade visual

Tokens em `:root` de `css/styles.css` alinhados ao tema escuro da **Intranet Acessórias**:

| Token | Valor | Uso |
|---|---|---|
| `--nav`, `--nav2`, `--navd` | `#0b111c`, `#162133`, `#0b111c` | barra lateral escura com borda `--bd` |
| `--btn`, `--btn-tx` | `#78a7d6`, `#0c131f` | botões principais (azul-aço da intranet), barra de progresso, foco |
| `--gold`, `--gold2` | `#d8b26e`, `#b9854a` | dourado/bronze: logo, linha inferior da barra superior, introdução, datas |
| `--bg`, `--card`, `--top`, `--soft`, `--bd` | `#0c131f`, `#162133`, `#0b111c`, `#1b283d`, `#25344d` | fundo azul-marinho escuro, cartões ardósia e bordas |
| `--blue`, `--ico` | `#78a7d6` | azul de destaque e ícones |
| `--green` | `#a5c85a` | rótulos dos cartões |
| `--ok`, `--yel`, `--bad` | `#38b86c`, `#e6b012`, `#e05247` | estados verde, amarelo, vermelho (e `#9aa0a6` cinza em `.st-gray`) |

- Fonte Plus Jakarta Sans, cantos arredondados (14 a 20 px), sombras suaves.
- **Bronze = datas** (`--gold2`), **azul = identificadores** (`#2f7fc1`), em marcas do texto, balões, números e selos.
- **Verde "característico"** (`--ok`) é usado no contorno de sucesso e no item selecionado no texto.
- O texto "Anexe um arquivo e o sistema encontra datas e identificadores" usa **degradê de `--gold` para `--gold2`** (`background-clip:text`), a mesma cor do logo.
- Logo: SVG circular com degradê `#f0cf94 → #b9854a` e um "A" azul-marinho.

---

## 8. Fluxo de dados (da seleção ao resultado)

```
Escolher/arrastar arquivos
  -> handleFiles(files)            (app.js)
       filtra PDFs (isPdf), aplica MAX_DOCS=20, monta DOCS[]
       lock(true) (inert), mostra barra de progresso
       4 workers em paralelo (PARALLEL=4) executam:
         extract(file,onPage)      (pdf-extract.js)  -> d.text | d.error
         logAdd(d)                 (log.js)          -> LOG + localStorage
       quando o doc 0 termina -> showDoc(0)
       ao terminar todos -> lock(false), esconde a barra
  -> showDoc(i)                    (app.js)
       render(text,name)           (app.js)
         scanDates(text) / scanIds(text)
         LS = wrapLines(text, spans)   (linhas de ~90 caracteres)
         atribui .line a cada ocorrência (lineAt)
         define cartões, contornos, alertas
         DATES=…; IDS=…; drawDates(); drawIds()
         #texto.innerHTML = hl(text, spans)
```

A varredura (`scanDates`/`scanIds`) roda **de novo a cada exibição** de um documento (não há cache de resultados, só do texto) e uma vez na hora do registro do log (`summary`).

---

## 9. Estruturas de dados

```js
// Um documento lido (DOCS[i])
{ name:'arquivo.pdf', state:'wait'|'read'|'done', frac:0..1, text:'…' | error:'mensagem' }
// text pode ser '' (PDF sem texto); por isso a checagem é text===undefined, nunca !text

// Ocorrência de data (DATES[], ordenada por posição no texto)
{ norm:'05/03/2024' | 'Competência 01/2025' | 'Exercício 2025',
  kind:'dd/mm/aaaa (com . / ou -)'…, raw:'texto original', pos:índice, ctx:'trecho ao redor',
  num:1..N (sequência), n:total de vezes que o mesmo norm aparece, rep:[nums das OUTRAS ocorrências], line:nº da linha }

// Ocorrência de identificador (IDS[])
{ type:'CPF'|'CNPJ'|'CAEPF'|'CEI'|'Inscrição Estadual', raw, digits, valid:true|null,
  pos, len, ctx, num, n, rep, line }

// Trecho para destaque (retornado por scanDates/scanIds em .spans)
{ s:início, e:fim, n:num }      // hl() acrescenta c:'d' (data) ou c:'i' (identificador)

// Ordenação
SORT = { d:{col:'num',dir:1}, i:{col:'num',dir:1} }     // dir 1 = crescente, -1 = decrescente
KEYS.d = { num, data(norm), formato(kind), linha, trecho(ctx) }
KEYS.i = { num, tipo, ident(digits), linha, valid(rótulo), consulta(rótulo do botão) }

// Log (localStorage 'cd_log', mais recente primeiro, máximo 20)
{ t:timestamp, name, al:nº alertas, d:nº datas, i:nº identificadores }  |  { t, name, err:true }
```

**Numeração:** cada **ocorrência** recebe um número próprio, em ordem de aparição no texto, com **listas independentes** para datas e identificadores. O mesmo valor repetido recebe números diferentes.

---

## 10. Regras de negócio

### 10.1 Datas (`js/dates.js`)
Regras em `DATE_RULES`, aplicadas **nesta ordem**. A cada regra, o trecho reconhecido é substituído por espaços (função `mask`, que preserva o comprimento) para não ser lido por regras seguintes.

1. `dd/mm/aaaa` com separador `/`, `.` ou `-` (o mesmo separador nas duas posições); exige data válida (`vd`).
2. `dd/mm/aa` (somente com `/`); o ano vira `20aa`.
3. `dia de mês de ano`: `01 de Janeiro de 2025` (mês por extenso ou abreviado, sem diferenciar maiúsculas).
4. Mês por nome com ano: `Jan/2025`, `Janeiro/2025` (separadores `/` ou `-`) → `Competência 01/2025`.
5. `Exercício 2025` → `Exercício 2025`.
6. `mm/aaaa` ou `mm-aaaa` → `Competência mm/aaaa`.
7. `aaaa/mm` ou `aaaa-mm` → `Competência mm/aaaa`.
8. Seis dígitos: `aaaamm` (`202501`) ou `mmaaaa` (`012025`).

Validação (`vd`): mês 1 a 12, dia válido para o mês, ano entre 1900 e 2100 (`yok`).

**Data ilegível:** o padrão `dd mm aaaa` com espaços (`01 01 2025`), válido como data, é procurado **depois** das demais regras. Ele **não** entra na lista de datas: gera apenas o alerta vermelho de "não pode ser lida" (`unread[]`).

### 10.2 Identificadores (`js/identifiers.js`)
`scanIds` aplica `mask` nesta ordem (cada achado é apagado do texto de trabalho):

1. **CAEPF com máscara** `000.000.000/000-00`.
2. **CEI com máscara** `00.000.00000/00`.
3. **CEI ou CAEPF rotulado** (`CEI: …`, `CAEPF: …`): 12 dígitos = CEI, 14 = CAEPF; destaca só o número.
4. **Inscrição Estadual rotulada**: `Inscrição Estadual: …` e `IE: …` (exige `:` ou `-`) seguidos de número válido (`ISENTO` e títulos sem número não são reconhecidos como identificador).
5. **CNPJ alfanumérico com máscara** (novo padrão da Receita), exige pelo menos uma letra.
6. **CNPJ numérico**, com ou sem máscara (14 dígitos).
7. **CPF**, com ou sem máscara (11 dígitos).

Validação: **CPF e CNPJ têm os dígitos verificadores conferidos** (`cpfOk`, `cnpjOk`; sequências de dígitos iguais são inválidas). Sequências que falham **não são identificadores**: são descartadas **sem nenhum aviso** (decisão do usuário; ver seção 14, item sobre código morto). CAEPF, CEI e Inscrição Estadual **não** têm dígitos validados (`valid:null`).

Rótulos da coluna Validação: "Dígitos válidos" (CPF/CNPJ), "Depende do estado" (IE), "Formato reconhecido" (CEI/CAEPF).

### 10.3 Consulta na Receita Federal
**Não há consulta automática.** `LINK` mapeia o tipo para o rótulo e a URL do botão:

| Tipo | Botão | URL |
|---|---|---|
| CNPJ | Abrir consulta CNPJ (Receita) | solucoes.receita.fazenda.gov.br/servicos/cnpjreva/cnpjreva_solicitacao.asp |
| CPF | Abrir consulta CPF (Receita) | servicos.receita.fazenda.gov.br/servicos/cpf/consultasituacao/consultapublica.asp |
| CAEPF, CEI | Abrir Receita Federal | www.gov.br/receitafederal |
| Inscrição Estadual | Abrir Sintegra | www.sintegra.gov.br |

Ao clicar, o número (somente dígitos) é copiado para a área de transferência (`data-copy`). A consulta de CPF exige data de nascimento e captcha; CEI/CAEPF não têm consulta pública automatizável; IE depende de cada SEFAZ.

### 10.4 Alertas (função `render`, `app.js`)
- Texto vazio (`!text.trim()`): **1** alerta vermelho (seção 12).
- Senão: um alerta vermelho por data ilegível; mais um amarelo se **não há datas válidas nem ilegíveis**; mais um amarelo se **não há identificadores**.
- O painel de Alertas fica oculto quando não há alertas.
- `summary()` em `log.js` usa **a mesma fórmula** para o log: `al = unread + (sem datas e sem ilegíveis ? 1 : 0) + (sem ids ? 1 : 0)`, e `1` para texto vazio. **Se mudar uma, mude a outra.**

### 10.5 Cores de estado
- **Contorno do cartão de anexo (`#drop`)** (classes `st-ok|st-warn|st-bad`): verde = há datas **e** identificadores; amarelo = há só um dos dois; vermelho = nenhum.
- **Cartão "Datas encontradas" (`#tD`)**: verde se há data válida; vermelho se não há data válida (inclusive quando só há data ilegível entre espaços). **Cartão "Identificadores" (`#tI`)**: verde se há; vermelho se não há (não existe amarelo).
- Texto vazio: ambos vermelhos. Sem leitura: sem cor (`setState('')`).
- Não existe mais o texto "Leitura concluída" (removido a pedido).

---

## 11. Interface, tela por tela

### Barra lateral (`aside`)
- Faixa fixa de **64 px só com ícones**. O título aparece **apenas enquanto o mouse está sobre o botão** (ou com foco de teclado): `.item:hover .label` / `:focus-visible`. Ao tirar o mouse, recolhe, mesmo que a aba continue aberta. Em dispositivos sem mouse (`@media (hover:none)`), o toque expande (`.open`) e o toque em outro botão recolhe o anterior.
- Itens: **Consulta** (`vMain`), **Datas** (`vDatas`), **Identificadores** (`vIds`), **Alertas** (`vAlertas`), **Log** (`vLog`). (Os links externos de Receita Federal e Sintegra da barra lateral foram removidos a pedido.)
- Os botões de Datas, Identificadores e Alertas **não rolam para os resultados**: abrem telas explicativas (formatos de data aceitos, identificadores lidos, tipos de alerta e legenda das cores). O botão Log abre o log.
- Cada botão tem `aria-label` (o rótulo visível fica oculto por `display:none`).
- A navegação entre telas é a função `show(v)`; o conteúdo vive em `#vMain`, `#vDatas`, `#vIds`, `#vAlertas`, `#vLog`.

### Tela principal (`#vMain`), de cima para baixo
1. **Introdução** em degradê dourado.
2. **Dois cartões** (`#tD` Datas encontradas, `#tI` Identificadores) com contagem e contorno colorido; clicar rola até o painel correspondente.
3. **Cartão de anexo (`#drop`)**: nome do arquivo (`#fname`), contador "Documento X de N · use as teclas ← →" (`#cnt`, só com 2 ou mais), botão "Escolher arquivos" (`#pick`; `<input type="file" multiple accept=".pdf">`), texto de apoio, `#status`. **Setas** `#prev` (esquerda) e `#next` (direita) nos cantos; aparecem com 2 ou mais documentos; ficam desabilitadas no primeiro/último (sem voltar ao início). Aceita arrastar e soltar.
4. **Barra de progresso azul (`#prog`)** entre o cartão de anexo e os painéis, visível só durante a leitura: "Lendo documento N de T: nome.pdf (+k em paralelo)", "X de T concluídos", barra por páginas. Some 700 ms depois de terminar.
5. **Painéis**: Alertas (`#pAlertas`), Datas identificadas (`#pDatas`), Identificadores e consulta na Receita Federal (`#pIds`), Texto extraído (`#pTexto`).

A página **não rola sozinha** após a leitura (pedido do usuário).

### Leitura em lote (`handleFiles`)
- `MAX_DOCS=20`: excedentes são ignorados com o aviso "Limite de 20 documentos por vez: N arquivo(s) não foram lidos."; arquivos que não são PDF: "N arquivo(s) ignorado(s) por não serem PDF."; nenhum PDF: "Somente arquivos PDF são aceitos."
- `PARALLEL=4` leituras simultâneas; o documento 1 é exibido assim que fica pronto, mesmo com os outros em andamento.
- **Bloqueio:** durante a leitura `aside` e `main` recebem `inert=true` e o `body` ganha `.busy` (cursor de espera). A rolagem continua livre.
- PDF corrompido/protegido: o item entra com `error` ("Não foi possível abrir o PDF: …") sem travar os outros; o log registra "Não foi possível abrir o PDF".
- Cada PDF lido libera memória com `pdf.destroy()`.
- Nova seleção **substitui** a anterior. `BUSY` impede nova seleção durante a leitura.

### Painéis e tabelas
- Datas, Identificadores e Texto extraído têm **botão de minimizar** (seta no canto direito) e, logo à direita do painel na mesma linha (`.panel-row`), a checkbox estilizada **"Exibir completo"** (`input[data-keep]`, fundo azul e marcação amarela, persistida em `localStorage` `cd_keep_open`), que define se o painel abre expandido ou comprimido após a consulta (painel + caixa ocupam juntos a largura total da área); **a faixa inteira do título é clicável** (`h2:has(.min)`).
- **Tabela de datas:** Nº, Data, Formato, Linha, Trecho. **Tabela de identificadores:** Nº, Tipo, **Identificador** (antes "Número"), Linha, Validação, Consulta.
- **Nome da coluna = botão** que ordena (crescente no primeiro clique, inverte no segundo; seta ▲/▼ e `aria-sort`). A ordenação reinicia em "Nº crescente" a cada documento exibido. Ordenação em `sorted(k)`; textos usam `localeCompare('pt-BR',{numeric:true})`, números usam subtração.
- **Nº = botão** (`.bn.go`, `data-m="d-N"|"i-N"`): abre o painel de texto se estiver minimizado, rola o campo até a marca (`#m-d-N`/`#m-i-N`), centraliza e **destaca em negrito com fundo e contorno verdes** (`mark.sel`). Se a marca não existir (texto acima de 60 mil caracteres ou sobreposição), mostra aviso em `#goMsg`.
- **Selo "Rep."** (`.rpw`, `rp()`): aparece ao lado do Nº **apenas da segunda ocorrência do mesmo valor em diante** (a primeira não recebe). Ao passar o mouse (ou focar), um balão fixo (`.tip`) mostra "Repete em:" com os números de **todas as outras** ocorrências (inclusive a primeira). Não existe coluna "Ocorrências" (removida a pedido).
- Abaixo de cada tabela há texto explicativo (ordenação, Nº, Linha, Rep., botão da Receita).

### Texto extraído (`#texto`)
- O texto vem **em bloco**: cada página é um bloco, páginas separadas por `\n` (`pdf-extract.js`). Uma tentativa de reconstruir as linhas reais do PDF foi **descartada** a pedido do usuário ("ficou confusa").
- `wrapLines(t,spans,90)` quebra o texto em linhas de até ~90 caracteres, em espaços e **nunca dentro de um trecho destacado**. O resultado `LS` é o vetor de inícios de linha; `lineAt(pos)` converte posição em nº da linha (usado na coluna Linha).
- `hl(t,spans)` monta uma `div.L` por linha, com `span.g` (numeração) e `span.t`. **Só as linhas 1, 5, 10, 15, … mostram número** (as demais ficam vazias, mas contam). Exibe no máximo **60 mil caracteres** (constante `lim`).
- Datas com **fundo bronze**, identificadores com **fundo azul**, cada um com **balão numérico** no canto superior direito (`.bal`) com o número da sequência.
- Campo com rolagem vertical e horizontal (`white-space:pre`).
- Legenda e `#goMsg` ficam acima do texto; o `<details>` abre expandido.

### Log (`#vLog`)
- Tabela: **Horário** (formato `dd/mm/aaaa hh:mm:ss`), **Arquivo**, **Resultado** (três selos: "N datas" [`#15561C` se > 0, vermelho se 0 inclusive quando só houver data separada por espaços], "N identificadores" [`#15561C` se > 0, vermelho se 0] e status de homologação [`Homologado` em `#15561C`, `Não homologado` em vermelho, `Indeterminado` em cinza, ou `Sem token` em cinza com legenda ao passar o mouse: *"Devido à falta de token salvo durante a consulta, não foi possível validar essa informação"*]; o selo de alertas foi removido).
- Máximo **20** (`LOG_MAX`), mais recente no topo, **persistido** no `localStorage` (`cd_log`). Botão **"Limpar log"**. Cada documento lido gera um registro, no momento em que termina de ser lido.

### Teclado
- **← / →**: documento anterior/próximo (`showDoc`), apenas se há 2 ou mais documentos, a tela é `vMain`, o site não está bloqueado, sem Ctrl/Alt/Shift/Meta, e o foco não está em input/textarea/select/contenteditable. Nas pontas não faz nada.
- **↑ / ↓**: mudam a "seção principal", na ordem `.tiles` (cartões) → `#pAlertas` → `#pDatas` → `#pIds` → `#pTexto`, **pulando as ocultas**. Rola com `scrollIntoView` (a primeira volta ao topo) e a seção pisca com contorno azul (`.flash`, 900 ms). O índice atual é `SI`; se a seção atual saiu da tela (rolagem manual), `SI` é recalculado pela posição. Não age dentro de `#texto`, nem com modificadores, nem nas pontas (rolagem nativa volta). **Efeito colateral conhecido:** sequestra as setas de rolagem na tela principal com resultados.

### Telas explicativas
`#vDatas` (tabela de formatos + aviso de "01 01 2025" + nota sobre datas inexistentes), `#vIds` (tabela de identificadores), `#vAlertas` (legenda das cores do contorno, legenda dos cartões Datas/Identificadores, lista de alertas possíveis).

---

## 12. Textos fixos que devem ser mantidos

- **PDF sem texto** (alerta vermelho, `render`): "**Não foi possível extrair nenhum texto deste PDF.** O documento pode estar vazio ou ser um PDF do tipo imagem (digitalizado). Tente emitir o documento novamente por opções como ‘Extrair para PDF’ ou ‘salvar como’ e tente consultá-lo novamente, por gentileza. Caso ele permaneça ilegível, entre em contato com o Suporte." As aspas simples foram trocadas por ‘ ’ tipográficas porque o texto está dentro de uma string JS com aspas simples. Na tela `#vAlertas` há uma versão resumida da mesma orientação.
- **Data ilegível:** "Data **01 01 2025** identificada, mas não pode ser lida. Ajuste-a ou adicione outra data nos formatos aceitos (ex.: 01/01/2025, 01.01.2025, Jan/2025)." + trecho.
- **Sem datas:** "Nenhuma data em formato reconhecido foi encontrada no documento."
- **Sem identificadores:** "Nenhum identificador (CPF, CNPJ, CAEPF, CEI ou Inscrição Estadual) foi encontrado."
- Introdução: "Anexe um arquivo para validá-lo no eContínuo".
- Botões dourados: **"Receita F."** e **"Sintegra"**.
- Os textos "Olá, consulta de documentos" e "Tudo é lido no seu navegador" foram **removidos a pedido** e não devem voltar.

---

## 13. Decisões e interpretações adotadas (todas passíveis de mudança)

1. **Somente PDF** (outros formatos foram removidos a pedido; docx/xlsx/imagens fora).
2. **Cartão "Alertas"** e **cartão "Anexar PDF"** da linha de resumo foram **removidos** (pedidos do usuário). Restam "Datas encontradas" e "Identificadores".
3. **Botão "Consultar situação"** (BrasilAPI) removido: não funcionava no ambiente publicado.
4. **Alerta e ícone "!" de sequências descartadas** (CPF/CNPJ de dígito inválido) foram **removidos**: "se não é identificador válido, não deve ser considerado". O código ainda retorna `drop` e `dropped` em `scanIds` e mantém, sem uso, o ramo `.exc` em `showTip` e os estilos `.exc` e `.panel h2.l` (código morto, seguro de apagar).
5. **Cartão de datas amarelo** só quando **não há data válida** e há data ilegível; com datas válidas e ilegíveis juntas fica **verde** (o alerta vermelho continua aparecendo). Ofereci mudar para amarelo sempre que houver ilegível; o usuário não respondeu.
6. **Numeração por ocorrência** (cada repetição tem número próprio) e **"Rep."** só da segunda ocorrência em diante.
7. **Log persistente** (`localStorage`) com botão "Limpar log" (decisão minha; ofereci apagar ao fechar a página; sem resposta).
8. **Setas de navegação entre documentos desabilitadas nas pontas**, sem circular.
9. **Limite de 20**: o excedente é ignorado, com aviso.
10. **A página não rola após a leitura**; o parâmetro `scroll` de `render()`/`showDoc()` permanece mas **não é mais usado**.
11. **Data (dd/mm/aa)** assume o século 20xx.
12. A coluna **Consulta** e **Trecho** são ordenáveis, apesar de pouco úteis (o usuário pediu "todas as colunas").

---

## 14. Inconsistências e limitações conhecidas (não corrigidas de propósito)

O usuário pediu que **fossem listadas, não prevenidas**. Cada item traz a possível solução.

**Coluna Data**
1. Ordenação **alfabética**, não cronológica (compara o dia primeiro). *Solução:* guardar um valor ordenável (aaaa-mm-dd) ao lado do texto.
2. Tipos misturados: datas completas, "Competência" e "Exercício" ficam em blocos separados; competências ordenam pelo mês antes do ano. *Solução:* converter tudo para uma data de referência (competência = dia 1; exercício = 1º de janeiro) ou ordenar por tipo e depois por data.
3. "01/01/25" é exibida como "01/01/2025", igual à data completa; só a coluna Formato diferencia.

**Coluna Identificador**
4. Tipos diferentes são comparados entre si pelo valor numérico dos dígitos (CPF, CNPJ, CEI e IE misturados). *Solução:* ordenar por Tipo e depois pelo identificador.
5. Zeros à esquerda são ignorados (`numeric:true`). *Solução:* comparar o texto completo, de tamanho fixo.
6. "ISENTO" e CNPJ alfanumérico não ordenam por valor numérico (letras vão ao fim).

**Outras colunas**
7. Validação ordena pelo rótulo (ordem alfabética sem sentido lógico). *Solução:* peso numérico por situação.
8. Consulta ordena pelo nome do botão (repete a ordenação por Tipo). *Solução:* remover a ordenação.
9. Trecho ordena pelo texto ao redor (parece aleatório). *Solução:* ordenar a partir do próprio item ou remover.
10. Linha e Nº dão quase a mesma ordem.
11. Empates mantêm a ordem de aparição também na ordem decrescente. *Solução:* desempate invertido pelo Nº.

**Clique no Nº**
12. Texto limitado a 60 mil caracteres: ocorrências além disso não têm marca (aviso em `#goMsg`). *Solução:* aumentar o limite ou paginar o texto.
13. Marcas sobrepostas (por exemplo, data dentro de identificador) ou que cruzam uma quebra de página no PDF (`\n`) ficam sem marca ou cortadas; o aviso do item 12 é impreciso nesse caso.

**Outras**
14. Falsos positivos possíveis: seis dígitos soltos que pareçam `aaaamm`/`mmaaaa`; `dd/mm/aa` é ambíguo (pode ser mm/dd/aa); `mm/aaaa` pode casar frações ou números.
15. CAEPF, CEI e IE não têm dígitos verificados; CNPJ alfanumérico só é reconhecido **com máscara**.
16. PDFs digitalizados (imagem) não têm texto; não há OCR.
17. O worker do pdf.js é criado por Blob; pode falhar em páginas com CSP restritiva.
18. As setas ↑/↓ sequestram a rolagem na tela principal com resultados.
19. O log guarda nomes de arquivos no navegador (privacidade em computadores compartilhados).
20. A quebra em linhas de 90 caracteres é independente das linhas reais do PDF; a coluna "Linha" refere-se a **essas** linhas.

---

## 15. Testes feitos e como reproduzir

**Todos os testes foram de lógica em Node, com DOM simulado. Nenhuma interação foi validada em navegador real.** Verificado em Node: sintaxe de todos os arquivos (`node --check`), varredura de datas e identificadores com textos de exemplo, validação de CPF/CNPJ e descarte de inválidos, ordenação de cada coluna, quebra de linhas e numeração, limite de 20 documentos, concorrência máxima de 4, exibição do primeiro documento enquanto os outros leem, bloqueio e liberação, log (limite de 20, plural/singular, persistência simulada), setas do teclado (← →) e navegação ↑ ↓ (incluindo seções ocultas e rolagem manual).

**Não verificado em navegador (testar manualmente):** leitura de PDFs reais com pdf.js e o worker em Blob; aparência (barra lateral, balões, destaques, contornos, tema escuro, celular); rolagem e destaque verde ao clicar no Nº; arrastar e soltar; botão de arquivo; `inert` bloqueando de fato; `localStorage` do log; comportamento com PDFs grandes.

**Como testar a lógica em Node** (padrão usado): ler os arquivos JS, concatenar na ordem da seção 6 e avaliar com `new Function`, passando stubs. Exemplo mínimo:

```js
const fs=require('fs'),r='js/';
const code=['utils','pdf-extract','dates','identifiers','text-view','tables'].map(f=>fs.readFileSync(r+f+'.js','utf8')).join('\n')
  +';return {scanDates,scanIds,wrapLines,lineAt};';
const api=new Function('document','pdfjsLib',code)({createElement:()=>({}),querySelector:()=>({})},undefined);
const t='Emitido 05/03/2024, CNPJ 11.222.333/0001-81, CPF 529.982.247-25, Jan/2024, 01 01 2025 e 123.456.789-00.';
console.log(api.scanDates(t).dates.map(d=>d.norm), api.scanIds(t).ids.map(i=>i.type+':'+i.digits));
// esperado: [ '05/03/2024', 'Competência 01/2024' ] e CNPJ 11222333000181 + CPF 52998224725; "01 01 2025" vira alerta; o CPF inválido é descartado
```

Dados úteis para teste: CPF válido `529.982.247-25`; CNPJ válidos `11.222.333/0001-81` e `00.000.000/0001-91`; CPF inválido `123.456.789-00`.

**Checklist manual sugerido:** (1) anexar 1 PDF com texto; (2) anexar 3 a 5 PDFs e navegar com setas e teclado; (3) anexar mais de 20; (4) anexar PDF digitalizado (alerta e contornos vermelhos); (5) anexar arquivo não PDF; (6) clicar no Nº e conferir o destaque verde; (7) ordenar cada coluna; (8) passar o mouse em "Rep."; (9) minimizar painéis; (10) conferir o log e "Limpar log"; (11) redimensionar para celular; (12) tema escuro do sistema.

---

## 16. Histórico das solicitações do usuário (ordem cronológica)

1. Criar o site de consulta de documentos com a paleta e a organização do print do Sistema Acessórias; anexar arquivo, varrer datas em formatos listados, reconhecer `01 01 2025` apenas como aviso, buscar CPF/CEI/CAEPF/CNPJ/IE (com ou sem máscara) e consultar na Receita.
2. Limitar a PDF; botões laterais (Datas, Identificadores, Alertas) deixam de rolar e abrem telas explicativas; aviso de PDF digitalizado; visual moderno mantendo as cores; remover saudação e frase; introdução na cor do logo; barra lateral só com ícones que expandem; contorno verde/amarelo/vermelho no cartão de anexo; remover "leitura concluída".
3. Remover "Consultar situação"; títulos só ao passar o mouse; rótulos "Receita F." e "Sintegra".
4. Corrigir botões que permaneciam expandidos após o clique.
5. Explicação do que era "ocorrências"; destaques bronze/azul com balões numerados no texto extraído, listas de datas e identificadores separadas.
6. Números diferentes para repetições; coluna Linha; depois voltar à leitura em bloco com numeração de linhas só na 1 e de 5 em 5.
7. Coluna "Repete em:" → balão; depois substituir a coluna Ocorrências pelo selo "Rep." com balão; selo só da primeira repetição em diante.
8. Contorno dos cartões Datas e Identificadores (verde/vermelho/amarelo); novo texto do alerta de PDF sem texto.
9. Retirar o cartão "Alertas" da linha de resumo.
10. Explicação de como publicar como serviço independente; otimizar o botão de escolher arquivo (`accept=".pdf"`).
11. Botão de minimizar painéis; título inteiro clicável.
12. Clique no Nº leva ao texto (negrito e verde); ordenação por colunas; renomear "Número" para "Identificador"; lista de inconsistências.
13. Explicação da coluna Validação.
14. Ícone "!" com sequências descartadas; depois **removido** junto com o alerta.
15. Projeto dividido em arquivos para desenvolvimento web.
16. Seleção de vários documentos com setas; explicação do limite.
17. Limite de 20, leitura em paralelo, primeiro documento ao ficar pronto, bloqueio durante a leitura, barra de progresso azul.
18. Remover a rolagem automática após a leitura; remover o cartão "Anexar PDF".
19. Log das últimas 20 leituras.
20. Setas do teclado: ← → entre documentos; ↑ ↓ entre seções.
21. Perguntas sobre rodar pelo CMD e correção de erro no Antigravity; pedido do "Ver mais" (seção 3); esta documentação.

---

## 17. Armadilhas para quem for editar o código

- **Edite funções inteiras, não trechos.** `tables.js`, `app.js` e `identifiers.js` têm linhas longas com HTML em template literals e expressões regulares com barras invertidas; trocas de texto exato falham com facilidade (foi o que aconteceu no Antigravity). Releia o arquivo antes de editar.
- **Escopo global compartilhado:** nomes de funções e variáveis de topo não podem se repetir entre arquivos. A ordem das tags `<script>` importa.
- **`mask()` preserva o comprimento do texto** (troca por espaços). Todo `index`/`pos` é relativo ao texto original. Não altere esse comportamento.
- `LS` (linhas) só é válido **depois** de `wrapLines`, chamado em `render()`; as ocorrências recebem `.line` depois das varreduras.
- `text` pode ser `''` (PDF sem texto): nunca teste `!d.text`, use `d.text===undefined`.
- **Alertas e `summary()`** devem usar a mesma fórmula (seção 10.4).
- Textos com aspas simples dentro de strings JS: use aspas tipográficas ‘ ’ ou escape.
- `esc()` deve ser usado em todo texto vindo do PDF ou do nome de arquivo antes de entrar em `innerHTML`.
- O Nº usa `data-m="d-N"`/`"i-N"` e as marcas usam `id="m-d-N"`/`"m-i-N"`; manter o par.
- O balão "Repete em:" usa `data-rep` e `data-c` e é desenhado pelo elemento global `.tip`; o evento é delegado em `document`.
- Painéis minimizáveis: o botão `.min` fica dentro do `<h2>`; `setMin()` precisa do `.panel` pai.
- Tema escuro: sempre usar variáveis de cor, não valores fixos (as exceções atuais são `#2f7fc1` dos identificadores e `#2b2100` no selo amarelo).
- Ao mudar a ordem de carga dos scripts ou criar arquivos, atualize o `index.html` e esta documentação.

---

## 18. Como rodar e publicar

**Local (Windows, PowerShell/CMD com proxy sem CORS):** `cd "caminho\consulta-documentos-projeto"` e depois `node server.js`; abrir http://localhost:8080. O `server.js` serve os arquivos estáticos e repassa `POST /api/econtinuo` para `https://api.acessorias.com/econtinuo` sem gravar dados em disco ou logs. Também funciona abrindo apenas os estáticos (sem consulta de homologação via API por causa do CORS).

**Publicar:** copiar a pasta para qualquer hospedagem estática (Netlify, Cloudflare Pages, Vercel, GitHub Pages, Nginx, Apache, IIS). Não há compilação. Considerar restringir o acesso (o site pode ser usado com documentos de clientes) e, em redes restritas, hospedar localmente pdf.js (`pdf.min.js` e `pdf.worker.min.js` 3.11.174; a URL do worker está em `js/pdf-extract.js`) e a fonte.

---

## 19. Mapa de ids do DOM (referência rápida)

Menu: `[data-view]` = `vMain`, `vDatas`, `vIds`, `vAlertas`, `vLog`. Telas: `#vMain`, `#vDatas`, `#vIds`, `#vAlertas`, `#vLog` (`#logBox`, `#logClear`). Principal: `#tD`/`#nD`, `#tI`/`#nI`, `#tH`/`#nH`/`#hSub`, `#tokenBox` (`#homologToken`, `#tokenSave`, `#tokenClear`, `#tokenStatus`), `#drop`, `#prev`, `#next`, `#fname`, `#cnt`, `#pick`, `#file`, `#status`, `#sr`, `#prog` (`#progTxt`, `#progCnt`, `#progFill`), `#pAlertas` (`#alertas`), `#pDatas` (`#datas`), `#pIds` (`#ids`), `#pTexto` (`#goMsg`, `#tinfo`, `#texto`). Classes úteis: `.panel`, `.collapsed`, `.min`, `.sortb`, `.bn`, `.go`, `.rpw`, `.tip`, `.flash`, `.st-ok|st-warn|st-bad|st-gray`, `mark.d`, `mark.i`, `mark.sel`, `.bal`, `.L`, `.g`, `.t`, `.lg`, `.item`, `.open`, `.active`.

---

## 20. Consulta de Homologação (Acessórias `/econtinuo`)

- **Token:** informado em `#homologToken` (`type="password"`), salvo em `localStorage` (`cd_homolog_token`), nunca exposto em logs/URL. Quando inválido (`401`/`403`), reporta diretamente em `#tokenStatus` e em `#tH` na próxima consulta.
- **Lote com vs. sem token:** tanto com quanto sem token ativo, o processamento roda em paralelo (`PARALLEL = 2`, para maior estabilidade de memória) e **sem cooldown entre consultas** (`HOMOLOG_CONFIG.intervalMs = 0`). Sem token ativo, `#tH` fica `Inativo` (ou `Sem token` após leitura). Com token ativo, faz até **`3` tentativas** em caso de timeout (`HOMOLOG_CONFIG.maxRetries`, `30000 ms`). Arquivos maiores que **30 MB** (`HOMOLOG_CONFIG.maxFileBytes` e `MAX_UPLOAD_BYTES` no `server.js`, limite aceito pela API Acessórias) **não são anexados** (com ou sem token): um pop-up centralizado (`#sizeModal`) lista os nomes dos arquivos bloqueados com a mensagem `"Cada arquivo pode ter no máximo 30 MB. Ajuste ou comprima:"`.
- **Aviso de entrega real:** controlado por `avisoEntrega = false` em `js/homologacao-rules.js` (altere para `true` para reativar o alerta antes do envio).
- **Sanitização e rotatividade de identificadores:** controlada por `usarPdfSanitizado = true` em `js/homologacao-api.js`; quando o PDF tem texto extraído, substitui **CNPJ, CPF, CAEPF, CEI e Inscrição Estadual numérica** (mantendo `ISENTO`) por identificadores fictícios/válidos gerados em memória (`gerarCnpjAlfaTeste()` com pelo menos 3 letras, `gerarCpfTeste()` com dígitos válidos, `gerarCaepfTeste()`, `gerarCeiTeste()` e `gerarIeTeste()`). O conjunto rotaciona automaticamente a cada **10 documentos** (`ROTACAO_MAX_DOCS = 10`) e a cada fechamento/recarregamento da página (`HOMOLOG_SESSION_IDS` em memória).
- **Regras editáveis:** `HOMOLOG_RULES` em `js/homologacao-rules.js` (Classes A, B, C1–C6, D).
- **Testes:** `node tests/homologacao.test.js` (28 testes automatizados em Node com simulador da API).
