/* ---------- Tabelas ordenáveis ---------- */
let DATES=[],IDS=[];
const LIM_INIT=3,LIM_STEP=10;
const SORT={d:{col:'num',dir:1},i:{col:'num',dir:1}},SHOW={d:LIM_INIT,i:LIM_INIT};
const idFmt=x=>x.type==='CPF'?fCPF(x.digits):x.type==='CNPJ'?fCNPJ(x.digits):x.raw;
const idVal=x=>x.valid?'Dígitos válidos':x.type==='Inscrição Estadual'?'Depende do estado':'Formato reconhecido';
const KEYS={
  d:{num:d=>d.num,data:d=>d.norm,formato:d=>d.kind,linha:d=>d.line,trecho:d=>d.ctx},
  i:{num:x=>x.num,tipo:x=>x.type,ident:x=>x.digits,linha:x=>x.line,valid:x=>idVal(x),consulta:x=>LINK[x.type][0]}
};
function cmp(a,b){return typeof a==='number'&&typeof b==='number'?a-b:String(a).localeCompare(String(b),'pt-BR',{numeric:true});}
function sorted(k){const {col,dir}=SORT[k],f=KEYS[k][col];return [...(k==='d'?DATES:IDS)].sort((a,b)=>dir*cmp(f(a),f(b)));}
function th(k,col,label){const on=SORT[k].col===col,up=SORT[k].dir>0;return `<th aria-sort="${on?(up?'ascending':'descending'):'none'}"><button type="button" class="sortb" data-k="${k}" data-col="${col}">${label}<span class="arr">${on?(up?'▲':'▼'):''}</span></button></th>`;}
function moreHtml(k,shown,total){
  if(total<=LIM_INIT)return '';
  const rest=total-shown;
  return `<div class="more">${rest>0?`<button type="button" class="btn moreb" data-k="${k}">Ver mais</button>`:''}<span class="ctx">Mostrando ${shown} de ${total}</span></div>`;
}
function drawDates(){
  if(!DATES.length){$('#datas').innerHTML='<div class="empty">Nenhuma data reconhecida.</div>';return;}
  const all=sorted('d'),list=all.slice(0,SHOW.d);
  $('#datas').innerHTML=`<table><thead><tr>${th('d','num','Nº')}${th('d','data','Data')}${th('d','formato','Formato')}${th('d','linha','Linha')}${th('d','trecho','Trecho')}</tr></thead><tbody>${list.map(d=>`<tr><td><button type="button" class="bn d go" data-m="d-${d.num}" title="Ver no texto">${d.num}</button>${rp(d,'d')}</td><td><strong>${esc(d.norm)}</strong></td><td>${esc(d.kind)}</td><td>${d.line}</td><td class="ctx">…${esc(d.ctx)}…</td></tr>`).join('')}</tbody></table>${moreHtml('d',list.length,all.length)}<p class="ctx">Cada aparição recebe o seu próprio número, na ordem do texto. Clique no número para ir até o trecho no campo “Texto extraído”. Clique no nome de uma coluna para ordenar (clique de novo para inverter). O selo <strong>Rep.</strong> aparece ao lado do número a partir da primeira repetição da mesma data; passe o mouse sobre ele para ver em quais números. <strong>Linha:</strong> linha do campo “Texto extraído” em que a data está.</p>`;
}
function drawIds(){
  if(!IDS.length){$('#ids').innerHTML='<div class="empty">Nenhum identificador encontrado.</div>';return;}
  const all=sorted('i'),list=all.slice(0,SHOW.i);
  $('#ids').innerHTML=`<table><thead><tr>${th('i','num','Nº')}${th('i','tipo','Tipo')}${th('i','ident','Identificador')}${th('i','linha','Linha')}${th('i','valid','Validação')}${th('i','consulta','Consulta')}</tr></thead><tbody>${list.map(x=>{
    const v=x.valid?'<span class="tag t-ok">Dígitos válidos</span>':x.type==='Inscrição Estadual'?'<span class="tag t-info">Depende do estado</span>':'<span class="tag t-info">Formato reconhecido</span>';
    const l=LINK[x.type];
    return `<tr><td><button type="button" class="bn i go" data-m="i-${x.num}" title="Ver no texto">${x.num}</button>${rp(x,'i')}</td><td>${esc(x.type)}</td><td><strong>${esc(idFmt(x))}</strong><div class="ctx">…${esc(x.ctx)}…</div></td><td>${x.line}</td><td>${v}</td><td><a class="btn sm alt" data-copy="${esc(x.digits)}" href="${l[1]}" target="_blank" rel="noopener">${l[0]}</a></td></tr>`;}).join('')}</tbody></table>${moreHtml('i',list.length,all.length)}
  <p class="ctx">Clique no número para ir até o trecho no campo “Texto extraído”. Clique no nome de uma coluna para ordenar (clique de novo para inverter). O número é copiado ao clicar no botão da Receita. A consulta de CPF exige data de nascimento e captcha no site oficial; CEI, CAEPF e Inscrição Estadual não têm consulta pública automatizável (a IE é consultada no Sintegra/SEFAZ do estado).</p>`;
}
