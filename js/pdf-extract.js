/* ---------- Extração: abre o PDF e reúne todo o texto interno ---------- */
let pdfjsPromise;
async function getPdfJs(){
  if(!pdfjsPromise){
    pdfjsPromise=import('../vendor/pdfjs/pdf.mjs').then(mod=>{
      mod.GlobalWorkerOptions.workerSrc='./vendor/pdfjs/pdf.worker.mjs';
      return mod;
    });
  }
  return pdfjsPromise;
}
async function extract(file,onPage){
  const pdfjsLib=await getPdfJs();
  if(!pdfjsLib||typeof pdfjsLib.getDocument!=='function')throw new Error('Leitor de PDF indisponível.');
  const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
  try{
    const parts=[];
    for(let p=1;p<=pdf.numPages;p++){const c=await (await pdf.getPage(p)).getTextContent();parts.push(c.items.map(i=>i.str).join(' '));if(onPage)onPage(p/pdf.numPages);}
    return parts.join('\n');
  }finally{await pdf.destroy();}
}
