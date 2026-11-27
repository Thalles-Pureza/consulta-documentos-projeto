/* ---------- Datas ---------- */
const DATE_RULES=[
 ['dd/mm/aaaa (com . / ou -)',/(?<![\d\/.\-])(\d{2})([\/.\-])(\d{2})\2(\d{4})(?!\d)/g,m=>vd(+m[1],+m[3],+m[4])&&`${m[1]}/${m[3]}/${m[4]}`],
 ['dd/mm/aa',/(?<![\d\/])(\d{2})\/(\d{2})\/(\d{2})(?![\d\/])/g,m=>vd(+m[1],+m[2],2000+ +m[3])&&`${m[1]}/${m[2]}/20${m[3]}`],
 ['dia de mês de ano',new RegExp(`(?<!\\d)(\\d{1,2})\\s+de\\s+(${NM})\\s+de\\s+(\\d{4})(?!\\d)`,'gi'),m=>vd(+m[1],mn(m[2]),+m[3])&&`${p2(m[1])}/${p2(mn(m[2]))}/${m[3]}`],
 ['Mês/ano por nome',new RegExp(`(?<![A-Za-zÀ-ÿ])(${NM})\\.?\\s*[\\/\\-]\\s*(\\d{4})(?!\\d)`,'gi'),m=>yok(+m[2])&&`Competência ${p2(mn(m[1]))}/${m[2]}`],
 ['Exercício',/exerc[ií]cio\s*:?\s*(\d{4})(?!\d)/gi,m=>yok(+m[1])&&`Exercício ${m[1]}`],
 ['mm/aaaa ou mm-aaaa',/(?<![\d\/.\-])(0[1-9]|1[0-2])[\/\-](\d{4})(?!\d)/g,m=>yok(+m[2])&&`Competência ${m[1]}/${m[2]}`],
 ['aaaa/mm ou aaaa-mm',/(?<!\d)((?:19|20)\d{2})[\/\-](0[1-9]|1[0-2])(?!\d)/g,m=>`Competência ${m[2]}/${m[1]}`],
 ['aaaamm ou mmaaaa',/(?<!\d)(\d{6})(?!\d)/g,m=>{const s=m[1];if(/^(19|20)\d{2}(0[1-9]|1[0-2])$/.test(s))return `Competência ${s.slice(4)}/${s.slice(0,4)}`;if(/^(0[1-9]|1[0-2])(19|20)\d{2}$/.test(s))return `Competência ${s.slice(0,2)}/${s.slice(2)}`;return false;}]
];
function scanDates(t){
  let w=t;const occ=[],unread=[];
  for(const [kind,re,fn] of DATE_RULES){
    w=mask(w,re,fn,(m,norm)=>{occ.push({norm,kind,raw:m[0],pos:m.index,ctx:ctx(t,m.index,m[0].length)});});
  }
  for(const m of w.matchAll(/(?<!\d)(\d{2})\s(\d{2})\s(\d{4})(?!\d)/g)){
    if(vd(+m[1],+m[2],+m[3]))unread.push({raw:m[0],ctx:ctx(t,m.index,m[0].length)});
  }
  occ.sort((a,b)=>a.pos-b.pos);const g={};occ.forEach((o,i)=>{o.num=i+1;(g[o.norm]=g[o.norm]||[]).push(o.num);});occ.forEach(o=>{o.n=g[o.norm].length;o.rep=g[o.norm].filter(n=>n!==o.num);});return {dates:occ,unread,spans:occ.map(o=>({s:o.pos,e:o.pos+o.raw.length,n:o.num}))};
}
