(function(){
  function show(m){
    var d=document.getElementById('err-box');
    if(!d){d=document.createElement('pre');d.id='err-box';
      d.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99999;margin:0;padding:8px;background:#7a0000;color:#fff;font:14px monospace;white-space:pre-wrap;max-height:40vh;overflow:auto;user-select:text;';
      document.body.appendChild(d);}
    d.textContent+=m+'\n';
  }
  window.addEventListener('error',function(e){
    if(e.target&&e.target!==window&&(e.target.src||e.target.href)){ if(String(e.target.href||'').indexOf('fonts.googleapis')<0) show('ERRORE CARICAMENTO: '+(e.target.src||e.target.href)+' (file mancante o nome sbagliato)'); }
    else if(e.message) show('ERRORE: '+e.message+' @ riga '+e.lineno);
    else if(e.target&&e.target.tagName!=='STYLE'&&e.target.tagName!=='LINK') show('ERRORE caricamento script: <'+(e.target&&e.target.tagName)+'>');
  },true);
  window.addEventListener('unhandledrejection',function(e){show('ERRORE: '+(e.reason&&e.reason.message||e.reason));});
})();
