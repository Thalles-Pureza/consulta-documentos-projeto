/* ---------- Tela ---------- */
function setState(c){
  ['#tD','#tI'].forEach(i=>$(i).className='tile');const d=$('#drop');d.classList.remove('st-ok','st-warn','st-bad');if(c)d.classList.add(c);
  $('#sr').textContent=({'st-ok':'Datas e identificadores encontrados.','st-warn':'Foi encontrado somente um dos tipos de informação.','st-bad':'Nenhuma data ou identificador encontrado.'})[c]||'';
}
function tokenUi(){
  const st=$('#tokenStatus'),inp=$('#homologToken');if(!st||!inp)return;
  if(typeof HOMOLOG_TOKEN_INVALID!=='undefined'&&HOMOLOG_TOKEN_INVALID){
    st.textContent='Token inválido — informe um novo token.';st.className='tok-st bad';return;
  }
  if(typeof hasHomologToken==='function'&&hasHomologToken()){
    st.textContent='Sessão ativa (cookie HttpOnly protegido)';st.className='tok-st ok';
  }else{
    st.textContent='Inativo (leitura local em paralelo)';st.className='tok-st';
  }
}
function homologUi(d){
  const card=$('#tH'),val=$('#nH'),sub=$('#hSub');if(!card||!val||!sub)return;
  const semTokMsg='Devido à falta de token salvo durante a consulta, não foi possível validar essa informação';
  card.className='tile';card.removeAttribute('data-tip');card.removeAttribute('title');
  if(!d){val.textContent=(typeof hasHomologToken==='function'&&hasHomologToken())?'Pronto':'Inativo';sub.textContent='';return;}
  if(d.tooLarge){card.classList.add('st-gray');val.textContent='Acima de 30 MB';sub.textContent='Arquivo muito grande. Não foi processado.';return;}
  if(d.error){card.classList.add('st-gray');val.textContent='Erro ao abrir';sub.textContent='Não foi possível abrir o PDF';return;}
  if(d.state!=='done'){val.textContent='Consultando…';sub.textContent='';return;}
  if(!d.homolog){
    if(typeof hasHomologToken==='function'&&hasHomologToken()){card.classList.add('st-gray');val.textContent='Erro';sub.textContent='Ops, não foi possível ler seu documento. Recarregue a página e tente novamente, por favor';}
    else{card.classList.add('st-gray');val.textContent='Sem token';sub.textContent='Consulta não realizada';card.setAttribute('data-tip',semTokMsg);}
    return;
  }
  const h=d.homolog;
  if(h.tokenInvalido){card.classList.add('st-gray');val.textContent='Token inválido';sub.textContent=h.orientacao||'';return;}
  if(h.homologado===true){card.classList.add('st-ok');val.textContent='Homologado';sub.textContent=(h.orientacao||'').replace('Documento homologado no sistema Acessórias.','').trim();return;}
  if(h.homologado===false){card.classList.add('st-bad');val.textContent='Não homologado';sub.textContent='Solicite a homologação ao Suporte';return;}
  if(h.status==='imagem'){card.classList.add('st-gray');val.textContent='PDF imagem';sub.textContent='Documento ilegível / sem texto';return;}
  card.classList.add('st-gray');val.textContent='Indeterminado';sub.textContent=h.orientacao||'';
}
function keepOpenMap(){try{return JSON.parse(localStorage.getItem('cd_keep_open')||'{}')||{};}catch(e){return {};}}
function saveKeepOpen(){
  const m={};document.querySelectorAll('input[data-keep]').forEach(cb=>{m[cb.dataset.keep]=cb.checked;});
  try{localStorage.setItem('cd_keep_open',JSON.stringify(m));}catch(e){}
}
function initKeepOpen(){
  const m=keepOpenMap();
  document.querySelectorAll('input[data-keep]').forEach(cb=>{
    if(cb.dataset.keep in m)cb.checked=Boolean(m[cb.dataset.keep]);
    cb.addEventListener('change',saveKeepOpen);
  });
}
function syncKeepRows(){document.querySelectorAll('.panel-row').forEach(r=>{const p=$('#'+r.dataset.for);r.hidden=!p||p.hidden;});}
function render(text,name,scroll){
  setMin($('#pAlertas'),false);
  ['pDatas','pIds','pTexto'].forEach(id=>{
    const p=$('#'+id),cb=document.querySelector(`input[data-keep="${id}"]`);
    if(p)setMin(p,cb?!cb.checked:false);
  });
  const {dates,unread,spans:ds}=scanDates(text),{ids,drop,dropped,spans:is}=scanIds(text);
  LS=wrapLines(text,[...ds,...is],90);dates.forEach(o=>o.line=lineAt(o.pos));ids.forEach(o=>o.line=lineAt(o.pos));
  const empty=!text.trim(),al=[];
  if(empty){
    al.push(['bad','<strong>Não foi possível extrair nenhum texto deste PDF.</strong> O documento pode estar vazio ou ser um PDF do tipo imagem (digitalizado). Tente emitir o documento novamente por opções como ‘Extrair para PDF’ ou ‘salvar como’ e tente consultá-lo novamente, por gentileza. Caso ele permaneça ilegível, entre em contato com o Suporte.']);
  }else{
    unread.forEach(u=>al.push(['bad',`Data <strong>${esc(u.raw)}</strong> identificada, mas não pode ser lida. Ajuste-a ou adicione outra data nos formatos aceitos (ex.: 01/01/2025, 01.01.2025, Jan/2025). <span class="ctx">…${esc(u.ctx)}…</span>`]));
    if(!dates.length&&!unread.length)al.push(['warn','Nenhuma data em formato reconhecido foi encontrada no documento.']);
    if(!ids.length)al.push(['warn','Nenhum identificador (CPF, CNPJ, CAEPF, CEI ou Inscrição Estadual) foi encontrado.']);
  }
  setState(dates.length&&ids.length?'st-ok':(dates.length||ids.length)?'st-warn':'st-bad');
  $('#tD').className='tile '+(dates.length?'st-ok':'st-bad');
  $('#tI').className='tile '+(ids.length?'st-ok':'st-bad');
  $('#nD').textContent=dates.length;$('#nI').textContent=ids.length;
  $('#pAlertas').hidden=!al.length;
  ['pDatas','pIds','pTexto'].forEach(i=>$('#'+i).hidden=empty);syncKeepRows();
  $('#alertas').innerHTML=al.map(([c,h])=>`<div class="alert ${c==='bad'?'bad':''}">${h}</div>`).join('');
  DATES=dates;IDS=ids;SORT.d={col:'num',dir:1};SORT.i={col:'num',dir:1};SHOW.d=LIM_INIT;SHOW.i=LIM_INIT;drawDates();drawIds();
  $('#texto').innerHTML=hl(text,[...ds.map(x=>({...x,c:'d'})),...is.map(x=>({...x,c:'i'}))]);
  $('#tinfo').textContent=`Ver texto extraído de ${name} (${text.length.toLocaleString('pt-BR')} caracteres)`;
}
const MAX_DOCS=20,PARALLEL=2;
let DOCS=[],CUR=0,SKIPMSG='',BUSY=false,RUN=0,SI=0;
const isPdf=f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name);
function lock(on){
  BUSY=on;document.querySelector('aside').inert=on;document.querySelector('main').inert=on;
  document.body.classList.toggle('busy',on);if(on&&document.activeElement)document.activeElement.blur();
}
function navUi(i){
  const multi=DOCS.length>1;
  $('#cnt').hidden=!multi;$('#cnt').textContent=`Documento ${i+1} de ${DOCS.length} · use as teclas ← →`;
  $('#prev').hidden=$('#next').hidden=!multi;$('#prev').disabled=i===0;$('#next').disabled=i===DOCS.length-1;
}
function progUi(){
  const n=DOCS.length,done=DOCS.filter(d=>d.state==='done').length;
  const part=DOCS.reduce((t,d)=>t+(d.state==='read'?d.frac||0:0),0),pct=Math.round((done+part)/n*100);
  const act=DOCS.map((d,i)=>[d,i]).filter(([d])=>d.state==='read'),cur=act[act.length-1];
  $('#progTxt').textContent=cur?`Lendo documento ${cur[1]+1} de ${n}: ${cur[0].name}${act.length>1?` (+${act.length-1} em paralelo)`:''}`:`Leitura concluída: ${n} documento(s)`;
  $('#progCnt').textContent=`${done} de ${n} concluídos`;
  $('#progFill').style.width=pct+'%';$('#prog').setAttribute('aria-valuenow',String(pct));
}
function showSizeModal(names){
  const m=$('#sizeModal'),ul=$('#sizeList');
  if(!m||!ul)return;
  ul.innerHTML=names.map(n=>`<li>${esc(n)}</li>`).join('');
  m.hidden=false;
  const ok=$('#sizeOk');if(ok)ok.focus();
}
function closeSizeModal(){
  const m=$('#sizeModal');if(m)m.hidden=true;
}
async function handleFiles(files){
  if(!files.length||BUSY)return;
  const pdfs=files.filter(isPdf),msgs=[],skipped=files.length-pdfs.length;
  if(skipped)msgs.push(`${skipped} arquivo(s) ignorado(s) por não serem PDF.`);
  if(!pdfs.length){setState('');homologUi();$('#status').textContent='Somente arquivos PDF são aceitos.';return;}
  const maxBytes=typeof HOMOLOG_CONFIG!=='undefined'&&HOMOLOG_CONFIG.maxFileBytes?HOMOLOG_CONFIG.maxFileBytes:30*1024*1024;
  const oversized=pdfs.filter(f=>f.size>maxBytes);
  const validPdfs=pdfs.filter(f=>f.size<=maxBytes);
  if(oversized.length){
    showSizeModal(oversized.map(f=>f.name));
  }
  if(!validPdfs.length){
    if(!DOCS.length){setState('');homologUi();}
    $('#status').textContent=msgs.join(' ');
    return;
  }
  const hasTok=typeof hasHomologToken==='function'&&hasHomologToken();
  if(hasTok&&typeof avisoEntrega!=='undefined'&&avisoEntrega){
    if(!confirm('Atenção: com o token ativo, os documentos serão enviados à API do Acessórias e podem gerar ENTREGA REAL caso o CNPJ seja reconhecido no sistema. Deseja continuar?'))return;
  }
  setState('');
  const list=validPdfs.slice(0,MAX_DOCS);
  if(validPdfs.length>MAX_DOCS)msgs.push(`Limite de ${MAX_DOCS} documentos por vez: ${validPdfs.length-MAX_DOCS} arquivo(s) não foram lidos.`);
  SKIPMSG=msgs.join(' ');
  DOCS=list.map(f=>({name:f.name,state:'wait',frac:0}));
  ['pAlertas','pDatas','pIds','pTexto'].forEach(x=>$('#'+x).hidden=true);syncKeepRows();$('#nD').textContent='–';$('#nI').textContent='–';homologUi(DOCS[0]);
  $('#fname').textContent=DOCS[0].name;navUi(0);$('#status').textContent=SKIPMSG;
  const tk=++RUN;lock(true);$('#prog').hidden=false;progUi();
  let next=0;
  const worker=async()=>{
    while(next<list.length){
      const i=next++,d=DOCS[i];
      d.state='read';progUi();
      try{d.text=await extract(list[i],f=>{d.frac=f;progUi();});}
      catch(e){d.error='Não foi possível abrir o PDF: '+(e.message||'arquivo inválido ou protegido.');}
      if(hasTok&&!d.error){
        const localCtx={text:d.text,datesCount:scanDates(d.text).dates.length,idsCount:scanIds(d.text).ids.length};
        d.homolog=await consultarHomologacaoItem(list[i],localCtx);
        if(d.homolog&&d.homolog.tokenInvalido)tokenUi();
      }
      d.state='done';logAdd(d);progUi();
      if(i===0)showDoc(0,list.length===1);
      else if(i===CUR)homologUi(d);
    }
  };
  await Promise.all(Array.from({length:Math.min(PARALLEL,list.length)},worker));
  lock(false);setTimeout(()=>{if(tk===RUN)$('#prog').hidden=true;},700);
}
function showDoc(i,scroll){
  CUR=i;SI=0;
  if(document.activeElement&&document.activeElement.matches&&document.activeElement.matches('.tiles,#pAlertas,#pDatas,#pIds,#pTexto'))document.activeElement.blur();
  const d=DOCS[i];
  $('#fname').textContent=d.name;navUi(i);
  $('#status').textContent=d.error||(d.state==='done'?SKIPMSG:'Lendo…');
  homologUi(d);
  if(d.tooLarge){
    setState('');$('#tD').className='tile st-gray';$('#tI').className='tile st-gray';
    $('#nD').textContent='–';$('#nI').textContent='–';
    ['pDatas','pIds','pTexto'].forEach(x=>$('#'+x).hidden=true);syncKeepRows();
    $('#pAlertas').hidden=false;setMin($('#pAlertas'),false);
    $('#alertas').innerHTML='<div class="alert bad">Arquivo muito grande. Não foi processado.</div>';
    return;
  }
  if(d.error||d.text===undefined){setState('');['pAlertas','pDatas','pIds','pTexto'].forEach(x=>$('#'+x).hidden=true);syncKeepRows();$('#nD').textContent='–';$('#nI').textContent='–';return;}
  render(d.text,d.name,scroll);
}
$('#prev').onclick=()=>showDoc(CUR-1);
$('#next').onclick=()=>showDoc(CUR+1);
const SEC=['.tiles','#pAlertas','#pDatas','#pIds','#pTexto'];
const PANELS='#pAlertas,#pDatas,#pIds,#pTexto';
let flashTimer=null;
document.addEventListener('keydown',ev=>{
  if(ev.key!=='ArrowDown'&&ev.key!=='ArrowUp')return;
  if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey||BUSY||$('#vMain').hidden)return;
  if(ev.target.closest&&ev.target.closest('input,textarea,select,[contenteditable],#texto'))return;
  const L=SEC.map(q=>$(q)).filter(e=>e&&!e.hidden);if(L.length<2)return;
  const cur=ev.target.closest&&ev.target.closest(SEC.join(','));
  const ci=cur?L.indexOf(cur):-1;
  if(ci>=0)SI=ci;
  else{
    const vis=e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;};
    if(!L[SI]||!vis(L[SI])){let k=0;L.forEach((e,j)=>{if(e.getBoundingClientRect().top<=120)k=j;});SI=k;}
  }
  const j=SI+(ev.key==='ArrowDown'?1:-1);
  if(j<0||j>=L.length)return;
  ev.preventDefault();SI=j;const el=L[j];
  SEC.forEach(q=>{const s=$(q);if(s)s.classList.remove('flash');});
  if(flashTimer)clearTimeout(flashTimer);
  if(j===0)scrollTo({top:0,behavior:'smooth'});else el.scrollIntoView({behavior:'smooth',block:'start'});
  if(el.focus)el.focus({preventScroll:true});
  el.classList.add('flash');flashTimer=setTimeout(()=>el.classList.remove('flash'),900);
});
document.addEventListener('keydown',ev=>{
  if(ev.key!=='Enter'||ev.repeat)return;
  if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey||BUSY||$('#vMain').hidden)return;
  const p=ev.target;
  if(!p||!p.matches||!p.matches(PANELS)||p.hidden)return;
  ev.preventDefault();setMin(p,!p.classList.contains('collapsed'));
});
document.addEventListener('keydown',ev=>{
  if(ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight')return;
  if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey||BUSY||DOCS.length<2||$('#vMain').hidden)return;
  if(ev.target.closest&&ev.target.closest('input,textarea,select,[contenteditable]'))return;
  const i=CUR+(ev.key==='ArrowRight'?1:-1);
  if(i<0||i>=DOCS.length)return;
  ev.preventDefault();showDoc(i);
});
const fi=$('#file');
$('#pick').onclick=()=>fi.click();
fi.onchange=()=>{const f=[...fi.files];fi.value='';handleFiles(f);};
const dz=$('#drop');
['dragenter','dragover'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.add('over');}));
['dragleave','drop'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.remove('over');}));
dz.addEventListener('drop',ev=>handleFiles([...ev.dataTransfer.files]));

const tip=document.createElement('div');tip.className='tip';tip.hidden=true;document.body.appendChild(tip);
function showTip(el){tip.innerHTML=el.dataset.tip?esc(el.dataset.tip):el.classList.contains('exc')?'<strong>Descartadas por dígito verificador inválido:</strong>'+el.dataset.list.split('|').map(x=>`<div>${esc(x)}</div>`).join(''):'Repete em: '+el.dataset.rep.split(',').map(n=>`<span class="bn ${el.dataset.c} s">${n}</span>`).join('');tip.hidden=false;const r=el.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(r.left,innerWidth-tip.offsetWidth-8))+'px';tip.style.top=(r.bottom+6)+'px';}
['mouseover','focusin'].forEach(e=>document.addEventListener(e,ev=>{const el=ev.target.closest&&ev.target.closest('.rpw,.exc,[data-tip]');if(el)showTip(el);}));
['mouseout','focusout'].forEach(e=>document.addEventListener(e,ev=>{if(ev.target.closest&&ev.target.closest('.rpw,.exc,[data-tip]'))tip.hidden=true;}));
function setMin(p,c){p.classList.toggle('collapsed',c);const b=p.querySelector('.min');if(b){b.setAttribute('aria-expanded',String(!c));b.setAttribute('aria-label',c?'Expandir':'Minimizar');b.title=c?'Expandir':'Minimizar';}}
document.addEventListener('click',ev=>{if(ev.target.closest('.chk-open'))return;const h=ev.target.closest('.panel h2');if(h&&h.querySelector('.min')){const p=h.closest('.panel');setMin(p,!p.classList.contains('collapsed'));}});
document.addEventListener('click',ev=>{
  const b=ev.target.closest('.sortb');
  if(b){const k=b.dataset.k,c=b.dataset.col,S=SORT[k];if(S.col===c)S.dir=-S.dir;else{S.col=c;S.dir=1;}
    SHOW[k]=LIM_INIT;k==='d'?drawDates():drawIds();const n=document.querySelector(`.sortb[data-k="${k}"][data-col="${c}"]`);if(n)n.focus();return;}
  const m=ev.target.closest('.moreb');
  if(m){const k=m.dataset.k,prev=SHOW[k],total=(k==='d'?DATES:IDS).length;SHOW[k]=Math.min(total,prev+LIM_STEP);
    k==='d'?drawDates():drawIds();
    const nb=document.querySelector(`.moreb[data-k="${k}"]`);
    if(nb)nb.focus({preventScroll:true});
    else if(ev.detail===0){const go=document.querySelectorAll(`#${k==='d'?'datas':'ids'} .go`)[prev];if(go)go.focus({preventScroll:true});}
    return;}
  const g=ev.target.closest('.go');
  if(g){
    const pt=$('#pTexto');if(pt.classList.contains('collapsed'))setMin(pt,false);
    pt.querySelector('details').open=true;
    document.querySelectorAll('mark.sel').forEach(m=>m.classList.remove('sel'));
    const el=document.getElementById('m-'+g.dataset.m),msg=$('#goMsg');
    if(!el){msg.textContent='Esta ocorrência está além dos primeiros 60 mil caracteres exibidos no campo de texto.';pt.scrollIntoView({behavior:'smooth'});return;}
    msg.textContent='';el.classList.add('sel');
    const box=$('#texto'),r=el.getBoundingClientRect(),br=box.getBoundingClientRect();
    box.scrollTo({top:box.scrollTop+r.top-br.top-box.clientHeight/2,left:box.scrollLeft+r.left-br.left-box.clientWidth/2,behavior:'smooth'});
    pt.scrollIntoView({behavior:'smooth',block:'start'});
  }
});
const VIEWS=['vMain','vDatas','vIds','vAlertas','vLog'];
function show(v){
  VIEWS.forEach(i=>$('#'+i).hidden=i!==v);if(v==='vLog')drawLog();
  document.querySelectorAll('[data-view]').forEach(b=>{const on=b.dataset.view===v;b.classList.toggle('active',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');});
  scrollTo(0,0);
}
document.addEventListener('click',ev=>{
  const it=ev.target.closest('aside .item');
  if(it){
    if(it.tagName==='A'&&matchMedia('(hover:none)').matches&&!it.classList.contains('open'))ev.preventDefault();
    document.querySelectorAll('aside .item').forEach(x=>x.classList.toggle('open',x===it));
    if(it.dataset.view)show(it.dataset.view);
  }
  const g=ev.target.closest('[data-go]');
  if(g){const el=$('#'+g.dataset.go);if(!el.hidden)el.scrollIntoView({behavior:'smooth'});}
  const cp=ev.target.closest('[data-copy]');
  if(cp){try{navigator.clipboard.writeText(cp.dataset.copy);}catch(e){}}
});
if($('#tokenSave'))$('#tokenSave').onclick=async()=>{
  const inp=$('#homologToken'),val=inp.value.trim();
  if(!val){const st=$('#tokenStatus');if(st){st.textContent='Adicione seu token de usuário para salvar';st.className='tok-st bad';}inp.focus();return;}
  await setHomologToken(val);inp.value='';tokenUi();if(!DOCS.length)homologUi();
};
if($('#tokenClear'))$('#tokenClear').onclick=async()=>{await clearHomologToken();$('#homologToken').value='';tokenUi();if(!DOCS.length)homologUi();};
if($('#sizeOk'))$('#sizeOk').onclick=closeSizeModal;
if($('#sizeModal'))$('#sizeModal').addEventListener('click',ev=>{if(ev.target.id==='sizeModal')closeSizeModal();});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('#sizeModal')&&!$('#sizeModal').hidden)closeSizeModal();});
initKeepOpen();tokenUi();homologUi();
if(typeof initHomologSession==='function')initHomologSession().then(()=>{tokenUi();if(!DOCS.length)homologUi();});
