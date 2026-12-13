/* 성경노트 웹앱 서비스 워커: 앱 파일을 기기에 보관해 인터넷 없이도 열리게 한다.
   필기 데이터(IndexedDB)는 건드리지 않는다. 이 파일은 build_web.py가 버전과 파일 목록을 채워 만든다. */
'use strict';
const VERSION='80fa7c99870b9743';
const CACHE='biblenote-'+VERSION;
const FILES=["./index.html", "./styles.css", "./bible-data.js", "./app.js", "./objects.js", "./editor-ui.js", "./manifest.webmanifest", "./web.css", "./web-init.js", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('biblenote-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(req.mode==='navigate'){const hit=await cache.match('./index.html');if(hit)return hit}
    const hit=await cache.match(req,{ignoreSearch:true});if(hit)return hit;
    try{return await fetch(req)}catch(err){if(req.mode==='navigate'){const idx=await cache.match('./index.html');if(idx)return idx}throw err}
  })());
});
