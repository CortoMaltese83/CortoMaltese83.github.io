'use strict';
/* Se three.js non si carica (niente connessione / CDN bloccata) mostra un messaggio chiaro invece di una schermata nera. */
if(typeof THREE==='undefined'){
  document.body.insertAdjacentHTML('beforeend','<div class="scr on" style="z-index:99;background:#05070a"><div class="panel"><h2>Impossibile caricare three.js</h2><p>Il gioco scarica la libreria grafica three.js (r128) da cdnjs.cloudflare.com. Controlla la connessione, oppure scarica <b>three.min.js</b> r128, mettilo nella cartella <b>js/</b> e cambia il primo &lt;script&gt; di index.html in <b>js/three.min.js</b>.</p></div></div>');
  throw new Error('three.js non caricato');
}
