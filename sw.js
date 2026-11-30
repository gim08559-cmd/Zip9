const VERSION = 'zip9-static-v2.1';
const STATIC_FILES = ['./','./index.html','./styles.css','./app.js','./logic.js','./manifest.webmanifest','./assets/zip9-mark.svg','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-maskable-512.png','./assets/zip9-icon-v2-192.png','./assets/zip9-icon-v2-512.png','./assets/zip9-icon-v2-maskable.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(STATIC_FILES.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('zip9-static-')&&k!==VERSION).map(k=>caches.delete(k)));await self.clients.claim();})());
});
self.addEventListener('fetch', event => {
  const req=event.request, url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin) return;
  // Never cache application data or uploads. Cache only the explicitly-listed shell assets.
  if(!STATIC_FILES.some(path=>new URL(path,self.registration.scope).pathname===url.pathname)) return;
  event.respondWith((async()=>{const cache=await caches.open(VERSION);const cached=await cache.match(req);if(cached)return cached;try{const fresh=await fetch(req);if(fresh.ok&&fresh.type==='basic')await cache.put(req,fresh.clone());return fresh;}catch{return cached||Response.error();}})());
});
