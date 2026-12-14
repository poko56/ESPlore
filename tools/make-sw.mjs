/* make-sw.mjs : สร้าง sw.js (ตัวช่วยให้เปิดแอปได้แม้เน็ตหลุด) จากไฟล์ที่มีอยู่จริงในโฟลเดอร์
   รันทุกครั้งก่อนอัปโหลดขึ้นเซิร์ฟเวอร์:  node tools/make-sw.mjs
   ชื่อแคชคิดจากเนื้อไฟล์ทั้งหมด ไฟล์ไหนเปลี่ยน เครื่องผู้เรียนจะได้ชุดใหม่เองในการเปิดครั้งถัดไป */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIRS = ['css', 'js', 'fonts', 'vendor/three', 'img'];
const PAGES = ['index.html', 'sandbox.html', 'models.html', 'principles.html', 'about.html', 'guide.html', 'class.html', 'slides.html', 'manifest.webmanifest', 'audio/voice.json'];
const files = PAGES.filter((f) => fs.existsSync(path.join(ROOT, f)));
for (const d of DIRS) {
  const walk = (rel) => {
    for (const e of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
      const r = rel + '/' + e.name;
      if (e.isDirectory()) walk(r);
      else if (!e.name.startsWith('.') && !/\.(md|txt)$/i.test(e.name) || /OFL|LICENSE/.test(e.name)) files.push(r);
    }
  };
  if (fs.existsSync(path.join(ROOT, d))) walk(d);
}
const h = crypto.createHash('sha256');
for (const f of files) h.update(f).update(fs.readFileSync(path.join(ROOT, f)));
const VER = 'esplore-' + h.digest('hex').slice(0, 10);

const src = `/* sw.js : สร้างโดย tools/make-sw.mjs อย่าแก้ไฟล์นี้ตรง ๆ
   - หน้าเว็บ โค้ด และสไตล์: ใช้ของใหม่จากเน็ตก่อน ถ้าเน็ตหลุดใช้สำเนาในเครื่อง
   - ฟอนต์ ไลบรารี 3 มิติ รูป และเสียงบรรยาย: ใช้สำเนาในเครื่องก่อน (ไฟล์พวกนี้ไม่ค่อยเปลี่ยน)
   - /api/ (บัญชีและห้องเรียน) ไม่เก็บสำเนาเลย */
const CACHE = '${VER}';
const PRE = ${JSON.stringify(files, null, 0)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PRE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('esplore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
const STICKY = /\\/(fonts|vendor|img|audio)\\/[^?]+\\.(woff2|js|svg|webp|png|mp3)$/;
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
`;
fs.writeFileSync(path.join(ROOT, 'sw.js'), src);
console.log(`sw.js: ${files.length} ไฟล์ · แคช ${VER}`);
