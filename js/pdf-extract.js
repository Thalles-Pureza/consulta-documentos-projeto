/* ---------- Extração: abre o PDF e reúne todo o texto interno ---------- */
let workerUrl;
async function extract(file,onPage){
  if(typeof pdfjsLib==='undefined')throw new Error('Leitor de PDF indisponível.');
  workerUrl=workerUrl||URL.createObjectURL(new Blob(['importScripts("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js")'],{type:'text/javascript'}));
  pdfjsLib.GlobalWorkerOptions.workerSrc=workerUrl;
  const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
  try{
    const parts=[];
    for(let p=1;p<=pdf.numPages;p++){const c=await (await pdf.getPage(p)).getTextContent();parts.push(c.items.map(i=>i.str).join(' '));if(onPage)onPage(p/pdf.numPages);}
    return parts.join('\n');
  }finally{await pdf.destroy();}
}
