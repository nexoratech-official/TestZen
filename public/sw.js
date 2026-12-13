// TestZen service worker: lets a student's exam page reload even when the connection is down (works on trusted https / localhost)
const C='testzen-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/photos/'))return;
 if(u.pathname.startsWith('/cdn/')){e.respondWith(caches.open(C).then(async c=>{const m=await c.match(e.request);if(m)return m;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));return}
 if(e.request.mode==='navigate'||/\.(html|js|css)$/.test(u.pathname)){e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cl=r.clone();caches.open(C).then(c=>c.put(e.request,cl))}return r}).catch(()=>caches.match(e.request).then(m=>m||Response.error())))}});
