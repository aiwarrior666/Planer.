// Baut eine Vorschau des Arbeitsstands mit Beispieldaten als eine Seite (für ein privates Artifact). Nichts davon geht ins Repo.
const fs = require('fs');
const { beispiel } = require('./daten');
let h = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
const D = JSON.stringify(beispiel()).replace(/</g, '\\u003c');
const shim = `<script>(function(){var ls=null;try{ls=window.localStorage;ls.setItem('vs.t','1');ls.removeItem('vs.t')}catch(e){ls=null}
if(!ls){var m={};ls={getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null},get length(){return Object.keys(m).length}};
try{Object.defineProperty(window,'localStorage',{value:ls,configurable:true})}catch(e){}}
try{if(!ls.getItem('takt.v1'))ls.setItem('takt.v1',JSON.stringify(${D}))}catch(e){}})()</script>`;
const marke = '<div style="position:fixed;left:0;right:0;top:calc(env(safe-area-inset-top) + 2px);text-align:center;font:500 10px -apple-system,system-ui,sans-serif;color:#8E8E93;pointer-events:none;z-index:9999">Vorschau · Beispieldaten</div>';
h = h.replace(/<title>[^<]*<\/title>/, '<title>Track. Vorschau</title><meta name="claude:search" content="Vorschau einer persönlichen All-in-one-App fürs iPhone mit Beispieldaten: Heute, Planer, Gesundheit, Finanzen und Training. Dunkle, ruhige Oberfläche mit großen Zahlen, randlosen Kurven und Listen.">');
h = h.replace('<head>', '<head>' + shim);
h = h.replace(/<body([^>]*)>/, (m) => m + marke);
const ziel = process.argv[2]; if (!ziel) { console.error('Aufruf: node tests/vorschau.js <Zieldatei außerhalb des Repos>'); process.exit(1); }
fs.writeFileSync(ziel, h);
console.log('ok', h.length, (h.match(/<head>/g) || []).length);
