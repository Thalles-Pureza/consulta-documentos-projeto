/* ---------- Log de leituras ---------- */
const LOG_MAX=20;
let LOG=[];
try{const v=JSON.parse(localStorage.getItem('cd_log')||'[]');if(Array.isArray(v))LOG=v.slice(0,LOG_MAX);}catch(e){}
function logSave(){try{localStorage.setItem('cd_log',JSON.stringify(LOG));}catch(e){}}
function summary(text){
  if(!text.trim())return {al:1,d:0,i:0};
  const D=scanDates(text),I=scanIds(text);
  return {al:D.unread.length+(!D.dates.length&&!D.unread.length?1:0)+(!I.ids.length?1:0),d:D.dates.length,i:I.ids.length};
}
function logAdd(d){
  const e={t:Date.now(),name:d.name};
  if(d.error)e.err=true;else Object.assign(e,summary(d.text));
  if(d.homolog)e.hom=d.homolog.homologado===true?'homologado':d.homolog.homologado===false?'nao_homologado':'indeterminado';
  LOG.unshift(e);LOG=LOG.slice(0,LOG_MAX);logSave();
}
function drawLog(){
  const pl=(n,a,b)=>`${n} ${n===1?a:b}`;
  const hb=h=>h==='homologado'?'<span class="lg h-ok">Homologado</span>':h==='nao_homologado'?'<span class="lg h-no">Não homologado</span>':h==='indeterminado'?'<span class="lg h-ind">Indeterminado</span>':'';
  $('#logBox').innerHTML=LOG.length?`<table><thead><tr><th>Horário</th><th>Arquivo</th><th>Resultado</th></tr></thead><tbody>${LOG.map(e=>`<tr><td>${esc(new Date(e.t).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'medium'}).replace(', ',' '))}</td><td><strong>${esc(e.name)}</strong></td><td>${e.err?'<span class="lg g">Não foi possível abrir o PDF</span>':`<span class="lg a${e.al?' on':''}">${pl(e.al,'alerta','alertas')}</span><span class="lg d">${pl(e.d,'data','datas')}</span><span class="lg i">${pl(e.i,'identificador','identificadores')}</span>`}${hb(e.hom)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nenhuma leitura registrada ainda.</div>';
}
$('#logClear').onclick=()=>{LOG=[];logSave();drawLog();};
