/* auth.js : บัญชีผู้ใช้ เข้าสู่ระบบ และบันทึกความก้าวหน้าขึ้นเซิร์ฟเวอร์ (โหลดต่อจาก progress.js)
   - เปิดจากเว็บที่มีเซิร์ฟเวอร์บัญชี (api/): ต้องเข้าสู่ระบบ ข้อมูลแต่ละบัญชีแยกจากกัน ใช้ได้ทุกเครื่อง
   - เปิดจากที่ที่ไม่มีเซิร์ฟเวอร์บัญชี: ทำงานแบบเดิม เก็บในเบราว์เซอร์เครื่องนี้
   หน้าที่ต้องเข้าสู่ระบบก่อนใส่ <html data-auth="required"> ไว้ จะถูกพาไปหน้าแรกเพื่อเข้าสู่ระบบแล้วกลับมาที่เดิม */
(function () {
  'use strict';
  const API = 'api/';
  const A = (window.AUTH = { mode: 'local', user: null, sync: 'ok' });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const here = () => (location.pathname.split('/').pop() || 'index.html') + location.search + location.hash;
  A.loginUrl = (next) => 'index.html' + (next ? '?next=' + encodeURIComponent(next) : '');

  async function call(path, method = 'GET', body, keepalive) {
    const opt = { method, credentials: 'same-origin', cache: 'no-store', headers: {}, keepalive: !!keepalive };
    if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    const r = await fetch(API + path, opt);
    const json = (r.headers.get('content-type') || '').includes('application/json');
    const d = json ? await r.json().catch(() => null) : null;
    return { s: r.status, d: d || {}, json: !!d };
  }
  const oops = (r, def) => new Error((r.d && r.d.error) || def);

  /* ---------- ส่งความก้าวหน้าขึ้นเซิร์ฟเวอร์ (รวบหลายครั้งเป็นครั้งเดียว ลองใหม่เองถ้าเน็ตหลุด) ---------- */
  let base = 0, pend = false, busy = false, timer = 0, fails = 0;
  function later(ms) { clearTimeout(timer); timer = setTimeout(push, ms); }
  A.queue = () => { if (!A.user) return; pend = true; if (!busy) later(2000); };
  async function push(keep) {
    if (!A.user || busy || !pend) return;
    busy = true; pend = false; clearTimeout(timer);
    let again = 0;
    try {
      const r = await call('progress', 'PUT', { data: PROG.get(), base }, keep);
      if (r.s === 200) { base = r.d.updated; fails = 0; state('ok'); }
      else if (r.s === 409) { base = r.d.updated; PROG.merge(r.d.data); pend = true; again = 50; }   // อีกที่บันทึกมาก่อน: รวมแล้วส่งใหม่
      else if (r.s === 401) { pend = true; state('expired'); }
      else { pend = true; fails++; again = 15000; state('retry'); }
    } catch (e) { pend = true; fails++; again = 15000; state('retry'); }
    busy = false;
    if (pend && again) later(again);
    else if (pend && A.sync === 'ok') later(2000);
  }
  A.flush = async () => { if (busy) await new Promise((r) => setTimeout(r, 400)); if (pend && A.user && A.sync !== 'expired') await push(); };
  addEventListener('pagehide', () => { if (pend && A.user && !busy) push(true); });
  addEventListener('online', () => { if (pend && A.user) push(); });

  let profT = 0;
  A.saveProfile = () => {
    clearTimeout(profT);
    profT = setTimeout(async () => {
      const u = A.user; if (!u || (u.name || '').trim().length < 2) return;
      try { const r = await call('profile', 'PUT', { name: u.name, room: u.room, no: u.no }); if (r.s === 401) state('expired'); } catch (e) { /* ลองใหม่ตอนแก้ครั้งถัดไป */ }
    }, 800);
  };

  /* ---------- เข้าสู่ระบบ สมัคร ออกจากระบบ ---------- */
  async function attach(user) {
    const r = await call('progress');
    if (r.s !== 200) throw oops(r, 'โหลดข้อมูลบัญชีไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง');
    base = r.d.updated || 0;
    A.user = user;
    if (PROG.bind(user, r.d.data || null)) { pend = true; later(300); }
    state('ok'); chip();
  }
  A.login = async (username, password, remember) => {
    const r = await call('login', 'POST', { username, password, remember: !!remember });
    if (r.s !== 200) throw oops(r, 'เข้าสู่ระบบไม่สำเร็จ');
    await attach(r.d.user); return r.d.user;
  };
  A.register = async (o) => {
    const r = await call('register', 'POST', o);
    if (r.s !== 201) throw oops(r, 'สมัครไม่สำเร็จ');
    await attach(r.d.user); return r.d.user;
  };
  A.logout = async () => {
    try { await A.flush(); } catch (e) { /* ออกต่อได้ */ }
    try { await call('logout', 'POST', {}); } catch (e) { /* คุกกี้หมดอายุเองอยู่แล้ว */ }
    PROG.unbind(true); A.user = null;
    location.href = 'index.html';
  };
  A.password = async (oldp, newp) => {
    const r = await call('password', 'POST', { old: oldp, new: newp });
    if (r.s !== 200) throw oops(r, 'เปลี่ยนรหัสผ่านไม่สำเร็จ');
  };

  /* ---------- ตรวจสถานะตอนเปิดหน้า ---------- */
  A.ready = (async () => {
    let r;
    try { r = await call('me'); } catch (e) { return true; }
    if (!r.json || r.d.app !== 'esp32lab') return true;   // ไม่มีเซิร์ฟเวอร์บัญชี → ใช้แบบเครื่องเดียว
    A.mode = 'server';
    if (r.d.user) {
      try { await attach(r.d.user); return true; }
      catch (e) { banner(`${esc(e.message)} <a href="${esc(here())}" onclick="location.reload();return false">ลองอีกครั้ง</a>`); return false; }
    }
    if (document.documentElement.dataset.auth === 'required') { location.replace(A.loginUrl(here())); return false; }
    return true;
  })();

  /* ---------- ป้ายชื่อบัญชี และแถบแจ้งสถานะการบันทึก ---------- */
  const css = document.createElement('style');
  css.textContent = `.auth-chip .acc{display:flex;align-items:center;gap:10px;padding:2px 2px 10px}
.auth-chip .av{width:38px;height:38px;border-radius:50%;background:#fff0e4;color:#cc4a0a;display:grid;place-items:center;font:600 17px Kanit,"IBM Plex Sans Thai",sans-serif;flex:none}
.auth-chip b{display:block;color:#231c17;font-size:15px;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:210px}
.auth-chip small{display:block;color:#6e625a;font:12.5px "IBM Plex Mono",monospace}
.auth-chip .out{width:100%;margin:0 0 8px;border:1px solid #f0e3d8;background:#fff;border-radius:9px;padding:7px 10px;font:inherit;font-size:14px;cursor:pointer;color:#231c17}
.auth-chip .out:hover{border-color:#f47b20;color:#cc4a0a}
.auth-chip .out:focus-visible{outline:2px solid #f47b20;outline-offset:1px}
#auth-bar{position:fixed;left:12px;bottom:12px;z-index:9999;background:#231c17;color:#fff;border-radius:10px;padding:9px 14px;font:14px/1.45 "IBM Plex Sans Thai",system-ui,sans-serif;max-width:min(440px,calc(100vw - 24px));box-shadow:0 6px 24px rgba(0,0,0,.22)}
#auth-bar a{color:#ffb070;font-weight:600}`;
  document.head.appendChild(css);
  function banner(html) {
    let b = document.getElementById('auth-bar');
    if (!html) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'auth-bar'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
    b.innerHTML = html;
  }
  function state(s) {
    A.sync = s;
    if (s === 'expired') banner(`หมดเวลาเข้าสู่ระบบ งานที่ทำไว้ยังอยู่ในเครื่องนี้ <a href="${esc(A.loginUrl(here()))}">เข้าสู่ระบบอีกครั้ง</a> แล้วระบบจะบันทึกให้เอง`);
    else if (s === 'retry' && fails >= 2) banner('ยังบันทึกขึ้นเซิร์ฟเวอร์ไม่ได้ (เน็ตอาจหลุด) งานยังอยู่ในเครื่องนี้ ระบบจะลองใหม่เอง');
    else if (s === 'ok') banner('');
    document.dispatchEvent(new CustomEvent('auth-sync', { detail: s }));
  }
  function chip() {
    const el = document.querySelector('[data-auth-chip]');
    if (!el || !A.user) return;
    const nm = A.user.name || A.user.username, ini = (nm.trim().charAt(0) || '?').toUpperCase();
    el.className = 'auth-chip';
    el.innerHTML = `<div class="acc"><span class="av" aria-hidden="true">${esc(ini)}</span><span><b>${esc(nm)}</b><small>@${esc(A.user.username)}</small></span></div><button type="button" class="out">ออกจากระบบ</button>`;
    el.querySelector('button').onclick = () => A.logout();
    const av = document.querySelector('[data-auth-avatar]');
    if (av) { av.textContent = ini; av.hidden = false; const ico = av.parentElement.querySelector('.ico'); if (ico) ico.hidden = true; av.parentElement.title = `บัญชี: ${nm} และการตั้งค่า`; }
  }
})();
