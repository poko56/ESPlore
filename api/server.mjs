/* server.mjs : เซิร์ฟเวอร์บัญชีผู้ใช้ของห้องแล็บ ESP32
   สมัคร เข้าสู่ระบบ ออกจากระบบ ข้อมูลผู้เรียน บันทึกความก้าวหน้าแยกตามบัญชี และห้องเรียนของครู
   ไม่ต้องติดตั้งแพ็กเกจเพิ่ม ใช้ Node 22.13 ขึ้นไป (มี node:sqlite)
   ตัวแปร: PORT (8790) HOST (127.0.0.1) DB (ไฟล์ฐานข้อมูล) COOKIE_SECURE=0 (ทดสอบผ่าน http)
           STATIC=<โฟลเดอร์> ให้เสิร์ฟไฟล์หน้าเว็บด้วย (ใช้ตอนทดสอบในเครื่องเท่านั้น บนเซิร์ฟเวอร์จริงให้ Caddy เสิร์ฟ) */
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { open, hash, verify, USER_RE, normUser, clean, PW_MIN, PW_MAX } from './db.mjs';

const PORT = +(process.env.PORT || 8790), HOST = process.env.HOST || '127.0.0.1';
const STATIC = process.env.STATIC ? path.resolve(process.env.STATIC) : '';
const SECURE = process.env.COOKIE_SECURE !== '0';
const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
const TTL_SHORT = 12 * HOUR, TTL_LONG = 30 * DAY;   // ไม่ติ๊กจำเครื่อง: 12 ชม. / ติ๊ก: 30 วัน (นับใหม่ทุกครั้งที่ใช้)
const MAX_PROGRESS = 512 * 1024;

const db = open();
const q = {
  userBy: db.prepare('SELECT * FROM users WHERE username = ?'),
  addUser: db.prepare('INSERT INTO users (username, pass, name, room, no, created, last_login) VALUES (?, ?, ?, ?, ?, ?, ?)'),
  setLogin: db.prepare('UPDATE users SET last_login = ? WHERE id = ?'),
  setProfile: db.prepare('UPDATE users SET name = ?, room = ?, no = ? WHERE id = ?'),
  setPass: db.prepare('UPDATE users SET pass = ? WHERE id = ?'),
  passOf: db.prepare('SELECT pass FROM users WHERE id = ?'),
  addSess: db.prepare('INSERT INTO sessions (id, user_id, created, expires, ttl) VALUES (?, ?, ?, ?, ?)'),
  sess: db.prepare(`SELECT s.id AS sid, s.expires, s.ttl, u.id, u.username, u.name, u.room, u.no, u.role
    FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires > ?`),
  touch: db.prepare('UPDATE sessions SET expires = ? WHERE id = ?'),
  delSess: db.prepare('DELETE FROM sessions WHERE id = ?'),
  delOthers: db.prepare('DELETE FROM sessions WHERE user_id = ? AND id <> ?'),
  gc: db.prepare('DELETE FROM sessions WHERE expires <= ?'),
  prog: db.prepare('SELECT data, updated FROM progress WHERE user_id = ?'),
  putProg: db.prepare(`INSERT INTO progress (user_id, data, updated) VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated = excluded.updated`),
};
const pub = (u) => ({ id: u.id, username: u.username, name: u.name, room: u.room, no: u.no, teacher: u.role === 'teacher' });

/* ---------- ห้องเรียน: ครูสร้างห้องได้รหัส 6 ตัว นักเรียนใส่รหัสเข้าห้อง (อยู่ได้ทีละห้อง)
   ครูเห็นความก้าวหน้าเฉพาะนักเรียนที่เข้าห้องของตัวเอง นักเรียนยกมือถาม ครูตอบหรือส่งข้อความถึงคนเดียวหรือทั้งห้องได้ */
const k = {
  mine: db.prepare(`SELECT c.id, c.name, t.name AS teacher FROM members m JOIN classes c ON c.id = m.class_id
    JOIN users t ON t.id = c.teacher_id WHERE m.user_id = ? ORDER BY m.joined DESC LIMIT 1`),
  byCode: db.prepare('SELECT * FROM classes WHERE code = ?'),
  byId: db.prepare('SELECT * FROM classes WHERE id = ?'),
  teach: db.prepare(`SELECT c.id, c.name, c.code, c.created, (SELECT COUNT(*) FROM members m WHERE m.class_id = c.id) AS n,
    (SELECT COUNT(*) FROM asks a WHERE a.class_id = c.id AND a.done IS NULL) AS asks FROM classes c WHERE c.teacher_id = ? ORDER BY c.created DESC`),
  add: db.prepare('INSERT INTO classes (code, name, teacher_id, created) VALUES (?, ?, ?, ?)'),
  rename: db.prepare('UPDATE classes SET name = ? WHERE id = ?'),
  recode: db.prepare('UPDATE classes SET code = ? WHERE id = ?'),
  del: db.prepare('DELETE FROM classes WHERE id = ?'),
  join: db.prepare('INSERT OR IGNORE INTO members (class_id, user_id, joined) VALUES (?, ?, ?)'),
  leaveAll: db.prepare('DELETE FROM members WHERE user_id = ?'),
  kick: db.prepare('DELETE FROM members WHERE class_id = ? AND user_id = ?'),
  member: db.prepare('SELECT 1 AS ok FROM members WHERE class_id = ? AND user_id = ?'),
  roster: db.prepare(`SELECT u.id, u.username, u.name, u.room, u.no, u.last_login, m.joined, p.data, p.updated
    FROM members m JOIN users u ON u.id = m.user_id LEFT JOIN progress p ON p.user_id = u.id
    WHERE m.class_id = ? ORDER BY u.room, CAST(u.no AS INTEGER), u.name`),
  openAsk: db.prepare('SELECT id, lesson, step, msg, created FROM asks WHERE user_id = ? AND class_id = ? AND done IS NULL ORDER BY id DESC LIMIT 1'),
  addAsk: db.prepare('INSERT INTO asks (class_id, user_id, lesson, step, msg, created) VALUES (?, ?, ?, ?, ?, ?)'),
  closeAsk: db.prepare('UPDATE asks SET done = ? WHERE id = ? AND done IS NULL'),
  closeMine: db.prepare('UPDATE asks SET done = ? WHERE user_id = ? AND done IS NULL'),
  ask: db.prepare('SELECT a.*, c.teacher_id FROM asks a JOIN classes c ON c.id = a.class_id WHERE a.id = ?'),
  asks: db.prepare(`SELECT a.id, a.user_id, a.lesson, a.step, a.msg, a.created, a.done, u.name, u.no FROM asks a JOIN users u ON u.id = a.user_id
    WHERE a.class_id = ? AND (a.done IS NULL OR a.done > ?) ORDER BY a.id`),
  addNote: db.prepare('INSERT INTO notes (class_id, user_id, text, created) VALUES (?, ?, ?, ?)'),
  myNotes: db.prepare('SELECT id, (user_id IS NULL) AS everyone, text, created FROM notes WHERE class_id = ? AND (user_id IS NULL OR user_id = ?) ORDER BY id DESC LIMIT 20'),
  classNotes: db.prepare('SELECT n.id, n.user_id, n.text, n.created, u.name FROM notes n LEFT JOIN users u ON u.id = n.user_id WHERE n.class_id = ? ORDER BY n.id DESC LIMIT 100'),
};
const CODE_A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // ไม่มี 0 O 1 I ที่อ่านสับสน
const newCode = () => { for (;;) { const b = crypto.randomBytes(6); const c = [...b].map((x) => CODE_A[x % 32]).join(''); if (!k.byCode.get(c)) return c; } };
/* ส่งให้ครูเฉพาะสิ่งที่ใช้สรุปผล ไม่ส่งคำตอบรายข้อและวงจรในแซนด์บ็อกซ์ */
function slim(text) {
  let d; try { d = JSON.parse(text); } catch (e) { return { L: {}, sb: false }; }
  const L = {};
  for (const [id, st] of Object.entries((d && d.L) || {})) {
    if (!st || typeof st !== 'object') continue;
    L[id] = { at: st.at, max: st.max, done: st.done, skipped: st.skipped, hints: st.hints, time: st.time, pre: st.pre, post: st.post, started: st.started, exit: st.exit };
  }
  return { L, sb: !!(d && d.sb) };
}
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');

/* ---------- จำกัดจำนวนครั้ง (ห้องคอมใช้ IP เดียวกันทั้งห้อง จึงตั้งต่อ IP ไว้กว้าง และล็อกต่อบัญชีแทน) ---------- */
const buckets = new Map();
function allow(key, max, win) {
  const now = Date.now(); let b = buckets.get(key);
  if (!b || b.reset < now) { b = { n: 0, reset: now + win }; buckets.set(key, b); }
  return ++b.n <= max;
}
const fails = new Map();
const locked = (u) => { const f = fails.get(u); return f && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / MIN) : 0; };
function failed(u) {
  const now = Date.now(); let f = fails.get(u);
  if (!f || f.reset < now) { f = { n: 0, reset: now + 15 * MIN, until: 0 }; fails.set(u, f); }
  if (++f.n >= 8) { f.until = now + 15 * MIN; f.n = 0; }
}
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  for (const [k, f] of fails) if (f.reset < now && f.until < now) fails.delete(k);
  q.gc.run(now);
}, 10 * MIN).unref();

/* ---------- ตัวช่วย HTTP ---------- */
const HDR = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
function send(res, status, obj, extra = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...HDR, ...extra });
  res.end(obj == null ? '' : JSON.stringify(obj));
}
const fail = (res, status, error, code, extra) => send(res, status, { error, code, ...extra });
class HttpErr extends Error { constructor(status, msg, code) { super(msg); this.status = status; this.code = code; } }

function readJson(req, max) {
  return new Promise((resolve, reject) => {
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) return reject(new HttpErr(415, 'รูปแบบข้อมูลไม่ถูกต้อง', 'type'));
    const chunks = []; let n = 0, over = false;
    req.on('data', (c) => { if (over) return; n += c.length; if (n > max) { over = true; reject(new HttpErr(413, 'ข้อมูลใหญ่เกินไป', 'big')); } else chunks.push(c); });
    req.on('end', () => { if (over) return; try { const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0; resolve(v); } catch (e) { reject(new HttpErr(400, 'อ่านข้อมูลไม่ได้', 'json')); } });
    req.on('error', reject);
  });
}
function cookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) { const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
  return out;
}
const ipOf = (req) => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?';
const cookie = (v, maxAge) => `sid=${v}; Path=/; HttpOnly; SameSite=Lax${SECURE ? '; Secure' : ''}${maxAge != null ? `; Max-Age=${maxAge}` : ''}`;

function session(req) {
  const t = cookies(req).sid;
  if (!t || t.length > 64) return null;
  const now = Date.now(), s = q.sess.get(sha(t), now);
  if (!s) return null;
  if (s.expires - now < s.ttl - HOUR) q.touch.run(now + s.ttl, s.sid);   // ต่ออายุเมื่อใช้งาน (ไม่เกินชั่วโมงละครั้ง)
  return s;
}
function newSession(user, remember) {
  const t = crypto.randomBytes(32).toString('base64url'), now = Date.now(), ttl = remember ? TTL_LONG : TTL_SHORT;
  q.addSess.run(sha(t), user.id, now, now + ttl, ttl);
  return cookie(t, remember ? Math.floor(TTL_LONG / 1000) : null);
}

/* ป้องกันเว็บอื่นยิงคำสั่งแทนผู้ใช้: คำสั่งที่เปลี่ยนข้อมูลต้องมาจากหน้าเว็บโดเมนเดียวกัน */
function sameOrigin(req) {
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  const o = req.headers.origin;
  if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch (e) { return false; }
}

const DUMMY = await hash(crypto.randomBytes(12).toString('hex'));   // ให้เวลาตอบเท่ากันแม้ไม่มีบัญชีนี้

/* ---------- เส้นทาง API ---------- */
async function api(req, res, route, qs) {
  const M = req.method, ip = ipOf(req);
  if (M !== 'GET' && M !== 'HEAD' && !sameOrigin(req)) return fail(res, 403, 'ไม่อนุญาตคำขอจากเว็บอื่น', 'origin');
  if (!allow('ip:' + ip, 1200, 10 * MIN)) return fail(res, 429, 'มีคำขอมากเกินไป รอสักครู่แล้วลองใหม่', 'rate');

  if (route === 'me' && M === 'GET') {
    const s = session(req);
    return send(res, 200, { app: 'esp32lab', user: s ? pub(s) : null });
  }
  if (route === 'health' && M === 'GET') return send(res, 200, { ok: true });

  if (route === 'register' && M === 'POST') {
    if (!allow('reg:' + ip, 80, HOUR)) return fail(res, 429, 'สมัครจากเครือข่ายนี้มากเกินไป รอสักครู่แล้วลองใหม่', 'rate');
    const b = await readJson(req, 4096);
    const username = normUser(b.username), password = String(b.password || '');
    const name = clean(b.name, 80), room = clean(b.room, 30), no = clean(b.no, 10);
    if (!USER_RE.test(username)) return fail(res, 400, 'ชื่อผู้ใช้ต้องเป็นภาษาอังกฤษตัวเล็ก ตัวเลข หรือ . _ - ยาว 3–32 ตัว', 'username');
    if (password.length < PW_MIN || password.length > PW_MAX) return fail(res, 400, `รหัสผ่านต้องยาว ${PW_MIN} ตัวขึ้นไป`, 'password');
    if (name.length < 2) return fail(res, 400, 'ใส่ชื่อ–นามสกุล เพื่อให้ครูรู้ว่าเป็นบัญชีของใคร', 'name');
    if (q.userBy.get(username)) return fail(res, 409, 'ชื่อผู้ใช้นี้มีคนใช้แล้ว ลองชื่ออื่น', 'taken');
    const pass = await hash(password), now = Date.now();
    let id;
    try { id = Number(q.addUser.run(username, pass, name, room, no, now, now).lastInsertRowid); }
    catch (e) { if (/UNIQUE/.test(String(e.message))) return fail(res, 409, 'ชื่อผู้ใช้นี้มีคนใช้แล้ว ลองชื่ออื่น', 'taken'); throw e; }
    const user = { id, username, name, room, no };
    return send(res, 201, { app: 'esp32lab', user }, { 'Set-Cookie': newSession(user, !!b.remember) });
  }

  if (route === 'login' && M === 'POST') {
    const b = await readJson(req, 4096);
    const username = normUser(b.username), password = String(b.password || '').slice(0, PW_MAX);
    const wait = locked(username);
    if (wait) return fail(res, 429, `ใส่รหัสผิดหลายครั้ง รออีก ${wait} นาทีแล้วลองใหม่ หรือให้ครูตั้งรหัสใหม่`, 'locked');
    const u = USER_RE.test(username) ? q.userBy.get(username) : null;
    const ok = await verify(password, u ? u.pass : DUMMY);
    if (!u || !ok) { if (u) failed(username); return fail(res, 401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 'bad'); }
    fails.delete(username);
    q.setLogin.run(Date.now(), u.id);
    return send(res, 200, { app: 'esp32lab', user: pub(u) }, { 'Set-Cookie': newSession(u, !!b.remember) });
  }

  if (route === 'logout' && M === 'POST') {
    const t = cookies(req).sid;
    if (t && t.length <= 64) q.delSess.run(sha(t));
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) });
  }

  /* ---------- ต้องเข้าสู่ระบบก่อน ---------- */
  const s = session(req);
  if (!s) return fail(res, 401, 'หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบอีกครั้ง', 'auth');

  if (route === 'progress' && M === 'GET') {
    const r = q.prog.get(s.id);
    return send(res, 200, { data: r ? JSON.parse(r.data) : null, updated: r ? r.updated : 0 });
  }
  if (route === 'progress' && M === 'PUT') {
    const b = await readJson(req, MAX_PROGRESS + 1024);
    if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) return fail(res, 400, 'ข้อมูลความก้าวหน้าไม่ถูกต้อง', 'data');
    const text = JSON.stringify(b.data);
    if (text.length > MAX_PROGRESS) return fail(res, 413, 'ข้อมูลความก้าวหน้าใหญ่เกินไป', 'big');
    const cur = q.prog.get(s.id);
    /* อีกเครื่อง/อีกแท็บบันทึกมาก่อน: ส่งของล่าสุดกลับไปให้หน้าเว็บรวมกันแล้วส่งใหม่ จะได้ไม่ทับงานกัน */
    if (cur && typeof b.base === 'number' && b.base !== cur.updated) return fail(res, 409, 'มีการบันทึกจากที่อื่น', 'stale', { data: JSON.parse(cur.data), updated: cur.updated });
    const updated = Math.max(Date.now(), cur ? cur.updated + 1 : 0);
    q.putProg.run(s.id, text, updated);
    return send(res, 200, { updated });
  }
  if (route === 'profile' && M === 'PUT') {
    const b = await readJson(req, 4096);
    const name = clean(b.name, 80), room = clean(b.room, 30), no = clean(b.no, 10);
    if (name.length < 2) return fail(res, 400, 'ชื่อ–นามสกุลต้องยาวอย่างน้อย 2 ตัวอักษร', 'name');
    q.setProfile.run(name, room, no, s.id);
    return send(res, 200, { user: { ...pub(s), name, room, no } });
  }
  if (route === 'password' && M === 'POST') {
    const b = await readJson(req, 4096);
    const oldp = String(b.old || ''), newp = String(b.new || '');
    if (newp.length < PW_MIN || newp.length > PW_MAX) return fail(res, 400, `รหัสผ่านใหม่ต้องยาว ${PW_MIN} ตัวขึ้นไป`, 'password');
    const wait = locked(s.username);
    if (wait) return fail(res, 429, `ใส่รหัสผิดหลายครั้ง รออีก ${wait} นาที`, 'locked');
    if (!(await verify(oldp, q.passOf.get(s.id).pass))) { failed(s.username); return fail(res, 401, 'รหัสผ่านเดิมไม่ถูกต้อง', 'bad'); }
    q.setPass.run(await hash(newp), s.id);
    q.delOthers.run(s.id, s.sid);   // ออกจากระบบเครื่องอื่นทั้งหมด
    return send(res, 200, { ok: true });
  }

  /* ---------- ห้องเรียน ---------- */
  const T = s.role === 'teacher';
  const own = (id) => { const c = k.byId.get(+id || 0); return c && c.teacher_id === s.id ? c : null; };
  if (route === 'class' && M === 'GET') {
    const mine = k.mine.get(s.id) || null;
    return send(res, 200, {
      teacher: T, mine, ask: mine ? k.openAsk.get(s.id, mine.id) || null : null,
      notes: mine ? k.myNotes.all(mine.id, s.id).map((n) => ({ ...n, everyone: !!n.everyone })) : [],
      teach: T ? k.teach.all(s.id) : null,
    });
  }
  if (route === 'join' && M === 'POST') {
    if (!allow('join:' + s.id, 20, HOUR)) return fail(res, 429, 'ลองใส่รหัสหลายครั้งเกินไป รอสักครู่', 'rate');
    const b = await readJson(req, 1024);
    const code = String(b.code || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 8);
    const c = code.length === 6 ? k.byCode.get(code) : null;
    if (!c) return fail(res, 404, 'ไม่พบห้องเรียนรหัสนี้ ตรวจรหัสบนกระดานอีกครั้ง', 'code');
    k.closeMine.run(Date.now(), s.id); k.leaveAll.run(s.id); k.join.run(c.id, s.id, Date.now());
    return send(res, 200, { mine: k.mine.get(s.id) });
  }
  if (route === 'leave' && M === 'POST') { k.closeMine.run(Date.now(), s.id); k.leaveAll.run(s.id); return send(res, 200, { ok: true }); }
  if (route === 'ask' && M === 'POST') {
    const b = await readJson(req, 2048), mine = k.mine.get(s.id);
    if (!mine) return fail(res, 400, 'ยังไม่ได้เข้าห้องเรียน', 'noclass');
    k.closeMine.run(Date.now(), s.id);
    if (b.cancel) return send(res, 200, { ask: null });
    if (!allow('ask:' + s.id, 40, HOUR)) return fail(res, 429, 'ยกมือบ่อยเกินไป รอครูสักครู่', 'rate');
    const lesson = Number.isInteger(b.lesson) ? b.lesson : null;
    const id = Number(k.addAsk.run(mine.id, s.id, lesson, clean(b.step, 80), clean(b.msg, 200), Date.now()).lastInsertRowid);
    return send(res, 200, { ask: k.openAsk.get(s.id, mine.id) || { id } });
  }
  if (!T && ['classes', 'classset', 'roster', 'answer', 'note', 'work'].includes(route)) return fail(res, 403, 'ใช้ได้เฉพาะบัญชีครู', 'teacher');
  if (route === 'classes' && M === 'POST') {
    if (!allow('mk:' + s.id, 30, HOUR)) return fail(res, 429, 'สร้างห้องบ่อยเกินไป รอสักครู่', 'rate');
    const b = await readJson(req, 1024), name = clean(b.name, 60);
    if (name.length < 1) return fail(res, 400, 'ตั้งชื่อห้องก่อน เช่น ชอ.1/1 วิชางานไฟฟ้าฯ', 'name');
    const id = Number(k.add.run(newCode(), name, s.id, Date.now()).lastInsertRowid);
    return send(res, 201, { cls: k.byId.get(id) });
  }
  if (route === 'classset' && M === 'POST') {
    const b = await readJson(req, 1024), c = own(b.id);
    if (!c) return fail(res, 404, 'ไม่พบห้องเรียนนี้', 'class');
    if (b.remove) { k.del.run(c.id); return send(res, 200, { ok: true }); }
    if (b.kick) { k.kick.run(c.id, +b.kick || 0); return send(res, 200, { ok: true }); }
    if (b.recode) k.recode.run(newCode(), c.id);
    if (b.name != null) { const name = clean(b.name, 60); if (name) k.rename.run(name, c.id); }
    return send(res, 200, { cls: k.byId.get(c.id) });
  }
  if (route === 'roster' && M === 'GET') {
    const c = own(qs.get('c'));
    if (!c) return fail(res, 404, 'ไม่พบห้องเรียนนี้', 'class');
    const students = k.roster.all(c.id).map((r) => ({ id: r.id, username: r.username, name: r.name, room: r.room, no: r.no, last_login: r.last_login, joined: r.joined, updated: r.updated || 0, ...slim(r.data || '{}') }));
    return send(res, 200, { cls: c, students, asks: k.asks.all(c.id, Date.now() - 2 * HOUR), notes: k.classNotes.all(c.id), now: Date.now() });
  }
  if (route === 'answer' && M === 'POST') {
    const b = await readJson(req, 2048), a = k.ask.get(+b.id || 0);
    if (!a || a.teacher_id !== s.id) return fail(res, 404, 'ไม่พบคำถามนี้', 'ask');
    k.closeAsk.run(Date.now(), a.id);
    const text = clean(b.text, 500);
    if (text) k.addNote.run(a.class_id, a.user_id, text, Date.now());
    return send(res, 200, { ok: true });
  }
  if (route === 'note' && M === 'POST') {
    if (!allow('note:' + s.id, 300, HOUR)) return fail(res, 429, 'ส่งข้อความบ่อยเกินไป', 'rate');
    const b = await readJson(req, 2048), c = own(b.c), text = clean(b.text, 500);
    if (!c) return fail(res, 404, 'ไม่พบห้องเรียนนี้', 'class');
    if (!text) return fail(res, 400, 'พิมพ์ข้อความก่อน', 'text');
    const to = b.to ? +b.to : null;
    if (to && !k.member.get(c.id, to)) return fail(res, 404, 'นักเรียนคนนี้ไม่ได้อยู่ในห้องแล้ว', 'member');
    k.addNote.run(c.id, to, text, Date.now());
    return send(res, 200, { ok: true });
  }
  if (route === 'work' && M === 'GET') {
    const c = own(qs.get('c')), u = +qs.get('u') || 0;
    if (!c || !k.member.get(c.id, u)) return fail(res, 404, 'ไม่พบงานของนักเรียนคนนี้', 'member');
    const r = q.prog.get(u); let sb = null;
    try { sb = r ? JSON.parse(r.data).sb || null : null; } catch (e) { sb = null; }
    const who = k.roster.all(c.id).find((x) => x.id === u);
    return send(res, 200, { sb: sb ? sb.data : null, ts: sb ? sb.ts : 0, name: who ? who.name : '' });
  }
  return fail(res, 404, 'ไม่พบคำสั่งนี้', 'notfound');
}

/* ---------- เสิร์ฟไฟล์หน้าเว็บ (เฉพาะตอนทดสอบในเครื่อง) ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname); if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(STATIC, '.' + rel);
  if (!file.startsWith(STATIC + path.sep) || /[\\/]\.|[\\/](api|tools)[\\/]/.test(file.slice(STATIC.length))) { res.writeHead(404); return res.end(); }
  fs.readFile(file, (e, buf) => {
    if (e) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch (e) { res.writeHead(400); return res.end(); }
  const m = /^\/api\/([a-z]+)\/?$/.exec(url.pathname);
  if (!m) {
    if (STATIC && (req.method === 'GET' || req.method === 'HEAD')) return serveStatic(req, res, url.pathname);
    return fail(res, 404, 'ไม่พบคำสั่งนี้', 'notfound');
  }
  try { await api(req, res, m[1], url.searchParams); }
  catch (e) {
    if (e instanceof HttpErr) { if (!res.headersSent) fail(res, e.status, e.message, e.code); return; }
    console.error(new Date().toISOString(), req.method, url.pathname, e && e.stack || e);
    if (!res.headersSent) fail(res, 500, 'เซิร์ฟเวอร์ขัดข้อง ลองใหม่อีกครั้ง', 'server');
  }
});
server.headersTimeout = 15e3; server.requestTimeout = 30e3;
server.listen(PORT, HOST, () => console.log(`esp32lab api on http://${HOST}:${PORT}${STATIC ? ' (static ' + STATIC + ')' : ''}`));
const stop = () => server.close(() => { db.close(); process.exit(0); });
process.on('SIGTERM', stop); process.on('SIGINT', stop);
