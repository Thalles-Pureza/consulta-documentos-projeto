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
  if(d.tooLarge){e.tooLarge=true;e.hom='indeterminado';}
  else if(d.error)e.err=true;
  else Object.assign(e,summary(d.text));
  if(d.homolog)e.hom=d.homolog.homologado===true?'homologado':d.homolog.homologado===false?'nao_homologado':'indeterminado';
  LOG.unshift(e);LOG=LOG.slice(0,LOG_MAX);logSave();
}
function drawLog(){
  const pl=(n,a,b)=>`${n} ${n===1?a:b}`;
  const semTokMsg='Devido à falta de token salvo durante a consulta, não foi possível validar essa informação';
  const hb=e=>e.hom==='homologado'?'<span class="lg ok">Homologado</span>':e.hom==='nao_homologado'?'<span class="lg bad">Não homologado</span>':e.hom==='indeterminado'?'<span class="lg h-ind">Indeterminado</span>':`<span class="lg h-ind" data-tip="${semTokMsg}" tabindex="0">Sem token</span>`;
  $('#logBox').innerHTML=LOG.length?`<table><thead><tr><th>Horário</th><th>Arquivo</th><th>Resultado</th></tr></thead><tbody>${LOG.map(e=>`<tr><td>${esc(new Date(e.t).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'medium'}).replace(', ',' '))}</td><td><strong>${esc(e.name)}</strong></td><td>${e.tooLarge?'<span class="lg h-ind">Arquivo muito grande. Não foi processado.</span>':e.err?'<span class="lg g">Não foi possível abrir o PDF</span>':`<span class="lg ${e.d?'ok':'bad'}">${pl(e.d,'data','datas')}</span><span class="lg ${e.i?'ok':'bad'}">${pl(e.i,'identificador','identificadores')}</span>${hb(e)}`}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Nenhuma leitura registrada ainda.</div>';
}
$('#logClear').onclick=()=>{LOG=[];logSave();drawLog();};
