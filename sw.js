const CACHE='greenside-1.0.1';
const SHELL=['./','./index.html','./style.css','./app.mjs','./courses.mjs','./golf.mjs','./tour.mjs','./store.mjs','./render.mjs','./ui.mjs','./play.mjs','./editor.mjs','./competition.mjs','./club.mjs','./manifest.webmanifest','./img/flag.svg','./img/rec-club.svg','./img/clubhouse.webp','./img/magnolia.webp','./img/pebble.webp','./img/andrew.webp','./img/sawgrass.webp'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith('greenside-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin){
    if(url.origin==='https://www.gstatic.com'&&url.pathname.startsWith('/firebasejs/11.10.0/'))
      e.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(e.request))||fetch(e.request).then(response=>{
        if(response.ok)e.waitUntil(cache.put(e.request,response.clone()));
        return response;
      })));
    return;
  }
  e.respondWith(fetch(e.request).then(resp=>{
    if(resp.ok&&SHELL.some(p=>new URL(p,self.registration.scope).href===e.request.url)){
      const copy=resp.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)));
    }
    return resp;
  }).catch(async()=>{
    const cache=await caches.open(CACHE);
    return (await cache.match(e.request))||(e.request.mode==='navigate'?await cache.match('./index.html'):Response.error());
  }));
});
