/* teacher.js : หน้าห้องเรียนของครู (class.html)
   สร้างห้อง แสดงรหัสเข้าห้อง ดูนักเรียนที่ยกมือแบบสด ตอบกลับ ดูความก้าวหน้าและคะแนนก่อน–หลังเรียนรายบท
   อ่านคำถามจากบัตรท้ายบท ส่งข้อความ และส่งออกคะแนนเป็นไฟล์ CSV (เปิดใน Excel ได้) */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const I = (n, c) => window.ICON(n, c);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const app = $('#app');
  const LS = () => PROG.lessons;
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : null);
  const ago = (t) => { if (!t) return '–'; const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'เมื่อกี้' : m < 60 ? `${m} นาทีที่แล้ว` : m < 1440 ? `${Math.round(m / 60)} ชม.ที่แล้ว` : new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' }); };
  async function call(path, method = 'GET', body) {
    const o = { method, credentials: 'same-origin', cache: 'no-store', headers: {} };
    if (body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    const r = await fetch('api/' + path, o);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.error || 'เชื่อมต่อไม่สำเร็จ'); e.status = r.status; throw e; }
    return d;
  }
  let toastT = 0;
  function toast(t) { let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2600); }

  /* ---------- คำนวณผลของนักเรียนหนึ่งคนในหนึ่งบท ---------- */
  function lessonStat(L, raw) {
    const req = L.steps.filter((s) => !s.optional);
    if (!raw || !raw.started) return { started: false, done: 0, total: req.length, p: 0, stars: 0 };
    const st = PROG.clean(L.id, { ...raw, done: raw.done || {}, skipped: raw.skipped || {} });
    const done = req.filter((s) => st.done[s.id]).length;
    const test = L.steps.some((s) => s.mode === 'test');
    return {
      started: true, done, total: req.length, p: pct(done, req.length), stars: PROG.stars(L, st),
      pre: st.pre ? pct(st.pre.s, st.pre.n) : null, preTxt: st.pre ? `${st.pre.s}/${st.pre.n}` : '–',
      post: st.post ? pct(st.post.best, st.post.n) : null, postTxt: st.post ? `${st.post.best}/${st.post.n}` : '–', tries: st.post ? st.post.tries || 0 : 0,
      test, mins: Math.round((st.time || 0) / 60), hints: st.hints || 0, at: st.at || 0, step: (L.steps[st.at || 0] || {}).title || '', exit: st.exit && st.exit.saved ? st.exit : null,
    };
  }
  const starsHtml = (n) => `<span class="st" aria-label="${n} ดาว จาก 3">${[0, 1, 2].map((k) => I('star', k < n ? 'on' : '')).join('')}</span>`;
  const passCls = (v) => (v == null ? 'dim' : v >= 80 ? 'pass' : 'fail');

  /* ---------- สถานะหน้า ---------- */
  const S = { classes: [], cur: null, roster: null, tab: 'asks', lf: 'all', drawer: null, big: false, lastAsks: 0 };
  const hash = () => { const m = /c=(\d+)/.exec(location.hash); return m ? +m[1] : null; };

  async function loadClasses() {
    const d = await call('class');
    if (!d.teacher) { renderNoTeacher(); return false; }
    S.classes = d.teach || [];
    const want = hash();
    S.cur = S.classes.find((c) => c.id === want) || S.classes.find((c) => c.id === (S.cur && S.cur.id)) || S.classes[0] || null;
    return true;
  }
  async function loadRoster(quiet) {
    if (!S.cur) { S.roster = null; return; }
    try { S.roster = await call('roster?c=' + S.cur.id); }
    catch (e) { if (!quiet) toast(e.message); if (e.status === 404) { await loadClasses(); } return; }
    const open = S.roster.asks.filter((a) => !a.done).length;
    if (open > S.lastAsks && S.lastAsks >= 0 && quiet) toast(`มีนักเรียนยกมือ ${open} คน`);
    S.lastAsks = open;
    document.title = (open ? `(${open}) ยกมือ · ` : '') + 'ห้องเรียนของฉัน · ESPlore';
    const c = S.classes.find((x) => x.id === S.cur.id); if (c) { c.asks = open; c.n = S.roster.students.length; }
  }

  function renderNoTeacher() {
    const u = window.AUTH.user || {};
    app.innerHTML = `<div class="no"><h2>บัญชีนี้ยังไม่ใช่บัญชีครู</h2>
      <p>หน้านี้ใช้สร้างห้องเรียนและดูความก้าวหน้าของนักเรียน ต้องให้ผู้ดูแลระบบเปิดสิทธิ์ครูให้ก่อน</p>
      <p>แจ้งผู้ดูแลระบบให้รันคำสั่ง <code>esp32lab-admin teacher ${esc(u.username || 'ชื่อผู้ใช้')}</code> แล้วรีเฟรชหน้านี้</p>
      <p>ถ้าคุณเป็นนักเรียน กลับไปที่หน้าแรกแล้วใส่รหัสห้องที่ครูให้ในการ์ด "เข้าห้องเรียน"</p>
      <p style="margin-top:16px"><a class="btn" href="index.html">${I('home')}กลับหน้าแรก</a></p></div>`;
  }

  /* ---------- วาดทั้งหน้า ---------- */
  function render() {
    const keepFocus = document.activeElement && document.activeElement.id;
    const typing = $('textarea:focus, input:focus');
    if (typing && S.renderLock) return;   // กำลังพิมพ์อยู่: ไม่วาดทับ
    app.innerHTML = `<div class="lay"><aside class="side">${sideHtml()}</aside><section>${S.cur ? mainHtml() : emptyHtml()}</section></div>`
      + (S.drawer ? drawerHtml() : '') + (S.big && S.cur ? bigHtml() : '');
    wire();
    if (keepFocus && document.getElementById(keepFocus)) document.getElementById(keepFocus).focus();
  }
  const sideHtml = () => `<h2>ห้องเรียน</h2>
    <ul class="cls">${S.classes.map((c) => `<li><button class="cl" data-c="${c.id}" aria-current="${S.cur && S.cur.id === c.id}"><span class="tx"><b>${esc(c.name)}</b><small>${c.n} คน · รหัส ${esc(c.code)}</small></span>${c.asks ? `<span class="badge" title="ยกมือรอ">${c.asks}</span>` : ''}</button></li>`).join('')}</ul>
    <form class="newc" id="newc"><label for="ncn">สร้างห้องใหม่ <small>เช่น ชอ.1/1 งานไฟฟ้าฯ</small></label><input type="text" id="ncn" maxlength="60" required><button class="btn pri">${I('users')}สร้างห้อง</button></form>`;
  const emptyHtml = () => `<div class="empty"><h2>ยังไม่มีห้องเรียน</h2><p>สร้างห้องทางซ้าย ระบบจะให้รหัส 6 ตัว<br>ฉายรหัสขึ้นจอ ให้นักเรียนใส่ในการ์ด "เข้าห้องเรียน" ที่หน้าแรก</p></div>`;

  function classStats() {
    const R = S.roster, studs = R ? R.students : [], today = new Date(); today.setHours(0, 0, 0, 0);
    const active = studs.filter((s) => s.updated >= today.getTime()).length;
    let posts = [];
    for (const s of studs) for (const L of LS()) { const x = lessonStat(L, s.L[L.id]); if (x.post != null && x.test) posts.push(x.post); }
    return { n: studs.length, active, asks: R ? R.asks.filter((a) => !a.done).length : 0, post: posts.length ? Math.round(posts.reduce((a, b) => a + b, 0) / posts.length) : null };
  }
  function mainHtml() {
    const c = S.cur, k = classStats();
    const tabs = [['asks', 'hand', 'ยกมือ', k.asks], ['prog', 'star', 'ความก้าวหน้า'], ['qs', 'question', 'คำถามท้ายบท'], ['msg', 'chat', 'ข้อความถึงห้อง']];
    return `<div class="head"><div class="tx"><h2>${esc(c.name)}</h2><p>สร้างเมื่อ ${new Date(c.created).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <div class="code"><span>รหัสเข้าห้อง</span><b>${esc(c.code)}</b><button class="btn sm" id="show" title="แสดงรหัสเต็มจอ สำหรับฉายขึ้นทีวี">${I('expand')}ฉายขึ้นจอ</button></div></div>
      <div class="kpi"><div><b>${k.n}</b><span>นักเรียนในห้อง</span></div><div><b>${k.active}</b><span>เข้าเรียนวันนี้</span></div>
        <div class="${k.asks ? 'hot' : ''}"><b>${k.asks}</b><span>กำลังยกมือ</span></div><div><b>${k.post == null ? '–' : k.post + '%'}</b><span>เฉลี่ยสอบท้ายบท</span></div></div>
      <div class="tabs" role="tablist">${tabs.map(([id, ic, t, b]) => `<button class="tab" role="tab" id="t-${id}" aria-selected="${S.tab === id}" aria-controls="p-${id}" data-tab="${id}">${I(ic)}${t}${b ? ` <span class="badge">${b}</span>` : ''}</button>`).join('')}</div>
      <div class="pane" role="tabpanel" id="p-${S.tab}" aria-labelledby="t-${S.tab}">${S.roster ? ({ asks: asksHtml, prog: progHtml, qs: qsHtml, msg: msgHtml }[S.tab])() : '<p class="dim">กำลังโหลด…</p>'}</div>
      <div class="bar" style="margin-top:32px"><span class="sub">อัปเดตเองทุก 10 วินาที</span>
        <button class="btn sm" id="recode">${I('reset')}เปลี่ยนรหัสห้อง</button><button class="btn sm" id="ren">${I('pencil')}เปลี่ยนชื่อห้อง</button><button class="btn sm danger" id="del">${I('trash')}ลบห้อง</button></div>`;
  }

  /* ----- แท็บยกมือ ----- */
  function asksHtml() {
    const all = S.roster.asks, open = all.filter((a) => !a.done), done = all.filter((a) => a.done).reverse().slice(0, 6);
    if (!all.length) return `<div class="empty"><h2>ยังไม่มีใครยกมือ</h2><p>นักเรียนกดปุ่ม "ยกมือ" บนแถบด้านบนในบทเรียนหรือแซนด์บ็อกซ์ ชื่อจะขึ้นที่นี่ทันที พร้อมบอกว่าติดขั้นไหน</p></div>`;
    const one = (a) => {
      const L = LS().find((q) => q.id === a.lesson);
      return `<li class="ask${a.done ? ' done' : ''}"><div class="who">${I('hand')}<b>${esc(a.name)}</b><small>${a.no ? 'เลขที่ ' + esc(a.no) + ' · ' : ''}${ago(a.created)}${a.done ? ' · ตอบแล้ว' : ''}</small></div>
        <div class="where">${L ? esc(L.no) + ' · ' : ''}${esc(a.step || 'แซนด์บ็อกซ์')}</div>${a.msg ? `<div class="msg">${esc(a.msg)}</div>` : ''}
        ${a.done ? '' : `<form class="rep" data-a="${a.id}"><input type="text" id="r${a.id}" maxlength="500" placeholder="พิมพ์คำแนะนำส่งถึงนักเรียน (ไม่บังคับ)" aria-label="ข้อความตอบ ${esc(a.name)}"><button class="btn pri sm">${I('send')}ตอบ</button><button type="button" class="btn sm" data-walk="${a.id}">${I('check')}ไปช่วยที่โต๊ะแล้ว</button></form>`}</li>`;
    };
    return `<ul class="asks">${open.map(one).join('')}${done.map(one).join('')}</ul>`;
  }

  /* ----- แท็บความก้าวหน้า ----- */
  function progHtml() {
    const studs = S.roster.students, Ls = LS();
    if (!studs.length) return `<div class="empty"><h2>ยังไม่มีนักเรียนในห้อง</h2><p>กด "ฉายขึ้นจอ" ด้านบนเพื่อแสดงรหัส ${esc(S.cur.code)} ให้ทั้งห้องเห็น</p></div>`;
    const chips = `<div class="chips" role="group" aria-label="เลือกบท"><button class="chip" data-lf="all" aria-pressed="${S.lf === 'all'}">ทุกบท</button>${Ls.map((L) => `<button class="chip" data-lf="${L.id}" aria-pressed="${S.lf === String(L.id)}">${esc(L.no)}</button>`).join('')}</div>`;
    const bar = `<div class="bar">${chips}<span class="sp"></span><button class="btn sm" id="csv">${I('download')}ส่งออก CSV</button><button class="btn sm" onclick="print()">${I('book')}พิมพ์</button></div>`;
    if (S.lf === 'all') {
      const rows = studs.map((s) => `<tr tabindex="0" data-s="${s.id}"><td class="n">${esc(s.no || '')}</td><td>${esc(s.name)}</td>${Ls.map((L) => { const x = lessonStat(L, s.L[L.id]); return `<td>${x.started ? `<span class="cell"><span class="pbar${x.p === 100 ? ' full' : ''}"><i style="width:${x.p}%"></i></span>${starsHtml(x.stars)}</span>` : '<span class="dim">–</span>'}</td>`; }).join('')}<td class="dim">${ago(s.updated)}</td></tr>`).join('');
      return bar + `<div class="tw"><table><thead><tr><th class="n">เลขที่</th><th>ชื่อ</th>${Ls.map((L) => `<th>${esc(L.no)}</th>`).join('')}<th>ล่าสุด</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="gain">แถบ = ขั้นที่ทำครบในบท · ดาว 3 ดวง = ทำภารกิจครบ, ผ่านแบบทดสอบ 80%, ทำโจทย์ท้าทาย · กดชื่อเพื่อดูรายละเอียด</p>`;
    }
    const L = Ls.find((q) => String(q.id) === S.lf), xs = studs.map((s) => ({ s, x: lessonStat(L, s.L[L.id]) }));
    const both = xs.filter(({ x }) => x.pre != null && x.post != null), avg = (a) => (a.length ? Math.round(a.reduce((p, q) => p + q, 0) / a.length) : null);
    const pre = avg(xs.filter(({ x }) => x.pre != null).map(({ x }) => x.pre)), post = avg(xs.filter(({ x }) => x.post != null).map(({ x }) => x.post));
    const gs = both.filter(({ x }) => x.pre < 100).map(({ x }) => (x.post - x.pre) / (100 - x.pre)), g = gs.length ? gs.reduce((a, b) => a + b, 0) / gs.length : null;
    const passN = xs.filter(({ x }) => x.post != null && x.post >= 80).length, doneN = xs.filter(({ x }) => x.p === 100).length;
    const rows = xs.map(({ s, x }) => `<tr tabindex="0" data-s="${s.id}"><td class="n">${esc(s.no || '')}</td><td>${esc(s.name)}</td>
      <td>${x.started ? `<span class="cell"><span class="pbar${x.p === 100 ? ' full' : ''}"><i style="width:${x.p}%"></i></span>${x.done}/${x.total}</span>` : '<span class="dim">ยังไม่เริ่ม</span>'}</td>
      <td>${x.started && x.p < 100 ? esc(x.step) : x.p === 100 ? '<span class="pass">จบบท</span>' : ''}</td>
      <td class="n">${x.preTxt}</td><td class="n ${passCls(x.post)}">${x.postTxt}${x.tries > 1 ? ` <small class="dim">(${x.tries} ครั้ง)</small>` : ''}</td><td>${x.started ? starsHtml(x.stars) : ''}</td><td class="n">${x.started ? x.mins : ''}</td><td class="n">${x.started ? x.hints : ''}</td></tr>`).join('');
    return bar + `<div class="tw"><table><thead><tr><th class="n">เลขที่</th><th>ชื่อ</th><th>ความคืบหน้า</th><th>อยู่ที่ขั้น</th><th class="n">ก่อนเรียน</th><th class="n">${L.steps.some((q) => q.mode === 'test') ? 'ท้ายบท' : 'แบบฝึก'}</th><th>ดาว</th><th class="n">นาที</th><th class="n">คำใบ้</th></tr></thead>
      <tbody>${rows}</tbody><tfoot><tr><td></td><td>เฉลี่ยทั้งห้อง</td><td>จบบท ${doneN}/${xs.length} คน</td><td></td><td class="n">${pre == null ? '–' : pre + '%'}</td><td class="n">${post == null ? '–' : post + '%'}</td><td colspan="3">ผ่าน 80%: ${passN} คน</td></tr></tfoot></table></div>
      <p class="gain">${g == null ? 'ค่าพัฒนาการจะคำนวณเมื่อมีนักเรียนทำทั้งแบบทดสอบก่อนเรียนและท้ายบท' : `ค่าพัฒนาการเฉลี่ย (normalized gain) = <b>${g.toFixed(2)}</b> จาก ${gs.length} คน · ${g >= 0.7 ? 'สูง' : g >= 0.3 ? 'ปานกลาง' : 'ต่ำ'} (เกณฑ์ของ Hake: ต่ำกว่า 0.3 ต่ำ, 0.3–0.7 ปานกลาง, 0.7 ขึ้นไป สูง) · คิดจาก (หลัง − ก่อน) ÷ (100 − ก่อน) รายคนแล้วเฉลี่ย`}</p>`;
  }

  /* ----- แท็บคำถามท้ายบท (บัตร 3-2-1) ----- */
  function qsHtml() {
    const items = [];
    for (const s of S.roster.students) for (const L of LS()) { const st = s.L[L.id]; if (st && st.exit && st.exit.saved && (st.exit.c || [])[0]) items.push({ s, L, e: st.exit }); }
    if (!items.length) return `<div class="empty"><h2>ยังไม่มีคำถาม</h2><p>ขั้นสุดท้ายของทุกบท นักเรียนเขียน 3 สิ่งที่ได้เรียนรู้ 2 สิ่งที่จะนำไปใช้ และ 1 คำถามที่ยังสงสัย คำถามจะมารวมที่นี่ ใช้เปิดคาบถัดไปได้</p></div>`;
    items.sort((a, b) => (b.e.date || '').localeCompare(a.e.date || ''));
    return `<ul class="qs">${items.map(({ s, L, e }, i) => `<li><div class="q">${I('question')} ${esc(e.c[0])}</div>
      <div class="meta">${esc(s.name)}${s.no ? ' · เลขที่ ' + esc(s.no) : ''} · ${esc(L.no)} · ${esc(e.date || '')}</div>
      ${(e.a || []).filter((x) => x.trim()).length ? `<div class="lr">ได้เรียนรู้: ${e.a.filter((x) => x.trim()).map(esc).join(' · ')}</div>` : ''}
      <form class="rep" data-to="${s.id}" style="display:flex;gap:8px"><input type="text" id="q${i}" maxlength="500" placeholder="ตอบคำถามนี้ถึง ${esc(s.name)}" aria-label="ตอบคำถามของ ${esc(s.name)}"><button class="btn sm">${I('send')}ส่ง</button></form></li>`).join('')}</ul>`;
  }

  /* ----- แท็บข้อความ ----- */
  function msgHtml() {
    const names = Object.fromEntries(S.roster.students.map((s) => [s.id, s.name]));
    return `<form class="send" id="sendall"><label for="mall"><b>ส่งข้อความถึงทั้งห้อง</b> <span class="dim">ขึ้นบนหน้าแรกและแจ้งเตือนในบทเรียนของนักเรียน</span></label>
      <textarea id="mall" maxlength="500" placeholder="เช่น อีก 10 นาทีทำแบบทดสอบท้ายบท"></textarea><div><button class="btn pri">${I('send')}ส่งถึงทั้งห้อง</button></div></form>
      <ul class="hist">${S.roster.notes.map((n) => `<li>${esc(n.text)}<small>${n.user_id ? 'ถึง ' + esc(names[n.user_id] || n.name || 'นักเรียน') : 'ถึงทั้งห้อง'} · ${ago(n.created)}</small></li>`).join('') || '<li class="dim">ยังไม่มีข้อความ</li>'}</ul>`;
  }

  /* ----- แผงรายละเอียดนักเรียน ----- */
  function drawerHtml() {
    const s = S.roster && S.roster.students.find((q) => q.id === S.drawer);
    if (!s) { S.drawer = null; return ''; }
    const cards = LS().map((L) => { const x = lessonStat(L, s.L[L.id]); return `<div class="lc"><h4><span>${esc(L.no)} ${esc(L.title.split(':')[0])}</span>${x.started ? starsHtml(x.stars) : '<small class="dim">ยังไม่เริ่ม</small>'}</h4>${x.started ? `<dl>
      <dt>ความคืบหน้า</dt><dd>${x.done}/${x.total} ขั้น${x.p < 100 ? ` · อยู่ที่ "${esc(x.step)}"` : ' · จบบท'}</dd>
      <dt>ก่อนเรียน</dt><dd>${x.preTxt}</dd><dt>${x.test ? 'ท้ายบท' : 'แบบฝึก'}</dt><dd class="${passCls(x.post)}">${x.postTxt}${x.tries ? ` (${x.tries} ครั้ง)` : ''}</dd>
      <dt>เวลา · คำใบ้</dt><dd>${x.mins} นาที · ${x.hints} ครั้ง</dd>${x.exit ? `<dt>ยังสงสัย</dt><dd>${esc(x.exit.c[0])}</dd>` : ''}</dl>` : ''}</div>`; }).join('');
    return `<div class="scrim" data-close></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="รายละเอียดของ ${esc(s.name)}">
      <div class="dh"><h3>${esc(s.name)}<small>${s.room ? esc(s.room) + ' · ' : ''}${s.no ? 'เลขที่ ' + esc(s.no) + ' · ' : ''}@${esc(s.username)} · ใช้งานล่าสุด ${ago(s.updated)}</small></h3><button class="btn ghost" data-close aria-label="ปิด">${I('x')}</button></div>
      <div class="db"><form class="send" id="sendone"><label for="mone"><b>ส่งข้อความถึง ${esc(s.name)}</b></label><textarea id="mone" maxlength="500"></textarea><div><button class="btn pri sm">${I('send')}ส่ง</button></div></form>
      <div class="bar">${s.sb ? `<a class="btn sm" href="sandbox.html#view=${S.cur.id}:${s.id}" target="_blank" rel="noopener">${I('board')}ดูวงจรล่าสุดในแซนด์บ็อกซ์</a>` : ''}<button class="btn sm danger" id="kick">${I('x')}นำออกจากห้อง</button></div>
      ${cards}</div></aside>`;
  }
  const bigHtml = () => `<div class="big" role="dialog" aria-modal="true" aria-label="รหัสเข้าห้อง"><div><h2>${esc(S.cur.name)}</h2><div class="c">${esc(S.cur.code)}</div>
    <p>เปิด ESPlore ${esc(location.host)} › เข้าสู่ระบบ › การ์ด "เข้าห้องเรียน" › ใส่รหัสนี้</p><button class="btn" id="hide">${I('x')}ปิด</button></div></div>`;

  /* ---------- ปุ่มต่าง ๆ ---------- */
  function wire() {
    window.ICON.hydrate(app);
    $$('[data-c]').forEach((b) => b.onclick = async () => { S.cur = S.classes.find((c) => c.id === +b.dataset.c); location.hash = 'c=' + S.cur.id; S.roster = null; S.lastAsks = -1; render(); await loadRoster(); render(); });
    const nf = $('#newc'); if (nf) nf.onsubmit = async (e) => { e.preventDefault(); const name = $('#ncn').value.trim(); if (!name) return; try { const d = await call('classes', 'POST', { name }); await loadClasses(); S.cur = S.classes.find((c) => c.id === d.cls.id); location.hash = 'c=' + S.cur.id; await loadRoster(); S.tab = 'prog'; render(); toast('สร้างห้องแล้ว รหัส ' + d.cls.code); } catch (x) { toast(x.message); } };
    $$('[data-tab]').forEach((b) => b.onclick = () => { S.tab = b.dataset.tab; render(); const t = $('#t-' + S.tab); if (t) t.focus(); });
    $$('[data-lf]').forEach((b) => b.onclick = () => { S.lf = b.dataset.lf; render(); });
    $$('tbody tr[data-s]').forEach((tr) => { const open = () => { S.drawer = +tr.dataset.s; render(); const t = $('#mone'); if (t) t.focus(); }; tr.onclick = open; tr.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }; });
    $$('[data-close]').forEach((b) => b.onclick = () => { S.drawer = null; render(); });
    $$('form.rep[data-a]').forEach((f) => f.onsubmit = async (e) => { e.preventDefault(); const text = $('input', f).value.trim(); await answer(+f.dataset.a, text); });
    $$('[data-walk]').forEach((b) => b.onclick = () => answer(+b.dataset.walk, ''));
    $$('form.rep[data-to]').forEach((f) => f.onsubmit = async (e) => { e.preventDefault(); const text = $('input', f).value.trim(); if (!text) return; try { await call('note', 'POST', { c: S.cur.id, to: +f.dataset.to, text }); $('input', f).value = ''; toast('ส่งถึงนักเรียนแล้ว'); await refresh(); } catch (x) { toast(x.message); } });
    const sa = $('#sendall'); if (sa) sa.onsubmit = async (e) => { e.preventDefault(); const text = $('#mall').value.trim(); if (!text) return; try { await call('note', 'POST', { c: S.cur.id, text }); $('#mall').value = ''; toast('ส่งถึงทั้งห้องแล้ว'); await refresh(); } catch (x) { toast(x.message); } };
    const so = $('#sendone'); if (so) so.onsubmit = async (e) => { e.preventDefault(); const text = $('#mone').value.trim(); if (!text) return; try { await call('note', 'POST', { c: S.cur.id, to: S.drawer, text }); $('#mone').value = ''; toast('ส่งแล้ว'); await refresh(); } catch (x) { toast(x.message); } };
    const kk = $('#kick'); if (kk) kk.onclick = async () => { const s = S.roster.students.find((q) => q.id === S.drawer); if (!confirm(`นำ ${s.name} ออกจากห้อง? ความก้าวหน้าของนักเรียนยังอยู่ครบ เข้าห้องใหม่ได้ด้วยรหัสเดิม`)) return; await call('classset', 'POST', { id: S.cur.id, kick: s.id }); S.drawer = null; await refresh(); };
    const sh = $('#show'); if (sh) sh.onclick = () => { S.big = true; render(); const h = $('#hide'); if (h) h.focus(); };
    const hd = $('#hide'); if (hd) hd.onclick = () => { S.big = false; render(); };
    const rc = $('#recode'); if (rc) rc.onclick = async () => { if (!confirm('เปลี่ยนรหัสห้อง? นักเรียนที่อยู่ในห้องแล้วยังอยู่ต่อ แต่รหัสเดิมจะใช้เข้าห้องไม่ได้อีก')) return; await call('classset', 'POST', { id: S.cur.id, recode: true }); await loadClasses(); render(); };
    const rn = $('#ren'); if (rn) rn.onclick = async () => { const name = prompt('ชื่อห้องใหม่', S.cur.name); if (!name || !name.trim()) return; await call('classset', 'POST', { id: S.cur.id, name: name.trim() }); await loadClasses(); render(); };
    const dl = $('#del'); if (dl) dl.onclick = async () => { if (!confirm(`ลบห้อง ${S.cur.name}? นักเรียนจะออกจากห้องทั้งหมด ข้อความและการยกมือของห้องนี้จะถูกลบ (ความก้าวหน้าของนักเรียนแต่ละคนยังอยู่)`)) return; await call('classset', 'POST', { id: S.cur.id, remove: true }); location.hash = ''; S.cur = null; await loadClasses(); await loadRoster(); render(); };
    const cv = $('#csv'); if (cv) cv.onclick = csv;
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (S.drawer || S.big)) { S.drawer = null; S.big = false; render(); } });
  async function answer(id, text) { try { await call('answer', 'POST', { id, text }); toast(text ? 'ส่งคำตอบแล้ว' : 'บันทึกว่าช่วยแล้ว'); await refresh(); } catch (x) { toast(x.message); } }

  /* ส่งออก CSV (มี BOM ให้ Excel อ่านภาษาไทยถูก) */
  function csv() {
    const Ls = LS(), q = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const head = ['เลขที่', 'ชื่อ–นามสกุล', 'ชั้น/ห้อง', 'ชื่อผู้ใช้'];
    for (const L of Ls) head.push(`${L.no} ความคืบหน้า (%)`, `${L.no} ดาว`, `${L.no} ก่อนเรียน`, `${L.no} ${L.steps.some((x) => x.mode === 'test') ? 'ท้ายบท' : 'แบบฝึก'}`, `${L.no} นาที`);
    const rows = [head.map(q).join(',')];
    for (const s of S.roster.students) {
      const r = [s.no, s.name, s.room, s.username];
      for (const L of Ls) { const x = lessonStat(L, s.L[L.id]); r.push(x.started ? x.p : '', x.started ? x.stars : '', x.preTxt === '–' ? '' : x.preTxt, x.postTxt === '–' ? '' : x.postTxt, x.started ? x.mins : ''); }
      rows.push(r.map(q).join(','));
    }
    const blob = new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `ESPlore-${S.cur.name.replace(/[\\/:*?"<>|]/g, '-')}-${PROG.today()}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function refresh() { await loadRoster(true); S.renderLock = true; render(); S.renderLock = false; }
  (async () => {
    const ok = await window.AUTH.ready;
    if (!ok) return;
    if (window.AUTH.mode !== 'server') { app.innerHTML = '<div class="no"><h2>หน้านี้ต้องใช้เซิร์ฟเวอร์บัญชี</h2><p>เปิดจากเว็บ ESPlore ที่มีระบบเข้าสู่ระบบ เช่น เว็บที่ครูหรือสถานศึกษาติดตั้งไว้</p></div>'; return; }
    try { if (!(await loadClasses())) return; } catch (e) { app.innerHTML = `<div class="no"><h2>โหลดไม่สำเร็จ</h2><p>${esc(e.message)}</p></div>`; return; }
    S.lastAsks = -1;
    await loadRoster(); S.lastAsks = S.roster ? S.roster.asks.filter((a) => !a.done).length : 0;
    if (S.cur && !S.lastAsks) S.tab = 'prog';
    render();
    setInterval(async () => { if (document.hidden || !S.cur) return; const typing = $('textarea:focus, input:focus'); await loadRoster(true); if (typing && (typing.value || '').trim()) return; render(); }, 10000);
  })();
})();
