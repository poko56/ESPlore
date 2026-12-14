/* lessons.js : ตัวเล่นบทเรียนบนโต๊ะแล็บ 3 มิติ
   เรื่องเล่า · คลิป 3 มิติ (ซับไทย + เสียงบรรยาย) · สำรวจส่วนประกอบ · ภารกิจตรวจอัตโนมัติ · POE · Peer Instruction
   · การ์ดคิด-คู่-แชร์ · แบบทดสอบ (ก่อนเรียน ฝึก ท้ายบท) · Exit ticket และบัตรสรุปผล */
(function () {
  'use strict';
  const hm = /(?:^#|[#&])lesson=(\d+)/.exec(location.hash); if (!hm) return;
  const LID = +hm[1], ALL = /[#&]all\b/.test(location.hash);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = (n, c) => window.ICON(n, c);
  const LS = PROG.lessons.find((q) => q.id === LID);
  let st = null;   // ผูกตอนเริ่ม หลังรู้ว่าเป็นบัญชีไหน
  const save = () => PROG.save();
  let L = null;

  const start = () => {
    L = window.LAB; if (!LS) { L.hint('ไม่พบบทเรียนนี้ กลับไปหน้าแรกแล้วเลือกใหม่'); return; }
    st = PROG.lesson(LID); st.ans = st.ans || {}; st.skipped = st.skipped || {};
    init();
  };
  const boot = () => { if (window.LAB && window.LAB.ready) setTimeout(start); else document.addEventListener('lab-ready', () => setTimeout(start), { once: true }); };
  (window.AUTH ? window.AUTH.ready : Promise.resolve(true)).then((ok) => { if (ok) boot(); });

  /* ---------------- ตัวละคร ---------------- */
  const CAST = Object.assign({
    ton: { n: 'พี่ต้น', r: 'ช่างเจ้าของร้าน', a: 'ต', c: '#cc4a0a' },
    me: { n: 'คุณ', r: 'เด็กฝึกงาน', a: 'ค', c: '#1d7a3e' },
  }, (LS && LS.cast) || {});
  const avatar = (p) => `<span class="av" style="--c:${p.c}" aria-hidden="true">${esc(p.a)}</span>`;

  /* ---------------- เสียงบรรยายภาษาไทย ---------------- */
  const TTS = { ok: 'speechSynthesis' in window, voice: null, on: localStorage.getItem('esp32lab.voice') !== '0', cc: localStorage.getItem('esp32lab.cc') !== '0', rate: 1 };
  /* เสียงบรรยายที่สร้างไว้ล่วงหน้าด้วย ElevenLabs (audio/voice.json) ถ้าไม่มีจะใช้เสียงอ่านภาษาไทยของเครื่อง หรือซับอย่างเดียว */
  const VO = window.VOICE || { fix: (t) => t, key: () => '', files: null };
  let au = null;
  fetch('audio/voice.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.files) { VO.files = j.files; if (L) renderBar(); } }).catch(() => {});
  const recorded = (who, t) => (VO.files && VO.files[VO.key(who, t)]) || null;
  const hasVoice = () => !!(VO.files && Object.keys(VO.files).length) || !!(TTS.ok && TTS.voice);
  const pickVoice = () => { if (!TTS.ok) return; const vs = speechSynthesis.getVoices(); TTS.voice = vs.find((v) => /^th([-_]|$)/i.test(v.lang)) || null; if (L) renderBar(); };
  if (TTS.ok) { pickVoice(); speechSynthesis.addEventListener('voiceschanged', pickVoice); }
  const canSpeak = () => TTS.on && hasVoice();
  /* พูด: ใช้ไฟล์เสียง ElevenLabs ถ้ามี ไม่งั้นใช้เสียงของเครื่อง · fail ถูกเรียกเมื่อเล่นไม่ได้ (คลิปจะเดินตามเวลาซับแทน) */
  function speak(text, done, who = 'ton', fail) {
    if (!TTS.on) return false;
    hush();
    const f = recorded(who, text);
    if (f) {
      const a = (au = new Audio(f)); a.playbackRate = TTS.rate; a.preservesPitch = true;
      a.onended = () => { if (au === a) done && done(); };
      a.onerror = () => { if (au === a) { au = null; fail && fail(); } };
      const p = a.play(); if (p && p.catch) p.catch(() => { if (au === a) { au = null; fail && fail(); } });
      return true;
    }
    if (!(TTS.ok && TTS.voice)) return false;
    try {
      const u = new SpeechSynthesisUtterance(VO.fix(text)); u.voice = TTS.voice; u.lang = TTS.voice.lang; u.rate = TTS.rate;
      u.onend = () => done && done(); u.onerror = () => done && done();
      speechSynthesis.speak(u); return true;
    } catch (e) { return false; }
  }
  const hush = () => { if (au) { const a = au; au = null; a.onended = a.onerror = null; a.pause(); } if (TTS.ok) try { speechSynthesis.cancel(); } catch (e) { /* ข้าม */ } };

  /* ---------------- ชั้นซ้อนบนเวที: ป้ายชี้ หมุด ซับไทย แถบควบคุมคลิป ---------------- */
  let stage, layer, capEl, barEl, pipEl, shield, bigPlay;
  const marks = [];
  const V = (a) => {
    if (!a) return null;
    if (typeof a === 'function') return V(a(L));
    if (a.isVector3) return a;
    if (Array.isArray(a)) return new L.T.Vector3(a[0], a[1], a[2]);
    if (typeof a === 'string') { const t = L.term(a); return t ? t.pos.clone().add(new L.T.Vector3(0, t.kind === 'hole' ? 0.15 : 0.3, 0)) : null; }
    if (a.label) return L.labelPos(a.label[0], a.label[1]);
    return null;
  };
  function addMark(at, text, o = {}) {
    const el = document.createElement(o.onClick ? 'button' : 'div');
    el.className = 'lx-mk' + (o.pin ? ' pin' : '') + (o.cls ? ' ' + o.cls : '');
    el.innerHTML = o.pin ? `<span class="pn">${esc(text)}</span>${o.label ? `<span class="pl">${esc(o.label)}</span>` : ''}` : `<span class="dot"></span><span class="lb">${text}</span>`;
    if (o.onClick) { el.type = 'button'; el.addEventListener('click', (e) => { e.stopPropagation(); o.onClick(); }); el.setAttribute('aria-label', o.aria || text); }
    layer.appendChild(el);
    const m = { el, at, kind: o.kind || 'x', side: o.side || '' }; marks.push(m); placeMark(m); return m;
  }
  function placeMark(m) {
    const p = V(m.at); if (!p) { m.el.hidden = true; return; }
    const q = L.project(p); m.el.hidden = !q.ok;
    m.el.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
  }
  const clearMarks = (kind) => { for (let i = marks.length - 1; i >= 0; i--) if (!kind || marks[i].kind === kind) { marks[i].el.remove(); marks.splice(i, 1); } };
  const cap = (t) => { capEl.hidden = !t || !TTS.cc; capEl.innerHTML = t || ''; };
  const pip = (html) => { pipEl.hidden = !html; pipEl.innerHTML = html || ''; };
  const lock = (on) => { shield.hidden = !on; stage.classList.toggle('lx-lock', on); };

  /* ---------------- จุดแสงแสดงการไหลของกระแส ---------------- */
  /* รองรับหลายเส้นทางพร้อมกัน (วงจรขนาน): ส่งอาร์เรย์ของเส้นทาง แต่ละเส้นมีจุดแสงของตัวเอง */
  const FL = { g: null, tr: [], t: 0, speed: 3 };
  function flowStop() { if (!FL.g) return; FL.tr.forEach((r) => r.dots.forEach((d) => d.material.dispose())); if (FL.geo) FL.geo.dispose(); L.scene.remove(FL.g); FL.g = null; FL.tr = []; }
  function flow(pts, o = {}) {
    flowStop();
    const list = (Array.isArray(pts) && Array.isArray(pts[0]) ? pts : [pts]).filter((q) => q && q.length > 1); if (!list.length) return;
    const T = L.T, col = o.color || '#ffd23f';
    FL.speed = o.speed || 3; FL.t = 0; FL.g = new T.Group(); FL.g.renderOrder = 6; FL.geo = new T.SphereGeometry(0.075, 12, 8);
    list.forEach((p) => {
      const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + p[i].distanceTo(p[i - 1]));
      const total = cum[cum.length - 1], n = o.n || Math.max(10, Math.round(total / 0.75)), dots = [];
      for (let k = 0; k < n; k++) {
        const d = new T.Mesh(FL.geo, new T.MeshBasicMaterial({ color: col, toneMapped: false })); d.raycast = () => {};
        const h = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: col, transparent: true, opacity: 0.75, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); h.scale.setScalar(0.6); h.raycast = () => {}; d.add(h);
        FL.g.add(d); dots.push(d);
      }
      FL.tr.push({ pts: p, cum, total, dots });
    });
    L.scene.add(FL.g); flowTick(0);
  }
  function flowTick(dt) {
    if (!FL.g) return; FL.t += dt;
    FL.tr.forEach((r) => {
      const n = r.dots.length;
      r.dots.forEach((d, k) => {
        const s = (FL.t * FL.speed + (k * r.total) / n) % r.total;
        let lo = 0, hi = r.cum.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (r.cum[mid] <= s) lo = mid; else hi = mid; }
        const seg = r.cum[hi] - r.cum[lo] || 1; d.position.lerpVectors(r.pts[lo], r.pts[hi], (s - r.cum[lo]) / seg);
      });
    });
  }

  /* ---------------- เอกซเรย์เบรดบอร์ด: เห็นแถบโลหะที่ต่อรูถึงกันข้างใน ---------------- */
  const XR = { on: false, g: null };
  function xray(on) {
    if (on === XR.on) return; XR.on = on; const T = L.T, BB = L.BB;
    L.bb.g.traverse((m) => {
      if (!m.isMesh || !m.material) return;
      if (on) { m.userData.xm0 = m.material; const c = (Array.isArray(m.material) ? m.material[0] : m.material).clone(); c.transparent = true; c.opacity = 0.14; c.depthWrite = false; m.material = c; }
      else if (m.userData.xm0) { m.material.dispose(); m.material = m.userData.xm0; delete m.userData.xm0; }
    });
    if (on) {
      XR.g = new T.Group(); const metal = new T.MeshStandardMaterial({ color: '#d7dbe0', metalness: 0.9, roughness: 0.32 }), y = BB.H - 0.32;
      const rP = new T.MeshStandardMaterial({ color: '#e0473c', metalness: 0.6, roughness: 0.4, emissive: '#7a140e', emissiveIntensity: 0.4 });
      const rN = new T.MeshStandardMaterial({ color: '#3d6fe0', metalness: 0.6, roughness: 0.4, emissive: '#0e2a7a', emissiveIntensity: 0.4 });
      const strip = new T.BoxGeometry(0.15, 0.1, 1.2);
      for (let c = 0; c <= 62; c++) [2, 7].forEach((r0) => { const m = new T.Mesh(strip, metal); m.position.set(BB.cx(c), y, (BB.rz[r0] + BB.rz[r0 + 4]) / 2); XR.g.add(m); });
      [0, 1, 12, 13].forEach((r) => { const x0 = BB.cx(2), x1 = BB.cx(60); const m = new T.Mesh(new T.BoxGeometry(x1 - x0 + 0.3, 0.1, 0.15), r === 0 || r === 12 ? rP : rN); m.position.set((x0 + x1) / 2, y, BB.rz[r]); XR.g.add(m); });
      XR.g.traverse((m) => { m.raycast = () => {}; });
      L.scene.add(XR.g);
    } else if (XR.g) { XR.g.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); } }); L.scene.remove(XR.g); XR.g = null; }
  }

  /* ---------------- กล้อง ---------------- */
  /* จัดกล้องให้เห็นทุกจุดที่ระบุพอดีกับขนาดเวทีตอนนั้น (เวทีแคบหรือกว้างก็เห็นครบ) */
  function frameCam(pts, dir, pad) {
    const T = L.T, box = new T.Box3(); pts.forEach((p) => { const v = V(p); if (v) box.expandByPoint(v); });
    if (box.isEmpty()) return;
    const c = box.getCenter(new T.Vector3()), r = box.getBoundingSphere(new T.Sphere()).radius;
    const vf = (L.cam.fov * Math.PI) / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * L.cam.aspect);
    const d = Math.max(4, (r * (pad || 0.95)) / Math.sin(Math.min(vf, hf) / 2));
    const dv = new T.Vector3(...(dir || [0.12, 1, 0.95])).normalize();
    L.fly(c.clone().addScaledVector(dv, d).toArray(), c.toArray(), 1.3);
  }
  function camTo(c, d) {
    if (!c) return;
    if (c.frame) return frameCam(typeof c.frame === 'function' ? c.frame(L) : c.frame, c.dir, c.pad);
    if (typeof c === 'string') return L.view(c);
    if (typeof c === 'function') return camTo(c(L), d);
    if (Array.isArray(c) && Array.isArray(c[0])) return L.fly(c[0], c[1], d || 1.5);
  }
  function lookAt(p, dist = 8) {
    const s = L.camState(), dir = s.p.clone().sub(s.t).normalize();
    if (dir.y < 0.45) { dir.y = 0.7; dir.normalize(); }
    const pos = p.clone().add(dir.multiplyScalar(dist)); L.fly(pos.toArray(), p.toArray(), 1.1);
  }

  /* ---------------- ตัวเล่นคลิป 3 มิติ ---------------- */
  const PL = { clip: null, i: 0, t: 0, need: 0, spoken: true, voiced: false, playing: false, onEnd: null };
  const toPts = (ids) => (Array.isArray(ids) && typeof ids[0] === 'string' ? L.trace(ids) : Array.isArray(ids) && Array.isArray(ids[0]) && typeof ids[0][0] === 'string' ? ids.map((q) => L.trace(q)) : ids);
  const clipApi = () => ({ flow: (ids, o) => flow(toPts(ids), o), flowStop, mark: (at, t, o = {}) => addMark(at, t, Object.assign({ kind: 'clip' }, o)), pip, xray, cam: camTo });
  function sceneStart(i) {
    const c = PL.clip, s = c.scenes[i]; PL.i = i; PL.t = 0;
    clearMarks('clip');
    if (s.cam) camTo(s.cam, s.fly);
    if (s.do) try { s.do(L, clipApi()); } catch (e) { console.error(e); }
    (s.marks || []).forEach((mk) => addMark(mk.at, mk.t, { kind: 'clip', cls: mk.cls }));
    if ('flow' in s) { if (s.flow) clipApi().flow(typeof s.flow === 'function' ? s.flow(L) : s.flow, s.flowOpt); else flowStop(); }
    if ('pip' in s) pip(s.pip || null);
    if ('xray' in s) xray(!!s.xray);
    cap(s.say);
    PL.need = Math.max(s.min || 0, (1.8 + s.say.replace(/<[^>]+>/g, '').length / 11) / TTS.rate);
    PL.spoken = false; PL.voiced = speak(s.say, () => { PL.spoken = true; }, s.who || PL.clip.who || 'ton', () => { PL.voiced = false; });
    renderBar();
  }
  function playClip(c, from = 0, onEnd) {
    PL.clip = c; PL.onEnd = onEnd || PL.onEnd; PL.playing = true; bigPlay.hidden = true;
    lock(true); barEl.hidden = false; sceneStart(from);
  }
  function pauseClip() { if (!PL.playing) return; PL.playing = false; hush(); lock(false); renderBar(); L.hint('หยุดคลิปชั่วคราว · หมุนดูรอบ ๆ ได้ แล้วกดเล่นต่อ'); }
  function resumeClip() { if (!PL.clip) return; PL.playing = true; lock(true); sceneStart(PL.i); }
  function endClip(cb = true) {
    if (!PL.clip) return;
    const c = PL.clip; PL.playing = false; hush(); lock(false); cap(null); clearMarks('clip');
    if (!c.keep) { flowStop(); pip(null); xray(false); }
    renderBar(); if (cb && PL.onEnd) { const f = PL.onEnd; f(); }
  }
  function stopClip() { if (PL.clip) endClip(false); PL.clip = null; PL.onEnd = null; barEl.hidden = true; bigPlay.hidden = true; cap(null); }
  function clipTick(dt) {
    if (!PL.playing) return;
    PL.t += dt; const s = PL.clip.scenes[PL.i], minT = s.min || 2.4;
    const fin = PL.voiced ? (PL.spoken && PL.t >= minT) || PL.t > PL.need * 2.4 + 4 : PL.t >= PL.need;
    const f = $('.lx-seg.on i', barEl); if (f) f.style.width = Math.min(100, (PL.t / (PL.voiced ? Math.max(PL.need, minT) : PL.need)) * 100) + '%';
    if (fin) { if (PL.i < PL.clip.scenes.length - 1) sceneStart(PL.i + 1); else endClip(); }
  }
  function renderBar() {
    if (!barEl || !PL.clip) return;
    const n = PL.clip.scenes.length, v = canSpeak();
    barEl.innerHTML = `<button class="lx-b" data-a="prev" aria-label="ฉากก่อนหน้า">${I('prev')}</button>
      <button class="lx-b main" data-a="play" aria-label="${PL.playing ? 'หยุดชั่วคราว' : 'เล่น'}">${I(PL.playing ? 'pause' : 'play')}</button>
      <button class="lx-b" data-a="next" aria-label="ฉากถัดไป">${I('next')}</button>
      <div class="lx-segs">${PL.clip.scenes.map((s, k) => `<button class="lx-seg${k < PL.i ? ' done' : k === PL.i ? ' on' : ''}" data-s="${k}" title="${esc(s.h || 'ฉาก ' + (k + 1))}" aria-label="ไปฉาก ${k + 1}"><i></i></button>`).join('')}</div>
      <span class="lx-n">${PL.i + 1}/${n}</span>
      <button class="lx-b${TTS.cc ? ' on' : ''}" data-a="cc" aria-pressed="${TTS.cc}" title="ซับไทย">${I('cc')}</button>
      <button class="lx-b${v ? ' on' : ''}" data-a="voice" aria-pressed="${v}" title="${hasVoice() ? 'เสียงบรรยาย' : 'ยังไม่มีไฟล์เสียงบรรยาย และเครื่องนี้ไม่มีเสียงอ่านภาษาไทย จึงแสดงเฉพาะซับ'}" ${hasVoice() ? '' : 'disabled'}>${I(v ? 'sound' : 'mute')}</button>
      <button class="lx-b sp" data-a="rate" title="ความเร็ว">${TTS.rate === 1 ? '1×' : TTS.rate + '×'}</button>`;
  }
  function barClick(e) {
    const b = e.target.closest('button'); if (!b || !PL.clip) return;
    const a = b.dataset.a, n = PL.clip.scenes.length;
    if (b.dataset.s) { PL.playing = true; lock(true); sceneStart(+b.dataset.s); return; }
    if (a === 'play') { if (PL.playing) pauseClip(); else if (!PL.playing && PL.i >= n - 1 && PL.t >= PL.need) playClip(PL.clip, 0); else resumeClip(); }
    else if (a === 'prev') { PL.playing = true; lock(true); sceneStart(Math.max(0, PL.i - 1)); }
    else if (a === 'next') { if (PL.i < n - 1) { PL.playing = true; lock(true); sceneStart(PL.i + 1); } else endClip(); }
    else if (a === 'cc') { TTS.cc = !TTS.cc; localStorage.setItem('esp32lab.cc', TTS.cc ? '1' : '0'); cap(PL.clip.scenes[PL.i].say); renderBar(); }
    else if (a === 'voice') { TTS.on = !TTS.on; localStorage.setItem('esp32lab.voice', TTS.on ? '1' : '0'); if (!TTS.on) { hush(); PL.voiced = false; } else if (PL.playing) sceneStart(PL.i); renderBar(); }
    else if (a === 'rate') { TTS.rate = TTS.rate === 1 ? 1.25 : TTS.rate === 1.25 ? 0.85 : 1; if (PL.playing) sceneStart(PL.i); renderBar(); }
  }

  /* ---------------- แผงบทเรียน ---------------- */
  let panel, headEl, bodyEl, footEl, cur = -1, curR = null, circ = null, lastLab = '';
  const TYPE_ICON = { story: 'chat', clip: 'film', explore: 'pin', mission: 'target', poe: 'eye', quiz: 'pencil', peer: 'users', cards: 'book', exit: 'flag' };
  const stepIcon = (s) => (s.challenge ? 'star' : s.review ? 'reset' : s.mode === 'test' ? 'award' : TYPE_ICON[s.type] || 'info');
  const fmt = (v, d = 2) => (v == null || !isFinite(v) ? '–' : (+v).toFixed(d));

  function init() {
    document.title = `${LS.no} ${LS.title} · ESPlore`;
    stage = $('#stage');
    layer = el('div', 'lx-layer'); stage.appendChild(layer);
    shield = el('div', 'lx-shield'); shield.hidden = true; shield.title = 'กำลังเล่นคลิป · กดหยุดชั่วคราวเพื่อหมุนดูเอง'; stage.appendChild(shield);
    pipEl = el('div', 'lx-pip'); pipEl.hidden = true; stage.appendChild(pipEl);
    capEl = el('div', 'lx-cap'); capEl.hidden = true; capEl.setAttribute('aria-live', 'polite'); stage.appendChild(capEl);
    barEl = el('div', 'lx-bar'); barEl.hidden = true; barEl.addEventListener('click', barClick); stage.appendChild(barEl);
    bigPlay = el('button', 'lx-big'); bigPlay.hidden = true; bigPlay.type = 'button'; stage.appendChild(bigPlay);
    panel = el('aside', 'lsn'); panel.id = 'lsn'; panel.setAttribute('aria-label', 'บทเรียน');
    panel.innerHTML = '<div class="lh" id="lh"></div><div class="lb" id="lb"></div><div class="lf" id="lf"></div>';
    document.body.insertBefore(panel, $('.shelf'));
    headEl = $('#lh'); bodyEl = $('#lb'); footEl = $('#lf');
    const h1 = document.querySelector('.brand h1'); if (h1) h1.innerHTML = '<b>ESP</b>lore';
    const hasCode = !!(LS.code || LS.steps.some((q) => q.circuit && q.circuit.code));
    document.body.classList.toggle('lx-code', hasCode);
    if (!hasCode) L.openTab('part');   // บทที่ไม่มีโค้ด ซ่อนปุ่มอัปโหลดและรัน
    L.onTick(tick);
    setInterval(() => { if (!document.hidden) { st.time = (st.time || 0) + 10; save(); } }, 10000);
    addEventListener('beforeunload', save);
    const p = PROG.profile();
    go(Math.min(st.at || 0, LS.steps.length - 1));
    if (!p.name) profileModal();
  }
  function el(tag, cls) { const e = document.createElement(tag); if (cls) e.className = cls; return e; }

  function ensureCircuit(key, force) {
    if (key == null) return;
    if (!force && circ === key) return;
    if (!force && circ === null && st.labKey === key && st.lab) { try { L.load(JSON.parse(st.lab)); circ = key; lastLab = st.lab; return; } catch (e) { /* โหลดใหม่ */ } }
    const f = key === 'empty' ? () => ({ v: 1, parts: [], wires: [], code: '' }) : LS.circuits[key];
    if (!f) return;
    L.load(f(PROG.at, L)); circ = key; lastLab = ''; L.dirty();
  }
  function prep(s) {
    document.body.classList.toggle('shelf-on', !!s.shelf);
    ensureCircuit(s.circuit, s.reset);
    if (s.view) camTo(s.view);
    if (s.tab) L.openTab(s.tab);
    L.setMode(s.tool || 'select');
    if (s.meter) { const m = s.meter; if (m.reset) L.resetMeter(m.pos || 0); else { if (m.pos != null) L.setPos(m.pos); if (m.clear) L.clearProbes(); } }
    L.hint(s.stageHint || '');
  }
  function go(i) {
    if (i < 0 || i >= LS.steps.length) return;
    if (curR && curR.leave) try { curR.leave(); } catch (e) { console.error(e); }
    stopClip(); clearMarks(); flowStop(); pip(null); xray(false); hush();
    cur = i; st.at = i; st.max = Math.max(st.max || 0, i); st.seen = Date.now(); save();
    const s = LS.steps[i];
    prep(s);
    bodyEl.innerHTML = ''; bodyEl.scrollTop = 0;
    const ctx = mkCtx(s);
    curR = null;   // ระหว่างสร้างขั้นใหม่ ห้ามอ้างถึงขั้นเดิม
    try { curR = (R[s.type] || R.story)(s, ctx) || {}; } catch (e) { console.error(e); curR = {}; bodyEl.innerHTML = '<p class="bad">ขั้นนี้โหลดไม่สำเร็จ</p>'; }
    /* บอกเป้าหมายของบทตั้งแต่ขั้นแรก (Gagné ขั้นที่ 2) เปิดไว้ครั้งแรก ครั้งต่อไปย่อไว้ */
    if (i === 0 && LS.goals && LS.goals.length) bodyEl.insertAdjacentHTML('beforeend', `<details class="goals"${st.max ? '' : ' open'}><summary>${I('target')}เป้าหมายของบทนี้<span class="gt">${LS.time ? esc(LS.time) : ''}</span>${I('chev')}</summary><p>จบบทนี้แล้ว คุณจะ</p><ul>${LS.goals.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></details>`);
    ICON.hydrate(bodyEl);
    renderHead(); renderFoot();
    if (innerWidth <= 980) panel.scrollIntoView({ block: 'nearest' });
  }
  function mkCtx(s) {
    st.ans[s.id] = st.ans[s.id] || {};
    return {
      s, L, st, body: bodyEl, data: st.ans[s.id], rec: (st.rec = st.rec || {}), save,
      done() { if (!st.done[s.id]) { st.done[s.id] = true; save(); renderHead(); } renderFoot(); },
      isDone: () => !!st.done[s.id],
      reload: () => ensureCircuit(s.circuit, true),
    };
  }
  /* หัวแผง: ชื่อบท แถบความคืบหน้า และรายการขั้นทั้งหมดที่พับเก็บไว้ (กดดูเมื่อต้องการ) */
  let stepsOpen = false;
  function renderHead() {
    const n = LS.steps.length;
    headEl.innerHTML = `<div class="lrow"><a class="lback" href="index.html">${I('left')}หน้าแรก</a><span class="lno">${esc(LS.no)}</span></div>
      <h2>${esc(LS.title)}</h2>
      <div class="lprog"><div class="lseg" aria-hidden="true">${LS.steps.map((q, k) => `<i class="${st.done[q.id] ? 'ok' : ''}${k === cur ? ' cur' : ''}"></i>`).join('')}</div>
        <button class="lall" aria-expanded="${stepsOpen}" aria-controls="lsteps">ขั้น ${cur + 1}/${n}${I('chev')}</button></div>
      <ol class="lsteps" id="lsteps" aria-label="ขั้นตอนของบทเรียน"${stepsOpen ? '' : ' hidden'}>${LS.steps.map((q, k) => {
        const open = ALL || k <= (st.max || 0) || st.done[q.id], ok = st.done[q.id];
        return `<li><button class="lst${k === cur ? ' cur' : ''}${ok ? ' ok' : ''}" data-k="${k}" ${open ? '' : 'disabled'} aria-label="ขั้นที่ ${k + 1} ${esc(q.title)}${ok ? ' (เสร็จแล้ว)' : ''}${k === cur ? ' (ขั้นปัจจุบัน)' : ''}"><span class="n">${ok ? I('check') : k + 1}</span><span class="t">${esc(q.title)}</span>${q.optional ? '<em>ไม่บังคับ</em>' : ''}${open ? '' : I('lock')}</button></li>`;
      }).join('')}</ol>`;
    $('.lall', headEl).onclick = () => { stepsOpen = !stepsOpen; renderHead(); if (stepsOpen) { const c = $('.lst.cur', headEl); if (c) c.scrollIntoView({ block: 'nearest' }); } $('.lall', headEl).focus(); };
    $$('.lst', headEl).forEach((b) => b.addEventListener('click', () => { stepsOpen = false; go(+b.dataset.k); }));
  }
  function renderFoot() {
    /* more: ขั้นที่ยังมีเนื้อหาให้เปิดทีละส่วน (เช่น บทสนทนา) ปุ่มหลักจะเปิดส่วนถัดไปก่อน แล้วจึงไปขั้นถัดไป */
    const s = LS.steps[cur], last = cur === LS.steps.length - 1, more = !!(curR && curR.more && curR.more());
    const ok = more || ALL || st.done[s.id] || s.optional;
    footEl.innerHTML = `<button class="lbtn" id="lprev" ${cur ? '' : 'disabled'}>${I('left')}ย้อน</button>
      <span class="lwhy">${ok ? '' : esc(s.gate || 'ทำขั้นนี้ให้ครบก่อน')}</span>
      <button class="lbtn pri" id="lnext" ${ok ? '' : 'disabled'}>${more ? 'อ่านต่อ' : last ? 'กลับหน้าแรก' : 'ถัดไป'}${I(more ? 'chev' : last ? 'home' : 'right')}</button>`;
    $('#lprev').onclick = () => go(cur - 1);
    $('#lnext').onclick = () => {
      if (curR && curR.more && curR.more()) { curR.next(); renderFoot(); $('#lnext').focus(); return; }
      if (last) location.href = 'index.html'; else go(cur + 1);
    };
  }
  const headOf = (s, sub, side) => `<div class="sh">${I(stepIcon(s))}<div><h3>${esc(s.title)}</h3>${sub ? `<p>${sub}</p>` : ''}</div>${side || ''}</div>`;
  /* จุดบอกความคืบหน้าแบบไม่ใช้ตัวหนังสือ */
  const dots = (n, isOk, on) => `<span class="tkd" aria-hidden="true">${Array.from({ length: n }, (x, k) => `<i class="${isOk(k) ? 'ok' : ''}${k === on ? ' on' : ''}"></i>`).join('')}</span>`;

  /* ---------------- เดินเครื่องทุกเฟรม ---------------- */
  let acc = 0, labAcc = 0;
  function tick(dt) {
    flowTick(dt); clipTick(dt);
    for (const m of marks) placeMark(m);
    acc += dt; labAcc += dt;
    if (acc > 0.2) { const d = acc; acc = 0; if (curR && curR.tick) try { curR.tick(d); } catch (e) { console.error(e); } }
    if (labAcc > 2 && circ) { labAcc = 0; const s = JSON.stringify(L.serialize()); if (s !== lastLab) { lastLab = s; st.lab = s; st.labKey = circ; save(); } }
  }

  /* ================= ชนิดของขั้นตอน ================= */
  const R = {};

  /* ----- เรื่องเล่า ----- */
  /* ขึ้นทีละประโยค (segmenting) กดปุ่มหลักหรือแตะฟองจุดสามจุดเพื่ออ่านต่อ ใบสั่งงานโผล่หลังประโยคสุดท้าย */
  R.story = (s, c) => {
    const lines = s.lines || [], n = lines.length;
    let shown = c.data.read || ALL ? n : Math.min(1, n);
    const bub = (l, still) => { const p = CAST[l.who] || CAST.ton; return `<div class="ln${l.who === 'me' ? ' me' : ''}${still ? ' still' : ''}">${avatar(p)}<div class="bub"><b>${esc(p.n)}</b>${p.r ? ` <small>${esc(p.r)}</small>` : ''}<p>${l.t}</p></div></div>`; };
    const waitBub = () => { const l = lines[shown]; return l ? `<button type="button" class="ln more${l.who === 'me' ? ' me' : ''}" id="smore" aria-label="อ่านต่อ ประโยคที่ ${shown + 1} จาก ${n}">${avatar(CAST[l.who] || CAST.ton)}<span class="bub dots"><i></i><i></i><i></i></span></button>` : ''; };
    c.body.innerHTML = headOf(s, '', canSpeak() ? `<button class="lbtn sm ghost lis" id="sread" title="ฟังเรื่องเล่า">${I('sound')}ฟัง</button>` : '')
      + `<div class="chat" id="chat" aria-live="polite">${lines.slice(0, shown).map((l, k) => bub(l, k < shown - 1)).join('')}${waitBub()}</div><div id="sx"></div>`;
    const chat = $('#chat', c.body);
    const bindMore = () => { const m = $('#smore', chat); if (m) m.onclick = () => { reveal(); renderFoot(); }; };
    const finish = () => {
      const sx = $('#sx', c.body); if (sx.dataset.on) return; sx.dataset.on = 1;
      sx.innerHTML = (s.goal ? `<div class="goal"><h4>${I('flag')}${esc(s.goal.h || 'งานของวันนี้')}</h4><ul>${s.goal.items.map((g) => `<li>${I('check')}<span>${g}</span></li>`).join('')}</ul></div>` : '')
        + (s.note ? `<p class="note">${I('info')}<span>${s.note}</span></p>` : '');
      ICON.hydrate(sx);
      if (!c.data.read) { c.data.read = true; save(); }
      c.done();
    };
    const reveal = () => {
      if (shown >= n) return;
      const m = $('#smore', chat); if (m) m.remove();
      chat.insertAdjacentHTML('beforeend', bub(lines[shown++]) + waitBub());
      ICON.hydrate(chat); bindMore();
      if (shown >= n) finish();
      const tail = shown >= n ? $('#sx', c.body) : chat.lastElementChild;
      if (tail) tail.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    bindMore();
    if (shown >= n) finish();
    const rb = $('#sread', c.body);
    let run = 0;   // กดฟังซ้ำ หรือออกจากขั้น ให้รอบเก่าหยุดต่อ
    if (rb) rb.onclick = () => { const my = ++run; let k = 0; const nx = () => { if (my !== run || k >= n) return; while (shown <= k) reveal(); renderFoot(); const l = lines[k++]; speak(l.t, nx, l.who || 'ton', nx); }; hush(); nx(); };
    if (s.do) s.do(L, clipApi());
    return { leave: () => { run++; hush(); }, more: () => shown < n, next: reveal };
  };

  /* ----- คลิป 3 มิติ ----- */
  R.clip = (s, c) => {
    const secs = s.scenes.reduce((a, x) => a + 1.8 + x.say.replace(/<[^>]+>/g, '').length / 11, 0);
    const mins = `<small>${Math.max(1, Math.round(secs / 60))} นาที</small>`;
    /* ฉากและคำบรรยายรวมเป็นรายการเดียว พับไว้ ผู้เรียนดูคลิปเป็นหลัก */
    c.body.innerHTML = headOf(s)
      + (s.intro ? `<p class="lead">${s.intro}</p>` : '')
      + `<button class="lbtn pri big" id="cplay">${I('play')}${c.data.watched ? 'ดูคลิปอีกครั้ง' : 'เล่นคลิป'}${mins}</button>`
      + `<details class="trans"><summary>ฉากและคำบรรยาย</summary><ol class="chap">${s.scenes.map((x, k) => `<li><button data-k="${k}">${I('film')}<span>${esc(x.h || 'ฉากที่ ' + (k + 1))}</span></button><p>${x.say}</p></li>`).join('')}</ol></details>`
      + `<div id="cq"></div>` + (hasVoice() ? '' : `<p class="note">${I('info')}<span>เครื่องนี้ไม่มีเสียงบรรยาย จะแสดงซับแทน</span></p>`);
    const after = () => {
      c.data.watched = true; save();
      $('#cplay', c.body).innerHTML = I('reset') + 'ดูคลิปอีกครั้ง' + mins;
      if (s.after) showQ(); else c.done();
      bigPlay.hidden = false; bigPlay.innerHTML = I('reset') + '<span>ดูอีกครั้ง</span>';
    };
    const showQ = () => { const box = $('#cq', c.body); if (box.dataset.on) return; box.dataset.on = 1; box.innerHTML = `<h4 class="qh">${I('question')}คำถามหลังดูคลิป</h4>`; const q = el('div'); box.appendChild(q); Quiz(q, s.after, 'practice', c, () => c.done(), s.id + ':after'); };
    const play = (k = 0) => playClip(s, k, after);
    $('#cplay', c.body).onclick = () => play(0);
    $$('.chap button', c.body).forEach((b) => b.addEventListener('click', () => play(+b.dataset.k)));
    bigPlay.hidden = false; bigPlay.innerHTML = I('play') + `<span>${c.data.watched ? 'ดูอีกครั้ง' : 'เล่นคลิป'}</span>`; bigPlay.onclick = () => play(0);
    if (c.data.watched) { if (s.after) showQ(); else c.done(); }
    if (s.view) camTo(s.view);
    return { leave: () => { stopClip(); bigPlay.hidden = true; } };
  };

  /* ----- สำรวจส่วนประกอบ (หมุดตัวเลขบนโมเดล 3 มิติ) ----- */
  R.explore = (s, c) => {
    const hots = s.hots(L); c.data.seen = c.data.seen || {};
    const allSeen = () => hots.every((h, k) => c.data.seen[k]);
    c.body.innerHTML = headOf(s, s.sub || `แตะหมุดตัวเลขบนภาพ ให้ครบ ${hots.length} จุด`)
      + (s.intro ? `<p class="lead">${s.intro}</p>` : '')
      + (s.xray ? `<button class="lbtn" id="xr" aria-pressed="false">${I('eye')}มองทะลุ</button>` : '')
      + `<div class="hcard" id="hc"><p class="mute">${I('pin')} เลือกหมุดเพื่อเริ่ม</p></div><div class="hlist" id="hl"></div><div id="htasks"></div>`;
    let sel = -1, tasks = null;
    const pins = [];
    /* หมุดที่ยังไม่ได้ดูแสดงเป็นแถบว่าง ไม่ต้องอ่านคำซ้ำ ๆ */
    const list = () => {
      $('#hl', c.body).innerHTML = hots.map((h, k) => `<button class="hi${c.data.seen[k] ? ' seen' : ''}${k === sel ? ' on' : ''}" data-k="${k}" aria-label="หมุดที่ ${k + 1}${c.data.seen[k] ? ' ' + esc(h.n) : ' ยังไม่ได้สำรวจ'}"><span class="num">${k + 1}</span>${c.data.seen[k] ? `<span>${esc(h.n)}</span>${I('check')}` : '<span class="ph"></span>'}</button>`).join('');
      $$('.hi', c.body).forEach((b) => b.addEventListener('click', () => pick(+b.dataset.k)));
    };
    const pick = (k) => {
      sel = k; const h = hots[k]; c.data.seen[k] = true; save();
      pins.forEach((p, j) => { p.el.classList.toggle('on', j === k); p.el.classList.toggle('seen', !!c.data.seen[j]); const pl = p.el.querySelector('.pl'); if (pl) pl.remove(); });
      pins[k].el.insertAdjacentHTML('beforeend', `<span class="pl">${esc(h.n)}</span>`);
      $('#hc', c.body).innerHTML = `<h4><span class="num">${k + 1}</span>${esc(h.n)}</h4><p>${h.d}</p>${h.tip ? `<p class="note">${I('bulb')}<span>${h.tip}</span></p>` : ''}`;
      if (h.cam) camTo(h.cam); else { const p = V(h.at); if (p) lookAt(p, h.dist || s.dist || 9); }
      if (h.do) h.do(L, clipApi());
      list(); check();
    };
    hots.forEach((h, k) => pins.push(addMark(h.at, String(k + 1), { pin: true, kind: 'hot', cls: c.data.seen[k] ? 'seen' : '', onClick: () => pick(k), aria: 'หมุดที่ ' + (k + 1) })));
    const check = () => {
      if (!allSeen()) return;
      if (s.tasks && !tasks) { const box = $('#htasks', c.body); box.innerHTML = `<h4 class="qh">${I('target')}${esc(s.tasksTitle || 'ลองทำดู')}</h4>`; const d = el('div'); box.appendChild(d); tasks = Tasks(d, s, c, () => c.done()); }
      else if (!s.tasks) c.done();
    };
    list(); check();
    if (s.xray) { const b = $('#xr', c.body); b.onclick = () => { const on = !XR.on; xray(on); b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); }; }
    return { tick: (d) => tasks && tasks.tick(d), leave: () => { clearMarks('hot'); xray(false); } };
  };

  /* ----- รายการภารกิจที่ตรวจเองจากสถานะของแล็บ ----- */
  function Tasks(box, s, c, onAll) {
    const tk = s.tasks; c.data.t = c.data.t || {}; c.data.h = c.data.h || {};
    let hold = 0;
    const active = () => tk.findIndex((t, k) => !c.data.t[k]);
    /* แสดงเฉพาะข้อที่กำลังทำ (segmenting) ข้อที่ผ่านแล้วเหลือเป็นจุด ข้อถัดไปยังไม่เปิดให้เห็น
       คำอธิบาย (why) ของข้อที่เพิ่งผ่านขึ้นเป็นผลป้อนกลับเหนือข้อปัจจุบัน */
    const render = () => {
      const a = active(), n = tk.length, lt = c.data.lt != null ? tk[c.data.lt] : null;
      const fb = lt && lt.why ? `<p class="tkwhy">${I('check')}<span>${lt.why}</span></p>` : '';
      let cur = '';
      if (a < 0) cur = `<p class="tkall">${I('check')}<span>ทำครบ${n > 1 ? ` ${n} ข้อ` : ''}แล้ว</span></p>`;
      else {
        const t = tk[a], lvl = c.data.h[a] || 0, hs = t.hints || [];
        cur = `<div class="tk"><span class="ti">${I('target')}</span><div><p>${t.t}</p>`
          + hs.slice(0, lvl).map((h) => `<p class="hint">${I('bulb')}<span>${typeof h === 'string' ? h : h.t}</span></p>`).join('')
          + (hs.length ? `<div class="trow">${lvl < hs.length ? `<button class="lbtn sm" data-h="${a}">${I('bulb')}คำใบ้${hs.length > 1 ? ` ${lvl + 1}/${hs.length}` : ''}</button>` : ''}${lvl >= hs.length && !s.noSkip ? `<button class="lbtn sm ghost" data-skip="${a}">ข้ามข้อนี้</button>` : ''}</div>` : '')
          + '</div></div>';
      }
      box.innerHTML = (n > 1 ? `<div class="tkh">${dots(n, (k) => !!c.data.t[k], a)}<span>${a < 0 ? `${n}/${n}` : `ข้อ ${a + 1}/${n}`}</span></div>` : '') + fb + cur;
      $$('[data-h]', box).forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.h, h = tk[k].hints[c.data.h[k] || 0]; c.data.h[k] = (c.data.h[k] || 0) + 1; st.hints = (st.hints || 0) + 1; save(); if (h && h.at) { clearMarks('hint'); addMark(h.at, h.label || 'ตรงนี้', { kind: 'hint', cls: 'hintmk' }); const p = V(h.at); if (p) lookAt(p, h.dist || 7); } if (h && h.show) h.show(L, clipApi()); render(); }));
      $$('[data-skip]', box).forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.skip; c.data.t[k] = 1; c.data.lt = null; st.skipped[s.id] = true; save(); clearMarks('hint'); render(); fin(); }));
      /* จอกว้างเห็นแผงภารกิจอยู่แล้ว ไม่ต้องพิมพ์ซ้ำบนภาพ 3 มิติ จอแคบแผงอยู่ใต้ภาพ จึงบอกข้อปัจจุบันไว้บนภาพ */
      const t = tk[a]; L.hint(innerWidth > 980 ? '' : t ? t.t.replace(/<[^>]+>/g, '') : '');
    };
    const fin = () => { if (active() < 0) onAll && onAll(); };
    render(); fin();
    return {
      render,
      tick(d) {
        const a = active(); if (a < 0) return; const t = tk[a];
        let ok = false; try { ok = !!t.check(L, c); } catch (e) { console.error(e); }
        hold = ok ? hold + d : 0;
        if (hold >= (t.hold != null ? t.hold : 0.6)) {
          hold = 0; c.data.t[a] = 1; c.data.lt = a; if (t.done) try { t.done(L, c); } catch (e) { console.error(e); }
          save(); clearMarks('hint'); L.toast('สำเร็จ', 'ok'); L.sound(); render(); fin();
        }
      },
    };
  }

  /* ----- ภารกิจในแล็บ ----- */
  R.mission = (s, c) => {
    c.body.innerHTML = headOf(s, s.sub) + (s.intro ? `<div class="lead">${s.intro}</div>` : '')
      + (s.chip ? `<div class="mlive" id="ml"></div>` : '')
      + `<div id="mt"></div>` + (s.table ? `<table class="rec" id="rt"></table>` : '')
      + `<div class="acts" id="ma"></div>`
      + (s.reflect ? `<label class="refl" id="mrl" hidden><span>${s.reflect}</span><textarea id="mr" rows="3" placeholder="พิมพ์คำตอบของคุณ">${esc(c.data.refl || '')}</textarea></label>` : '')
      + `<div class="row2"><button class="lbtn sm ghost" id="mreset">${I('reset')}เริ่มขั้นนี้ใหม่</button></div>`;
    /* คำถามสะท้อนคิดโผล่เมื่อทำภารกิจครบ ระหว่างทำจะได้ไม่ต้องอ่านล่วงหน้า */
    const tasks = Tasks($('#mt', c.body), s, c, () => { const rl = $('#mrl', c.body); if (rl) rl.hidden = false; if (s.extra && !s.extra(L, c)) return; c.done(); });
    const r = $('#mr', c.body); if (r) r.addEventListener('input', () => { c.data.refl = r.value; save(); });
    $('#mreset', c.body).onclick = () => { c.reload(); L.clearProbes(); L.toast('ตั้งวงจรของขั้นนี้ใหม่แล้ว'); };
    const acts = () => {
      if (!s.actions) return; const box = $('#ma', c.body);
      const html = s.actions.filter((a) => !a.show || a.show(L, c)).map((a, k) => `<button class="lbtn${a.pri ? ' pri' : ''}" data-a="${s.actions.indexOf(a)}">${I(a.icon || 'wrench')}${a.label}</button>`).join('');
      if (box.dataset.h !== html) { box.dataset.h = html; box.innerHTML = html; $$('[data-a]', box).forEach((b) => b.addEventListener('click', () => { s.actions[+b.dataset.a].run(L, c); tasks.render(); })); }
    };
    const table = () => { if (!s.table) return; $('#rt', c.body).innerHTML = `<tr><th>รายการที่วัด</th><th>ค่าที่บันทึก</th></tr>` + s.table.map((t) => `<tr><td>${t.n}</td><td>${typeof t.v === 'function' ? t.v(c.rec) : c.rec[t.k] == null ? '<span class="mute">–</span>' : fmt(c.rec[t.k] * (t.mul || 1), t.d == null ? 2 : t.d) + ' ' + (t.u || '')}</td></tr>`).join(''); };
    const live = () => { if (!s.chip) return; const m = L.meterVal(); $('#ml', c.body).innerHTML = `${I('meter')}${m.on ? `<b>${esc(`${m.s} ${m.u}`)}</b>` : '<b class="off">มิเตอร์ปิดอยู่</b>'}<span>${esc(L.MPOS[L.meterS.pos].n)}</span>`; };
    acts(); table(); live();
    if (s.enter) s.enter(L, c, clipApi());
    return { tick: (d) => { tasks.tick(d); acts(); table(); live(); if (s.tick) s.tick(L, c, d); }, leave: () => { clearMarks('hint'); if (s.leave) s.leave(L, c); } };
  };

  /* ----- ทาย–ทดลอง–อธิบาย (POE) ----- */
  R.poe = (s, c) => {
    const d = c.data; d.ph = d.ph || 'P';
    const CONF = ['เดาเอา', 'พอมั่นใจ', 'มั่นใจมาก'];
    const draw = () => {
      /* แถบ 1-2-3 บอกวิธีเรียนแทนประโยคอธิบาย และเปิดตัวเลือกทีละชั้น: คำตอบ → ความมั่นใจ → เหตุผล */
      let h = headOf(s) + `<ol class="poe">${['ทาย', 'ทดลอง', 'อธิบาย'].map((x, k) => `<li class="${'POE'.indexOf(d.ph) > k || d.ph === 'D' ? 'ok' : 'POE'[k] === d.ph ? 'on' : ''}">${k + 1}. ${x}</li>`).join('')}</ol>`;
      if (d.ph === 'P') {
        h += `<p class="qt">${s.predict.q}</p><div class="ch">${s.predict.c.map((x, k) => `<button class="opt${d.p === k ? ' sel' : ''}" data-p="${k}">${x}</button>`).join('')}</div>`
          + (d.p == null ? '' : `<p class="sub">มั่นใจแค่ไหน</p><div class="conf">${CONF.map((x, k) => `<button class="opt sm${d.cf === k ? ' sel' : ''}" data-cf="${k}">${x}</button>`).join('')}</div>`)
          + (d.p == null || d.cf == null ? '' : `<label class="refl"><span>เพราะอะไร (ไม่บังคับ)</span><textarea id="pr" rows="2">${esc(d.why || '')}</textarea></label>
          <button class="lbtn pri" id="plock">${I('lock')}ล็อกคำตอบ</button>`);
      } else {
        h += `<p class="mine">${I('pencil')}<span>คุณทายว่า <b>${s.predict.c[d.p]}</b> (${CONF[d.cf]})</span></p>`;
        if (d.ph === 'O') h += (s.observe.intro ? `<div class="lead">${s.observe.intro}</div>` : '') + '<div id="po"></div>';
        else {
          h += `<div class="res">${I('meter')}<span>${s.result(c.rec)}</span></div>`;
          if (s.predict.a != null) h += d.p === s.predict.a ? `<p class="good">${I('check')}<span>ทายถูก! ทำไมจึงเป็นแบบนั้น</span></p>` : `<p class="warnp">${I('info')}<span>ต่างจากที่ทาย ไม่เป็นไร มาหาคำอธิบายกัน</span></p>`;
          h += `<div id="pe"></div>`;
        }
      }
      c.body.innerHTML = h; ICON.hydrate(c.body);
      if (d.ph === 'P') {
        $$('[data-p]', c.body).forEach((b) => b.onclick = () => { d.p = +b.dataset.p; save(); draw(); });
        $$('[data-cf]', c.body).forEach((b) => b.onclick = () => { d.cf = +b.dataset.cf; save(); draw(); });
        const pr = $('#pr', c.body); if (pr) pr.oninput = (e) => { d.why = e.target.value; save(); };
        const pl = $('#plock', c.body); if (pl) pl.onclick = () => { d.ph = 'O'; save(); draw(); };
      } else if (d.ph === 'O') { tasks = Tasks($('#po', c.body), s.observe, c, () => { d.ph = 'E'; save(); setTimeout(draw, 400); }); }
      else { tasks = null; Quiz($('#pe', c.body), [s.explain], 'practice', c, () => { d.ph = 'D'; save(); c.done(); }, s.id + ':e'); }
    };
    let tasks = null; draw();
    return { tick: (dt) => tasks && tasks.tick(dt), leave: () => clearMarks('hint') };
  };

  /* ----- แบบทดสอบ: practice (เฉลยทันที) · pre (ก่อนเรียน ไม่เฉลย) · test (ท้ายบท เกณฑ์ 80%) ----- */
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function judge(q, v) {
    if (q.t === 'num') { const x = parseFloat(String(v).replace(',', '.')); if (!isFinite(x)) return false; const a = typeof q.a === 'function' ? q.a(st.rec || {}) : q.a; return Math.abs(x - a) <= Math.max(q.abs || 0, Math.abs(a) * (q.tol != null ? q.tol : 0.05)); }
    if (q.t === 'lab') { try { return !!q.check(L, st.rec || {}); } catch (e) { return false; } }
    if (q.t === 'pin') return v === q.a;
    return v === q.a;
  }
  function Quiz(box, qs, mode, c, onEnd, key) {
    const dd = (c.data.q = c.data.q || {}), D = (dd[key] = dd[key] || {});
    const list = typeof qs === 'function' ? qs(st.rec || {}) : qs;
    let k = D.k || 0, score = D.score || 0, picked = null, judged = false, order = null;
    const fin = () => {
      D.done = true; D.score = score; save();
      if (mode === 'practice') box.innerHTML = `<div class="qend">${I('check')}<span>ถูก ${score} จาก ${list.length} ข้อ</span></div>`;
      onEnd && onEnd(score, list.length);
    };
    const draw = () => {
      clearMarks('qpin');
      if (k >= list.length) { fin(); return; }
      const q = list[k]; picked = null; judged = false;
      const r = rng((LID + 1) * 1000 + k * 37 + (D.seed || 0));
      order = q.c ? (q.fixed ? q.c.map((x, i) => i) : shuffle(q.c.map((x, i) => i), r)) : null;
      let body = '';
      if (q.t === 'num') body = `<div class="num"><input id="qv" inputmode="decimal" autocomplete="off" aria-label="คำตอบ"><span>${esc(q.u || '')}</span></div>`;
      else if (q.t === 'lab') body = `<p class="sub">${I('wrench')}ทำในแล็บ แล้วกดตรวจ</p>`;
      else if (q.t === 'pin') body = `<p class="sub">${I('pin')}แตะหมุดบนภาพที่เป็นคำตอบ</p><p class="pk" id="pk">ยังไม่ได้เลือก</p>`;
      else body = `<div class="ch">${order.map((i) => `<button class="opt" data-o="${i}">${q.c[i]}</button>`).join('')}</div>`;
      box.innerHTML = `<div class="q"><div class="qn">${mode === 'test' ? 'ข้อสอบ' : mode === 'pre' ? 'ก่อนเรียน' : 'คำถาม'} ข้อ ${k + 1}/${list.length}</div><p class="qt">${q.q}</p>${body}<div class="qf" id="qf"></div><div class="qa"><button class="lbtn pri" id="qok" ${q.t === 'mc' || !q.t || q.t === 'pin' ? 'disabled' : ''}>${mode === 'practice' ? 'ตรวจคำตอบ' : 'บันทึกคำตอบ'}</button></div></div>`;
      $$('[data-o]', box).forEach((b) => b.onclick = () => { if (judged) return; picked = +b.dataset.o; $$('[data-o]', box).forEach((x) => x.classList.toggle('sel', x === b)); $('#qok', box).disabled = false; });
      if (q.t === 'pin') {
        const hs = LS.pins[q.set](L);
        if (q.cam) camTo(q.cam);
        shuffle(hs.map((h, i) => i), r).forEach((i, n) => addMark(hs[i].at, String(n + 1), { pin: true, kind: 'qpin', onClick: () => { if (judged) return; picked = hs[i].id; $$('.lx-mk.pin', layer).forEach((e) => e.classList.remove('on')); marks.filter((m) => m.kind === 'qpin')[n].el.classList.add('on'); $('#pk', box).textContent = 'เลือกหมุดหมายเลข ' + (n + 1); $('#qok', box).disabled = false; } }));
      }
      const qv = $('#qv', box); if (qv) { qv.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#qok', box).click(); }); qv.focus({ preventScroll: true }); }
      $('#qok', box).onclick = () => {
        if (judged) { k++; D.k = k; save(); draw(); return; }
        const v = q.t === 'num' ? qv.value : picked;
        if (q.t === 'num' && !String(v).trim()) { qv.focus(); return; }
        const ok = judge(q, v); judged = true;
        (D.ans = D.ans || [])[k] = { v, ok }; if (ok) score++; D.score = score;
        if (mode === 'practice') {
          $$('[data-o]', box).forEach((x) => { const i = +x.dataset.o; x.disabled = true; if (i === q.a) x.classList.add('right'); else if (i === picked) x.classList.add('wrong'); });
          const ans = q.t === 'num' ? `คำตอบคือ ${fmt(typeof q.a === 'function' ? q.a(st.rec || {}) : q.a, q.d == null ? 2 : q.d)} ${q.u || ''}` : '';
          $('#qf', box).innerHTML = `<div class="${ok ? 'good' : 'warnp'}">${I(ok ? 'check' : 'info')}<span><b>${ok ? 'ถูกต้อง' : 'ยังไม่ถูก'}</b> ${!ok && ans ? ans + ' · ' : ''}${q.why || ''}</span></div>`;
          if (q.t === 'pin') marks.filter((m) => m.kind === 'qpin').forEach((m) => { const h = LS.pins[q.set](L).find((x) => V(x.at).distanceTo(V(m.at)) < 1e-3); if (h && h.id === q.a) m.el.classList.add('right'); });
          if (q.t === 'num') qv.disabled = true;
          $('#qok', box).textContent = k < list.length - 1 ? 'ข้อถัดไป' : 'ดูผลรวม';
        } else { k++; D.k = k; save(); draw(); }
        save();
      };
    };
    if (D.done && mode === 'practice') { box.innerHTML = `<div class="qend">${I('check')}<span>ถูก ${D.score} จาก ${list.length} ข้อ</span> <button class="lbtn sm ghost" id="qagain">${I('reset')}ทำอีกครั้ง</button></div>`; $('#qagain', box).onclick = () => { D.done = false; D.k = 0; D.score = 0; D.ans = []; D.seed = (D.seed || 0) + 1; k = 0; score = 0; save(); draw(); }; onEnd && onEnd(D.score, list.length, true); }
    else draw();
    return { redraw: draw };
  }
  R.quiz = (s, c) => {
    const isTest = s.mode === 'test', isPre = s.mode === 'pre';
    const bank = typeof s.qs === 'function' ? null : s.qs || LS.bank;
    c.body.innerHTML = headOf(s, s.sub || (isTest ? `${s.n} ข้อ · ผ่านที่ 80%` : isPre ? 'ตอบตามที่รู้ ไม่มีผลต่อคะแนน' : '')) + (s.intro ? `<p class="lead">${s.intro}</p>` : '') + '<div id="qz"></div>';
    const box = $('#qz', c.body);
    if (isPre) {
      if (st.pre) { box.innerHTML = `<div class="qend">${I('check')}<span>บันทึกแล้ว: ถูก ${st.pre.s} จาก ${st.pre.n} ข้อ</span></div>`; c.done(); return {}; }
      Quiz(box, bank, 'pre', c, (sc, n) => { st.pre = { s: sc, n }; save(); box.innerHTML = `<div class="qend">${I('check')}<span>บันทึกแล้ว: ถูก ${sc} จาก ${n} ข้อ</span></div>`; c.done(); }, s.id);
      return { leave: () => clearMarks('qpin') };
    }
    if (isTest) {
      const runTest = () => {
        const tries = (st.post && st.post.tries) || 0, D = ((c.data.q = c.data.q || {})['t' + tries] = {});
        const pick = shuffle(LS.bank.map((q, i) => i), rng(LID * 7919 + tries * 104729 + (st.started || 0) % 9973)).slice(0, s.n).map((i) => LS.bank[i]);
        D.seed = tries;
        Quiz(box, pick, 'test', c, (sc, n) => {
          const p = st.post || { best: 0, tries: 0, n };
          p.tries = tries + 1; p.last = sc; p.n = n; p.best = Math.max(p.best || 0, sc); st.post = p; save();
          const pass = sc / n >= 0.8, D2 = c.data.q['t' + tries];
          const weak = [...new Set(pick.filter((q, i) => !(D2.ans[i] || {}).ok).map((q) => q.tag).filter(Boolean))];
          box.innerHTML = `<div class="score ${pass ? 'pass' : 'fail'}"><b>${sc}/${n}</b><span>${pass ? 'ผ่านเกณฑ์ 80% แล้ว เก่งมาก!' : 'ยังไม่ถึง 80% ทบทวนแล้วสอบใหม่ได้'}</span></div>`
            + (st.pre ? `<p class="sub">ก่อนเรียนได้ ${st.pre.s}/${st.pre.n} · หลังเรียนได้ ${sc}/${n}</p>` : '')
            + (!pass && weak.length ? `<div class="weak"><h4>${I('book')}ควรทบทวน</h4>${weak.map((t) => { const si = LS.steps.findIndex((x) => x.id === t); return si >= 0 ? `<button class="lbtn sm" data-go="${si}">${I('right')}${esc(LS.steps[si].title)}</button>` : ''; }).join('')}</div>` : '')
            + `<details class="rev"><summary>ดูเฉลยทีละข้อ</summary>${pick.map((q, i) => { const a = D2.ans[i] || {}; const right = q.t === 'num' ? `${fmt(typeof q.a === 'function' ? q.a(st.rec || {}) : q.a, q.d == null ? 2 : q.d)} ${q.u || ''}` : q.c ? q.c[q.a] : ''; return `<div class="ri ${a.ok ? 'ok' : 'no'}">${I(a.ok ? 'check' : 'x')}<div><p>${i + 1}. ${q.q}</p><p class="sub">เฉลย: ${right}${q.why ? ' · ' + q.why : ''}</p></div></div>`; }).join('')}</details>`
            + `<div class="row2"><button class="lbtn${pass ? '' : ' pri'}" id="again">${I('reset')}สอบใหม่ (ข้อชุดใหม่)</button></div>`;
          ICON.hydrate(box);
          $$('[data-go]', box).forEach((b) => b.onclick = () => go(+b.dataset.go));
          $('#again', box).onclick = () => runTest();
          if (pass) { c.done(); L.toast('ผ่านแบบทดสอบท้ายบทแล้ว', 'ok'); }
        }, 't' + tries);
      };
      if (st.post && st.post.best / st.post.n >= 0.8) { box.innerHTML = `<div class="score pass"><b>${st.post.best}/${st.post.n}</b><span>ผ่านแล้ว (สอบไป ${st.post.tries} ครั้ง)</span></div><div class="row2"><button class="lbtn" id="again">${I('reset')}ลองสอบอีกครั้ง</button></div>`; $('#again', box).onclick = runTest; c.done(); }
      else runTest();
      return { leave: () => clearMarks('qpin') };
    }
    /* อุ่นเครื่อง: ดึงความจำจากบทก่อน 2 ข้อ + บทเก่ากว่า 1 ข้อ (ทบทวนเว้นระยะ สลับหัวข้อ) ไม่คิดคะแนน */
    if (s.review) {
      const src = (X) => ((X.bank || []).length ? X.bank : X.steps.filter((q) => q.type === 'quiz' && q.mastery && Array.isArray(q.qs)).flatMap((q) => q.qs))
        .filter((q) => !q.cam && (q.t === 'mc' || (q.t === 'num' && typeof q.a !== 'function')));
      const r = rng(LID * 131 + ((st.started || 0) % 9973)), prev = PROG.lessons.filter((q) => q.id < LID);
      const older = prev.filter((q) => q.id < LID - 1).flatMap(src), last = prev.filter((q) => q.id === LID - 1).flatMap(src);
      const qs = [...shuffle(last, r).slice(0, older.length ? 2 : 3), ...shuffle(older, r).slice(0, 1)];
      if (!qs.length) { box.innerHTML = ''; c.done(); return {}; }
      Quiz(box, qs, 'practice', c, () => c.done(), s.id);
      return { leave: () => clearMarks('qpin') };
    }
    Quiz(box, s.qs, 'practice', c, (sc, n, old) => {
      const need = s.mastery ? Math.ceil(n * s.mastery) : 0;
      if (s.mastery && sc < need) { if (!old) box.insertAdjacentHTML('beforeend', `<p class="warnp">${I('info')}<span>ต้องถูก ${need} ข้อขึ้นไป ลองทำอีกครั้ง</span></p>`); return; }
      if (s.mastery && !LS.steps.some((q) => q.mode === 'test')) { st.post = { best: Math.max((st.post || {}).best || 0, sc), n, tries: ((st.post || {}).tries || 0) + (old ? 0 : 1), last: sc }; save(); }
      c.done();
    }, s.id);
    return { leave: () => clearMarks('qpin') };
  };

  /* ----- Peer Instruction: โหวต → คุยกับเพื่อน → โหวตใหม่ → เฉลยและพิสูจน์ในแล็บ ----- */
  R.peer = (s, c) => {
    const d = c.data; d.ph = d.ph || 1; let timer = null, left = s.talk || 120;
    const CONF = ['เดาเอา', 'พอมั่นใจ', 'มั่นใจมาก'];
    const draw = () => {
      clearInterval(timer);
      /* แถบ 1-2-3 แทนประโยคอธิบายวิธี ตัวเลือกความมั่นใจโผล่หลังเลือกคำตอบ */
      let h = headOf(s) + `<ol class="poe">${['ตอบเอง', 'คุยกับเพื่อน', 'ตอบใหม่'].map((x, k) => `<li class="${d.ph > k + 1 ? 'ok' : d.ph === k + 1 ? 'on' : ''}">${k + 1}. ${x}</li>`).join('')}</ol>`
        + (d.ph === 2 ? '' : `<p class="qt">${s.q}</p>`);
      const choices = (key) => `<div class="ch">${s.c.map((x, k) => `<button class="opt${d[key] === k ? ' sel' : ''}" data-v="${k}">${String.fromCharCode(65 + k)}. ${x}</button>`).join('')}</div>`;
      if (d.ph === 1) h += choices('v1') + (d.v1 == null ? '' : `<p class="sub">มั่นใจแค่ไหน</p><div class="conf">${CONF.map((x, k) => `<button class="opt sm${d.c1 === k ? ' sel' : ''}" data-c="${k}">${x}</button>`).join('')}</div>`) + (d.v1 == null || d.c1 == null ? '' : `<button class="lbtn pri" id="pv">ส่งคำตอบ</button>`);
      else if (d.ph === 2) h += `<p class="mine">${I('pencil')}<span>คุณตอบ <b>${String.fromCharCode(65 + d.v1)}</b></span></p><div class="talk"><div class="tclock" id="tc">${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</div><div><h4>${I('users')}อธิบายเหตุผลให้เพื่อนฟัง</h4>${s.talkTip ? `<p>${s.talkTip}</p>` : ''}</div></div><button class="lbtn pri" id="pt">คุยเสร็จแล้ว</button>`;
      else if (d.ph === 3) h += choices('v2') + (d.v2 == null ? '' : `<button class="lbtn pri" id="pv2">ส่งคำตอบ</button>`);
      else {
        const ok1 = d.v1 === s.a, ok2 = d.v2 === s.a;
        h += `<div class="ch">${s.c.map((x, k) => `<div class="opt ${k === s.a ? 'right' : k === d.v2 ? 'wrong' : ''}">${String.fromCharCode(65 + k)}. ${x}${k === d.v1 ? ' <small>(ครั้งที่ 1)</small>' : ''}${k === d.v2 ? ' <small>(ครั้งที่ 2)</small>' : ''}</div>`).join('')}</div>`
          + `<div class="${ok2 ? 'good' : 'warnp'}">${I(ok2 ? 'check' : 'info')}<span>${ok2 && !ok1 ? '<b>การคุยกับเพื่อนช่วยได้จริง!</b> ' : ok2 ? '<b>ถูกต้องตั้งแต่แรก</b> ' : '<b>ยังไม่ถูก</b> '}${s.why}</span></div>`
          + (s.demo ? `<div class="acts">${s.demo.map((x, k) => `<button class="lbtn" data-d="${k}">${I('wrench')}${x.label}</button>`).join('')}</div>` : '');
      }
      c.body.innerHTML = h; ICON.hydrate(c.body);
      $$('[data-v]', c.body).forEach((b) => b.onclick = () => { d[d.ph === 1 ? 'v1' : 'v2'] = +b.dataset.v; save(); draw(); });
      $$('[data-c]', c.body).forEach((b) => b.onclick = () => { d.c1 = +b.dataset.c; save(); draw(); });
      const pv = $('#pv', c.body); if (pv) pv.onclick = () => { d.ph = 2; left = s.talk || 120; save(); draw(); };
      const pt = $('#pt', c.body); if (pt) { pt.onclick = () => { d.ph = 3; save(); draw(); }; timer = setInterval(() => { left = Math.max(0, left - 1); const tc = $('#tc', c.body); if (tc) { tc.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; tc.classList.toggle('end', left === 0); } if (!left) clearInterval(timer); }, 1000); }
      const pv2 = $('#pv2', c.body); if (pv2) pv2.onclick = () => { d.ph = 4; save(); draw(); c.done(); };
      $$('[data-d]', c.body).forEach((b) => b.onclick = () => { s.demo[+b.dataset.d].run(L, clipApi()); });
    };
    draw(); if (d.ph === 4) c.done();
    return { leave: () => clearInterval(timer) };
  };

  /* ----- การ์ด คิด–คู่–แชร์ (Think-Pair-Share) ----- */
  /* ทีละการ์ด: อ่านสถานการณ์ คิดและคุยกับคู่ แล้วพลิกดูคำตอบ จากนั้นจึงไปการ์ดถัดไป */
  R.cards = (s, c) => {
    const d = c.data; d.f = d.f || {};
    const n = s.cards.length;
    let i = Math.min(d.i != null ? d.i : Math.max(0, s.cards.findIndex((x, k) => !d.f[k])), n - 1);
    c.body.innerHTML = headOf(s, s.sub || 'คิดเองก่อน คุยกับคู่ แล้วพลิกการ์ด') + (s.intro ? `<p class="lead">${s.intro}</p>` : '') + '<div id="cw"></div>';
    const cw = $('#cw', c.body);
    const draw = (focus) => {
      const x = s.cards[i], fl = !!d.f[i];
      cw.innerHTML = `<div class="tkh">${dots(n, (k) => !!d.f[k], i)}<span>การ์ด ${i + 1}/${n}</span></div>
        <button class="fc${fl ? ' flip' : ''}" id="fc" aria-pressed="${fl}"><span class="ff">${I(x.i || 'question')}<span>${x.f}</span></span><span class="fb">${x.b}</span>${fl ? '' : `<small class="fh">${I('reset')}แตะเพื่อพลิก</small>`}</button>
        <div class="row2 cnav"><button class="lbtn sm ghost" id="cprev" ${i ? '' : 'disabled'}>${I('left')}การ์ดก่อนหน้า</button>${i < n - 1 ? `<button class="lbtn sm${fl ? ' on' : ''}" id="cnext" ${fl || ALL ? '' : 'disabled'}>การ์ดถัดไป${I('right')}</button>` : ''}</div>`;
      ICON.hydrate(cw);
      $('#fc', cw).onclick = () => { d.f[i] = true; save(); draw('#cnext'); chk(); };
      $('#cprev', cw).onclick = () => { i--; d.i = i; save(); draw('#fc'); };
      const nx = $('#cnext', cw); if (nx) nx.onclick = () => { i++; d.i = i; save(); draw('#fc'); };
      if (focus) { const f = $(focus, cw); if (f && !f.disabled) f.focus(); }
    };
    const chk = () => { if (s.cards.every((x, k) => d.f[k])) c.done(); };
    draw(); chk(); return {};
  };

  /* ----- ปิดบท: 3-2-1 และบัตรสรุปผล ----- */
  R.exit = (s, c) => {
    const d = (st.exit = st.exit || { a: ['', '', ''], b: ['', ''], c: [''] });
    const p = PROG.profile();
    const draw = () => {
      const ready = d.saved;
      let h = headOf(s, s.sub || 'เขียนสั้น ๆ แล้วส่งบัตรให้ครู');
      h += `<form class="exit" id="ex"><fieldset><legend>${I('check')}3 สิ่งที่ได้เรียนรู้วันนี้</legend>${d.a.map((v, k) => `<input data-x="a${k}" value="${esc(v)}" placeholder="สิ่งที่ ${k + 1}">`).join('')}</fieldset>
        <fieldset><legend>${I('bulb')}2 สิ่งที่จะนำไปใช้</legend>${d.b.map((v, k) => `<input data-x="b${k}" value="${esc(v)}" placeholder="ข้อ ${k + 1}">`).join('')}</fieldset>
        <fieldset><legend>${I('question')}1 คำถามที่ยังสงสัย</legend><input data-x="c0" value="${esc(d.c[0])}" placeholder="ถามครูหรือพี่ต้นได้เลย"></fieldset>
        ${(() => { const f = `<input data-p="name" value="${esc(p.name || '')}" placeholder="ชื่อ–นามสกุล" autocomplete="name" aria-label="ชื่อ–นามสกุล"><div class="two"><input data-p="room" value="${esc(p.room || '')}" placeholder="ชั้น/ห้อง เช่น ปวช.1/2" aria-label="ชั้น/ห้อง"><input data-p="no" value="${esc(p.no || '')}" placeholder="เลขที่" inputmode="numeric" aria-label="เลขที่"></div>`;
          /* มีชื่ออยู่แล้วย่อเหลือบรรทัดเดียว กดแก้ได้ */
          return p.name ? `<details class="whoed"><summary>${I('user')}<span><b>${esc(p.name)}</b>${p.room ? ' · ' + esc(p.room) : ''}${p.no ? ' · เลขที่ ' + esc(p.no) : ''}</span><em>แก้ไข</em></summary><fieldset class="who">${f}</fieldset></details>`
            : `<fieldset class="who"><legend>${I('user')}ข้อมูลผู้เรียน</legend>${f}</fieldset>`; })()}
        <button class="lbtn pri" type="submit">${I('check')}บันทึกและสร้างบัตรสรุปผล</button></form>`;
      if (ready) h += card();
      c.body.innerHTML = h; ICON.hydrate(c.body);
      $$('[data-x]', c.body).forEach((e) => e.oninput = () => { const k = e.dataset.x; d[k[0]][+k[1]] = e.value; save(); });
      $$('[data-p]', c.body).forEach((e) => e.oninput = () => { PROG.setProfile({ [e.dataset.p]: e.value.trim() }); });
      $('#ex', c.body).onsubmit = (e) => {
        e.preventDefault();
        if (!d.a.some((x) => x.trim()) || !d.c[0].trim()) { L.toast('เขียนอย่างน้อย 1 สิ่งที่ได้เรียนรู้ และ 1 คำถามที่ยังสงสัย', 'bad'); return; }
        if (!(PROG.profile().name || '').trim()) { L.toast('ใส่ชื่อก่อน เพื่อให้ครูรู้ว่าเป็นบัตรของใคร', 'bad'); return; }
        d.saved = true; d.date = PROG.today(); save(); c.done(); draw();
        const cd = $('#card', c.body); if (cd) cd.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      const nx = $('#gonext', c.body); if (nx) nx.onclick = () => { location.hash = 'lesson=' + (LID + 1); location.reload(); };
    };
    const card = () => {
      const pf = PROG.profile(), stars = PROG.stars(LS, st), mins = Math.round((st.time || 0) / 60);
      const pre = st.pre ? `${st.pre.s}/${st.pre.n}` : '–', post = st.post ? `${st.post.best}/${st.post.n}` : '–';
      const code = PROG.code({ name: pf.name, room: pf.room, no: pf.no, lesson: LID, pre, post, stars, date: d.date });
      const nextL = PROG.lessons.find((q) => q.id === LID + 1);
      return `<div class="scard" id="card"><div class="sc-h"><span class="sc-b"><img src="img/esplore-mark.svg" alt="" width="20" height="20"><b><i>ESP</i>lore</b></span><span>${esc(d.date)}</span></div>
        <h3>${esc(LS.no)} ${esc(LS.title)}</h3>
        <dl><dt>ผู้เรียน</dt><dd>${esc(pf.name || '-')}</dd><dt>ชั้น/ห้อง · เลขที่</dt><dd>${esc(pf.room || '-')} · ${esc(pf.no || '-')}</dd>
        <dt>ก่อนเรียน</dt><dd>${pre}</dd><dt>${LS.steps.some((q) => q.mode === 'test') ? 'ท้ายบท (ดีที่สุด)' : 'แบบฝึก'}</dt><dd>${post}${st.post ? ` · สอบ ${st.post.tries} ครั้ง` : ''}</dd>
        <dt>เวลาเรียน</dt><dd>${mins} นาที</dd><dt>คำใบ้ที่ใช้</dt><dd>${st.hints || 0} ครั้ง</dd></dl>
        <div class="stars" aria-label="ได้ ${stars} ดาว จาก 3">${[0, 1, 2].map((k) => I('star', k < stars ? 'on' : '')).join('')}<span>${(LS.starText || ['ทำภารกิจครบ', 'ผ่านแบบทดสอบ 80%', 'ทำภารกิจท้าทายสำเร็จ']).map((t, k) => `<small class="${k < stars ? 'on' : ''}">${t}</small>`).join('')}</span></div>
        <div class="tk"><p><b>ได้เรียนรู้:</b> ${d.a.filter((x) => x.trim()).map(esc).join(' · ')}</p><p><b>ยังสงสัย:</b> ${esc(d.c[0])}</p></div>
        <div class="sc-f"><span>รหัสยืนยัน</span><b>${code}</b></div></div>
        <p class="note">${I('info')}<span>แคปหน้าจอบัตรนี้ส่งครู</span></p>
        <div class="row2"><a class="lbtn" href="index.html">${I('home')}กลับหน้าแรก</a>${nextL ? `<button class="lbtn pri" id="gonext">ไป ${esc(nextL.no)}${I('right')}</button>` : ''}</div>`;
    };
    draw(); if (d.saved) c.done();
    return {};
  };

  /* ---------------- ข้อมูลผู้เรียน (ครั้งแรก) ---------------- */
  function profileModal() {
    const m = el('div', 'lx-modal'); m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'pmh');
    m.innerHTML = `<form class="lx-box"><h3 id="pmh">${I('user')}ก่อนเริ่มเรียน</h3><p>ชื่อนี้จะขึ้นบนบัตรสรุปผลตอนจบบท</p>
      <label>ชื่อ–นามสกุล<input name="name" required autocomplete="name"></label><div class="two"><label>ชั้น/ห้อง<input name="room" placeholder="เช่น ปวช.1/2"></label><label>เลขที่<input name="no" inputmode="numeric"></label></div>
      <div class="row2"><button type="button" class="lbtn ghost" data-skip>ไว้ทีหลัง</button><button class="lbtn pri">${I('play')}เริ่มเรียน</button></div></form>`;
    document.body.appendChild(m);
    const f = $('form', m); setTimeout(() => f.name.focus(), 50);
    f.onsubmit = (e) => { e.preventDefault(); PROG.setProfile({ name: f.name.value.trim(), room: f.room.value.trim(), no: f.no.value.trim() }); m.remove(); };
    $('[data-skip]', m).onclick = () => m.remove();
  }

  window.LESSON_ENGINE = { go, playClip, flow, flowStop, addMark, clearMarks, xray, pip, where: () => (LS && cur != null && LS.steps[cur] ? { lesson: LID, no: LS.no, step: LS.steps[cur].title } : null) };
})();
