/* Hair History · service worker. Sube el número de CACHE en cada cambio (hairhistory-v9…) */
const CACHE='hairhistory-v9';
const ASSETS=['./','index.html','css/app.css?v=9','js/app.js?v=9','js/demo.js?v=9','js/reservas.js?v=9','vendor/supabase.js?v=9','manifest.webmanifest','img/icon-180.png','img/icon-192.png','img/icon-512.png','img/icon-512-maskable.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return; // Supabase (datos y fotos) nunca se cachea
  if(r.mode==='navigate'){ // la página: primero internet, y si no hay, la copia guardada
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put('index.html',cp));return res}).catch(()=>caches.match('index.html')));return}
  e.respondWith(caches.match(r).then(h=>h||fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res})))});
