/* app.js : หน้าคลังโมเดล — จัดวางบนโต๊ะ ซูมดูทีละชิ้น ป้ายกำกับ และจำลองการทำงาน */
(async function () {
  'use strict';
  const T = THREE, $ = (s) => document.querySelector(s), PI = Math.PI;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const stage = $('#stage'), cv = $('#cv'), loadEl = $('#load');
  const CATS = [['basic', 'อุปกรณ์พื้นฐาน'], ['sensor', 'เซนเซอร์'], ['out', 'เอาต์พุตและตัวขับ'], ['board', 'บอร์ดและการต่อวงจร'], ['tool', 'เครื่องมือ']];
  const catName = Object.fromEntries(CATS);

  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { loadEl.innerHTML = '<b>เบราว์เซอร์นี้เปิดภาพ 3 มิติ (WebGL) ไม่ได้</b><span>ลองเปิดด้วย Chrome หรือ Edge รุ่นใหม่</span>'; return; }
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const pm = new T.PMREMGenerator(R);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
  const cam = new T.PerspectiveCamera(34, 1, 0.05, 500);
  const ctl = new T.OrbitControls(cam, cv);
  Object.assign(ctl, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: 1.52, minDistance: 1.2, maxDistance: 160, autoRotateSpeed: 0.8, screenSpacePanning: true });
  scene.add(new T.HemisphereLight('#ffffff', '#55606b', 0.35));
  const sun = new T.DirectionalLight('#fff4e6', 1.35);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const aimSun = (c, r) => { sun.target.position.copy(c); sun.position.copy(c).add(new T.Vector3(r * 0.7, r * 1.7, r * 0.9)); const s = sun.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.near = 0.1; s.far = r * 5; s.updateProjectionMatrix(); };

  let floorRef = null;
  const theme = () => { const c = new T.Color(); c.setStyle(getComputedStyle(stage).backgroundColor); scene.background = c; scene.fog = new T.Fog(c, 140, 420); if (floorRef) floorRef.material.color.copy(c).multiplyScalar(0.92); };
  theme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ฟอนต์ต้องพร้อมก่อนวาดตัวหนังสือลงชิ้นงาน */
  try { await Promise.race([Promise.all(['600 20px "IBM Plex Sans Thai"', '700 20px "IBM Plex Sans Thai"', '700 20px "IBM Plex Mono"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* ใช้ฟอนต์สำรอง */ }

  /* ---------- สร้างโมเดลทีละชิ้นพร้อมแถบความคืบหน้า ---------- */
  const items = [], byId = {};
  const all = window.MODELS || [];
  for (let i = 0; i < all.length; i++) {
    const d = all[i];
    $('#loadn').textContent = `สร้างโมเดล ${i + 1}/${all.length}: ${d.name}`;
    $('#loadbar').style.width = ((i + 1) / all.length) * 100 + '%';
    await new Promise((r) => requestAnimationFrame(r));
    try {
      const o = d.build();
      o.g.traverse((m) => { m.userData.id = d.id; });
      const it = Object.assign({ d, labels: [], tick: null }, o);
      items.push(it); byId[d.id] = it;
    } catch (e) { console.error('โมเดลผิดพลาด', d.id, e); }
  }

  /* ---------- จัดวางบนโต๊ะตามหมวด ---------- */
  const bench = new T.Group(); scene.add(bench);
  const box = new T.Box3(), v3 = new T.Vector3(), tmpB = new T.Box3();
  const solidBox = (obj, out) => { out.makeEmpty(); obj.updateMatrixWorld(true); obj.traverse((m) => { if (!m.isMesh || m.userData.nopick || m.isSprite) return; if (m.material && m.material.blending === T.AdditiveBlending) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); tmpB.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); out.union(tmpB); }); return out; };
  let z = 0; const maxW = 34, gapX = 1.6, gapZ = 1.8, catLabels = [];
  CATS.forEach(([cat, nm], ci) => {
    const list = items.filter((it) => it.d.cat === cat); if (!list.length) return;
    let row = [], rowW = 0;
    const flush = (first) => {
      if (!row.length) return;
      let x = -rowW / 2, depth = 0;
      row.forEach(({ it, b }) => { it.g.position.set(x - b.min.x, 0, z - b.max.z); x += b.max.x - b.min.x + gapX; depth = Math.max(depth, b.max.z - b.min.z); });
      if (first) catLabels.push([nm, -rowW / 2, z + 0.9]);
      z -= depth + gapZ; row = []; rowW = 0;
    };
    let first = true;
    list.forEach((it) => {
      bench.add(it.g); solidBox(it.g, box);
      const b = box.clone(), w = b.max.x - b.min.x;
      if (rowW && rowW + gapX + w > maxW) { flush(first); first = false; }
      rowW += (rowW ? gapX : 0) + w; row.push({ it, b });
    });
    flush(first);
    z -= ci < CATS.length - 1 ? 1.2 : 0;
  });
  bench.updateMatrixWorld(true);
  const benchBox = solidBox(bench, new T.Box3()), benchC = benchBox.getCenter(new T.Vector3());
  bench.position.x -= benchC.x; bench.position.z -= benchC.z; bench.updateMatrixWorld(true);
  solidBox(bench, benchBox);
  const bw = benchBox.max.x - benchBox.min.x + 7, bd = benchBox.max.z - benchBox.min.z + 7;

  /* แผ่นรองกันไฟฟ้าสถิต (ESD mat) พร้อมตารางและชื่อหมวด */
  const matTex = K.draw(2048, Math.round(2048 * bd / bw), (c, w, h) => {
    c.fillStyle = '#2d3b42'; c.fillRect(0, 0, w, h);
    const s = w / bw;
    for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    for (let x = 0; x <= bw; x += 1) { c.strokeStyle = x % 5 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.12)'; c.lineWidth = x % 5 ? 1 : 2; c.beginPath(); c.moveTo(x * s, 0); c.lineTo(x * s, h); c.stroke(); }
    for (let y = 0; y <= bd; y += 1) { c.strokeStyle = y % 5 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.12)'; c.lineWidth = y % 5 ? 1 : 2; c.beginPath(); c.moveTo(0, y * s); c.lineTo(w, y * s); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.55)'; c.font = K.font(0.55 * s, 600); c.textBaseline = 'middle';
    const ox = bw / 2 + bench.position.x, oz = bd / 2 + bench.position.z;
    catLabels.forEach(([nm, x, zz]) => { c.fillText(nm, (x + ox) * s, (zz + oz) * s); });
    c.fillStyle = 'rgba(255,255,255,.35)'; c.font = K.font(0.35 * s, 600);
    for (let x = 0; x <= bw; x += 5) c.fillText(String(x), x * s + 6, h - 0.3 * s);
  });
  const matMesh = K.rbox(scene, bw, 0.08, bd, 0.3, M2(), 0, -0.08, 0);
  function M2() { return new T.MeshStandardMaterial({ color: '#ffffff', map: matTex, roughness: 0.92 }); }
  matMesh.castShadow = false;
  const floor = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshStandardMaterial({ color: '#8d8a84', roughness: 1 }));
  floor.rotation.x = -PI / 2; floor.position.y = -0.09; floor.receiveShadow = true; scene.add(floor); floorRef = floor;
  theme();

  /* ---------- กล้อง ---------- */
  const bs = new T.Sphere(); benchBox.getBoundingSphere(bs);
  let tw = null;
  const fit = (center, r, dir, k = 1) => { const v = (cam.fov * PI) / 360, h = Math.atan(Math.tan(v) * cam.aspect), dist = (r / Math.sin(Math.min(v, h))) * k; return center.clone().add(dir.clone().normalize().multiplyScalar(dist)); };
  const fly = (pos, tgt, d = 1.3) => { tw = { p0: cam.position.clone(), t0: ctl.target.clone(), p1: pos, t1: tgt, k: 0, d }; };
  ctl.addEventListener('start', () => { tw = null; });

  /* ---------- ป้ายกำกับ ---------- */
  const labLayer = $('#labs'); let labs = [], showLabels = true, demo = true, autoRot = true, sel = null;
  const clearLabs = () => { labs.forEach((l) => l.el.remove()); labs = []; };
  const setLabs = (it) => {
    clearLabs(); if (!it) return;
    it.labels.forEach(([t2, p]) => {
      const el = document.createElement('div'); el.className = 'lab';
      const tx = document.createElement('span'); tx.textContent = t2; el.appendChild(tx); labLayer.appendChild(el);
      labs.push({ el, tx, it, p: new T.Vector3(p[0], p[1], p[2]), w: 0, h: 0, lift: 0 });
    });
    labs.forEach((l) => { l.w = l.tx.offsetWidth; l.h = l.tx.offsetHeight; });
  };
  const labTick = () => {
    const w = cv.clientWidth, h = cv.clientHeight; labLayer.hidden = !showLabels;
    if (!showLabels) return;
    /* วางป้ายจากบนลงล่าง ถ้าชนป้ายที่วางแล้วให้ยกขึ้น เส้นนำจะโยงกลับไปที่จุดเดิม */
    for (const l of labs) { v3.copy(l.p); l.it.g.localToWorld(v3); v3.project(cam); l.vis = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; l.sx = (v3.x * 0.5 + 0.5) * w; l.sy = (-v3.y * 0.5 + 0.5) * h; }
    const placed = [];
    [...labs].sort((a, b) => b.sy - a.sy).forEach((l) => {
      let lift = 0;
      if (l.vis) {
        for (let k = 0; k < 8; k++) {
          const x0 = l.sx - 8, x1 = l.sx - 8 + l.w, y1 = l.sy - 18 - lift, y0 = y1 - l.h;
          const hit = placed.find((r) => x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]);
          if (!hit) { placed.push([x0, y0, x1, y1]); break; }
          lift += y1 - hit[1] + 4;
        }
      }
      l.lift += (lift - l.lift) * 0.35;
      l.el.style.opacity = l.vis ? '' : '0';
      l.el.style.setProperty('--lift', l.lift.toFixed(1) + 'px');
      l.el.style.transform = `translate(${l.sx.toFixed(1)}px,${l.sy.toFixed(1)}px)`;
    });
  };

  /* ---------- รายการด้านข้าง ---------- */
  const order = [];
  const renderList = (q = '') => {
    const qq = q.trim().toLowerCase(); order.length = 0;
    $('#list').innerHTML = CATS.map(([cat, nm]) => {
      const list = items.filter((it) => it.d.cat === cat && (!qq || (it.d.name + it.d.en + it.d.desc).toLowerCase().includes(qq)));
      if (!list.length) return '';
      list.forEach((it) => order.push(it.d.id));
      return `<section><h3>${esc(nm)} <span>${list.length}</span></h3>${list.map((it) => `<button class="it${sel === it ? ' on' : ''}" data-id="${esc(it.d.id)}"><b>${esc(it.d.name)}</b><small>${esc(it.d.en)}</small></button>`).join('')}</section>`;
    }).join('') || '<p class="empty">ไม่พบชิ้นส่วนที่ค้นหา ลองคำอื่น เช่น “LED” หรือ “เซนเซอร์”</p>';
  };
  $('#list').addEventListener('click', (e) => { const b = e.target.closest('.it'); if (b) select(b.dataset.id); });
  $('#q').addEventListener('input', (e) => renderList(e.target.value));

  /* ---------- แผงข้อมูล ---------- */
  const overviewInfo = () => `
    <h2>โต๊ะรวมอุปกรณ์ ${items.length} ชิ้น</h2>
    <p class="lead">คลังโมเดลชุดแรกสำหรับแซนด์บ็อกซ์และบทเรียน ESP32 ทุกชิ้นสร้างตามขนาดจริง (1 ช่องตาราง = 1 ซม.) และจำลองการทำงานได้</p>
    <div class="cats">${CATS.map(([c, n]) => `<span><b>${items.filter((i) => i.d.cat === c).length}</b> ${esc(n)}</span>`).join('')}</div>
    <h4>วิธีดู</h4>
    <ul class="how"><li>คลิกชิ้นส่วนบนโต๊ะหรือในรายการเพื่อซูมเข้าไปดู</li><li>ลากเพื่อหมุน · ล้อเมาส์หรือสองนิ้วเพื่อซูม · คลิกขวาลากเพื่อเลื่อน</li><li>ปุ่มลูกศร ← → เปลี่ยนชิ้น · Esc กลับภาพรวม</li></ul>
    <h4>ช่วยตรวจตรงนี้</h4>
    <ul class="how"><li>สัดส่วนและสีเหมือนของจริงที่ใช้ในห้องแล็บไหม</li><li>รายละเอียดที่ควรเพิ่ม เช่น ตัวหนังสือบนชิป หรือขา</li><li>อุปกรณ์ที่ยังขาด และควรมีในแซนด์บ็อกซ์</li></ul>`;
  const itemInfo = (d) => `
    <p class="cat">${esc(catName[d.cat])}</p>
    <h2>${esc(d.name)}</h2><p class="en">${esc(d.en)}</p>
    <p class="lead">${esc(d.desc)}</p>
    <h4>ข้อมูลสำคัญ</h4><ul class="spec">${d.spec.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    <div class="box esp"><h4>ต่อกับ ESP32</h4><p>${esc(d.esp)}</p></div>
    ${d.warn ? `<div class="box warn"><h4>ข้อควรระวัง</h4><p>${esc(d.warn)}</p></div>` : ''}`;

  /* ---------- เลือกชิ้น / ภาพรวม ---------- */
  const dirItem = new T.Vector3(0.55, 0.62, 1), dirAll = new T.Vector3(0, 1.15, 1);
  function overview(instant) {
    sel = null; setLabs(null); ctl.autoRotate = false;
    const c = bs.center.clone(); c.z += 1.5; const p = fit(c, bs.radius * 0.72, dirAll);
    if (instant) { cam.position.copy(p); ctl.target.copy(c); } else fly(p, c, 1.4);
    aimSun(bs.center, bs.radius * 1.05);
    $('#hname').textContent = 'โต๊ะรวมอุปกรณ์'; $('#hsub').textContent = `${items.length} ชิ้น · คลิกชิ้นส่วนเพื่อดูใกล้ ๆ`;
    $('#info').innerHTML = overviewInfo(); renderList($('#q').value);
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  function select(id, instant) {
    const it = byId[id]; if (!it) return;
    sel = it; solidBox(it.g, box); const s = box.getBoundingSphere(new T.Sphere());
    const p = fit(s.center, Math.max(s.radius, 1.2), dirItem, cam.aspect < 1 ? 1.05 : 0.82);
    if (instant) { cam.position.copy(p); ctl.target.copy(s.center); } else fly(p, s.center.clone(), 1.2);
    aimSun(s.center, Math.max(s.radius * 1.6, 4));
    ctl.autoRotate = autoRot; setLabs(it);
    $('#hname').textContent = it.d.name; $('#hsub').textContent = it.d.en;
    $('#info').innerHTML = itemInfo(it.d); renderList($('#q').value);
    const b = document.querySelector(`.it[data-id="${CSS.escape(id)}"]`); if (b) b.scrollIntoView({ block: 'nearest' });
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  }
  const step = (k) => { const ids = order.length ? order : items.map((i) => i.d.id); const i = sel ? ids.indexOf(sel.d.id) : -1; select(ids[(i + k + ids.length) % ids.length]); };

  /* ---------- ปุ่มเครื่องมือ ---------- */
  const tog = (el, v) => el.setAttribute('aria-pressed', String(v));
  $('#bAll').onclick = () => overview();
  $('#bPrev').onclick = () => step(-1);
  $('#bNext').onclick = () => step(1);
  $('#bRot').onclick = (e) => { autoRot = !autoRot; tog(e.currentTarget, autoRot); ctl.autoRotate = autoRot && !!sel; };
  $('#bLab').onclick = (e) => { showLabels = !showLabels; tog(e.currentTarget, showLabels); };
  $('#bDemo').onclick = (e) => { demo = !demo; tog(e.currentTarget, demo); };
  addEventListener('keydown', (e) => {
    if (e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'Escape') overview();
  });
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (byId[id] && (!sel || sel.d.id !== id)) select(id); });

  /* ---------- คลิก / ชี้ ---------- */
  const ray = new T.Raycaster(), ndc = new T.Vector2(), tip = $('#tip');
  const pick = (e) => {
    const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const h = ray.intersectObject(bench, true).find((x) => x.object.userData.id && !x.object.userData.nopick && byId[x.object.userData.id] && byId[x.object.userData.id].g.visible);
    return h ? byId[h.object.userData.id] : null;
  };
  let down = null;
  cv.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const it = pick(e); if (it && it !== sel) select(it.d.id); } down = null; });
  let hoverQ = null;
  cv.addEventListener('pointermove', (e) => { if (e.buttons) { tip.hidden = true; return; } hoverQ = e; });
  cv.addEventListener('pointerleave', () => { hoverQ = null; tip.hidden = true; cv.style.cursor = ''; });
  const hoverTick = () => {
    if (!hoverQ) return; const e = hoverQ; hoverQ = null;
    const it = pick(e); cv.style.cursor = it ? 'pointer' : '';
    if (it && it !== sel) { const r = stage.getBoundingClientRect(); tip.hidden = false; tip.textContent = it.d.name; tip.style.transform = `translate(${e.clientX - r.left + 14}px,${e.clientY - r.top + 14}px)`; } else tip.hidden = true;
  };

  /* ---------- ซ่อนชิ้นที่บังชิ้นที่เลือก ---------- */
  items.forEach((it) => { it.box = solidBox(it.g, new T.Box3()); it.box.expandByScalar(0.15); });
  const occRay = new T.Ray(), occP = new T.Vector3(), occHit = new T.Vector3(), selS = new T.Sphere();
  const occTick = () => {
    if (!sel) { items.forEach((it) => { it.g.visible = true; }); return; }
    sel.box.getBoundingSphere(selS);
    const pts = [[0, 0, 0], [0, 0.6, 0], [0.6, 0, 0], [-0.6, 0, 0], [0, 0, 0.6], [0, -0.4, 0]];
    for (const it of items) {
      if (it === sel) { it.g.visible = true; continue; }
      let block = false;
      for (const [a, b2, c] of pts) {
        occP.set(selS.center.x + a * selS.radius, selS.center.y + b2 * selS.radius, selS.center.z + c * selS.radius);
        occRay.origin.copy(cam.position); occRay.direction.copy(occP).sub(cam.position);
        const d = occRay.direction.length(); occRay.direction.multiplyScalar(1 / d);
        if (occRay.intersectBox(it.box, occHit) && occHit.distanceTo(cam.position) < d - selS.radius * 0.2) { block = true; break; }
      }
      it.g.visible = !block;
    }
  };

  /* ---------- ขนาดจอ / วนเฟรม ---------- */
  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(stage); resize();
  renderList();
  const start = location.hash.slice(1);
  if (byId[start]) { overview(true); select(start, true); } else overview(true);
  loadEl.hidden = true;
  let last = performance.now(), t = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (tw) { tw.k = Math.min(1, tw.k + dt / tw.d); const e = tw.k < 0.5 ? 2 * tw.k * tw.k : 1 - (-2 * tw.k + 2) ** 2 / 2; cam.position.lerpVectors(tw.p0, tw.p1, e); ctl.target.lerpVectors(tw.t0, tw.t1, e); if (tw.k >= 1) tw = null; }
    ctl.update();
    for (const it of items) if (it.tick) { try { it.tick(t, dt, demo); } catch (err) { it.tick = null; console.error(it.d.id, err); } }
    hoverTick();
    occTick();
    R.render(scene, cam);
    labTick();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.__lab = { items, select, overview, cam, ctl, R, scene };
})();
