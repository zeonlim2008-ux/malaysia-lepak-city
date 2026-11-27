// Simple offline cache: same-origin files and the Three.js CDN build.
const CACHE='lepak-city-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin!==location.origin&&!u.hostname.includes('cdnjs.cloudflare.com'))return;
  e.respondWith(caches.open(CACHE).then(c=>c.match(r).then(hit=>{const net=fetch(r).then(res=>{if(res&&res.status===200)c.put(r,res.clone());return res}).catch(()=>hit);return hit||net})))});
