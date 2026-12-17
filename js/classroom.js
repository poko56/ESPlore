/* classroom.js : ห้องเรียนฝั่งนักเรียน (โหลดต่อจาก auth.js)
   - หน้าแรก: การ์ด "ห้องเรียน" ใส่รหัส 6 ตัวจากครูเพื่อเข้าห้อง ดูข้อความจากครู ครูเห็นลิงก์ไปหน้าห้องเรียนของฉัน
   - หน้าบทเรียน/แซนด์บ็อกซ์: ปุ่ม "ยกมือ" ส่งคำถามพร้อมบอกว่าติดขั้นไหน แล้วแจ้งเมื่อครูตอบ
   ใช้ได้เฉพาะเมื่อเปิดจากเว็บที่มีเซิร์ฟเวอร์บัญชีและเข้าสู่ระบบแล้ว */
(function () {
  'use strict';
  const A = window.AUTH;
  if (!A) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = (n) => (window.ICON ? window.ICON(n) : '');
  const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'เมื่อกี้' : m < 60 ? `${m} นาทีที่แล้ว` : m < 1440 ? `${Math.round(m / 60)} ชม.ที่แล้ว` : new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }); };
  async function call(path, method = 'GET', body) {
    const o = { method, credentials: 'same-origin', cache: 'no-store', headers: {} };
    if (body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    const r = await fetch('api/' + path, o);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง');
    return d;
  }
  const C = (window.CLASSROOM = { data: null, refresh });
  const seenKey = () => 'esplore.note.u' + (A.user ? A.user.id : 0);
  const seen = () => +(localStorage.getItem(seenKey()) || 0);
  const markSeen = () => { const n = C.data && C.data.notes[0]; if (n) try { localStorage.setItem(seenKey(), String(n.id)); } catch (e) { /* ไม่เป็นไร */ } };
  const unread = () => (C.data ? C.data.notes.filter((n) => n.id > seen()) : []);

  const css = document.createElement('style');
  css.textContent = `
.cr-card .in{display:grid;gap:10px}
.cr-card h2{display:flex;align-items:center;gap:8px;font:600 17px Kanit,"IBM Plex Sans Thai",sans-serif;margin:0}
.cr-card h2 .i{color:#cc4a0a}
.cr-card p{margin:0;color:#6e625a;font-size:14px}
.cr-join{display:flex;gap:8px}
.cr-join input{flex:1;min-width:0;font:600 18px/1 "IBM Plex Mono",monospace;letter-spacing:.18em;text-transform:uppercase;padding:9px 12px;border:1px solid #e6d6c8;border-radius:10px;background:#fff;color:#231c17}
.cr-join input:focus-visible{outline:2px solid #f47b20;outline-offset:1px}
.cr-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:6px 14px;border-radius:10px;border:1px solid #e6d6c8;background:#fff;color:#231c17;font:600 14px "IBM Plex Sans Thai",sans-serif;cursor:pointer;text-decoration:none}
.cr-btn:hover{border-color:#f47b20;color:#cc4a0a}
.cr-btn.pri{background:#cc4a0a;border-color:#cc4a0a;color:#fff}
.cr-btn.pri:hover{background:#b3400a;color:#fff}
.cr-btn:focus-visible{outline:2px solid #f47b20;outline-offset:2px}
.cr-btn .i{width:18px;height:18px}
.cr-err{color:#b3261e!important;font-size:13.5px}
.cr-cls{display:flex;align-items:center;gap:10px}
.cr-cls .tx{flex:1;min-width:0}
.cr-cls .cr-btn{flex:none;min-height:36px;font-size:13.5px;padding:4px 12px}
.cr-hint{font-size:13px!important;display:flex;gap:8px;align-items:baseline}
.cr-card{padding:12px 16px!important}
.cr-cls b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:15px;color:#231c17;line-height:1.3;overflow:hidden}
.cr-cls span{font-size:13.5px;color:#6e625a}
.cr-cls .ti{width:38px;height:38px;border-radius:10px;background:#fff0e4;color:#cc4a0a;display:grid;place-items:center;flex:none}
.cr-notes{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.cr-notes li{background:#fff;border:1px solid #f0e3d8;border-radius:10px;padding:8px 10px;font-size:14.5px;line-height:1.5;color:#231c17}
.cr-notes li.new{border-color:#f47b20;box-shadow:0 0 0 2px #fff0e4}
.cr-notes small{display:block;color:#6e625a;font-size:12.5px;margin-top:2px}
.cr-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.cr-link{background:none;border:0;padding:0;color:#6e625a;font:13px "IBM Plex Sans Thai",sans-serif;text-decoration:underline;cursor:pointer}
.cr-badge{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:#cc4a0a;color:#fff;font:600 12.5px Kanit,sans-serif}
.cr-hand[aria-pressed="true"]{background:#fff0e4;border-color:#f47b20;color:#cc4a0a}
.cr-pop{position:fixed;z-index:9000;right:12px;top:64px;width:min(360px,calc(100vw - 24px));background:#fff;border:1px solid #f0e3d8;border-radius:14px;box-shadow:0 12px 40px rgba(35,28,23,.18);padding:14px;display:grid;gap:10px;font:15px/1.5 "IBM Plex Sans Thai",sans-serif;color:#231c17}
.cr-pop h3{margin:0;font:600 17px Kanit,"IBM Plex Sans Thai",sans-serif;display:flex;align-items:center;gap:8px}
.cr-pop h3 .i{color:#cc4a0a}
.cr-pop p{margin:0;color:#6e625a;font-size:14px}
.cr-pop textarea{width:100%;min-height:70px;resize:vertical;font:15px/1.5 "IBM Plex Sans Thai",sans-serif;padding:8px 10px;border:1px solid #e6d6c8;border-radius:10px;box-sizing:border-box}
.cr-pop textarea:focus-visible{outline:2px solid #f47b20;outline-offset:1px}
.cr-pop .cr-row{justify-content:flex-end}
@media print{.cr-pop{display:none}}`;
  document.head.appendChild(css);

  /* ---------- หน้าแรก: การ์ดห้องเรียน ---------- */
  function homeCard() {
    const side = document.querySelector('#appg aside.side');   // เฉพาะหน้าแรก
    if (!side) return null;
    let el = document.getElementById('crc');
    if (!el) {
      el = document.createElement('section'); el.id = 'crc'; el.className = 'card cr-card'; el.setAttribute('aria-label', 'ห้องเรียน');
      const after = side.querySelector('.card.warm');
      if (after) after.after(el); else side.prepend(el);
    }
    return el;
  }
  /* การ์ดเล็กแถวเดียวเป็นค่าเริ่มต้น ไม่ให้แย่งสายตาจากบทเรียนและเครื่องมือ
     ช่องใส่โค้ดห้องสร้างเมื่อกดเท่านั้น และไม่อยู่ใน <form> เพราะฟอร์มที่มีช่องข้อความช่องเดียว
     ทำให้ตัวจัดการรหัสผ่าน (เช่น iCloud Passwords) เข้าใจผิดว่าเป็นช่องชื่อผู้ใช้แล้วเด้งมาบัง */
  let joinOpen = false;
  function renderHome() {
    const el = homeCard(); if (!el) return;
    const d = C.data;
    if (!d) { el.hidden = true; return; }
    el.hidden = false;
    let h = '';
    if (d.teacher) {
      const asks = (d.teach || []).reduce((a, c) => a + c.asks, 0);
      h = `<div class="cr-cls"><span class="ti">${I('users')}</span><span class="tx"><b>ห้องเรียนของฉัน${asks ? ` <span class="cr-badge" title="นักเรียนยกมือรอ">${asks}</span>` : ''}</b><span>${(d.teach || []).length ? `${d.teach.length} ห้อง · นักเรียน ${d.teach.reduce((a, c) => a + c.n, 0)} คน` : 'สร้างห้อง แล้วให้นักเรียนใส่โค้ดเข้าห้อง'}</span></span>
        <a class="cr-btn" href="class.html">เปิดหน้าครู</a></div>`;
    } else if (!d.mine) {
      h = `<div class="cr-cls"><span class="ti">${I('users')}</span><span class="tx"><b>ห้องเรียน</b><span>ยังไม่ได้เข้าห้อง</span></span>
        ${joinOpen ? '' : '<button type="button" class="cr-btn" id="cro" aria-expanded="false" aria-controls="crj">ใส่โค้ดห้อง</button>'}</div>`;
      if (joinOpen) h += `<div class="cr-join" id="crj" role="group" aria-label="เข้าห้องเรียนด้วยโค้ดจากครู">
          <input id="crcode" type="text" maxlength="7" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go"
            data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other" placeholder="ABC123" aria-label="โค้ดห้องเรียน 6 ตัวจากครู">
          <button type="button" class="cr-btn" id="crgo">เข้าห้อง</button></div>
        <p class="cr-hint">ใส่โค้ด 6 ตัวที่ครูให้ <button type="button" class="cr-link" id="crx">ยกเลิก</button></p>
        <p class="cr-err" id="cre" role="alert" hidden></p>`;
    } else {
      const nw = seen(), n = d.notes[0];
      h = `<div class="cr-cls"><span class="ti">${I('users')}</span><span class="tx"><b>${esc(d.mine.name)}</b><span>ผู้สอน: ${esc(d.mine.teacher)}</span></span>
        <button type="button" class="cr-link" id="crl">ออกจากห้อง</button></div>`;
      if (n) h += `<ul class="cr-notes" aria-label="ข้อความล่าสุดจากครู"><li class="${n.id > nw ? 'new' : ''}">${esc(n.text)}<small>${n.everyone ? 'ถึงทั้งห้อง' : 'ถึงคุณ'} · ${ago(n.created)}</small></li></ul>`;
    }
    el.innerHTML = `<div class="in">${h}</div>`;
    if (window.ICON && window.ICON.hydrate) window.ICON.hydrate(el);
    const o = el.querySelector('#cro');
    if (o) o.onclick = () => { joinOpen = true; renderHome(); const c = el.querySelector('#crcode'); if (c) c.focus(); };
    const x = el.querySelector('#crx');
    if (x) x.onclick = () => { joinOpen = false; renderHome(); const b = el.querySelector('#cro'); if (b) b.focus(); };
    const go = el.querySelector('#crgo'), inp = el.querySelector('#crcode');
    if (go && inp) {
      const join = async () => {
        const er = el.querySelector('#cre'), code = inp.value.trim();
        if (!code) { inp.focus(); return; }
        go.disabled = true;
        try { await call('join', 'POST', { code }); joinOpen = false; await refresh(); } catch (z) { go.disabled = false; er.textContent = z.message; er.hidden = false; inp.select(); }
      };
      go.onclick = join;
      inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); join(); } else if (e.key === 'Escape') x.click(); };
    }
    const lv = el.querySelector('#crl');
    if (lv) lv.onclick = async () => { if (!confirm('ออกจากห้อง ' + d.mine.name + '? ครูจะไม่เห็นความก้าวหน้าของคุณ')) return; try { await call('leave', 'POST', {}); await refresh(); } catch (z) { alert(z.message); } };
    if (d.mine) markSeen();
  }

  /* ---------- หน้าบทเรียน/แซนด์บ็อกซ์: ปุ่มยกมือ ---------- */
  let hand = null, pop = null;
  const toast = (t, k) => { if (window.LAB && window.LAB.toast) window.LAB.toast(t, k); };
  function where() { const w = window.LESSON_ENGINE && window.LESSON_ENGINE.where ? window.LESSON_ENGINE.where() : null; return w; }
  function renderHand() {
    const bar = document.querySelector('header.top'), status = document.getElementById('status');
    if (!bar || !status) return;
    const d = C.data;
    if (!d || !d.mine) { if (hand) hand.hidden = true; return; }
    if (!hand) {
      hand = document.createElement('button');
      hand.className = 'tb pill cr-hand'; hand.type = 'button'; hand.id = 'crhand';
      status.before(hand);
      hand.onclick = () => (pop ? closePop() : openPop());
    }
    hand.hidden = false;
    const up = !!d.ask, n = unread().length;
    hand.setAttribute('aria-pressed', up ? 'true' : 'false');
    hand.title = up ? 'ยกมือแล้ว รอครู กดเพื่อดูหรือยกเลิก' : 'ยกมือถามครู';
    hand.innerHTML = `${I('hand')}${up ? 'รอครู…' : 'ยกมือ'}${n ? ` <span class="cr-badge" aria-label="ข้อความใหม่ ${n} ข้อความ">${n}</span>` : ''}`;
  }
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  function openPop() {
    closePop();
    const d = C.data; if (!d || !d.mine) return;
    pop = document.createElement('div'); pop.className = 'cr-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'ยกมือถามครู');
    const w = where(), news = unread();
    let h = '';
    if (news.length || d.notes.length) h += `<h3>${I('chat')}ข้อความจากครู</h3><ul class="cr-notes">${(news.length ? news : d.notes.slice(0, 1)).slice(0, 3).map((n) => `<li class="${n.id > seen() ? 'new' : ''}">${esc(n.text)}<small>${ago(n.created)}</small></li>`).join('')}</ul>`;
    if (d.ask) {
      h += `<h3>${I('hand')}ยกมือแล้ว</h3><p>ครูเห็นชื่อคุณบนจอแล้ว${d.ask.step ? ` (ขั้น: ${esc(d.ask.step)})` : ''} ระหว่างรอ ลองดูคำใบ้ก่อนได้</p>
        <div class="cr-row"><button class="cr-btn" data-x="cancel">ลดมือ (แก้ได้แล้ว)</button><button class="cr-btn" data-x="close">ปิด</button></div>`;
    } else {
      h += `<h3>${I('hand')}ยกมือถามครู</h3><p>${w ? `ครูจะเห็นว่าคุณอยู่ที่ ${esc(w.no)} ขั้น "${esc(w.step)}"` : 'ครูจะเห็นชื่อคุณบนหน้าครู'}</p>
        <textarea maxlength="200" placeholder="ติดตรงไหน (ไม่บังคับ) เช่น มิเตอร์ขึ้น 0 V" aria-label="ข้อความถึงครู"></textarea>
        <div class="cr-row"><button class="cr-btn" data-x="close">ปิด</button><button class="cr-btn pri" data-x="send">${I('hand')}ยกมือ</button></div>`;
    }
    pop.innerHTML = h; document.body.appendChild(pop);
    if (window.ICON && window.ICON.hydrate) window.ICON.hydrate(pop);
    markSeen(); renderHand();
    const ta = pop.querySelector('textarea'); if (ta) ta.focus();
    pop.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      const x = b.dataset.x;
      if (x === 'close') { closePop(); return; }
      b.disabled = true;
      try {
        if (x === 'send') { const w2 = where(); await call('ask', 'POST', { lesson: w2 ? w2.lesson : null, step: w2 ? w2.step : 'แซนด์บ็อกซ์', msg: ta ? ta.value.trim() : '' }); toast('ยกมือแล้ว ครูเห็นบนจอครู', 'ok'); }
        if (x === 'cancel') { await call('ask', 'POST', { cancel: true }); toast('ลดมือแล้ว'); }
        closePop(); await refresh();
      } catch (er) { b.disabled = false; toast(er.message, 'bad'); }
    });
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closePop(); hand && hand.focus(); } });
  }

  /* ---------- ดึงข้อมูลเป็นระยะ ---------- */
  async function refresh() {
    if (!A.user || A.mode !== 'server') return;
    let d; try { d = await call('class'); } catch (e) { return; }
    const prev = C.data; C.data = d;
    if (prev && prev.ask && !d.ask && d.mine) toast('ครูรับเรื่องแล้ว', 'ok');
    const fresh = unread().filter((n) => !prev || !prev.notes.some((p) => p.id === n.id));
    if (prev && fresh.length && hand) toast('ข้อความใหม่จากครู: ' + fresh[0].text.slice(0, 60));
    renderHome(); renderHand();
    document.dispatchEvent(new CustomEvent('classroom', { detail: d }));
  }
  A.ready.then((ok) => {
    if (!ok || A.mode !== 'server' || !A.user) return;
    refresh();
    setInterval(() => { if (!document.hidden) refresh(); }, 20000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  });
})();
