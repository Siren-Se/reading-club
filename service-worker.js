// Only a static offline notice is cached. Never cache accounts, messages, or reading records.
const CACHE='rc-offline-v1', OFFLINE=new URL('offline.html',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.add(OFFLINE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.mode!=='navigate'||req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 event.respondWith(fetch(req).catch(()=>caches.match(OFFLINE)));
});
