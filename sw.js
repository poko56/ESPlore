/* sw.js : สร้างโดย tools/make-sw.mjs อย่าแก้ไฟล์นี้ตรง ๆ
   - หน้าเว็บ โค้ด และสไตล์: ใช้ของใหม่จากเน็ตก่อน ถ้าเน็ตหลุดใช้สำเนาในเครื่อง
   - ฟอนต์ ไลบรารี 3 มิติ รูป และเสียงบรรยาย: ใช้สำเนาในเครื่องก่อน (ไฟล์พวกนี้ไม่ค่อยเปลี่ยน)
   - /api/ (บัญชีและห้องเรียน) ไม่เก็บสำเนาเลย */
const CACHE = 'esplore-e07d6c45ca';
const PRE = ["index.html","sandbox.html","models.html","principles.html","about.html","guide.html","class.html","slides.html","manifest.webmanifest","audio/voice.json","css/doc.css","css/fonts.css","css/lesson.css","css/ui.css","js/app.js","js/auth.js","js/classroom.js","js/examples.js","js/guide.js","js/icons.js","js/kit.js","js/lesson0.js","js/lesson1.js","js/lesson2.js","js/lesson3.js","js/lesson4.js","js/lesson5.js","js/lessons.js","js/models1.js","js/models2.js","js/models3.js","js/models4.js","js/parts.js","js/progress.js","js/sandbox.js","js/sim.js","js/teacher.js","js/ui.js","js/voice.js","fonts/IBMPlexMono-500-latin-ext.woff2","fonts/IBMPlexMono-500-latin.woff2","fonts/IBMPlexMono-700-latin-ext.woff2","fonts/IBMPlexMono-700-latin.woff2","fonts/IBMPlexSansThai-400-latin-ext.woff2","fonts/IBMPlexSansThai-400-latin.woff2","fonts/IBMPlexSansThai-400-thai.woff2","fonts/IBMPlexSansThai-500-latin-ext.woff2","fonts/IBMPlexSansThai-500-latin.woff2","fonts/IBMPlexSansThai-500-thai.woff2","fonts/IBMPlexSansThai-600-latin-ext.woff2","fonts/IBMPlexSansThai-600-latin.woff2","fonts/IBMPlexSansThai-600-thai.woff2","fonts/IBMPlexSansThai-700-latin-ext.woff2","fonts/IBMPlexSansThai-700-latin.woff2","fonts/IBMPlexSansThai-700-thai.woff2","fonts/Kanit-500-latin-ext.woff2","fonts/Kanit-500-latin.woff2","fonts/Kanit-500-thai.woff2","fonts/Kanit-600-latin-ext.woff2","fonts/Kanit-600-latin.woff2","fonts/Kanit-600-thai.woff2","fonts/OFL-ibmplexmono.txt","fonts/OFL-ibmplexsansthai.txt","fonts/OFL-kanit.txt","vendor/three/LICENSE","vendor/three/OrbitControls.js","vendor/three/RoomEnvironment.js","vendor/three/RoundedBoxGeometry.js","vendor/three/three.min.js","img/esplore-logo.svg","img/esplore-mark.svg","img/guide/home.webp","img/guide/lesson-clip.webp","img/guide/lesson-code.webp","img/guide/lesson-exit.webp","img/guide/lesson-mission.webp","img/guide/lesson-poe.webp","img/guide/lesson-story.webp","img/guide/models.webp","img/guide/principles.webp","img/guide/sandbox.webp","img/guide/teacher-mobile.webp","img/guide/teacher-progress.webp","img/guide/teacher.webp","img/icon-192.png","img/icon-512.png","img/kmitl-fight.webp","img/lab-preview.webp","img/siet-kmitl.webp"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PRE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('esplore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
const STICKY = /\/(fonts|vendor|img|audio)\/[^?]+\.(woff2|js|svg|webp|png|mp3)$/;
async function fromCache(req) { return (await caches.match(req)) || caches.match(req, { ignoreSearch: true }); }
async function netFirst(req, wait) {
  const c = await caches.open(CACHE);
  const net = fetch(req).then((r) => { if (r && r.ok) c.put(req, r.clone()); return r; });
  if (!wait) { try { return await net; } catch (e) { const m = await fromCache(req); if (m) return m; throw e; } }
  const timer = new Promise((res) => setTimeout(res, wait, null));
  try { const r = await Promise.race([net, timer]); if (r) return r; const m = await fromCache(req); return m || net; }
  catch (e) { const m = await fromCache(req); if (m) return m; throw e; }
}
async function cacheFirst(req) {
  const m = await fromCache(req); if (m) return m;
  const r = await fetch(req); if (r && r.ok) (await caches.open(CACHE)).put(req, r.clone()); return r;
}
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') { e.respondWith(netFirst(req, 4000).catch(() => caches.match('index.html'))); return; }
  e.respondWith(STICKY.test(url.pathname) ? cacheFirst(req) : netFirst(req, 0));
});
