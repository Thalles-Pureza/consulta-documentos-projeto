/* Utilitários: seletor, escape de HTML e funções de varredura (máscara, contexto, meses). */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- Utilitários de varredura ---------- */
function mask(w,re,fn,cb){let r=w;for(const m of w.matchAll(re)){const v=fn(m);if(v){cb(m,v);r=r.slice(0,m.index)+' '.repeat(m[0].length)+r.slice(m.index+m[0].length);}}return r;}
const ctx=(t,i,l)=>t.slice(Math.max(0,i-35),i+l+35).replace(/\s+/g,' ').trim();
const MES={janeiro:1,fevereiro:2,marco:3,'março':3,abril:4,maio:5,junho:6,julho:7,agosto:8,setembro:9,outubro:10,novembro:11,dezembro:12,jan:1,fev:2,mar:3,abr:4,mai:5,jun:6,jul:7,ago:8,set:9,out:10,nov:11,dez:12};
const NM='janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez';
const mn=s=>MES[s.toLowerCase()]||MES[s.toLowerCase().slice(0,3)];
const yok=y=>y>=1900&&y<=2100;
const vd=(d,m,y)=>m>=1&&m<=12&&yok(y)&&d>=1&&d<=new Date(y,m,0).getDate();
const p2=n=>String(n).padStart(2,'0');
const MESES=['','janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
