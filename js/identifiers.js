/* ---------- Identificadores ---------- */
function cpfOk(d){if(d.length!==11||/^(\d)\1+$/.test(d))return false;for(const n of [9,10]){let s=0;for(let i=0;i<n;i++)s+=+d[i]*(n+1-i);const r=(s*10)%11%10;if(r!==+d[n])return false;}return true;}
function cnpjOk(c){if(c.length!==14||/^(.)\1+$/.test(c))return false;const v=[...c].map(x=>x.charCodeAt(0)-48);const w1=[5,4,3,2,9,8,7,6,5,4,3,2],w2=[6,...w1];
  const dv=(a,w)=>{const r=a.reduce((s,x,i)=>s+x*w[i],0)%11;return r<2?0:11-r;};
  return dv(v.slice(0,12),w1)===v[12]&&dv(v.slice(0,13),w2)===v[13];}
const fCPF=d=>d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4');
const fCNPJ=d=>d.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/,'$1.$2.$3/$4-$5');
function scanIds(t){
  let w=t;const occ=[],bad=[];let drop=0;
  const add=(type,raw,digits,m,valid)=>{const sub=raw!==m[0]?raw:null,off=sub?m[0].lastIndexOf(sub):0,len=sub?sub.length:m[0].length,st=m.index+off;occ.push({type,raw,digits,valid,pos:st,len,ctx:ctx(t,st,len)});};
  w=mask(w,/(?<!\d)\d{3}\.\d{3}\.\d{3}\/\d{3}-\d{2}(?!\d)/g,m=>true,(m)=>add('CAEPF',m[0],m[0].replace(/\D/g,''),m,null));
  w=mask(w,/(?<!\d)\d{2}\.\d{3}\.\d{5}\/\d{2}(?!\d)/g,m=>true,(m)=>add('CEI',m[0],m[0].replace(/\D/g,''),m,null));
  w=mask(w,/\b(CEI|CAEPF)\b[\s:.\-nº°o]*(\d[\d.\/\-]{9,19}\d)/gi,m=>{const d=m[2].replace(/\D/g,'');return (d.length===12||d.length===14)&&d;},(m,d)=>add(d.length===12?'CEI':'CAEPF',m[2],d,m,null));
  w=mask(w,/inscri[çc][ãa]o\s+estadual[\s:.\-nº°o]*(\d[\d.\/\-]{4,18}\d)/gi,m=>true,(m)=>add('Inscrição Estadual',m[1],m[1].replace(/\D/g,''),m,null));
  w=mask(w,/(?<![A-Za-z])I\.?E\.?\s*(?:n[ºo°.]*)?\s*[:\-]\s*(\d[\d.\/\-]{4,18}\d)/g,m=>true,(m)=>add('Inscrição Estadual',m[1],m[1].replace(/\D/g,''),m,null));
  w=mask(w,/(?<![A-Za-z0-9])[A-Z0-9]{2}[ \t]*\.[ \t]*[A-Z0-9]{3}[ \t]*\.[ \t]*[A-Z0-9]{3}[ \t]*\/[ \t]*[A-Z0-9]{4}[ \t]*-[ \t]*\d{2}(?![A-Za-z0-9])/g,m=>{const c=m[0].replace(/[^A-Z0-9]/g,'');if(!/[A-Z]/.test(c))return false;return cnpjOk(c)||(drop++,bad.push({p:m.index,r:m[0]}),false);},(m)=>add('CNPJ',m[0],m[0].replace(/[^A-Z0-9]/g,''),m,true));
  w=mask(w,/(?<!\d)\d{2}(?:[ \t]*\.[ \t]*|)\d{3}(?:[ \t]*\.[ \t]*|)\d{3}(?:[ \t]*\/[ \t]*|)\d{4}(?:[ \t]*-[ \t]*|)\d{2}(?!\d)/g,m=>{const d=m[0].replace(/\D/g,'');return cnpjOk(d)||(drop++,bad.push({p:m.index,r:m[0]}),false);},(m)=>add('CNPJ',m[0],m[0].replace(/\D/g,''),m,true));
  w=mask(w,/(?<![\d.\-\/])\d{3}(?:[ \t]*\.[ \t]*|)\d{3}(?:[ \t]*\.[ \t]*|)\d{3}(?:[ \t]*-[ \t]*|)\d{2}(?![\d\-\/]|\.\d)/g,m=>{const d=m[0].replace(/\D/g,'');return cpfOk(d)||(drop++,bad.push({p:m.index,r:m[0]}),false);},(m)=>add('CPF',m[0],m[0].replace(/\D/g,''),m,true));
  occ.sort((a,b)=>a.pos-b.pos);const g={};occ.forEach((o,i)=>{o.num=i+1;const k=o.type+o.digits;(g[k]=g[k]||[]).push(o.num);});occ.forEach(o=>{const a=g[o.type+o.digits];o.n=a.length;o.rep=a.filter(n=>n!==o.num);});return {ids:occ,drop,dropped:bad.sort((a,b)=>a.p-b.p).map(x=>x.r),spans:occ.map(o=>({s:o.pos,e:o.pos+o.len,n:o.num}))};
}

/* ---------- Consulta na Receita Federal ---------- */
const LINK={
 CNPJ:['Abrir consulta CNPJ (Receita)','https://solucoes.receita.fazenda.gov.br/servicos/cnpjreva/cnpjreva_solicitacao.asp'],
 CPF:['Abrir consulta CPF (Receita)','https://servicos.receita.fazenda.gov.br/servicos/cpf/consultasituacao/consultapublica.asp'],
 CAEPF:['Abrir Receita Federal','https://www.gov.br/receitafederal'],
 CEI:['Abrir Receita Federal','https://www.gov.br/receitafederal'],
 'Inscrição Estadual':['Abrir Sintegra','https://www.sintegra.gov.br/']
};
