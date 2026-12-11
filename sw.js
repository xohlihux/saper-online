const CACHE='saper-offline-v1';
const CORE=['/','/index.html','/offline-core.js','/manifest.json','/icon-192.png','/icon-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>fetch(u,{cache:'reload'}).then(r=>{if(r.ok)return c.put(u,r);}).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(u.pathname==='/music.mp3'||r.headers.has('range')||u.pathname.startsWith('/.well-known'))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const res=await Promise.race([fetch(r),new Promise((_,rej)=>setTimeout(()=>rej(new Error('slow')),4000))]);
      if(res&&res.ok&&CORE.includes(u.pathname))cache.put(u.pathname,res.clone());
      return res;
    }catch(err){
      const hit=(await cache.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?await cache.match('/'):null);
      if(hit)return hit;
      throw err;
    }
  })());
});
