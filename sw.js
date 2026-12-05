const version='0.6.1',cacheName='match3-'+version;
const files=['index.html','styles.css','src/main.js','src/feedback.js','src/audio.js','src/engine.js','src/rules.js','src/terrain.js','src/renderer.js','src/levels.js','manifest.json','icon.svg'];
const assetURLs=files.map(path=>new URL(path+'?v='+version,self.registration.scope).href);
const root=new URL('./',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll([root,...assetURLs]))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('match3-')&&k!==cacheName).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=event.request.url;
  if(event.request.mode==='navigate'&&(new URL(url).pathname===new URL(root).pathname||new URL(url).pathname===new URL(root+'index.html').pathname)){
    event.respondWith(fetch(event.request,{cache:'no-store'}).then(response=>{if(response.ok){const copy=response.clone();event.waitUntil(caches.open(cacheName).then(c=>c.put(root,copy)));}return response;}).catch(()=>caches.open(cacheName).then(c=>c.match(root))));return;
  }
  if(!assetURLs.includes(url))return;
  event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(event.request))||fetch(event.request,{cache:'reload'}).then(response=>{if(response.ok){const copy=response.clone();event.waitUntil(cache.put(event.request,copy));}return response;})));
});
