/* オフライン対応：全ファイルを最初に端末へ保存。以後はネットなしで動く。
   保存済みの内容をすぐ表示し、ネットがあるときは裏で更新（次回起動で反映）。 */
const VER='nurse-drill-v16';
const FILES=['./','index.html','style.css','data_base.js','data_n1.js','data_n2.js','data_n3.js','data_n4.js','data_n5.js','data_n6.js','calc2.js','calc3.js','trap.js','formula.js','calc.js','graph.js','app.js','fx.js','manifest.webmanifest','icon-32.png','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(()=>self.clients.matchAll().then(cs=>cs.forEach(c=>c.postMessage({type:'offline-ready'})))))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 e.respondWith(caches.open(VER).then(async c=>{
  const hit=await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await c.match('index.html'):null);
  const net=fetch(e.request).then(r=>{if(r&&r.ok&&new URL(e.request.url).origin===location.origin)c.put(e.request,r.clone());return r}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}
  return (await net)||new Response('オフラインです。一度ネットにつないで開いてください。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
 }))});
