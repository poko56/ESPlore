/* progress.js : ทะเบียนบทเรียน ข้อมูลผู้เรียน ความก้าวหน้า และรหัสยืนยันผล (ใช้ร่วมกันทั้งหน้าแรกและหน้าบทเรียน) */
(function () {
  'use strict';
  /* เข้าสู่ระบบแล้ว: ข้อมูลผูกกับบัญชี (เก็บสำเนาในเครื่องแยกตามบัญชี และส่งขึ้นเซิร์ฟเวอร์ผ่าน auth.js)
     ไม่มีเซิร์ฟเวอร์บัญชี: เก็บในเบราว์เซอร์เครื่องนี้เหมือนเดิม */
  const BASE = 'esp32lab.v1';
  let KEY = BASE, mem = null, U = null;
  const fresh = (d) => { if (!d || typeof d !== 'object') d = {}; d.profile = d.profile || {}; d.L = d.L || {}; return d; };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* ที่เก็บข้อมูลอาจถูกปิด ยังเรียนต่อได้แต่จะไม่จำ */ } };
  const read = () => mem || (mem = fresh(load()));
  const write = () => { read().ts = Date.now(); keep(); if (U && window.AUTH) window.AUTH.queue(); };
  const blank = () => ({ at: 0, max: 0, done: {}, rec: {}, ans: {}, hints: 0, time: 0, pre: null, post: null, exit: null, started: Date.now() });

  /* รวมงานจากสองที่ (อีกเครื่องหรืออีกแท็บ) ให้ไม่มีอะไรหาย: แก้ของเดิมในที่ เพราะหน้าบทเรียนถือตัวแปรเดิมไว้อยู่
     ถ้าบทนั้นถูกล้างแล้วเริ่มใหม่ (started ต่างกัน) ใช้ของที่เริ่มใหม่ล่าสุด */
  function mergeLesson(x, y) {
    if ((y.started || 0) !== (x.started || 0)) {
      if ((y.started || 0) > (x.started || 0)) { for (const k of Object.keys(x)) delete x[k]; Object.assign(x, y); }
      return;
    }
    for (const k of ['done', 'rec', 'ans', 'skipped']) { if (!y[k]) continue; x[k] = x[k] || {}; for (const kk of Object.keys(y[k])) if (!(kk in x[k])) x[k][kk] = y[k][kk]; }
    for (const k of ['at', 'max', 'time', 'hints', 'seen']) x[k] = Math.max(+x[k] || 0, +y[k] || 0);
    if (!x.pre && y.pre) x.pre = y.pre;
    if (y.post && (!x.post || (+y.post.best || 0) > (+x.post.best || 0))) x.post = y.post;
    if (!x.exit && y.exit) x.exit = y.exit;
    for (const k of Object.keys(y)) if (!(k in x)) x[k] = y[k];
  }
  /* แบบฝึกที่มีเกณฑ์ผ่านเคยบันทึกคะแนนทับช่องคะแนนท้ายบท: บทที่มีแบบทดสอบท้ายบท นับเฉพาะคะแนนจากแบบทดสอบ (จำนวนข้อต้องตรงกัน) */
  function clean(id, st) {
    const L = lessons.find((q) => q.id === +id), t = L && L.steps.find((s) => s.mode === 'test');
    if (t && st && st.post && st.post.n !== Math.min(t.n, (L.bank || []).length)) delete st.post;
    return st;
  }
  function mergeAll(a, b) {
    for (const id of Object.keys(b.L)) { if (!a.L[id]) a.L[id] = b.L[id]; else mergeLesson(a.L[id], b.L[id]); }
    if (b.sb && (!a.sb || (+b.sb.ts || 0) > (+a.sb.ts || 0))) a.sb = b.sb;
  }

  /* รหัสยืนยัน 6 ตัว: คำนวณจากชื่อ ห้อง เลขที่ บท คะแนน และวันที่ ครูคำนวณซ้ำในหน้าครูเพื่อเช็กว่าไม่ได้แก้คะแนน */
  function code(o) {
    const s = [o.name, o.room, o.no, 'L' + o.lesson, o.pre, o.post, o.stars, o.date, 'esp32-repair-shop'].map((x) => String(x == null ? '' : x).trim()).join('|');
    let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    const A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; let out = '';
    for (let i = 0; i < 6; i++) { out += A[h % 32]; h = (Math.floor(h / 32) ^ Math.imul(h, 2654435761)) >>> 0; }   // วงเล็บสำคัญ: ไม่งั้น h ติดลบแล้วได้ undefined
    return out;
  }

  const lessons = [];
  /* ตัวช่วยเขียนตำแหน่งบนเบรดบอร์ดแบบที่พิมพ์บนตัวบอร์ด (คอลัมน์ 1–63, แถว a–j, +F −F ราง) */
  const ROW = { '+F': 0, '-F': 1, a: 2, b: 3, c: 4, d: 5, e: 6, f: 7, g: 8, h: 9, i: 10, j: 11, '+B': 12, '-B': 13 };
  const at = {
    H: (row, col) => `h:${col - 1}:${ROW[row]}`,
    A: (row, col) => [col - 1, ROW[row]],
    P: (uid, i) => `p:${uid}:${i}`,
    PW: (t, k = 0) => `e:P:${t}:${k}`,
    E(lbl, k = 'S') { const S = window.SIM; let i = S.J2.indexOf(lbl); if (i >= 0) return `e:J2:${i}:${k}`; i = S.J3.indexOf(lbl); return `e:J3:${i}:${k}`; },
  };

  window.PROG = {
    get KEY() { return KEY; }, at, code, lessons, clean,
    def(L) { lessons.push(L); lessons.sort((a, b) => a.id - b.id); },
    get: read, save: write,
    /* ผูกกับบัญชีหลังเข้าสู่ระบบ: รวมสำเนาในเครื่องของบัญชีนี้ (ถ้ามีงานค้าง) กับของบนเซิร์ฟเวอร์ คืนค่า true ถ้าต้องส่งขึ้นใหม่ */
    bind(user, remote) {
      U = user; KEY = BASE + ':u' + user.id; mem = null;
      const local = load();
      mem = fresh(local || remote);
      if (local && remote) mergeAll(mem, fresh(remote));
      keep();
      return !!local;
    },
    unbind(forget) { if (forget) try { localStorage.removeItem(KEY); } catch (e) { /* ไม่เป็นไร */ } U = null; KEY = BASE; mem = null; },
    merge(remote) { mergeAll(read(), fresh(remote)); write(); },
    user: () => U,
    profile() { return U || read().profile; },
    setProfile(p) { if (U) { Object.assign(U, p); if (window.AUTH) window.AUTH.saveProfile(); return; } Object.assign(read().profile, p); write(); },
    sandbox() { const sb = read().sb; return sb ? sb.data : null; },
    setSandbox(data) { read().sb = { ts: Date.now(), data }; write(); },
    lesson(id) { const d = read(); if (!d.L[id]) d.L[id] = blank(); return clean(id, d.L[id]); },
    peek(id) { return clean(id, read().L[id] || null); },
    reset(id) { read().L[id] = blank(); write(); },
    stars(L, st) {
      if (!st) return 0;
      if (L.starFn) return L.starFn(st);
      const req = L.steps.filter((s) => !s.optional), allDone = req.every((s) => st.done[s.id]);
      const testStep = L.steps.find((s) => s.type === 'quiz' && (s.mode === 'test' || s.mastery));
      const best = st.post ? st.post.best : 0, n = st.post ? st.post.n : 1;
      const pass = testStep ? best / n >= 0.8 : allDone;
      const ch = L.steps.find((s) => s.challenge);
      return (allDone ? 1 : 0) + (pass ? 1 : 0) + (ch && st.done[ch.id] && !(st.skipped || {})[ch.id] ? 1 : 0);
    },
    today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
  };
})();
