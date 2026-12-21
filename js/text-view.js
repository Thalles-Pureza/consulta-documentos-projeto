/* ---------- Texto com destaques ---------- */
let LS=[0];
function wrapLines(t,sp,W){
  const nb=new Uint8Array(t.length+1);
  for(const x of sp)for(let i=x.s;i<x.e;i++)nb[i]=1;
  const st=[];let p=0;
  while(p<=t.length){
    st.push(p);
    let nl=t.indexOf('\n',p);if(nl<0)nl=t.length;
    if(nl-p<=W){p=nl+1;continue;}
    let k=-1;
    for(let i=p+W;i>p;i--)if(t[i]===' '&&!nb[i]){k=i;break;}
    if(k<0)for(let i=p+W+1;i<nl;i++)if(t[i]===' '&&!nb[i]){k=i;break;}
    p=(k<0||k>=nl)?nl+1:k+1;
  }
  return st;
}
function lineAt(pos){let lo=0,hi=LS.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(LS[m]<=pos)lo=m;else hi=m-1;}return lo+1;}
function rp(o,c){return o.rep.some(n=>n<o.num)?`<span class="rpw" tabindex="0" data-c="${c}" data-rep="${o.rep.join(',')}">Rep.</span>`:'';}
function hl(t,sp){
  const lim=Math.min(t.length,60000);
  sp=sp.filter(x=>x.e<=lim).map(x=>{const k=t.slice(x.s,x.e).search(/\n/);return k<0?x:{...x,e:x.s+k};}).filter(x=>x.e>x.s).sort((a,b)=>a.s-b.s);
  let out='',j=0;
  for(let i=0;i<LS.length&&LS[i]<lim;i++){
    const st=LS[i],end=Math.min(i+1<LS.length?LS[i+1]-1:t.length,lim),ln=i+1;let h='',p=st;
    while(j<sp.length&&sp[j].s<=end){const x=sp[j++];if(x.s<p)continue;h+=esc(t.slice(p,x.s))+`<mark class="${x.c}" id="m-${x.c}-${x.n}">${esc(t.slice(x.s,x.e))}<span class="bal">${x.n}</span></mark>`;p=x.e;}
    h+=esc(t.slice(p,end));
    out+=`<div class="L"><span class="g">${ln===1||ln%5===0?ln:''}</span><span class="t">${h||'&#8203;'}</span></div>`;
  }
  return out+(t.length>lim?'<div class="L"><span class="g"></span><span class="t">…</span></div>':'');
}
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'){
    const box=document.getElementById('texto');
    if(box&&(document.activeElement===box||box.contains(document.activeElement))){
      e.preventDefault();
      const sel=window.getSelection(),r=document.createRange();
      r.selectNodeContents(box);
      sel.removeAllRanges();
      sel.addRange(r);
    }
  }
});
