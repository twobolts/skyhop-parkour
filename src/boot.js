const ASSET_VERSION='20261030-8';
function showLoadError(error){
  const loading=document.querySelector('#loading');
  if(loading){
    const title=loading.querySelector('strong'),detail=loading.querySelector('small');
    if(title)title.textContent='Не удалось запустить игру';
    if(detail)detail.textContent='Обновите страницу. Если ошибка повторится, проверьте соединение.';
  }
  console.error(error);
}
async function fetchChunk(url){
  let lastError;
  for(let attempt=0;attempt<7;attempt++){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500);
    try{
      const absolute=new URL(url,location.href);absolute.searchParams.set('v',ASSET_VERSION);absolute.searchParams.set('r',`${Date.now()}-${attempt}`);
      const response=await fetch(absolute,{cache:'no-store',signal:controller.signal});
      if(response.ok)return new Uint8Array(await response.arrayBuffer());
      lastError=new Error(`HTTP ${response.status}: ${url}`);
    }catch(error){lastError=error;}finally{clearTimeout(timer);}
    await new Promise(resolve=>setTimeout(resolve,80*(attempt+1)));
  }
  throw lastError;
}
async function loadGame(){
  const manifest=JSON.parse(new TextDecoder().decode(await fetchChunk('./vendor/chunks/manifest.json'))),info=manifest.game;
  if(!info)throw new Error('В сборке отсутствует игра');
  const parts=[];
  for(let index=0;index<info.parts;index++)parts.push(await fetchChunk(`${info.base}.${index}.bin`));
  if(typeof DecompressionStream==='undefined')throw new Error('Браузер не поддерживает распаковку игры');
  const source=await new Response(new Blob(parts,{type:'application/gzip'}).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  const moduleURL=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  try{await import(moduleURL);}finally{setTimeout(()=>URL.revokeObjectURL(moduleURL),1000);}
}
async function loadStyle(file){
  for(let attempt=0;attempt<5;attempt++){
    const loaded=await new Promise(resolve=>{
      const url=new URL(file,location.href);url.searchParams.set('v',ASSET_VERSION);url.searchParams.set('r',`${Date.now()}-${attempt}`);
      const link=document.createElement('link');link.rel='stylesheet';link.href=url.href;
      const timer=setTimeout(()=>{link.remove();resolve(false);},3500);
      link.onload=()=>{clearTimeout(timer);resolve(true);};
      link.onerror=()=>{clearTimeout(timer);link.remove();resolve(false);};
      document.head.append(link);
    });
    if(loaded)return;
  }
}
async function loadStyles(){for(const file of ['./style-1.css','./style-2.css'])await loadStyle(file);}
loadGame().then(loadStyles).catch(showLoadError);
