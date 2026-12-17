/* sandbox.js : แซนด์บ็อกซ์ต่อวงจร ESP32 สามมิติ — วางชิ้นส่วน ต่อสาย รันโค้ด วัดค่า */
(async function () {
  'use strict';
  const T = THREE, PI = Math.PI, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const stage = $('#stage'), cv = $('#cv'), loadEl = $('#load');
  const S = window.SIM, D = window.PARTS, F = window.FMT, { M } = K;
  /* โหมดบทเรียน: sandbox.html#lesson=1 ใช้โต๊ะเดียวกัน แต่ไม่ทับงานที่บันทึกไว้ในแซนด์บ็อกซ์ */
  const LESSON = /(?:^#|[#&])lesson=(\d+)/.exec(location.hash), LMODE = !!LESSON;
  const VIEW = LMODE ? null : /(?:^#|[#&])view=(\d+):(\d+)/.exec(location.hash);   // ครูเปิดดูวงจรของนักเรียน: ดูอย่างเดียว ไม่บันทึกทับงานของครู
  if (LMODE) document.body.classList.add('lesson');

  /* ---------------- ฉาก ---------------- */
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { loadEl.innerHTML = '<b>เบราว์เซอร์นี้เปิดภาพ 3 มิติ (WebGL) ไม่ได้</b><span>ลองเปิดด้วย Chrome หรือ Edge รุ่นใหม่</span>'; return; }
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const pm = new T.PMREMGenerator(R);
  const envTex = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  const cam = new T.PerspectiveCamera(34, 1, 0.05, 600);
  const ctl = new T.OrbitControls(cam, cv);
  Object.assign(ctl, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: 1.5, minDistance: 2, maxDistance: 120, screenSpacePanning: true });
  const hemi = new T.HemisphereLight('#ffffff', '#55606b', 0.35); scene.add(hemi);
  const sun = new T.DirectionalLight('#fff4e6', 1.35);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  sun.target.position.set(0, 0, 0); sun.position.set(18, 42, 22);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); sun.shadow.camera.updateProjectionMatrix();
  let floorRef = null;
  const theme = () => { const c = new T.Color(); c.setStyle(getComputedStyle(stage).backgroundColor); scene.background = c; scene.fog = new T.Fog(c, 120, 360); if (floorRef) floorRef.material.color.copy(c).multiplyScalar(0.92); };
  theme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);

  try { await Promise.race([Promise.all(['600 20px "IBM Plex Sans Thai"', '700 20px "IBM Plex Sans Thai"', '700 20px "IBM Plex Mono"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* ฟอนต์สำรอง */ }
  const step = async (msg, k) => { $('#loadn').textContent = msg; $('#loadbar').style.width = k * 100 + '%'; await new Promise((r) => requestAnimationFrame(r)); };

  /* ---------------- โต๊ะ แผ่นรอง เบรดบอร์ด บอร์ด ESP32 มิเตอร์ ---------------- */
  await step('ปูแผ่นรองกันไฟฟ้าสถิต', 0.05);
  const MW = 46, MD = 30;
  const matTex = K.draw(2048, Math.round((2048 * MD) / MW), (c, w, h) => {
    c.fillStyle = '#2d3b42'; c.fillRect(0, 0, w, h);
    const s = w / MW;
    for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    for (let x = 0; x <= MW; x += 1) { c.strokeStyle = x % 5 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.12)'; c.lineWidth = x % 5 ? 1 : 2; c.beginPath(); c.moveTo(x * s, 0); c.lineTo(x * s, h); c.stroke(); }
    for (let y = 0; y <= MD; y += 1) { c.strokeStyle = y % 5 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.12)'; c.lineWidth = y % 5 ? 1 : 2; c.beginPath(); c.moveTo(0, y * s); c.lineTo(w, y * s); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.4)'; c.font = K.font(0.5 * s, 600); c.textBaseline = 'middle';
    c.fillText('พื้นที่วางโมดูล · ลากชิ้นส่วนจากชั้นวางมาวางได้เลย', 1 * s, (MD - 1.2) * s);
  });
  const matMesh = K.rbox(scene, MW, 0.08, MD, 0.3, new T.MeshStandardMaterial({ color: '#ffffff', map: matTex, roughness: 0.92 }), 0, -0.08, 2);
  matMesh.castShadow = false;
  const floor = new T.Mesh(new T.PlaneGeometry(800, 800), new T.MeshStandardMaterial({ color: '#8d8a84', roughness: 1 }));
  floor.rotation.x = -PI / 2; floor.position.y = -0.09; floor.receiveShadow = true; scene.add(floor); floorRef = floor; theme();

  await step('วางเบรดบอร์ด', 0.12);
  const model = (id, o) => window.MODELS.find((m) => m.id === id).build(o);
  const bb = model('breadboard'); bb.tick(0, 0, false); scene.add(bb.g);
  await step('ประกอบบอร์ด ESP32 บนบอร์ดขยายขา', 0.2);
  const DOCKX = -13.6;
  const dock = DOCK.build(); dock.g.position.set(DOCKX, 0, 0); scene.add(dock.g);
  const esp = model('esp32'); esp.g.position.set(DOCKX + DOCK.EX, dock.espY, 0); scene.add(esp.g); esp.api.power(1); esp.api.blue(0); esp.api.wifi(0, false);
  await step('เตรียมมัลติมิเตอร์', 0.28);
  const meter = model('meter', { noProbes: true }); const METER = V3(15.6, 0, 1.5); meter.g.position.copy(METER); scene.add(meter.g);
  meter.api.show('', 'V', false);
  [esp.g, dock.g, meter.g, bb.g].forEach((g) => g.traverse((m) => { m.userData.fixed = true; }));

  /* ---------------- เสียง ---------------- */
  let AC = null, mute = false; const osc = new Map();
  const audio = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; };
  const sound = (id, f) => {
    let o = osc.get(id);
    if (!f || mute || !AC) { if (o) { o.g.gain.setTargetAtTime(0, AC.currentTime, 0.01); o.f = 0; } return; }
    if (!o) { const g = AC.createGain(); g.gain.value = 0; g.connect(AC.destination); const s = AC.createOscillator(); s.type = 'square'; s.connect(g); s.start(); o = { s, g, f: 0 }; osc.set(id, o); }
    if (o.f !== f) { o.s.frequency.setTargetAtTime(f, AC.currentTime, 0.005); o.g.gain.setTargetAtTime(0.025, AC.currentTime, 0.01); o.f = f; }
  };
  const click = () => { if (!AC || mute) return; const b = AC.createBuffer(1, 600, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < 600; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 80); const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = 0.25; s.buffer = b; s.connect(g); g.connect(AC.destination); s.start(); };

  /* ---------------- สถานะของแซนด์บ็อกซ์ ---------------- */
  const parts = new Map(), wires = [], occ = new Map();
  let uidN = 1, wireN = 1, vsel = '3V3';
  const env = { light: 60, temp: 29, hum: 65, dist: 30, soil: 40, gas: 5, motion: false };
  /* ตำแหน่งสวิตช์เลือกย่านของมัลติมิเตอร์ (ตามเข็มนาฬิกา เริ่มจาก OFF) */
  const MPOS = [
    { k: 'OFF', n: 'OFF ปิดเครื่อง', note: 'หมุนสวิตช์ไปย่านที่ต้องการวัด' },
    { k: 'DCV', n: 'V⎓ แรงดันไฟตรง', note: 'วัดแรงดัน: วางสายวัดคร่อม (ขนาน) จุดที่วัด สายดำมักแตะ GND สายแดงแตะจุดที่ต้องการรู้แรงดัน' },
    { k: 'ACV', n: 'V~ แรงดันไฟสลับ', note: 'ใช้วัดไฟบ้าน 220 V~ วงจร ESP32 เป็นไฟตรงจึงอ่านได้ 0' },
    { k: 'OHM', n: 'Ω ความต้านทาน', note: 'วัดความต้านทาน: ตัดไฟวงจรก่อน แล้ววางสายวัดคร่อมอุปกรณ์' },
    { k: 'BEEP', n: '•))) ความต่อเนื่อง', note: 'เช็กสายขาด/ลัดวงจร: ถ้าสองจุดต่อถึงกัน (ต่ำกว่า 50 Ω) มิเตอร์จะร้องบี๊บ' },
    { k: 'DIODE', n: '▶| ทดสอบไดโอด', note: 'สายแดงแตะขาบวก (แอโนด) สายดำแตะขาลบ จะอ่านแรงดันตกคร่อมได้ ถ้ากลับขั้วจะขึ้น OL · LED จะติดหรี่ ๆ' },
    { k: 'HFE', n: 'hFE ทรานซิสเตอร์', note: 'ย่านนี้ใช้เสียบทรานซิสเตอร์ในช่องบนตัวมิเตอร์ (ยังไม่มีในแล็บนี้)' },
    { k: 'A10', n: '10A กระแสสูง', note: 'วัดกระแส: ย้ายสายแดงไปช่อง 10A แล้วต่อมิเตอร์อนุกรม (ถอดสายเส้นหนึ่งออก แล้วให้กระแสไหลผ่านมิเตอร์แทน)' },
    { k: 'MA', n: 'mA กระแส', note: 'วัดกระแสไม่เกิน 400 mA: ต่ออนุกรมเท่านั้น! ถ้าวางคร่อมแหล่งจ่ายฟิวส์ในมิเตอร์จะขาด' },
    { k: 'UA', n: 'µA กระแสต่ำ', note: 'วัดกระแสน้อยมาก ไม่เกิน 2000 µA ต่ออนุกรม' },
  ];
  const meterS = { pos: 1, red: null, black: null, hand: null, jack: 'V', fuseA: false, fuseM: false, ang: -0.2 * Math.PI };
  let handAt = null, hoverProbe = null, hoverKnob = false;
  const sharedMats = new Set([...Object.values(K.mat), ...Object.values(K.wire)]);
  const sharedGeos = new Set();
  const dispose = (o) => o.traverse((m) => { if (m.geometry && !sharedGeos.has(m.geometry)) m.geometry.dispose(); [].concat(m.material || []).forEach((mt) => { if (sharedMats.has(mt)) return; ['map', 'emissiveMap', 'metalnessMap'].forEach((k) => mt[k] && mt[k].dispose()); mt.dispose(); }); });
  const termGroup = new T.Group(); scene.add(termGroup);
  const proxyGeo = new T.SphereGeometry(0.16, 8, 6), proxyMat = new T.MeshBasicMaterial({ visible: false });
  sharedMats.add(proxyMat);
  const legProxyGeo = new T.CylinderGeometry(0.1, 0.1, 0.6, 8);
  sharedGeos.add(legProxyGeo);
  /* พื้นที่ชี้ของขาอุปกรณ์ (หนากว่าขาจริงให้ชี้ง่าย) */
  const legProxy = (parent, x, y, z, i) => { const m = new T.Mesh(legProxyGeo, proxyMat); m.position.set(x, y, z); m.userData.pin = i; parent.add(m); return m; };
  const addProxy = (parent, pos, term) => { const m = new T.Mesh(proxyGeo, proxyMat); m.position.copy(pos); m.userData.term = term; parent.add(m); return m; };
  const dockEnds = new Map(); dock.ends.forEach((e) => { dockEnds.set(e.id, e); addProxy(dock.g, e.pos, e.id); });
  /* พื้นที่คลิกของสวิตช์หมุนและช่องเสียบสายของมิเตอร์ */
  { const kp = new T.Mesh(new T.CylinderGeometry(1.75, 1.75, 1.0, 20), proxyMat); kp.position.set(0, 3.5, 1.65); kp.userData.knob = true; meter.g.add(kp);
    [['V', 1.45], ['A', -2.35], ['COM', -0.45]].forEach(([j, x]) => { const m = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 1.4, 12), proxyMat); m.position.set(x, 3.5, 5.25); m.userData.jack = j; meter.g.add(m); }); }

  /* ---------- ข้อมูลของ "จุดต่อ" (รู ขา ซ็อกเก็ต ขั้วสกรู) ---------- */
  const tmpM = new T.Matrix3();
  function term(id) {
    if (!id) return null;
    const h = BB.parse(id);
    if (h) return { id, pos: BB.pos(h[0], h[1]), dir: V3(0, 1, 0), kind: 'hole', name: 'รู ' + BB.name(h[0], h[1]), base: BB.net(h[0], h[1]), hole: h };
    if (id[0] === 'e') { const e = dockEnds.get(id); if (!e) return null; dock.g.updateMatrixWorld(); return { id, pos: e.pos.clone().applyMatrix4(dock.g.matrixWorld), dir: e.dir.clone(), kind: 'pin', name: 'บอร์ด ESP32: ' + e.n, base: e.node, col: e.col }; }
    const m = /^p:(\d+):(\d+)$/.exec(id); if (!m) return null;
    const pt = parts.get(+m[1]); if (!pt) return null; const i = +m[2];
    if (pt.def.mount === 'bb') { const hh = pt.holes[i]; return { id, pos: BB.pos(hh[0], hh[1]), dir: V3(0, 1, 0), kind: 'leg', name: pt.def.name + ': ' + pt.def.pins[i], base: id }; }
    const e = pt.ends[i]; pt.g.updateMatrixWorld();
    tmpM.getNormalMatrix(pt.g.matrixWorld);
    return { id, pos: e.pos.clone().applyMatrix4(pt.g.matrixWorld), dir: e.dir.clone().applyMatrix3(tmpM).normalize(), kind: e.kind, name: pt.def.name + ': ' + pt.def.pins[i], base: id, pt };
  }

  /* ================= ชิ้นส่วน ================= */
  function buildVis(pt) {
    if (pt.g) { scene.remove(pt.g); dispose(pt.g); }
    const v = pt.def.build(pt); pt.vis = v;
    pt.g = new T.Group(); pt.g.add(v.g);
    pt.legsG = null; pt.ends = null;
    if (pt.def.flex) { pt.legsG = new T.Group(); pt.g.add(pt.legsG); }
    if (pt.def.ends) pt.ends = pt.def.ends.map((e, i) => { const q = e.crimp ? K.crimp(v.g, e.pos, e.dir) : e; addProxy(pt.g, q.pos, `p:${pt.uid}:${i}`); return { pos: q.pos.clone(), dir: q.dir.clone(), kind: q.kind }; });
    if (pt.def.pinsLocal) pt.def.pinsLocal.forEach((q, i) => legProxy(v.g, q.x, q.y + 0.5, q.z, i));
    pt.g.traverse((m) => { m.userData.uid = pt.uid; });
    scene.add(pt.g);
    pt.rects = bodyRects(pt);
  }
  /* กันปักมั่ว: หาพื้นที่ที่ตัวถังอุปกรณ์บังรูบนเบรดบอร์ด (ตัวถังที่อยู่ต่ำกว่า 1.6 ซม. หัวสาย Dupont จะเสียบลงไปไม่ได้) */
  function bodyRects(pt) {
    if (pt.def.mount !== 'bb') return [];
    const g = pt.g, p0 = g.position.clone(), r0 = g.rotation.y, yb = pt.def.flex ? 0 : pt.def.yOff || 0, out = [], bx = new T.Box3(), S = 0.07;
    g.position.set(0, 0, 0); g.rotation.y = 0; g.updateMatrixWorld(true);
    const inLegs = (m) => { for (let o = m; o; o = o.parent) if (o === pt.legsG) return true; return false; };
    g.traverse((m) => {
      if (!m.isMesh || !m.geometry || m.userData.term || m.userData.pin !== undefined || m.userData.nopick || inLegs(m)) return;
      const mt = Array.isArray(m.material) ? m.material[0] : m.material;
      if (mt && (mt.visible === false || mt.blending === T.AdditiveBlending)) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      bx.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
      const lo = bx.min.y + yb; if (lo < 0.02 || lo > 1.6) return;
      const r = [bx.min.x + S, bx.max.x - S, bx.min.z + S, bx.max.z - S]; if (r[0] < r[1] && r[2] < r[3]) out.push(r);
    });
    g.position.copy(p0); g.rotation.y = r0; g.updateMatrixWorld(true);
    return out;
  }
  /* รูที่ตัวถังจะบังถ้าวางที่ตำแหน่งนี้ (ไม่นับรูของขาตัวเอง) */
  function coverOf(pt, holes, rot, gpos) {
    const out = new Set(); if (!pt.rects || !pt.rects.length) return out;
    let cen = gpos;
    if (!cen) { cen = V3(); holes.forEach((h) => cen.add(V3(BB.cx(h[0]), 0, BB.rz[clamp(h[1], 0, 13)]))); cen.multiplyScalar(1 / holes.length); }
    const th = (rot * PI) / 2, cs = Math.cos(th), sn = Math.sin(th), own = new Set(holes.map((h) => BB.id(h[0], h[1])));
    for (const [x0, x1, z0, z1] of pt.rects) {
      const xs = [], zs = [];
      [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, z]) => { xs.push(cen.x + x * cs + z * sn); zs.push(cen.z - x * sn + z * cs); });
      const ax0 = Math.min(...xs), ax1 = Math.max(...xs), az0 = Math.min(...zs), az1 = Math.max(...zs);
      const c0 = Math.max(0, Math.ceil((ax0 + 7.874) / BB.P)), c1 = Math.min(62, Math.floor((ax1 + 7.874) / BB.P));
      for (let c = c0; c <= c1; c++) for (let r = 0; r < 14; r++) { const z = BB.rz[r]; if (z < az0 || z > az1 || !BB.exists(c, r)) continue; const id = BB.id(c, r); if (!own.has(id)) out.add(id); }
    }
    return out;
  }
  const coveredBy = (id, except) => { for (const q of parts.values()) if (q.uid !== except && q.cover && q.cover.has(id)) return q; return null; };
  const rotG = (du, dv, r) => [[du, dv], [-dv, du], [-du, -dv], [dv, -du]][((r % 4) + 4) % 4];
  /* คำนวณตำแหน่งวาง: คืนรูที่ขาแต่ละขาลง และเหตุผลถ้าวางไม่ได้ */
  function fitBB(pt, c, r, rot) {
    const d = pt.def, out = { ok: true, holes: [], why: '' };
    if (d.flex) {
      d.fp.forEach(([du, dv]) => { const [a, b] = rotG(du, dv, rot); out.holes.push([c + a, r + b]); });
    } else {
      const q = new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), (rot * PI) / 2), p0 = d.pinsLocal[0].clone().applyQuaternion(q), base = BB.pos(c, r);
      out.gpos = V3(base.x - p0.x, BB.H + (d.yOff || 0), base.z - p0.z);
      d.pinsLocal.forEach((pl) => { const w = pl.clone().applyQuaternion(q).add(out.gpos); const h = BB.nearest(w.x, w.z, 0.07); out.holes.push(h || [-1, -1]); });
    }
    for (const h of out.holes) {
      if (!BB.exists(h[0], h[1])) { out.ok = false; out.why = 'ขาบางขาไม่ตรงรู หรือเลยขอบเบรดบอร์ด'; break; }
      const o = occ.get(BB.id(h[0], h[1])); if (o && o !== 'p' + pt.uid) { out.ok = false; out.why = 'มีขาอุปกรณ์หรือสายเสียบอยู่ในรูนั้นแล้ว'; break; }
    }
    if (out.ok) {
      /* ขาของตัวเองสองขาลงแถวเดียวกัน = ลัดวงจรตัวเอง (ยกเว้นขาที่ต่อถึงกันอยู่แล้วภายใน เช่น ปุ่มกดฝั่งเดียวกัน) */
      const nets = out.holes.map((h) => BB.net(h[0], h[1])), br = d.bridge || [];
      const linked = (i, j) => br.some((q) => q.includes(i) && q.includes(j));
      for (let i = 0; i < nets.length && out.ok; i++) for (let j = i + 1; j < nets.length; j++) if (nets[i] === nets[j] && !linked(i, j)) { out.ok = false; out.why = `${d.pins[i]} กับ ${d.pins[j]} ลงแถวที่ต่อถึงกัน = ลัดวงจรตัวเอง · กด R หมุน หรือย้ายให้ขาอยู่คนละแถว${d.bridge ? ' (ปุ่มกดต้องวางคร่อมร่องกลาง)' : ''}`; break; }
    }
    if (out.ok) for (const h of out.holes) { const q = coveredBy(BB.id(h[0], h[1]), pt.uid); if (q) { out.ok = false; out.why = `รู ${BB.name(h[0], h[1])} อยู่ใต้ตัว${q.def.name} เสียบขาไม่ได้`; break; } }
    if (out.ok) {
      out.cover = coverOf(pt, out.holes, rot, out.gpos);
      for (const id of out.cover) {
        const o = occ.get(id); if (o && o !== 'p' + pt.uid) { out.ok = false; out.why = o[0] === 'w' ? 'ตัวอุปกรณ์จะทับหัวสายที่เสียบอยู่ ย้ายสายออกก่อนหรือวางที่อื่น' : 'ตัวอุปกรณ์จะทับขาของอุปกรณ์อื่น'; break; }
        const q = coveredBy(id, pt.uid); if (q) { out.ok = false; out.why = `ตัวอุปกรณ์จะชนกับ${q.def.name}`; break; }
      }
    }
    return out;
  }
  function applyBB(pt, fit, rot) {
    pt.g.rotation.y = (rot * PI) / 2;
    if (pt.def.flex) {
      const ps = fit.holes.map((h) => (BB.exists(h[0], h[1]) ? BB.pos(h[0], h[1]) : V3(BB.cx(h[0]), BB.H, BB.rz[clamp(h[1], 0, 13)] ?? 0)));
      const cen = ps.reduce((a, b) => a.add(b), V3()).multiplyScalar(1 / ps.length);
      pt.g.position.set(cen.x, BB.H, cen.z);
      const q = new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), (-rot * PI) / 2);
      const loc = ps.map((p) => p.clone().sub(cen).setY(0).applyQuaternion(q));
      pt.legsG.children.slice().forEach((m) => { pt.legsG.remove(m); dispose(m); });
      pt.vis.legs(pt.legsG, loc);
      /* ระบุว่าชิ้นขาแต่ละชิ้นเป็นขาไหน (ดูจุดต่ำสุดของชิ้น เทียบกับตำแหน่งขา) */
      pt.legsG.traverse((m) => {
        m.userData.uid = pt.uid; if (!m.geometry || !m.geometry.attributes.position) return;
        const a = m.geometry.attributes.position; let lo = null, ly = 1e9; const v = V3();
        for (let k = 0; k < a.count; k += 3) { v.fromBufferAttribute(a, k).applyMatrix4(m.matrix); if (v.y < ly) { ly = v.y; lo = v.clone(); } }
        let bi = 0, bd = 1e9; loc.forEach((q, i) => { const d = Math.hypot(q.x - lo.x, q.z - lo.z); if (d < bd) { bd = d; bi = i; } }); m.userData.pin = bi;
      });
      loc.forEach((q, i) => { legProxy(pt.legsG, q.x, 0.28, q.z, i).userData.uid = pt.uid; });
    } else pt.g.position.copy(fit.gpos);
  }
  function occupy(pt, on) {
    if (pt.def.mount !== 'bb' || !pt.holes) return;
    pt.holes.forEach((h) => { const k = BB.id(h[0], h[1]); if (on) occ.set(k, 'p' + pt.uid); else if (occ.get(k) === 'p' + pt.uid) occ.delete(k); });
  }
  function createPart(id, at, rot = 0, props = {}, uid) {
    const def = D[id]; if (!def) return null;
    const pt = { uid: uid || uidN++, id, def, p: Object.assign({}, def.props, props), rot, at, st: {}, g: null };
    uidN = Math.max(uidN, pt.uid + 1);
    buildVis(pt);
    if (!place(pt, at, rot)) { scene.remove(pt.g); dispose(pt.g); return null; }
    parts.set(pt.uid, pt); netDirty = true;
    return pt;
  }
  function place(pt, at, rot) {
    if (pt.def.mount === 'bb') {
      const f = fitBB(pt, at[0], at[1], rot); if (!f.ok) return false;
      occupy(pt, false); pt.holes = f.holes; pt.cover = f.cover || new Set(); pt.at = at; pt.rot = rot; applyBB(pt, f, rot); occupy(pt, true);
    } else {
      pt.at = [at[0], at[1]]; pt.rot = rot; pt.g.position.set(at[0], 0, at[1]); pt.g.rotation.y = (rot * PI) / 2;
      wires.forEach((w) => { if (w.a.startsWith('p:' + pt.uid + ':') || w.b.startsWith('p:' + pt.uid + ':')) buildWire(w); });
    }
    netDirty = true; return true;
  }
  function removePart(pt) {
    occupy(pt, false);
    for (let i = wires.length - 1; i >= 0; i--) { const w = wires[i]; if (w.a.startsWith('p:' + pt.uid + ':') || w.b.startsWith('p:' + pt.uid + ':')) removeWire(w); }
    ['red', 'black'].forEach((k) => { if (meterS[k] && meterS[k].startsWith('p:' + pt.uid + ':')) meterS[k] = null; });
    sound(pt.uid, 0); scene.remove(pt.g); dispose(pt.g); parts.delete(pt.uid);
    if (sel === pt) select(null);
    netDirty = true;
  }

  /* ================= สายจัมเปอร์ ================= */
  const WCOL = { red: 'แดง', black: 'ดำ', yellow: 'เหลือง', green: 'เขียว', blue: 'น้ำเงิน', orange: 'ส้ม', white: 'ขาว', brown: 'น้ำตาล' };
  let wcol = 'red';
  const capMat = new T.MeshStandardMaterial({ color: '#3a3a3d', roughness: 0.4 });
  function plug(g, t, mt) {
    const d = t.dir.clone().normalize(), q = new T.Group();
    q.position.copy(t.pos); q.quaternion.setFromUnitVectors(V3(0, 1, 0), d); g.add(q);
    if (t.kind === 'hole' || t.kind === 'socket') {
      K.box(q, 0.064, 0.55, 0.064, K.mat.gold, 0, -0.5, 0);
      K.rbox(q, 0.25, 0.9, 0.25, 0.03, K.mat.blkG, 0, 0.03, 0);
      K.box(q, 0.14, 0.26, 0.01, capMat, 0, 0.4, 0.125);
      return t.pos.clone().add(d.multiplyScalar(0.93));
    }
    if (t.kind === 'screw') {
      K.cyl(q, 0.035, 0.035, 0.55, K.mat.copper, 0, -0.5, 0, 10);
      return t.pos.clone().add(d.multiplyScalar(0.05));
    }
    K.rbox(q, 0.25, 1.4, 0.25, 0.03, K.mat.blkG, 0, -0.55, 0);
    K.box(q, 0.14, 0.32, 0.01, capMat, 0, 0.25, 0.125);
    K.box(q, 0.1, 0.01, 0.1, K.mat.hole, 0, -0.555, 0);
    return t.pos.clone().add(d.multiplyScalar(0.85));
  }
  function wirePath(s1, d1, s2, d2) {
    const L = s1.distanceTo(s2), k = clamp(L * 0.38, 0.7, 6);
    const c1 = s1.clone().add(d1.clone().multiplyScalar(k)), c2 = s2.clone().add(d2.clone().multiplyScalar(k));
    const bz = new T.CubicBezierCurve3(s1, c1, c2, s2), pts = bz.getPoints(48);
    pts.forEach((p, i) => { if (i > 1 && i < pts.length - 2) p.y = Math.max(p.y, 0.07); });
    return new T.CatmullRomCurve3(pts);
  }
  function buildWire(w) {
    if (w.g) { scene.remove(w.g); dispose(w.g); }
    const A = term(w.a), B = term(w.b); if (!A || !B) return;
    const g = new T.Group(), mt = K.wire[w.col] || K.wire.red;
    const s1 = plug(g, A, mt), s2 = plug(g, B, mt);
    const cur = wirePath(s1, A.dir.clone().normalize(), s2, B.dir.clone().normalize());
    const tube = K.sh(new T.Mesh(new T.TubeGeometry(cur, 72, 0.055, 8, false), mt)); g.add(tube);
    w.cur = cur; w.s1 = s1; w.s2 = s2;
    g.traverse((m) => { m.userData.wire = w.id; });
    w.g = g; scene.add(g);
  }
  const holeOf = (t) => (BB.parse(t) ? t : null);
  function addWire(a, b, col, id) {
    const w = { id: id || wireN++, a, b, col }; wireN = Math.max(wireN, w.id + 1);
    [a, b].forEach((t) => occ.set(t, 'w' + w.id));
    wires.push(w); buildWire(w); netDirty = true; return w;
  }
  function removeWire(w) {
    const i = wires.indexOf(w); if (i < 0) return;
    wires.splice(i, 1); [w.a, w.b].forEach((t) => { if (occ.get(t) === 'w' + w.id) occ.delete(t); });
    scene.remove(w.g); dispose(w.g); netDirty = true;
  }

  /* ================= วงจร: รวมโหนด สร้างองค์ประกอบ แก้สมการ ================= */
  let netDirty = true, solDirty = true, uf = null, sol = null, drivenSet = new Set(), mem = {}, elemById = new Map();
  const nodeOfBase = (b) => uf.find(b);
  function buildNet() {
    uf = new S.UF();
    ['GND', '3V3', '5V', 'VROW'].forEach((n) => uf.find(n));
    uf.union('VROW', vsel);
    parts.forEach((pt) => { if (pt.def.mount === 'bb') pt.holes.forEach((h, i) => uf.union(`p:${pt.uid}:${i}`, BB.net(h[0], h[1]))); });
    wires.forEach((w) => { const A = term(w.a), B = term(w.b); if (A && B) uf.union(A.base, B.base); });
    netDirty = false; solDirty = true;
  }
  const nodeOf = (key) => { if (netDirty) buildNet(); return uf.find(key); };
  const pinNode = (pt, i) => nodeOf(`p:${pt.uid}:${i}`);
  let rt = null, running = false;
  function elements(V, m) {
    const E = [{ t: 'V', id: 'esp:3v3', a: nodeOf('3V3'), b: 'GND', v: 3.3, r: 0.25 }, { t: 'V', id: 'esp:5v', a: nodeOf('5V'), b: 'GND', v: 5.0, r: 0.3 },
      { t: 'R', id: 'esp:ledr', a: nodeOf('G2'), b: 'esp:led', r: 1000 }, { t: 'D', id: 'esp:led', a: 'esp:led', k: 'GND', vf: 2.6, rs: 30 }];
    if (rt && running) rt.gpio.forEach((s, p) => {
      const n = nodeOf('G' + p);
      if (s.mode === 'OUT') E.push({ t: 'V', id: 'gpio:' + p, a: n, b: 'GND', v: 3.3 * (s.pwm != null ? s.pwm : s.out), r: 30 });
      else if (s.mode === 'SERVO') E.push({ t: 'V', id: 'gpio:' + p, a: n, b: 'GND', v: 0.25, r: 30 });
      else if (s.mode === 'PU') E.push({ t: 'R', id: 'pu:' + p, a: n, b: nodeOf('3V3'), r: 45000 });
      else if (s.mode === 'PD') E.push({ t: 'R', id: 'pd:' + p, a: n, b: 'GND', r: 45000 });
    });
    parts.forEach((pt) => { const n = (i) => pinNode(pt, i); try { E.push(...pt.def.elems(pt, n, env, V, m)); } catch (e) { console.error(e); } });
    E.forEach((e) => { if (e.a === e.b && e.t === 'R' && e.r < 0.1) e.r = 0.1; });
    /* มัลติมิเตอร์เป็นส่วนหนึ่งของวงจร: ย่านแรงดัน 10 MΩ · ย่านกระแสเป็นตัวต้านทานชันต์ค่าต่ำ · ทดสอบไดโอดจ่ายกระแสราว 1 mA */
    const tr = meterS.red && term(meterS.red), tb = meterS.black && term(meterS.black);
    if (tr && tb) {
      const a = nodeOf(tr.base), b = nodeOf(tb.base), P = MPOS[meterS.pos].k;
      if (a !== b) {
        if (meterS.jack === 'A') { if (!meterS.fuseA) E.push({ t: 'R', id: 'meter', a, b, r: 0.02 }); }
        else if (P === 'MA' || P === 'UA') { if (!meterS.fuseM) E.push({ t: 'R', id: 'meter', a, b, r: P === 'MA' ? 1 : 100 }); }
        else if (P === 'DCV' || P === 'ACV') E.push({ t: 'R', id: 'meter', a, b, r: 1e7 });
        else if (P === 'DIODE') E.push({ t: 'V', id: 'meter', a, b, v: 2.9, r: 2600 });
      }
    }
    /* ไดโอดป้องกันภายในขา GPIO (ต่อขึ้น 3V3) ใส่เฉพาะขาที่มีอะไรต่ออยู่ */
    const used = new Set(); E.forEach((e) => { used.add(e.a); used.add(e.b); if (e.k) used.add(e.k); });
    const v3 = nodeOf('3V3');
    for (const p of S.GPIOS) { const g = nodeOf('G' + p); if (used.has(g) && g !== v3 && g !== 'GND') E.push({ t: 'D', id: 'clamp:' + p, a: g, k: v3, vf: 0.55, rs: 40 }); }
    return E;
  }
  function solve() {
    if (netDirty) buildNet();
    if (!solDirty && sol) return sol;
    sol = S.solve(elements, mem);
    elemById = new Map(sol.elems.map((e) => [e.id, e]));
    drivenSet = S.driven(sol);
    solDirty = false;
    return sol;
  }
  const dirty = () => { solDirty = true; if (typeof flow !== 'undefined') flow.at = -1; };
  const Vn = (n) => (sol ? sol.v(n) : 0);
  const In = (id) => { const e = elemById.get(id); return e ? e.i || 0 : 0; };
  /* ขาของอุปกรณ์ "ต่อถึง" ขา GPIO: อยู่โหนดเดียวกัน หรือคั่นด้วยตัวต้านทานไม่เกิน 2.2 kΩ */
  function linked(node, gpio) {
    const g = nodeOf('G' + gpio); if (node === g) return true;
    if (!sol) return false;
    return sol.elems.some((e) => e.t === 'R' && e.r <= 2200 && ((e.a === node && e.b === g) || (e.b === node && e.a === g)));
  }

  /* ---------- สิ่งที่ตัวรันโค้ดเรียกใช้ ---------- */
  const warnings = new Map();
  const warn = (key, msg) => { warnings.set(key, { msg, t: performance.now() }); };
  const W = {
    solve, net: (k) => nodeOf(k), V: (k) => Vn(nodeOf(k)), isDriven: (k) => { solve(); return drivenSet.has(nodeOf(k)); },
    env, serial: (s) => serialOut(s), warn: (k, m) => warn('rt:' + k, m), onChange: () => dirty(),
    findModule(type, pin, gpio) { solve(); for (const pt of parts.values()) if (pt.id === 'dht11' && Vn(pinNode(pt, 1)) - Vn(pinNode(pt, 2)) >= 3 && linked(pinNode(pt, 0), gpio)) return pt; return null; },
    findI2C(type) { solve(); for (const pt of parts.values()) if (pt.id === type) { const [g, v, sda, scl] = type === 'oled' ? [0, 1, 3, 2] : [0, 1, 2, 3]; if (Vn(pinNode(pt, v)) - Vn(pinNode(pt, g)) >= 2.8 && linked(pinNode(pt, sda), rt.sda) && linked(pinNode(pt, scl), rt.scl)) return pt; } return null; },
    pulse(p) {
      solve();
      const hs = [...parts.values()].filter((pt) => pt.id === 'hcsr04');
      if (!hs.length) { W.warn('nous', `pulseIn(${p}) ไม่พบเซนเซอร์ HC-SR04 ในวงจร`); return 0; }
      for (const pt of hs) {
        if (!linked(pinNode(pt, 2), p)) continue;
        const vcc = Vn(pinNode(pt, 0)) - Vn(pinNode(pt, 3));
        if (vcc < 4.5) { W.warn('uspow', `HC-SR04 ได้ไฟเลี้ยง ${vcc.toFixed(1)} V ไม่พอ (ต้องการ 5 V) pulseIn จึงได้ 0`); return 0; }
        const trig = pinNode(pt, 1); let ok = false;
        rt.gpio.forEach((s, q) => { if (s.mode === 'OUT' && nodeOf('G' + q) === trig) ok = true; });
        if (!ok) { W.warn('ustrig', 'ขา Trig ของ HC-SR04 ไม่ได้ต่อกับขา GPIO ที่ตั้งเป็น OUTPUT จึงไม่มีการยิงคลื่น'); return 0; }
        pt.st.lastPing = clock;
        pt.st.echo = true; dirty(); solve(); const vin = Vn(nodeOf('G' + p)); pt.st.echo = false; dirty();
        if (vin > 3.6) W.warn('us5v' + p, `ขา Echo ส่ง ${vin.toFixed(1)} V เข้า GPIO${p} เกิน 3.3 V ใช้งานจริงควรแบ่งแรงดันด้วย R 1 kΩ + 2 kΩ`);
        const d = env.dist; return d > 400 ? 0 : d * 58.3 * (0.99 + Math.random() * 0.02);
      }
      W.warn('usecho', `ขา Echo ของ HC-SR04 ไม่ได้ต่อกับ GPIO${p} ตามที่สั่ง pulseIn(${p}, HIGH)`); return 0;
    },
  };

  /* ---------- บริบทที่ส่งให้ชิ้นส่วนแต่ละชิ้นอัปเดตภาพ ---------- */
  let clock = 0;
  const C = {
    t: 0, dt: 0, env, mem, rt: null,
    V: Vn, I: In, n: (pt, i) => pinNode(pt, i),
    warn: (pt, msg) => warn('pt:' + pt.uid + msg.slice(0, 12), msg),
    event(pt, k) { if (k === 'burn') { netDirty = true; toast('LED ไหม้! กระแสเกินพิกัด', 'bad'); } },
    i2c: (pt, sda, scl) => rt && running && linked(pinNode(pt, sda), rt.sda) && linked(pinNode(pt, scl), rt.scl),
    linked, isDriven: (n) => drivenSet.has(n), click, dirty,
    sound: (id, f) => sound(id, f),
    toneOn(pt, i) { if (!rt || !running) return 0; for (const [p, f] of rt.tones) if (linked(pinNode(pt, i), p)) return f; return 0; },
  };

  /* ================= ภาพสามมิติ: ไฮไลต์ ผี (ghost) และสายตัวอย่าง ================= */
  const hiMat = new T.MeshBasicMaterial({ color: '#2fe07a', transparent: true, opacity: 0.55, depthWrite: false });
  const badMat = new T.MeshBasicMaterial({ color: '#ff4b3e', transparent: true, opacity: 0.7, depthWrite: false });
  const holeHi = new T.InstancedMesh(new T.PlaneGeometry(0.2, 0.2).rotateX(-PI / 2), hiMat, 80); holeHi.count = 0; holeHi.renderOrder = 3; scene.add(holeHi);
  const tgtHi = new T.InstancedMesh(new T.PlaneGeometry(0.22, 0.22).rotateX(-PI / 2), hiMat, 8); tgtHi.count = 0; tgtHi.renderOrder = 4; scene.add(tgtHi);
  [holeHi, tgtHi].forEach((m) => { m.raycast = () => {}; m.frustumCulled = false; });
  const pinHi = new T.Mesh(new T.SphereGeometry(0.15, 16, 12), new T.MeshBasicMaterial({ color: '#2fe07a', transparent: true, opacity: 0.6, depthWrite: false })); pinHi.visible = false; pinHi.raycast = () => {}; scene.add(pinHi);
  const mx4 = new T.Matrix4();
  function showStrip(h) {
    if (!h) { holeHi.count = 0; return; }
    const list = BB.strip(h[0], h[1]); holeHi.count = list.length;
    list.forEach(([c, r], i) => { mx4.makeTranslation(BB.cx(c), BB.H + 0.006, BB.rz[r]); holeHi.setMatrixAt(i, mx4); });
    holeHi.instanceMatrix.needsUpdate = true;
  }
  function showTargets(holes, ok) {
    tgtHi.material = ok ? hiMat : badMat; tgtHi.count = 0;
    (holes || []).forEach((h) => { if (!BB.exists(h[0], h[1])) return; mx4.makeTranslation(BB.cx(h[0]), BB.H + 0.008, BB.rz[h[1]]); tgtHi.setMatrixAt(tgtHi.count++, mx4); });
    tgtHi.instanceMatrix.needsUpdate = true;
  }
  let pending = null, pendLine = null;
  function previewWire(toPos) {
    if (pendLine) { scene.remove(pendLine); dispose(pendLine); pendLine = null; }
    if (!pending || !toPos) return;
    const A = term(pending);
    const s1 = A.pos.clone().add(A.dir.clone().multiplyScalar(A.kind === 'hole' ? 0.93 : 0.85));
    const end = toPos.clone(), d2 = V3(0, 1, 0);
    const cur = wirePath(s1, A.dir.clone().normalize(), end.clone().add(V3(0, 0.6, 0)), d2);
    pendLine = new T.Mesh(new T.TubeGeometry(cur, 48, 0.05, 6, false), new T.MeshStandardMaterial({ color: K.wire[wcol].color, transparent: true, opacity: 0.65, roughness: 0.4 }));
    pendLine.raycast = () => {}; scene.add(pendLine);
  }

  /* ---------- สายวัดมัลติมิเตอร์ ---------- */
  const probeG = new T.Group(); scene.add(probeG);
  const JACKP = { V: V3(1.45, 3.05, 5.25), A: V3(-2.35, 3.05, 5.25), COM: V3(-0.45, 3.05, 5.25) };
  const REST = { red: V3(15.4, 0.25, 10.3), black: V3(14.5, 0.25, 11.2) };
  const ringMat = new T.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0.85, depthTest: false });
  function buildProbes() {
    probeG.children.slice().forEach((m) => { probeG.remove(m); dispose(m); });
    ['red', 'black'].forEach((k) => {
      const pm = M(k === 'red' ? '#c8231b' : '#1c1c1f', 0.35);
      if (hoverProbe === k || meterS.hand === k) pm.emissive.set(k === 'red' ? '#ff5a4a' : '#5a6070'), pm.emissiveIntensity = 0.35;
      const jack = (k === 'red' ? JACKP[meterS.jack] : JACKP.COM).clone().add(METER);
      K.cyl(probeG, 0.24, 0.2, 0.75, pm, jack.x, jack.y, jack.z, 24);
      const held = meterS.hand === k;
      const t = !held && meterS[k] && term(meterS[k]);
      let tip, up;
      if (held && handAt) { tip = handAt.clone().add(V3(0, 0.35, 0)); up = V3(k === 'red' ? 0.3 : -0.3, 1, 0.5).normalize(); }
      else if (t) { tip = t.pos.clone(); if (t.kind === 'hole') tip.y -= 0.12; if (t.kind === 'leg') tip.y += 0.3; up = t.dir.clone().multiplyScalar(0.55).add(V3(k === 'red' ? 0.35 : -0.35, 0.75, 0.55)).normalize(); }
      else { tip = REST[k].clone(); up = V3(k === 'red' ? 0.95 : 0.9, 0.12, k === 'red' ? -0.3 : -0.35).normalize(); if (held) { tip.y += 1.6; up = V3(0.2, 1, 0.4).normalize(); } }
      const q = new T.Group(); q.position.copy(tip); q.quaternion.setFromUnitVectors(V3(0, 1, 0), up); probeG.add(q);
      K.cyl(q, 0.03, 0.012, 0.75, K.mat.steel, 0, 0, 0, 10);
      K.lathe(q, [[0, 0.7], [0.12, 0.72], [0.2, 0.95], [0.34, 1.0], [0.34, 1.1], [0.18, 1.15], [0.2, 2.6], [0.12, 2.75], [0, 2.75]], pm, 0, 0, 0, 24);
      const tail = V3(0, 2.75, 0).applyQuaternion(q.quaternion).add(tip);
      K.tube(probeG, [[jack.x, jack.y + 0.75, jack.z], [jack.x, jack.y + 1.6, jack.z + 0.6], [(jack.x + tail.x) / 2, Math.max(tail.y, jack.y) + 0.8, (jack.z + tail.z) / 2 + 1.5], [tail.x + up.x * 0.8, tail.y + up.y * 0.8, tail.z + up.z * 0.8], [tail.x, tail.y, tail.z]], 0.07, pm, { raw: true });
      if (held) { const r = new T.Mesh(new T.TorusGeometry(0.42, 0.05, 8, 32), ringMat); r.rotation.x = PI / 2; r.position.copy(tip).setY(tip.y - 0.3); r.renderOrder = 5; probeG.add(r); }
      probeG.traverse((m) => { if (m.isMesh) m.raycast = () => {}; });
      /* พื้นที่คลิกของปากกาวัด (ใหญ่กว่าตัวจริงให้คลิกง่าย) */
      const px = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 3.2, 8), proxyMat); px.position.y = 1.5; px.userData.probe = k; q.add(px);
      const pj = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 1.6, 8), proxyMat); pj.position.copy(jack).setY(jack.y + 0.6); pj.userData.probe = k; probeG.add(pj);
    });
  }
  buildProbes();

  /* ================= การเลือก การลาก การต่อสาย ================= */
  const ray = new T.Raycaster(), ndc = new T.Vector2(), boardPlane = new T.Plane(V3(0, 1, 0), -BB.H), groundPlane = new T.Plane(V3(0, 1, 0), 0);
  const tipEl = $('#tip');
  let mode = 'select', sel = null, ghost = null, drag = null, down = null, hoverTerm = null, hoverPart = null;
  const setNdc = (e) => { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); };
  const partObjs = () => { const a = []; parts.forEach((pt) => a.push(pt.g)); return a; };
  function pick(e) {
    setNdc(e);
    const res = { term: null, part: null, wire: null, ground: null, board: null, point: null, probe: null, knob: false, jack: null, esp: null, pin: -1 };
    res.ground = ray.ray.intersectPlane(groundPlane, V3());
    const ph = ray.intersectObject(probeG, true)[0];
    const objs = [dock.g, ...partObjs(), ...wires.map((w) => w.g).filter(Boolean), bb.g, esp.g, meter.g];
    const hits = ray.intersectObjects(objs, true).filter((h) => !h.object.userData.nopick && h.object.visible !== false && !(h.object.material && h.object.material.blending === T.AdditiveBlending) && !h.object.isSprite);
    const first = hits[0];
    if (ph && (!first || ph.distance < first.distance + 0.3)) { res.probe = ph.object.userData.probe; return res; }
    if (first && first.object.userData.knob) { res.knob = true; return res; }
    if (first && first.object.userData.jack) { res.jack = first.object.userData.jack; return res; }
    const proxy = hits.find((h) => h.object.userData.term && (!first || h.distance < first.distance + 0.6));
    if (proxy) res.term = proxy.object.userData.term;
    const solid = hits.find((h) => !h.object.userData.term);
    if (solid) {
      let o = solid.object; while (o && o.userData.uid === undefined && o.userData.wire === undefined && !o.userData.fixed) o = o.parent;
      if (o && o.userData.uid !== undefined && !res.term) {
        res.part = parts.get(o.userData.uid); res.point = solid.point;
        /* ถ้ามีขาอยู่ใกล้ ๆ หลังตัวถัง ให้ถือว่าชี้ที่ขา */
        const lp = hits.find((h) => h.object.userData.pin !== undefined && h.object.userData.uid === o.userData.uid && h.distance < solid.distance + 0.9);
        res.pin = pinAt(res.part, lp || solid);
      }
      if (!res.term && !res.part && o && o.userData.fixed) res.esp = espPinAt(solid.point);
      if (o && o.userData.wire !== undefined && !res.term) res.wire = wires.find((w) => w.id === o.userData.wire);
    }
    const bp = ray.ray.intersectPlane(boardPlane, V3());
    if (bp && !res.term && Math.abs(bp.x) < 8.3 && Math.abs(bp.z) < 2.75) {
      const behind = solid && solid.distance < ray.ray.origin.distanceTo(bp) - 0.05 && (solid.object.userData.uid !== undefined || solid.object.userData.wire !== undefined);
      const h = BB.nearest(bp.x, bp.z, 0.16);
      if (h && !behind) { res.board = h; res.term = BB.id(h[0], h[1]); res.part = null; res.wire = null; }
      else if (!behind) res.part = null;
    }
    return res;
  }
  /* หาว่าจุดที่ชี้อยู่บนขาไหนของอุปกรณ์ */
  const segD = (p, a, b) => { const ab = b.clone().sub(a), t = clamp(p.clone().sub(a).dot(ab) / Math.max(1e-9, ab.lengthSq()), 0, 1); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
  function pinAt(pt, hit) {
    if (!pt || !hit) return -1;
    if (hit.object.userData.pin !== undefined) return hit.object.userData.pin;
    if (pt.def.flex) return -1;
    let best = -1, bd = 0.26;
    (pt.def.pins || []).forEach((_, i) => {
      const t = term(`p:${pt.uid}:${i}`); if (!t) return;
      const a = t.kind === 'leg' ? t.pos.clone().add(V3(0, -0.1, 0)) : t.pos.clone().addScaledVector(t.dir, -1.6);
      const b = t.kind === 'leg' ? t.pos.clone().add(V3(0, 0.75, 0)) : t.pos.clone().addScaledVector(t.dir, 0.15);
      const d = segD(hit.point, a, b) - (t.kind === 'screw' ? 0.25 : 0);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  /* ขาของบอร์ด ESP32 (หัวเสียบสองแถวบนบอร์ดขยายขา) */
  function espPinAt(point) {
    const l = dock.g.worldToLocal(point.clone());
    if (Math.abs(Math.abs(l.z) - 1.27) > 0.34) return null;
    const i = Math.round((DOCK.EX + 2.286 - l.x) / 0.254); if (i < 0 || i > 18) return null;
    const J = l.z > 0 ? 'J2' : 'J3';
    return { lb: S[J][i], J, i };
  }
  const TH = { red: 'แดง', black: 'ดำ' };
  const pinDesc = (pt, i) => (pt && pt.def.pinInfo && pt.def.pinInfo[i]) || '';
  const voltTag = (node) => (sol ? `<small class="v">${F.V(Vn(nodeOf(node)))}</small>` : '');
  /* กระแสที่ขา: บวก = ไหลออกจากขาเข้าวงจร (ขาอุปกรณ์) หรือบอร์ดจ่ายออก (ขาบอร์ด) */
  const ampTag = (k, who) => { if (!sol) return ''; const i = pinFlow(k); if (Math.abs(i) < 1e-6) return ''; return `<small class="v">กระแส ${F.I(Math.abs(i))} ${who === 'บอร์ด' ? (i > 0 ? 'บอร์ดจ่ายออก' : 'ไหลเข้าบอร์ด') : i > 0 ? 'ไหลออกจากขานี้' : 'ไหลเข้าขานี้'}</small>`; };
  function wireTip(w) {
    const A = term(w.a), B = term(w.b); let s = `สายจัมเปอร์${WCOL[w.col]}<small>${esc(A.name)} ↔ ${esc(B.name)}</small>`;
    if (!sol) return s;
    const f = wireFlow(w);
    s += `<small class="v">${F.V(Vn(nodeOf(A.base)))} · ${f ? 'กระแส ' + F.I(f.i) : 'ไม่มีกระแสไหล'}</small>`;
    if (f) s += `<small>ไหลจาก ${esc((term(f.from) || A).name.replace(/^บอร์ด ESP32: /, 'ESP32 '))} ไป ${esc((term(f.to) || B).name.replace(/^บอร์ด ESP32: /, 'ESP32 '))}</small>`;
    return s;
  }
  function termLabel(t) {
    const x = term(t); if (!x) return '';
    let s = esc(x.name), d = '';
    const m = /^e:(J2|J3):(\d+):([SVG])$/.exec(t);
    if (m) {
      const lb = S[m[1]][+m[2]];
      s = m[3] === 'S' ? `ขา ${esc(PININFO.espName(lb))} ของ ESP32 <small>แถว S (สัญญาณ) บนบอร์ดขยายขา</small>` : m[3] === 'V' ? `ขา V ข้างขา ${esc(lb)}` : `ขา G ข้างขา ${esc(lb)}`;
      d = m[3] === 'S' ? PININFO.esp(lb) : m[3] === 'V' ? `ไฟเลี้ยง ${vsel === '5V' ? '5 V' : '3.3 V'} สำหรับโมดูลที่ใช้สาย 3 เส้น (S V G) · เปลี่ยนได้ที่จัมเปอร์สีเหลือง` : 'กราวด์ 0 V';
    } else if (/^e:P:/.test(t)) d = x.base === 'GND' ? 'กราวด์ 0 V' : x.base === '5V' ? 'ไฟ 5 V จาก USB สำหรับโมดูล 5 V' : 'ไฟ 3.3 V สำหรับเซนเซอร์ทั่วไป';
    else { const pm = /^p:(\d+):(\d+)$/.exec(t); if (pm) d = pinDesc(parts.get(+pm[1]), +pm[2]); }
    if (d) s += `<small>${esc(d)}</small>`;
    if (x.hole) s += `<small>${esc(BB.stripName(x.hole[0], x.hole[1]))}</small>`;
    if (x.hole && !occ.get(t)) { const q = coveredBy(t); if (q) s += `<small class="no">อยู่ใต้ตัว${esc(q.def.name)} เสียบไม่ได้</small>`; }
    const o = occ.get(t);
    if (o && o[0] === 'p') { const pt = parts.get(+o.slice(1)); const i = pt.holes.findIndex((h) => BB.id(h[0], h[1]) === t); s += `<small>มีขา ${esc(pt.def.name)}: ${esc(pt.def.pins[i])} เสียบอยู่${pinDesc(pt, i) ? ' · ' + esc(pinDesc(pt, i)) : ''}</small>`; }
    return s + voltTag(x.base);
  }
  const JACKTIP = {
    V: 'ช่อง VΩmA<small>เสียบสายแดงช่องนี้เมื่อวัดแรงดัน ความต้านทาน ไดโอด และกระแสไม่เกิน 400 mA · คลิกเพื่อย้ายสายแดงมาช่องนี้</small>',
    A: 'ช่อง 10A<small>เสียบสายแดงช่องนี้เฉพาะตอนวัดกระแสสูง (ย่าน 10A) · ห้ามวัดแรงดันจากช่องนี้ · คลิกเพื่อย้ายสายแดงมาช่องนี้</small>',
    COM: 'ช่อง COM<small>สายดำเสียบช่องนี้เสมอ ไม่ว่าจะวัดอะไร</small>',
  };
  function hover(e) {
    if (drag || ghost) return;
    const p = pick(e);
    hoverTerm = p.term; hoverPart = p.part; hoverKnob = p.knob;
    let rebuild = false;
    if (hoverProbe !== p.probe) { hoverProbe = p.probe; rebuild = true; }
    const t = p.term && term(p.term);
    const legT = !t && p.part && p.pin >= 0 ? term(`p:${p.part.uid}:${p.pin}`) : null;
    showStrip(t && t.hole ? t.hole : legT && p.part.holes ? p.part.holes[p.pin] : null);
    const hp = t ? t.pos.clone() : legT ? legT.pos.clone().add(V3(0, legT.kind === 'leg' ? 0.3 : 0, 0)) : null;
    pinHi.visible = !!((t && !t.hole) || legT); if (pinHi.visible) pinHi.position.copy(hp);
    if (pending) previewWire(t ? t.pos : p.ground);
    if (mode === 'meter' && meterS.hand) {
      const at = hp || (p.ground && p.ground.clone().setY(0.4));
      if (at && (!handAt || handAt.distanceTo(at) > 0.08)) { handAt = at; rebuild = true; }
    }
    if (rebuild) buildProbes();
    let html = '';
    if (p.probe) html = `ปากกาวัดสาย${p.probe === 'red' ? 'แดง (+)' : 'ดำ (COM)'}<small>คลิกเพื่อหยิบ แล้วคลิกจุดที่ต้องการวัด (รูบนเบรดบอร์ด ขาอุปกรณ์ หรือขาบอร์ด)</small>`;
    else if (p.knob) html = `สวิตช์เลือกย่าน: ${esc(MPOS[meterS.pos].n)}<small>คลิกเพื่อหมุนตามเข็มทีละช่อง (Shift+คลิก หมุนทวนเข็ม) · ลากวนเป็นวงกลม หรือเลื่อนล้อเมาส์เพื่อหมุน</small>`;
    else if (p.jack) html = JACKTIP[p.jack];
    else if (t) html = termLabel(p.term);
    else if (legT) html = `${esc(p.part.def.name)}: ${esc(p.part.def.pins[p.pin])}` + (pinDesc(p.part, p.pin) ? `<small>${esc(pinDesc(p.part, p.pin))}</small>` : '') + voltTag(legT.base) + ampTag(`p:${p.part.uid}:${p.pin}`, 'ขานี้');
    else if (p.esp) html = `ESP32 ขา ${esc(PININFO.espName(p.esp.lb))}<small>${esc(PININFO.esp(p.esp.lb))}</small>` + voltTag(S.labelNode(p.esp.lb)) + ampTag('hub:' + S.labelNode(p.esp.lb), 'บอร์ด');
    else if (p.part) html = esc(p.part.def.name) + `<small>${esc(p.part.def.tip || '')}</small><small>ชี้ที่ขาเพื่อดูหน้าที่ของแต่ละขา</small>`;
    else if (p.wire) html = wireTip(p.wire);
    if (html) { tipEl.innerHTML = html; tipEl.hidden = false; const r = stage.getBoundingClientRect(); tipEl.style.left = clamp(e.clientX - r.left + 14, 4, r.width - 290) + 'px'; tipEl.style.top = clamp(e.clientY - r.top + 16, 4, r.height - 120) + 'px'; }
    else tipEl.hidden = true;
    cv.style.cursor = p.probe || p.knob || p.jack ? 'pointer' : t || p.esp || (legT && mode === 'meter') ? 'crosshair' : p.part ? (mode === 'delete' ? 'not-allowed' : 'grab') : p.wire && mode === 'delete' ? 'not-allowed' : 'default';
  }

  /* วางชิ้นส่วนใหม่จากชั้นวาง */
  function startPlace(id) {
    cancelAll();
    const def = D[id], pt = { uid: uidN++, id, def, p: Object.assign({}, def.props), rot: 0, st: {}, g: null };
    buildVis(pt); pt.g.visible = false; ghost = { pt, isNew: true, ok: false };
    setMode('select'); hint(def.mount === 'bb' ? `เลื่อนไปวางบนเบรดบอร์ดแล้วคลิก · กด R เพื่อหมุน · Esc ยกเลิก` : `คลิกบนแผ่นรองเพื่อวาง ${def.name} · กด R เพื่อหมุน · Esc ยกเลิก`);
  }
  function moveGhost(e) {
    const gh = ghost, pt = gh.pt, p = pick(e);
    if (pt.def.mount === 'bb') {
      setNdc(e); const bp = ray.ray.intersectPlane(boardPlane, V3()); let h = bp && BB.nearest(bp.x, bp.z, 0.4);
      if (h && pt.def.flex) { /* จุดอ้างอิงคือขาแรก ให้เมาส์อยู่กลางชิ้น */ const fp = pt.def.fp, n = fp.length; const mc = Math.round(fp.reduce((a, q) => a + q[0], 0) / n), mr = Math.round(fp.reduce((a, q) => a + q[1], 0) / n); const [a, b] = rotG(mc, mr, pt.rot); h = [h[0] - a, h[1] - b]; }
      if (!h) { pt.g.visible = false; showTargets(null); gh.ok = false; hint('เลื่อนเมาส์ไปบนเบรดบอร์ด'); return; }
      const f = fitBB(pt, h[0], h[1], pt.rot); gh.at = h; gh.ok = f.ok;
      pt.holes = f.holes; applyBB(pt, f, pt.rot); pt.g.visible = true; showTargets(f.holes, f.ok);
      hint(f.ok ? `${pt.def.name}: ${f.holes.map((q, i) => `${pt.def.pins[i]} → ${BB.exists(q[0], q[1]) ? BB.name(q[0], q[1]) : '?'}`).join(' · ')}` : 'วางตรงนี้ไม่ได้: ' + f.why);
    } else {
      if (!p.ground) return;
      const x = Math.round(p.ground.x * 4) / 4, z = Math.round(p.ground.z * 4) / 4;
      pt.g.position.set(x, 0, z); pt.g.rotation.y = (pt.rot * PI) / 2; pt.g.visible = true; gh.at = [x, z]; gh.ok = Math.abs(x) < MW / 2 && z > -MD / 2 + 2 && z < MD / 2 + 2;
      if (gh.wires) gh.wires.forEach(buildWire);
    }
  }
  function dropGhost() {
    const gh = ghost; ghost = null; showTargets(null);
    const pt = gh.pt;
    if (!gh.ok || !gh.at) {
      if (gh.isNew) { scene.remove(pt.g); dispose(pt.g); hint('ยกเลิกการวาง'); }
      else { place(pt, gh.from.at, gh.from.rot); occupy(pt, true); pt.g.visible = true; hint('ตำแหน่งนั้นวางไม่ได้ จึงย้ายกลับที่เดิม'); }
      return;
    }
    snapshot();
    if (gh.isNew) { if (place(pt, gh.at, pt.rot)) { parts.set(pt.uid, pt); select(pt); hint(`วาง ${pt.def.name} แล้ว · คลิกที่รูว่างข้างขาเพื่อเริ่มต่อสาย`); } }
    else { place(pt, gh.at, pt.rot); select(pt); }
    netDirty = true; dirty(); save();
  }
  function cancelAll() {
    if (ghost) { const gh = ghost; ghost = null; showTargets(null); if (gh.isNew) { scene.remove(gh.pt.g); dispose(gh.pt.g); } else { place(gh.pt, gh.from.at, gh.from.rot); occupy(gh.pt, true); } }
    pending = null; previewWire(null);
  }
  function rotate(pt) {
    if (ghost && ghost.pt === pt) { pt.rot = (pt.rot + 1) % 4; return; }
    snapshot(); const r = (pt.rot + 1) % 4;
    if (pt.def.mount === 'bb') { occupy(pt, false); if (!place(pt, pt.at, r)) { occupy(pt, true); toast('หมุนตรงนี้ไม่ได้ ขาจะไม่ตรงรู ลองย้ายก่อนหมุน', 'bad'); history.pop(); return; } }
    else place(pt, pt.at, r);
    save(); renderSel();
  }

  /* เริ่ม/จบการต่อสาย */
  function clickTerm(t) {
    if (mode === 'meter') {
      const x = term(t); if (!x) return;
      if (x.hole) { const q = coveredBy(t); if (q) { hint(`${x.name} อยู่ใต้ตัว${q.def.name} ปากกาวัดแตะไม่ถึง · แตะที่ขาอุปกรณ์หรือรูอื่นในแถวเดียวกัน`); toast('แตะตรงนั้นไม่ได้: รูถูกตัวอุปกรณ์บังอยู่', 'bad'); return; } }
      if (!meterS.hand) { const k = !meterS.red ? 'red' : !meterS.black ? 'black' : null; if (!k) { hint('สายวัดแตะครบแล้ว · คลิกที่ปากกาวัดเพื่อหยิบขึ้นมาย้าย'); return; } meterS.hand = k; }
      const k = meterS.hand, o = k === 'red' ? 'black' : 'red';
      meterS[k] = t; meterS.hand = meterS[o] ? null : o; handAt = null; click(); dirty(); buildProbes(); renderMeterUI();
      hint(meterS.hand ? `แตะสาย${TH[k]}ที่ ${x.name} แล้ว · คลิกจุดที่สองเพื่อแตะสาย${TH[o]}` : `แตะสาย${TH[k]}ที่ ${x.name} แล้ว · อ่านค่าบนจอมิเตอร์ · คลิกปากกาวัดเพื่อย้าย`);
      return;
    }
    const x = term(t); if (!x) return;
    if (x.kind === 'leg') return;
    const o = occ.get(t);
    if (x.hole && !o) { const q = coveredBy(t); if (q) { hint(`${x.name} อยู่ใต้ตัว${q.def.name} เสียบสายไม่ได้ · เลือกรูอื่นในแถวเดียวกัน`); toast('เสียบตรงนั้นไม่ได้: รูถูกตัวอุปกรณ์บังอยู่', 'bad'); return; } }
    if (pending && t !== pending && !o && term(pending) && term(pending).base === x.base) { hint(`${term(pending).name} กับ ${x.name} ต่อถึงกันอยู่แล้ว ไม่ต้องใช้สาย · เลือกจุดปลายทางที่อยู่คนละแถว`); toast('สองจุดนี้ต่อถึงกันอยู่แล้ว', 'bad'); return; }
    if (!pending) {
      if (o && x.hole) { if (o[0] === 'w') { const w = wires.find((q) => 'w' + q.id === o); if (w) { select(null); selWire(w); } } else hint('รูนี้มีขาอุปกรณ์เสียบอยู่ ให้เสียบสายที่รูอื่นในแถวเดียวกันแทน (5 รูในแถวต่อถึงกัน)'); return; }
      if (o && !x.hole) { const w = wires.find((q) => 'w' + q.id === o); if (w) { selWire(w); return; } }
      pending = t; hint(`เริ่มสายจาก ${x.name} · คลิกจุดปลายทาง (รู ขา หรือขั้ว) · Esc ยกเลิก`); return;
    }
    if (t === pending) { pending = null; previewWire(null); hint('ยกเลิกการต่อสาย'); return; }
    if (o) { hint('จุดนั้นมีสายหรือขาอุปกรณ์อยู่แล้ว เลือกจุดอื่นในแถวเดียวกัน'); return; }
    snapshot(); const a = pending; pending = null; previewWire(null);
    const col = autoColor(a, t);
    addWire(a, t, col); dirty(); save();
    hint(`ต่อสาย${WCOL[col]}แล้ว: ${term(a).name} → ${x.name}`);
  }
  function autoColor(a, b) {
    if (!$('#autocol').checked) return wcol;
    const n = [a, b].map((t) => { const x = term(t); return x && x.col; });
    if (n.includes('G')) return 'black';
    const bases = [a, b].map((t) => { const x = term(t); return x && x.base; });
    if (bases.includes('GND')) return 'black';
    if (bases.includes('3V3') || bases.includes('5V') || n.includes('V')) return 'red';
    return wcol;
  }
  let selW = null;
  function selWire(w) {
    selW = w; sel = null; renderSel();
  }

  /* ---------- เหตุการณ์เมาส์/นิ้ว ---------- */
  cv.addEventListener('pointerdown', (e) => {
    audio();
    if (e.button === 2) return;
    down = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() };
    if (ghost) { moveGhost(e); return; }
    const p = pick(e); down.p = p;
    if (p.knob) { down.knob = true; ctl.enabled = false; return; }
    if (p.part && mode === 'select') {
      if (p.part.def.press) { p.part.st.pressed = true; dirty(); down.press = p.part; ctl.enabled = false; return; }
      down.part = p.part; ctl.enabled = false;
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (ghost) { moveGhost(e); return; }
    if (down && down.knob) { if (down.kdrag || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down.kdrag = true; knobDrag(e); } return; }
    if (down && down.part && !drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
      const pt = down.part; drag = true; occupy(pt, false);
      ghost = { pt, isNew: false, from: { at: pt.at, rot: pt.rot }, at: pt.at, ok: true, wires: wires.filter((w) => w.a.startsWith('p:' + pt.uid + ':') || w.b.startsWith('p:' + pt.uid + ':')) };
      tipEl.hidden = true; moveGhost(e); return;
    }
    hover(e);
  });
  const up = (e) => {
    ctl.enabled = true;
    if (down && down.press) { const pp = down.press; pp.st.pressed = false; dirty(); down = null; if (mode === 'select' && sel !== pp) select(pp); else updFace(); return; }
    if (ghost) { if (!down || drag || Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) { moveGhost(e); dropGhost(); } drag = false; down = null; return; }
    if (!down) return;
    if (down.knob) { const dr = down.kdrag; down = null; if (!dr) turnKnob(e.shiftKey ? -1 : 1); return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6; const p = down.p; down = null;
    if (moved || !p) return;
    if (p.part && p.part.def.toggle && mode === 'select') { p.part.st.on = !p.part.st.on; dirty(); }
    if (p.probe) { if (meterS.hand === p.probe) dropProbe(); else grabProbe(p.probe); return; }
    if (p.jack) { setJack(p.jack); return; }
    if (mode === 'meter') {
      if (p.term) { clickTerm(p.term); return; }
      if (p.part && p.pin >= 0) { clickTerm(`p:${p.part.uid}:${p.pin}`); return; }
      if (p.esp) { clickTerm(`e:${p.esp.J}:${p.esp.i}:S`); return; }
      if (meterS.hand && !p.part && !p.wire) { dropProbe(); return; }
    }
    if (p.esp && !p.term && mode === 'select') { clickTerm(`e:${p.esp.J}:${p.esp.i}:S`); return; }
    if (mode === 'delete') {
      if (p.part) { snapshot(); removePart(p.part); dirty(); save(); hint('ลบชิ้นส่วนแล้ว · กด Ctrl+Z เพื่อย้อนกลับ'); return; }
      if (p.wire) { snapshot(); removeWire(p.wire); dirty(); save(); hint('ลบสายแล้ว'); return; }
      if (p.term) { const o = occ.get(p.term); const w = o && o[0] === 'w' && wires.find((q) => 'w' + q.id === o); if (w) { snapshot(); removeWire(w); dirty(); save(); hint('ลบสายแล้ว'); } }
      return;
    }
    if (p.term) { clickTerm(p.term); return; }
    if (pending) return;
    if (p.part) { select(p.part); return; }
    if (p.wire) { selWire(p.wire); return; }
    select(null);
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', () => { ctl.enabled = true; if (down && down.press) { down.press.st.pressed = false; dirty(); } down = null; drag = false; });
  cv.addEventListener('pointerleave', () => { tipEl.hidden = true; showStrip(null); pinHi.visible = false; });
  cv.addEventListener('contextmenu', (e) => { e.preventDefault(); if (ghost || pending) { cancelAll(); hint('ยกเลิกแล้ว'); } });
  let knobAcc = 0;
  cv.addEventListener('wheel', (e) => {
    if (hoverKnob) { e.preventDefault(); e.stopImmediatePropagation(); knobAcc += e.deltaY; if (Math.abs(knobAcc) > 40) { turnKnob(knobAcc > 0 ? 1 : -1); knobAcc = 0; } return; }
    const p = hoverPart; if (!p || !p.def.wheel) return;
    e.preventDefault(); e.stopImmediatePropagation();
    p.p[p.def.wheel] = clamp(p.p[p.def.wheel] + (e.deltaY < 0 ? 4 : -4), 0, 100); dirty(); renderSel(); save();
  }, { capture: true, passive: false });
  /* แป้นลัด: อ่านตำแหน่งปุ่ม (e.code) จึงใช้ได้แม้ตั้งแป้นพิมพ์เป็นภาษาไทย
     ลูกศร = เลื่อนมุมมอง · Shift+ลูกศร = หมุนรอบ/ก้มเงย · + − = ซูม · 1–4 = มุมกล้องสำเร็จรูป */
  const CAMK = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', Equal: 'in', NumpadAdd: 'in', Minus: 'out', NumpadSubtract: 'out' };
  const VIEWK = { Digit1: 'home', Digit2: 'bb', Digit3: 'esp', Digit4: 'top', Numpad1: 'home', Numpad2: 'bb', Numpad3: 'esp', Numpad4: 'top' };
  /* บางอุปกรณ์ไม่บอกตำแหน่งปุ่ม (code ว่าง) จึงดูจากตัวอักษรแทน */
  const camName = (e) => CAMK[e.code] || ((!e.code || e.code === 'Unidentified') ? { '+': 'in', '=': 'in', '-': 'out', '_': 'out' }[e.key] : undefined);
  const camKeys = new Map(); let camShift = false; /* ชื่อแป้น → เวลาที่กด/ปล่อย (กดแตะสั้น ๆ ก็ขยับอย่างน้อย 0.14 วินาที) */
  addEventListener('keydown', (e) => {
    camShift = e.shiftKey;
    if (e.defaultPrevented || (e.target.closest && e.target.closest('textarea,input,select,[contenteditable],[role=slider]'))) return;
    const mod = e.ctrlKey || e.metaKey || e.altKey, ready = window.LAB && LAB.ready;
    const k = /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase();
    const cn = camName(e);
    if (!mod && ready && cn) { e.preventDefault(); if (!camKeys.size) tw = null; const c = camKeys.get(cn); if (c) c.up = Infinity; else camKeys.set(cn, { t0: performance.now(), up: Infinity }); return; }
    if (!mod && ready && VIEWK[e.code]) { if (!e.repeat) VIEWS[VIEWK[e.code]](); return; }
    if (!mod && ((e.code === 'Slash' && e.shiftKey) || e.key === '?')) { e.preventDefault(); keysPop(); return; }
    if (k === 'escape') { keysPop(false); cancelAll(); select(null); hint('พร้อมใช้งาน'); return; }
    if (mod && !(k === 'z' && (e.ctrlKey || e.metaKey))) return;
    if (k === 'r') { if (ghost) { ghost.pt.rot = (ghost.pt.rot + 1) % 4; hint('หมุนแล้ว · เลื่อนเมาส์เพื่อดูตำแหน่งใหม่'); } else if (sel) rotate(sel); }
    else if ((k === 'delete' || k === 'backspace') && (sel || selW)) { snapshot(); if (sel) removePart(sel); else { removeWire(selW); selW = null; renderSel(); } dirty(); save(); }
    else if (k === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undo(); }
    else if (k === 'w') setMode('select');
    else if (k === 'm') setMode('meter');
    else if (k === 'd') setMode('delete');
    else if (k === 'f') setFlow(!flow.on);
  });
  addEventListener('keyup', (e) => { camShift = e.shiftKey; const c = camKeys.get(camName(e)); if (c) c.up = Math.max(performance.now(), c.t0 + 140); });
  addEventListener('blur', () => { camKeys.clear(); camShift = false; });
  $('#flowbtn').onclick = () => { audio(); setFlow(!flow.on); };

  /* ================= UI ================= */
  const hintEl = $('#hint');
  const hint = (s) => { hintEl.textContent = s; };
  const toastEl = $('#toast'); let toastT = 0;
  const toast = (s, kind) => { toastEl.textContent = s; toastEl.className = 'toast ' + (kind || ''); toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, 3800); };
  function setMode(m) {
    mode = m; $$('.tool').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
    stage.dataset.mode = m; if (m !== 'select') { pending = null; previewWire(null); }
    if (m === 'meter' && !meterS.hand) meterS.hand = !meterS.red ? 'red' : !meterS.black ? 'black' : null;
    if (m !== 'meter' && meterS.hand) { meterS.hand = null; handAt = null; }
    buildProbes(); renderMeterTip(); if (m === 'meter') { $('#exinfo').hidden = true; openTab('meter'); }
    hint(m === 'meter' ? 'โหมดมัลติมิเตอร์: หมุนสวิตช์บนมิเตอร์เลือกย่าน แล้วคลิกจุดแรกเพื่อแตะสายแดง คลิกจุดที่สองเพื่อแตะสายดำ' : m === 'delete' ? 'โหมดลบ: คลิกชิ้นส่วนหรือสายที่ต้องการลบ' : 'คลิกที่รูว่างหรือขาเพื่อเริ่มต่อสาย · ลากชิ้นส่วนเพื่อย้าย');
  }
  $$('.tool').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  /* สีสาย */
  const sw = $('#swatches');
  Object.entries(WCOL).forEach(([k, n]) => { const b = document.createElement('button'); b.className = 'sw'; b.title = 'สาย' + n; b.setAttribute('aria-label', 'สาย' + n); b.style.setProperty('--c', '#' + K.wire[k].color.getHexString()); b.dataset.c = k; b.setAttribute('aria-pressed', k === wcol); b.onclick = () => { wcol = k; $$('.sw').forEach((q) => q.setAttribute('aria-pressed', q.dataset.c === k)); if (selW) { snapshot(); selW.col = k; buildWire(selW); save(); } }; sw.appendChild(b); });

  /* ---------- ชั้นวางชิ้นส่วน (ภาพย่อสามมิติ) ---------- */
  await step('ถ่ายภาพชิ้นส่วนสำหรับชั้นวาง', 0.35);
  const CATS = [['basic', 'อุปกรณ์พื้นฐาน'], ['sensor', 'เซนเซอร์'], ['out', 'เอาต์พุต'], ['power', 'แหล่งจ่ายไฟ']];
  const pal = $('#palette');
  const thumbR = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.setSize(120, 120); thumbR.outputEncoding = T.sRGBEncoding; thumbR.toneMapping = T.ACESFilmicToneMapping;
  const tScene = new T.Scene(); tScene.environment = envTex; tScene.add(new T.HemisphereLight('#fff', '#667', 0.5)); const tSun = new T.DirectionalLight('#fff', 1.2); tSun.position.set(3, 6, 4); tScene.add(tSun);
  const tCam = new T.PerspectiveCamera(30, 1, 0.05, 200);
  const thumbs = {};
  const ids = window.PART_ORDER;
  for (let i = 0; i < ids.length; i++) {
    const def = D[ids[i]];
    if (i % 3 === 0) await step(`ถ่ายภาพชิ้นส่วน ${i + 1}/${ids.length}`, 0.35 + (0.55 * i) / ids.length);
    try {
      const pt = { uid: 0, id: def.id, def, p: Object.assign({}, def.props), rot: 0, st: {} };
      const v = def.build(pt); const g = new T.Group(); g.add(v.g);
      if (def.flex) { const L = new T.Group(); g.add(L); const n = def.fp.length, cx = def.fp.reduce((a, q) => a + q[0], 0) / n, cz = def.fp.reduce((a, q) => a + q[1], 0) / n; v.legs(L, def.fp.map(([du, dv]) => V3((du - cx) * 0.254, 0, -(dv - cz) * (dv ? 0.42 : 0.254)))); }
      if (def.ends) def.ends.forEach((e) => { if (e.crimp) K.crimp(v.g, e.pos, e.dir); });
      if (v.api && v.api.power) v.api.power(1);
      tScene.add(g);
      const box = new T.Box3(); g.updateMatrixWorld(true); g.traverse((m) => { if (!m.isMesh || m.userData.nopick || m.isSprite) return; if (m.material && m.material.blending === T.AdditiveBlending) return; m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); });
      const s = box.getBoundingSphere(new T.Sphere());
      tCam.position.copy(s.center).add(V3(0.55, 0.75, 0.95).normalize().multiplyScalar(s.radius / Math.sin((15 * PI) / 180) * 1.02)); tCam.lookAt(s.center);
      thumbR.render(tScene, tCam); thumbs[def.id] = thumbR.domElement.toDataURL();
      tScene.remove(g); dispose(g);
    } catch (e) { console.error('thumb', def.id, e); }
  }
  thumbR.dispose();
  CATS.forEach(([cat, nm]) => {
    const list = ids.filter((id) => D[id].cat === cat); if (!list.length) return;
    const sec = document.createElement('section'); sec.innerHTML = `<h3>${nm}</h3>`;
    const grid = document.createElement('div'); grid.className = 'pgrid';
    list.forEach((id) => {
      const d = D[id], b = document.createElement('button'); b.className = 'pi'; b.dataset.id = id; b.title = d.tip || d.name;
      b.innerHTML = `<img alt="" src="${thumbs[id] || ''}"><span>${esc(d.name)}</span>`;
      b.addEventListener('click', () => { startPlace(id); $$('.pi').forEach((q) => q.classList.toggle('on', q === b)); });
      grid.appendChild(b);
    });
    sec.appendChild(grid); pal.appendChild(sec);
  });

  /* ---------- แผงคุณสมบัติชิ้นที่เลือก ---------- */
  const selEl = $('#sel');
  function select(pt) { sel = pt; selW = null; $$('.pi').forEach((q) => q.classList.remove('on')); renderSel(); if (pt) openTab('part'); }
  function renderSel() {
    if (selW) {
      const w = selW;
      selEl.innerHTML = `<h3>สายจัมเปอร์${WCOL[w.col]}</h3><div class="dface wire"><span class="wsw" style="--wc:#${(K.wire[w.col] || K.wire.red).color.getHexString()}"></span><div class="flcd" id="fst"></div></div><p class="mute">${esc(term(w.a).name)}<br>↔ ${esc(term(w.b).name)}</p><p class="mute">กดปุ่ม "สีสาย" ด้านบนเพื่อเปลี่ยนสี</p><div class="row"><button class="btn bad" id="delw">ลบสายนี้</button></div>`;
      $('#delw').onclick = () => { snapshot(); removeWire(w); selW = null; renderSel(); dirty(); save(); };
      openTab('part'); updFace(); return;
    }
    if (!sel) { selEl.innerHTML = `<p class="mute">คลิกชิ้นส่วนบนโต๊ะเพื่อดูค่าและปรับแต่ง</p>`; return; }
    const pt = sel, d = pt.def;
    let h = `<h3>${esc(d.name)}</h3>` + faceHTML(pt) + `<p class="mute">${esc(d.tip || '')}</p>`;
    (d.ui || []).forEach((u) => {
      if (u.type === 'select') h += `<label class="fld"><span>${esc(u.label)}</span><select data-k="${u.k}">${u.opts.map(([v, t]) => `<option value="${v}"${String(pt.p[u.k]) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
      if (u.type === 'range') h += `<label class="fld"><span>${esc(u.label)} <b id="rv-${u.k}">${pt.p[u.k]}${u.unit || ''}</b></span><input type="range" data-k="${u.k}" min="${u.min}" max="${u.max}" value="${pt.p[u.k]}"></label>`;
    });
    h += `<h4>ขาของชิ้นนี้</h4><ul class="pins">${d.pins.map((n, i) => { const t = term(`p:${pt.uid}:${i}`); const at = d.mount === 'bb' ? BB.name(pt.holes[i][0], pt.holes[i][1]) : (occ.get(`p:${pt.uid}:${i}`) ? 'ต่อสายแล้ว' : 'ยังไม่ได้ต่อ'); return `<li><b>${esc(n)}</b><span>${esc(at)}</span></li>`; }).join('')}</ul>`;
    h += `<div class="row"><button class="btn" id="rot">หมุน 90° (R)</button><button class="btn bad" id="del">ลบ (Delete)</button>${pt.st.burnt ? '<button class="btn ok" id="fix">เปลี่ยนชิ้นใหม่</button>' : ''}</div>`;
    selEl.innerHTML = h; bindFace(pt);
    selEl.querySelectorAll('select[data-k]').forEach((s) => s.addEventListener('change', () => { snapshot(); const u = d.ui.find((q) => q.k === s.dataset.k); pt.p[u.k] = isNaN(+s.value) ? s.value : +s.value; if (u.rebuild) { buildVis(pt); occupy(pt, false); place(pt, pt.at, pt.rot); } else if (pt.vis.setProps) pt.vis.setProps(); netDirty = true; dirty(); save(); }));
    selEl.querySelectorAll('input[type=range][data-k]').forEach((s) => s.addEventListener('input', () => { pt.p[s.dataset.k] = +s.value; $('#rv-' + s.dataset.k).textContent = s.value + ((d.ui.find((q) => q.k === s.dataset.k) || {}).unit || ''); dirty(); save(); updFace(); }));
    $('#rot').onclick = () => rotate(pt);
    $('#del').onclick = () => { snapshot(); removePart(pt); dirty(); save(); };
    if ($('#fix')) $('#fix').onclick = () => { pt.st = {}; buildVis(pt); occupy(pt, false); place(pt, pt.at, pt.rot); netDirty = true; dirty(); renderSel(); };
    updKV(); updFace();
  }
  function updKV() {
    const kv = $('#kv'); if (!kv || !sel || !sol) return;
    try { kv.innerHTML = (sel.def.info ? sel.def.info(sel, C) : []).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join(''); } catch (e) { kv.innerHTML = ''; }
  }


  /* ---------- หน้าตาอุปกรณ์ที่เลือก: ภาพจริงของชิ้น + ตัวควบคุมที่หน้าตาเหมือนของจริง ----------
     LED เป็นหลอดที่สว่างตามกระแส · สวิตช์ปุ่มกดกดค้างได้ · สวิตช์เลื่อนเลื่อนได้ · โพเทนชิโอมิเตอร์หมุนได้
     ชิ้นอื่นแสดงค่าที่อ่านได้บนจอแบบ LCD */
  const LEDHEX = { red: '#ff2a1a', yellow: '#ffc21a', green: '#1fd655', blue: '#2a6bff', white: '#f4f7ff' };
  const faceKind = (pt) => (pt.id === 'led' ? 'led' : pt.id === 'rgb' ? 'rgb' : pt.def.press ? 'press' : pt.def.toggle ? 'toggle' : pt.def.wheel ? 'knob' : 'gen');
  function faceHTML(pt) {
    const k = faceKind(pt);
    let c = '';
    if (k === 'led' || k === 'rgb') c = `<span class="lamp" id="flamp" role="img" aria-label="หลอด LED"></span>`;
    else if (k === 'press') c = `<button type="button" class="fpress" id="fpress" aria-pressed="false" style="--cap:${esc(pt.p.cap || '#e23a2c')}">กดค้าง</button>`;
    else if (k === 'toggle') c = `<button type="button" class="fslide" id="fslide" role="switch" aria-checked="false" aria-label="เลื่อนสวิตช์"><i></i></button>`;
    else if (k === 'knob') c = `<span class="fknob" id="fknob" role="slider" tabindex="0" aria-label="หมุนโพเทนชิโอมิเตอร์" aria-valuemin="0" aria-valuemax="100"><i></i></span>`;
    return `<div class="dface k-${k}"><div class="dimg"><img alt="" src="${thumbs[pt.id] || ''}"></div><div class="dctl">${c}<div class="flcd" id="fst"></div></div></div>`;
  }
  function bindFace(pt) {
    const pr = $('#fpress');
    if (pr) {
      const set = (on) => { if (!!pt.st.pressed === on) return; pt.st.pressed = on; dirty(); pr.setAttribute('aria-pressed', String(on)); updFace(); };
      pr.onpointerdown = (e) => { e.preventDefault(); try { pr.setPointerCapture(e.pointerId); } catch (x) { /* ไม่เป็นไร */ } audio(); set(true); };
      pr.onpointerup = pr.onpointercancel = pr.onlostpointercapture = () => set(false);
      pr.onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); set(true); } };
      pr.onkeyup = (e) => { if (e.key === ' ' || e.key === 'Enter') set(false); };
      pr.onblur = () => set(false);
    }
    const sl = $('#fslide');
    if (sl) sl.onclick = () => { audio(); pt.st.on = !pt.st.on; click(); dirty(); updFace(); };
    const kn = $('#fknob');
    if (kn) {
      const k = pt.def.wheel, put = (v) => { v = Math.round(clamp(v, 0, 100)); if (v === pt.p[k]) return; pt.p[k] = v; const r = selEl.querySelector(`input[data-k="${k}"]`); if (r) { r.value = v; const lb = $('#rv-' + k); if (lb) lb.textContent = v + '%'; } dirty(); save(); updFace(); };
      const ang = (e) => { const b = kn.getBoundingClientRect(); let a = (Math.atan2(e.clientX - (b.left + b.width / 2), -(e.clientY - (b.top + b.height / 2))) * 180) / PI; return clamp(a, -135, 135); };
      kn.onpointerdown = (e) => { e.preventDefault(); try { kn.setPointerCapture(e.pointerId); } catch (x) { /* ไม่เป็นไร */ } kn.dataset.drag = '1'; put(((ang(e) + 135) / 270) * 100); };
      kn.onpointermove = (e) => { if (kn.dataset.drag) put(((ang(e) + 135) / 270) * 100); };
      kn.onpointerup = kn.onpointercancel = () => { delete kn.dataset.drag; };
      kn.onwheel = (e) => { e.preventDefault(); put(pt.p[k] + (e.deltaY < 0 ? 4 : -4)); };
      kn.onkeydown = (e) => { const d = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 20, PageDown: -20, Home: -100, End: 100 }[e.key]; if (d) { e.preventDefault(); put(pt.p[k] + d); } };
    }
  }
  function updFace() {
    const st = $('#fst'); if (!st) return;
    if (selW && !sel) {
      const w = selW; if (!wires.includes(w)) return;
      const A = term(w.a), f = wireFlow(w);
      const v = sol && A ? Vn(nodeOf(A.base)) : null;
      st.innerHTML = `<span><small>แรงดันในสาย</small><b>${v == null ? '–' : esc(F.V(v))}</b></span><span><small>กระแสในสาย</small><b>${f ? esc(F.I(f.i)) : '0 A'}</b></span>`;
      return;
    }
    const pt = sel; if (!pt || !parts.has(pt.uid)) return;
    let rows = []; try { rows = sol && pt.def.info ? pt.def.info(pt, C) : []; } catch (e) { rows = []; }
    const k = faceKind(pt);
    st.innerHTML = rows.map(([a, b]) => `<span><small>${esc(a)}</small><b>${esc(b)}</b></span>`).join('') || '<span><small>ยังไม่มีไฟเลี้ยง</small><b>–</b></span>';
    st.hidden = !rows.length && k !== 'gen';
    const lamp = $('#flamp');
    if (lamp) {
      let col = '#888', b = 0;
      if (k === 'led') { col = LEDHEX[pt.p.c] || '#ff2a1a'; b = pt.st.burnt ? 0 : Math.sqrt(clamp(Math.abs(In(pt.uid)) / 0.015, 0, 1)); if (pt.st.burnt) col = '#2b2420'; }
      else { const ch = [0, 2, 3].map((q) => Math.sqrt(clamp(Math.abs(In(pt.uid + ':' + q)) / 0.015, 0, 1))); b = Math.max(...ch); col = b > 0.01 ? `rgb(${ch.map((x) => Math.round(70 + 185 * (x / b))).join(',')})` : '#d9d9de'; }
      lamp.style.setProperty('--lc', col); lamp.style.setProperty('--lb', (0.28 + 0.72 * b).toFixed(2)); lamp.style.setProperty('--lg', b.toFixed(2));
      lamp.setAttribute('aria-label', b > 0.02 ? `LED ติด ความสว่างราว ${Math.round(b * 100)}%` : 'LED ดับ');
    }
    const pr = $('#fpress'); if (pr) pr.setAttribute('aria-pressed', String(!!pt.st.pressed));
    const sl = $('#fslide'); if (sl) { sl.setAttribute('aria-checked', String(!!pt.st.on)); sl.title = pt.st.on ? 'ขากลางต่อขา 3 (ขวา)' : 'ขากลางต่อขา 1 (ซ้าย)'; }
    const kn = $('#fknob'); if (kn) { const v = pt.p[pt.def.wheel] || 0; kn.style.setProperty('--a', (-135 + v * 2.7).toFixed(1) + 'deg'); kn.setAttribute('aria-valuenow', v); kn.setAttribute('aria-valuetext', v + '%'); }
  }

  /* ---------- ไฮไลต์ชิ้นที่เลือกบนโต๊ะ: กรอบส้มรอบตัวชิ้น + แผ่นรองใต้ชิ้น · สายที่เลือกมีปลอกส้มหุ้ม ---------- */
  const selHi = new T.Group(); selHi.visible = false; scene.add(selHi);
  const shLine = new T.LineBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.95, depthTest: false });
  const shBox = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), shLine); shBox.renderOrder = 997; selHi.add(shBox);
  const shPlateM = new T.MeshBasicMaterial({ color: '#f47b20', transparent: true, opacity: 0.24, depthWrite: false });
  const shPlate = new T.Mesh(new T.PlaneGeometry(1, 1), shPlateM); shPlate.rotation.x = -PI / 2; selHi.add(shPlate);
  const shWireM = new T.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.5, depthWrite: false });
  let shWire = null, shWireOf = null; const shB = new T.Box3(), shC = V3(), shS = V3();
  selHi.traverse((m) => { m.userData.nopick = true; });
  function selTick(t) {
    const pt = sel && parts.has(sel.uid) && pt0(sel);
    if (pt) {
      shB.setFromObject(pt.vis.g); shB.getCenter(shC); shB.getSize(shS);
      const floor = pt.def.mount === 'bb' ? BB.H + 0.02 : Math.max(0.01, shB.min.y + 0.01);
      const top = shB.max.y + 0.08, lo = Math.max(floor, shB.min.y - 0.04);
      shBox.position.set(shC.x, (top + lo) / 2, shC.z); shBox.scale.set(shS.x + 0.24, Math.max(0.05, top - lo), shS.z + 0.24);
      shPlate.position.set(shC.x, floor, shC.z); shPlate.scale.set(shS.x + 0.36, shS.z + 0.36, 1);
      shLine.opacity = 0.7 + 0.28 * Math.sin(t * 5); shPlateM.opacity = 0.18 + 0.08 * Math.sin(t * 5);
      selHi.visible = true;
    } else selHi.visible = false;
    const w = selW && wires.includes(selW) && selW.cur ? selW : null;
    if (w !== shWireOf || (w && shWire && shWire.userData.cur !== w.cur)) {
      if (shWire) { scene.remove(shWire); shWire.geometry.dispose(); shWire = null; }
      shWireOf = w;
      if (w) { shWire = new T.Mesh(new T.TubeGeometry(w.cur, 72, 0.12, 10, false), shWireM); shWire.userData = { nopick: true, cur: w.cur }; shWire.renderOrder = 996; scene.add(shWire); }
    }
    if (shWire) shWireM.opacity = 0.35 + 0.2 * Math.sin(t * 5);
  }
  const pt0 = (pt) => (pt && pt.vis && pt.vis.g && pt.g && pt.g.visible !== false ? pt : null);

  /* ---------- ดูทางเดินกระแส ----------
     สายจัมเปอร์และแถบในเบรดบอร์ดเป็นตัวนำในอุดมคติ ตัวจำลองจึงรวมเป็นโหนดเดียว ไม่รู้ว่ากระแสไหลในสายเส้นไหน
     ที่นี่สร้างกราฟของจุดต่อ (สาย แถบเบรดบอร์ดเรียงตามตำแหน่งรู ขาอุปกรณ์ ขาบอร์ด) แล้วใช้กฎกระแสของเคอร์ชอฟฟ์
     บนต้นไม้แผ่ทั่วของแต่ละโหนด: กระแสในกิ่งหนึ่ง = ผลรวมกระแสที่อุปกรณ์ปล่อยเข้าโหนดฝั่งนั้นทั้งหมด
     (ถ้าต่อสายวนเป็นวง สายที่ไม่อยู่ในต้นไม้จะถือว่าไม่มีกระแส ซึ่งเป็นค่าประมาณ) */
  const flow = { on: false, at: -1, paths: [], wire: new Map(), pin: new Map(), hub: new Map(), phase: new Map() };
  const ESPV = (n) => (n === 'esp:led' ? null : 'hub:' + n);
  function flowCompute() {
    flow.at = performance.now(); flow.paths = []; flow.wire.clear(); flow.pin.clear(); flow.hub.clear();
    solve(); if (!sol) return;
    const adj = new Map(), inj = new Map();
    const V = (k) => { if (!adj.has(k)) adj.set(k, []); return k; };
    const edge = (a, b, info) => { V(a); V(b); adj.get(a).push({ to: b, info }); adj.get(b).push({ to: a, info }); };
    const add = (k, i) => { if (!k) return; V(k); inj.set(k, (inj.get(k) || 0) + i); };
    wires.forEach((w) => { if (term(w.a) && term(w.b)) edge(w.a, w.b, { k: 'w', w }); });
    parts.forEach((pt) => { if (pt.def.mount === 'bb' && pt.holes) pt.holes.forEach((h, i) => edge(`p:${pt.uid}:${i}`, BB.id(h[0], h[1]), { k: 'leg' })); });
    /* กระแสที่อุปกรณ์แต่ละตัวปล่อยเข้าวงจรที่ขาของตัวเอง */
    const pinN = new Map(); parts.forEach((pt) => pinN.set(pt.uid, (pt.def.pins || []).map((_, i) => pinNode(pt, i))));
    const inner = [];
    sol.elems.forEach((e) => {
      const i = e.i || 0; if (!i) return;
      const b = e.t === 'D' ? e.k : e.b, sg = e.t === 'V' ? 1 : -1;   // V: กระแสบวกไหลออกจากขา a เข้าวงจร · R D SW: ไหลเข้าตัวที่ขา a
      const m = /^(\d+)(?::|$)/.exec(String(e.id)), pt = m ? parts.get(+m[1]) : null;
      let va = null, vb = null;
      if (pt) {
        const pn = pinN.get(pt.uid) || [], ia = pn.indexOf(e.a), ib = pn.indexOf(b);
        va = ia >= 0 ? `p:${pt.uid}:${ia}` : null; vb = ib >= 0 ? `p:${pt.uid}:${ib}` : null;
        if (va && vb && va !== vb && Math.abs(i) > 5e-5) inner.push({ from: sg < 0 === i > 0 ? va : vb, to: sg < 0 === i > 0 ? vb : va, i: Math.abs(i), key: 'e' + e.id });
      } else if (e.id === 'meter') { va = meterS.red; vb = meterS.black; }
      else { va = ESPV(e.a); vb = ESPV(b); }
      add(va, sg * i); add(vb, -sg * i);
      if (pt) { if (va) flow.pin.set(va, (flow.pin.get(va) || 0) + sg * i); if (vb) flow.pin.set(vb, (flow.pin.get(vb) || 0) - sg * i); }
      else if (e.id !== 'meter') { if (va) flow.hub.set(va, (flow.hub.get(va) || 0) + sg * i); if (vb) flow.hub.set(vb, (flow.hub.get(vb) || 0) - sg * i); }
    });
    /* แถบเบรดบอร์ด: รูที่ใช้งานในแถบเดียวกันเรียงตามตำแหน่งแล้วต่อเป็นสาย · ขาบอร์ด ESP32 ต่อเข้าจุดกลางของขานั้น */
    const strips = new Map();
    [...adj.keys()].forEach((k) => {
      const h = BB.parse(k);
      if (h) { const n = BB.net(h[0], h[1]); if (!strips.has(n)) strips.set(n, []); strips.get(n).push(k); return; }
      if (k.startsWith('hub:')) return;
      const t = term(k); if (t && t.base && t.base !== k) edge(k, 'hub:' + t.base, { k: 'hub' });
    });
    strips.forEach((ks) => { const P = ks.map((k) => [k, term(k).pos]); P.sort((a, b) => a[1].x - b[1].x || a[1].z - b[1].z); for (let q = 1; q < P.length; q++) edge(P[q - 1][0], P[q][0], { k: 's' }); });
    if (adj.has('hub:VROW') || adj.has('hub:' + vsel)) edge('hub:VROW', 'hub:' + vsel, { k: 'hub' });
    /* ต้นไม้แผ่ทั่ว: เริ่มจากจุดกลางในบอร์ดก่อน ความคลาดเคลื่อนจะไปตกในบอร์ดซึ่งมองไม่เห็น */
    const seen = new Set(), keys = [...adj.keys()].sort((a, b) => (b.startsWith('hub:') ? 1 : 0) - (a.startsWith('hub:') ? 1 : 0));
    for (const root of keys) {
      if (seen.has(root)) continue;
      const order = [root], par = new Map(); seen.add(root);
      for (let q = 0; q < order.length; q++) { const v = order[q]; for (const { to, info } of adj.get(v)) if (!seen.has(to)) { seen.add(to); par.set(to, { p: v, info }); order.push(to); } }
      const sub = new Map(order.map((v) => [v, inj.get(v) || 0]));
      for (let q = order.length - 1; q > 0; q--) {
        const v = order[q], { p, info } = par.get(v), f = sub.get(v);   // กระแส f ไหลจาก v ไปทาง p
        sub.set(p, sub.get(p) + f);
        const a = Math.abs(f), from = f > 0 ? v : p, to = f > 0 ? p : v;
        if (info.k === 'w') flow.wire.set(info.w.id, { i: a, from, to });
        if (a < 5e-5) continue;
        if (info.k === 'w') flow.paths.push({ key: 'w' + info.w.id, i: a, pts: wirePts(info.w, from) });
        else if (info.k === 's') { const A = term(from).pos.clone().setY(BB.H + 0.05), B = term(to).pos.clone().setY(BB.H + 0.05); flow.paths.push({ key: 's' + from + '>' + to, i: a, pts: [A, B] }); }
      }
    }
    inner.forEach((q) => { const A = term(q.from), B = term(q.to); if (A && B) flow.paths.push({ key: q.key, i: q.i, pts: [A.pos.clone().add(V3(0, A.kind === 'leg' ? 0.4 : 0.1, 0)), B.pos.clone().add(V3(0, B.kind === 'leg' ? 0.4 : 0.1, 0))] }); });
    flow.paths.forEach((q) => { let L = 0; q.cum = [0]; for (let k = 1; k < q.pts.length; k++) { L += q.pts[k].distanceTo(q.pts[k - 1]); q.cum.push(L); } q.total = L; q.v = clamp(1.4 + 1.2 * Math.log10(q.i / 1e-4), 0.8, 7); });
    flow.paths = flow.paths.filter((q) => q.total > 0.05);
  }
  function wirePts(w, from) {
    const A = term(w.a), B = term(w.b); let pts = [A.pos.clone(), w.s1.clone(), ...w.cur.getPoints(48), w.s2.clone(), B.pos.clone()];
    if (from !== w.a) pts = pts.reverse(); return pts;
  }
  const flowFresh = () => { if (performance.now() - flow.at > 180) flowCompute(); };
  const wireFlow = (w) => { flowFresh(); const f = flow.wire.get(w.id); return f && f.i > 1e-6 ? f : null; };
  const pinFlow = (k) => { flowFresh(); return (k.startsWith('hub:') ? flow.hub : flow.pin).get(k) || 0; };
  /* จุดแสงสองชั้น: แกนเหลืองสว่าง + ขอบเข้ม ให้เห็นชัดบนสายทุกสี (รวมสายเหลือง) */
  const DOTN = 2400, dotMat = new T.MeshBasicMaterial({ color: '#fff27a', transparent: true, opacity: 1, depthTest: false, depthWrite: false });
  const dotRim = new T.MeshBasicMaterial({ color: '#3b2600', transparent: true, opacity: 0.75, depthTest: false, depthWrite: false });
  const dots = new T.InstancedMesh(new T.SphereGeometry(0.058, 12, 8), dotMat, DOTN), rims = new T.InstancedMesh(new T.SphereGeometry(0.088, 12, 8), dotRim, DOTN);
  [rims, dots].forEach((m, k) => { m.count = 0; m.renderOrder = 998 + k; m.frustumCulled = false; m.userData.nopick = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); });
  const dotM = new T.Matrix4(), dotP = V3();
  function flowTick(dt) {
    if (!flow.on) { dots.count = rims.count = 0; return; }
    flowFresh();
    const gap = 0.6; let n = 0;
    for (const q of flow.paths) {
      const ph = ((flow.phase.get(q.key) || 0) + dt * q.v) % gap; flow.phase.set(q.key, ph);
      let seg = 1;
      for (let s = ph; s < q.total && n < DOTN; s += gap) {
        while (seg < q.cum.length - 1 && q.cum[seg] < s) seg++;
        const a = q.cum[seg - 1], b = q.cum[seg], k = b > a ? (s - a) / (b - a) : 0;
        dotP.lerpVectors(q.pts[seg - 1], q.pts[seg], k); dotM.makeTranslation(dotP.x, dotP.y, dotP.z); dots.setMatrixAt(n, dotM); rims.setMatrixAt(n++, dotM);
      }
    }
    dots.count = rims.count = n; dots.instanceMatrix.needsUpdate = rims.instanceMatrix.needsUpdate = true;
  }
  function setFlow(on) {
    flow.on = on; const b = $('#flowbtn'); if (b) b.setAttribute('aria-pressed', String(on));
    if (on) { flowCompute(); hint(flow.paths.length ? 'ดูทางเดินกระแส: จุดเหลืองวิ่งตามทิศกระแส (ขั้วบวก → ขั้วลบ) ยิ่งวิ่งเร็วยิ่งกระแสมาก · ชี้ที่สายหรือขาเพื่อดูค่า' : 'ยังไม่มีกระแสไหลในวงจร · ลองต่อไฟเลี้ยง หรือกดอัปโหลดและรัน'); }
    else hint('ปิดการแสดงทางเดินกระแสแล้ว');
  }

  /* ---------- แท็บด้านขวา ---------- */
  function openTab(k) { $$('.tab').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === k)); $$('.pane').forEach((p) => { p.hidden = p.dataset.pane !== k; }); if (k === 'code') edLayout(); }
  $$('.tab').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.tab)));

  /* ---------- สภาพแวดล้อม ---------- */
  const ENVUI = [['light', 'แสงสว่าง', 0, 100, '%'], ['temp', 'อุณหภูมิ', 10, 50, ' °C'], ['hum', 'ความชื้นอากาศ', 10, 95, ' %'], ['dist', 'ระยะวัตถุ (HC-SR04 / IR)', 2, 300, ' ซม.'], ['soil', 'ความชื้นในดิน', 0, 100, ' %'], ['gas', 'ก๊าซ/ควัน', 0, 100, ' %']];
  $('#envs').innerHTML = ENVUI.map(([k, n, a, b, u]) => `<label class="fld"><span>${n} <b id="ev-${k}">${env[k]}${u}</b></span><input type="range" min="${a}" max="${b}" value="${env[k]}" data-env="${k}"></label>`).join('') + `<button class="btn" id="motion">มีคนเดินผ่าน (PIR)</button>`;
  $$('[data-env]').forEach((s) => s.addEventListener('input', () => { const k = s.dataset.env; env[k] = +s.value; $('#ev-' + k).textContent = s.value + ENVUI.find((q) => q[0] === k)[4]; dirty(); if (k === 'light') applyLight(); }));
  let motionT = 0;
  $('#motion').onclick = () => { env.motion = true; motionT = 3.5; dirty(); toast('ตรวจพบการเคลื่อนไหว 3 วินาที'); };
  const applyLight = () => { const k = 0.25 + 0.75 * (env.light / 100); R.toneMappingExposure = 0.55 + 0.45 * k; sun.intensity = 1.35 * k; hemi.intensity = 0.35 * k; };
  $('#envtog').onclick = () => { const b = $('#envbox'); b.hidden = !b.hidden; $('#envtog').setAttribute('aria-expanded', !b.hidden); };
  /* วัตถุหน้าเซนเซอร์วัดระยะ */
  const obst = new T.Group(); scene.add(obst);
  K.rbox(obst, 3.2, 3.2, 0.35, 0.08, M('#d7a35a', 0.7), 0, 0, 0); K.text(obst, 'วัตถุ', 1.6, 0.6, 0, 1.6, 0.18, { vertical: true, col: '#5a3d16', k: 0.8, S: 200 });
  obst.traverse((m) => { m.raycast = () => {}; });

  /* ---------- มัลติมิเตอร์ ---------- */
  /* ---------- มัลติมิเตอร์: สวิตช์ สายวัด ฟิวส์ ---------- */
  const msel = $('#msel'); MPOS.forEach((m, i) => msel.add(new Option(m.n, i)));
  /* หน้าปัดมิเตอร์ในแผงขวา: จอ LCD สวิตช์หมุนที่กดเลือกย่านได้ และช่องเสียบสาย 3 ช่อง เหมือนตัวจริงบนโต๊ะ */
  const MSHORT = { OFF: 'OFF', DCV: 'V⎓', ACV: 'V~', OHM: 'Ω', BEEP: '•)))', DIODE: '▶|', HFE: 'hFE', A10: '10A', MA: 'mA', UA: 'µA' };
  $('#mdial').insertAdjacentHTML('beforeend', MPOS.map((m, i) => `<button type="button" class="mdp" role="radio" aria-checked="false" data-i="${i}" style="--a:${i * 36}deg" aria-label="${esc(m.n)}" title="${esc(m.n)}"><span>${esc(MSHORT[m.k] || m.k)}</span></button>`).join(''));
  $('#mdial').addEventListener('click', (e) => { const b = e.target.closest('.mdp'); if (b) { audio(); setPos(+b.dataset.i); } });
  $('#mknob').onclick = () => { audio(); turnKnob(1); };
  $$('.mjk[data-jack]').forEach((b) => (b.onclick = () => { audio(); setJack(b.dataset.jack); }));
  msel.onchange = () => setPos(+msel.value);
  $('#mcw').onclick = () => turnKnob(1); $('#mccw').onclick = () => turnKnob(-1);
  $('#mhred').onclick = () => (meterS.hand === 'red' ? dropProbe() : grabProbe('red'));
  $('#mhblack').onclick = () => (meterS.hand === 'black' ? dropProbe() : grabProbe('black'));
  $('#mjack').onclick = () => setJack(meterS.jack === 'A' ? 'V' : 'A');
  $('#mfuse').onclick = () => { meterS.fuseA = meterS.fuseM = false; dirty(); renderMeterUI(); toast('เปลี่ยนฟิวส์ใหม่แล้ว มิเตอร์วัดกระแสได้อีกครั้ง', 'ok'); };
  $('#mclear').onclick = () => { meterS.red = meterS.black = null; meterS.hand = mode === 'meter' ? 'red' : null; handAt = null; dirty(); buildProbes(); renderMeterUI(); };
  function setPos(i) { i = ((i % 10) + 10) % 10; if (i === meterS.pos) return; meterS.pos = i; click(); sound('meter', 0); dirty(); renderMeterUI(); }
  const turnKnob = (d) => setPos(meterS.pos + d);
  function knobDrag(e) {
    setNdc(e); const c = V3(0, 3.4, 1.65).add(METER); const q = ray.ray.intersectPlane(new T.Plane(V3(0, 1, 0), -c.y), V3()); if (!q) return;
    const dx = q.x - c.x, dz = q.z - c.z; if (Math.hypot(dx, dz) < 0.4) return;
    setPos(Math.round(Math.atan2(dx, -dz) / (0.2 * PI)));
  }
  function grabProbe(k) {
    if (mode !== 'meter') setMode('meter');
    meterS.hand = k; meterS[k] = null; handAt = null; click(); dirty(); buildProbes(); renderMeterUI();
    hint(`หยิบปากกาวัดสาย${TH[k]}แล้ว · คลิกจุดที่จะวัด (รู ขาอุปกรณ์ หรือขาบอร์ด) · คลิกที่ว่างเพื่อวางคืน`);
  }
  function dropProbe() { meterS.hand = null; handAt = null; buildProbes(); renderMeterUI(); hint('วางปากกาวัดคืนแล้ว'); }
  function setJack(j) {
    if (j === 'COM') { hint('สายดำเสียบช่อง COM เสมอ ไม่ว่าจะวัดอะไร'); return; }
    if (meterS.jack === j) { hint(j === 'A' ? 'สายแดงเสียบช่อง 10A อยู่แล้ว' : 'สายแดงเสียบช่อง VΩmA อยู่แล้ว'); return; }
    meterS.jack = j; click(); dirty(); buildProbes(); renderMeterUI();
    toast(j === 'A' ? 'ย้ายสายแดงไปช่อง 10A: ใช้วัดกระแสสูงเท่านั้น ห้ามแตะคร่อมแหล่งจ่าย' : 'ย้ายสายแดงกลับช่อง VΩmA แล้ว', j === 'A' ? 'bad' : 'ok');
  }
  function blowFuse(w) {
    meterS['fuse' + w] = true; click(); dirty(); renderMeterUI();
    toast(`ฟิวส์${w === 'A' ? ' 10A' : ' mA'} ในมิเตอร์ขาด! ย่านวัดกระแสมีความต้านทานต่ำมาก ต้องต่ออนุกรมกับโหลด ห้ามแตะคร่อมแหล่งจ่าย`, 'bad');
  }
  const probeName = (k) => (meterS.hand === k ? 'อยู่ในมือ คลิกจุดที่จะวัด' : meterS[k] ? esc((term(meterS[k]) || {}).name || '') : 'ยังไม่ได้แตะ');
  function renderMeterTip() {
    $('#mprobes').innerHTML = `<span class="r">แดง: ${probeName('red')}</span><span class="k">ดำ: ${probeName('black')}</span>`;
    $('#mhred').setAttribute('aria-pressed', meterS.hand === 'red'); $('#mhblack').setAttribute('aria-pressed', meterS.hand === 'black');
    $('#mchip').hidden = mode !== 'meter' && !meterS.red && !meterS.black;
  }
  function renderMeterUI() {
    msel.value = meterS.pos;
    $('#mknob').style.setProperty('--a', meterS.pos * 36 + 'deg');
    $$('.mdp').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.i === meterS.pos)));
    $$('.mjk').forEach((b) => { const j = b.dataset.jack || 'COM'; b.classList.toggle('lead-r', j === meterS.jack); b.classList.toggle('lead-k', j === 'COM'); });
    $('#mface').classList.toggle('off', MPOS[meterS.pos].k === 'OFF');
    const P = MPOS[meterS.pos]; let note = P.note, bad = false;
    const tr = meterS.red && term(meterS.red), tb = meterS.black && term(meterS.black);
    const vd = tr && tb ? Vn(nodeOf(tr.base)) - Vn(nodeOf(tb.base)) : 0;
    if (meterS.jack === 'A' && P.k !== 'A10') { note = 'สายแดงเสียบช่อง 10A อยู่! ช่องนี้ต่อถึง COM ผ่านความต้านทานต่ำมาก ถ้าแตะคร่อมแหล่งจ่ายจะลัดวงจร ให้ย้ายกลับช่อง VΩmA'; bad = true; }
    else if (P.k === 'A10' && meterS.jack !== 'A') { note = 'ย่าน 10A ต้องย้ายสายแดงไปเสียบช่อง 10A ก่อน (กดปุ่มด้านล่าง หรือคลิกที่ช่อง 10A บนมิเตอร์)'; bad = true; }
    else if ((P.k === 'OHM' || P.k === 'BEEP') && Math.abs(vd) > 0.05) { note = 'วงจรยังมีไฟอยู่! ค่าความต้านทานที่อ่านได้จะไม่ถูกต้อง และมิเตอร์จริงอาจเสียหาย ให้ตัดไฟก่อนวัด'; bad = true; }
    if (meterS.fuseA || meterS.fuseM) { note = `ฟิวส์${meterS.fuseA ? 'ช่อง 10A' : 'ช่อง mA'} ขาดแล้ว มิเตอร์จะอ่านกระแสได้ 0 · กดปุ่มเปลี่ยนฟิวส์`; bad = true; }
    const ne = $('#mnote'); ne.textContent = note; ne.classList.toggle('bad', bad);
    $('#mjack').textContent = meterS.jack === 'A' ? 'สายแดงอยู่ช่อง 10A ⇄' : 'สายแดงอยู่ช่อง VΩmA ⇄';
    $('#mfuse').hidden = !(meterS.fuseA || meterS.fuseM);
    renderMeterTip();
  }
  renderMeterTip();
  function ohms(a, b) {
    const E = []; parts.forEach((pt) => { const n = (i) => pinNode(pt, i); try { pt.def.elems(pt, n, env, () => 0, {}).forEach((e) => { if (e.t === 'R' || e.t === 'SW') E.push(Object.assign({}, e)); }); } catch (err) { /* ข้าม */ } });
    E.push({ t: 'V', id: 'test', a, b, v: 1, r: 1e-3 });
    const r = S.solve(() => E, {}); const i = r.elems[r.elems.length - 1].i;
    return i > 1e-8 ? 1 / i - 1e-3 : Infinity;
  }
  /* ค่าที่จอมิเตอร์แสดง: [ข้อความ, หน่วย, เปิดจอ, ป้ายมุมซ้าย] */
  function meterRead() {
    const P = MPOS[meterS.pos].k;
    if (P !== 'BEEP') sound('meter', 0);
    if (P === 'OFF') return ['', '', false, ''];
    const tr = meterS.red && term(meterS.red), tb = meterS.black && term(meterS.black), both = !!(tr && tb);
    const a = both && nodeOf(tr.base), b = both && nodeOf(tb.base);
    const vd = both ? Vn(a) - Vn(b) : 0, redV = meterS.jack === 'V';
    const fv = (v) => (Math.abs(v) < 0.005 ? '0.00' : Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2));
    switch (P) {
      case 'DCV': return [redV ? fv(vd) : '0.00', 'V', true, 'DC'];
      case 'ACV': return ['0.00', 'V', true, 'AC'];
      case 'OHM': case 'BEEP': {
        const tag = P === 'BEEP' ? '•)))' : '';
        if (!both || !redV) { sound('meter', 0); return ['OL', 'MΩ', true, tag]; }
        const r = a === b ? 0.05 : ohms(a, b);
        sound('meter', P === 'BEEP' && r < 50 ? 2700 : 0);
        if (!isFinite(r) || r > 2e7) return ['OL', 'MΩ', true, tag];
        return r >= 1e6 ? [(r / 1e6).toFixed(2), 'MΩ', true, tag] : r >= 1000 ? [(r / 1000).toFixed(2), 'kΩ', true, tag] : [r.toFixed(1), 'Ω', true, tag];
      }
      case 'DIODE': return [!both || !redV || vd > 2.7 ? 'OL' : vd < 0 ? '0.000' : vd.toFixed(3), 'V', true, '▶|'];
      case 'HFE': return ['0', '', true, 'hFE'];
      case 'A10': { const i = !redV && both && !meterS.fuseA ? In('meter') : 0; return [Math.abs(i) > 20 ? 'OL' : i.toFixed(2), 'A', true, 'DC']; }
      case 'MA': { const i = redV && both && !meterS.fuseM ? In('meter') * 1000 : 0; return [Math.abs(i) > 400 ? 'OL' : i.toFixed(1), 'mA', true, 'DC']; }
      case 'UA': { const i = redV && both && !meterS.fuseM ? In('meter') * 1e6 : 0; return [Math.abs(i) > 1999 ? 'OL' : i.toFixed(0), 'µA', true, 'DC']; }
    }
    return ['', '', false, ''];
  }

  /* ---------- ตรวจวงจร ---------- */
  const LEDTH = { red: 'แดง', yellow: 'เหลือง', green: 'เขียว', blue: 'น้ำเงิน', white: 'ขาว' };
  function checks() {
    const out = [];
    const i3 = In('esp:3v3'), i5 = In('esp:5v');
    if (i3 > 0.8 || i5 > 0.9) out.push(['bad', 'ไฟลัดวงจร! ขา ' + (i3 > 0.8 ? '3V3' : '5V') + ' ต่อถึง GND โดยตรงหรือผ่านความต้านทานต่ำมาก บอร์ดจริงจะรีเซ็ตหรือเสียหาย']);
    if (rt && running) rt.gpio.forEach((s, p) => { const i = Math.abs(In('gpio:' + p)); if (i > 0.04) out.push(['bad', `ขา GPIO${p} จ่ายกระแส ${F.I(i)} เกินพิกัด 40 mA (ไม่ควรเกิน 20 mA) ต้องใช้ทรานซิสเตอร์หรือรีเลย์ขับโหลด`]); });
    for (const p of S.GPIOS) {
      const n = nodeOf('G' + p), v = Vn(n), ic = In('clamp:' + p);
      if (ic > 0.002 || v > 4.3) out.push(['bad', `แรงดันเกิน 3.3 V ดันเข้าขา GPIO${p} (กระแสไหลเข้าไดโอดป้องกัน ${F.I(ic)}) ESP32 จริงอาจเสีย ต้องแบ่งแรงดันหรือใช้ตัวแปลงระดับ`]);
      else if (ic > 5e-5) out.push(['warn', `ขา GPIO${p} ถูกดึงขึ้นไปทาง 5 V ผ่านตัวต้านทาน (เช่น pull-up บนโมดูล I²C) มีกระแสรั่วเข้าขา ${F.I(ic)} ใช้งานได้แต่เกินสเปก งานจริงควรใช้ตัวแปลงระดับแรงดัน`]);
      else if (v < -0.4) out.push(['bad', `ขา GPIO${p} ได้แรงดันติดลบ ${v.toFixed(1)} V ตรวจการต่อขั้วแบตเตอรี่`]);
    }
    if (Vn(nodeOf('3V3')) > 3.8) out.push(['bad', 'มีแหล่งจ่ายภายนอกดันแรงดันเข้าขา 3V3 ของบอร์ด']);
    parts.forEach((pt) => {
      if (pt.def.mount === 'bb' && pt.holes.length > 1 && new Set(pt.holes.map((h) => BB.net(h[0], h[1]))).size === 1) out.push(['warn', `${pt.def.name}: ทุกขาอยู่ในแถวเดียวกันของเบรดบอร์ด จึงลัดวงจรกันเอง ให้หมุนหรือวางคร่อมร่องกลาง`]);
      if (pt.id === 'led' && !pt.st.burnt) { const v = Vn(pinNode(pt, 1)) - Vn(pinNode(pt, 0)); if (v > 1.2) out.push(['warn', `LED${LEDTH[pt.p.c] || ''} อาจกลับขั้ว: ขาสั้น (−) มีแรงดันสูงกว่าขายาว (+) อยู่ ${v.toFixed(1)} V`]); }
    });
    const now = performance.now();
    warnings.forEach((w, k) => { if (now - w.t > 1500) warnings.delete(k); else out.push(['warn', w.msg]); });
    const uniq = []; const seen = new Set(); out.forEach((o) => { if (!seen.has(o[1])) { seen.add(o[1]); uniq.push(o); } });
    return uniq;
  }
  let lastChk = '';
  function renderChecks() {
    const list = checks();
    const html = list.length ? list.map(([k, m]) => `<li class="${k}">${esc(m)}</li>`).join('') : '<li class="ok">ยังไม่พบปัญหาในวงจร</li>';
    if (html !== lastChk) { lastChk = html; $('#checks').innerHTML = html; }
    const nb = list.filter((q) => q[0] === 'bad').length, nw = list.length - nb;
    $('#chkn').textContent = list.length ? String(list.length) : ''; $('#chkn').className = 'badge ' + (nb ? 'bad' : nw ? 'warn' : '');
    $('#stats').innerHTML = `<span>3V3 จ่าย ${F.I(In('esp:3v3'))}</span><span>5V จ่าย ${F.I(In('esp:5v'))}</span><span>ชิ้นส่วน ${parts.size} · สาย ${wires.length}</span>`;
  }

  /* ================= ตัวแก้ไขโค้ด ================= */
  const ta = $('#code'), hl = $('#hl'), gut = $('#gut');
  const KW = /\b(void|int|long|unsigned|float|double|bool|boolean|byte|char|String|const|if|else|for|while|do|return|break|continue|switch|case|default|true|false|static|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t|auto)\b/;
  const API = new RegExp('\\b(' + S.API_NAMES.filter((n) => /^[a-z]/.test(n)).join('|') + ')\\b');
  const CONST = /\b(HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|INPUT_PULLDOWN|LED_BUILTIN|DHT11|DHT22|SSD1306_SWITCHCAPVCC|SSD1306_WHITE|SSD1306_BLACK|NEO_GRB|NEO_KHZ800)\b/;
  function highlight(src) {
    const tok = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|#\w+|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g;
    let out = '', last = 0, m;
    while ((m = tok.exec(src))) {
      out += esc(src.slice(last, m.index)); const t = m[0];
      const c = t.startsWith('//') || t.startsWith('/*') ? 'c' : t[0] === '"' || t[0] === "'" ? 's' : t[0] === '#' ? 'p' : /^\d/.test(t) ? 'n' : KW.test(t) && t.match(KW)[0] === t ? 'k' : CONST.test(t) && t.match(CONST)[0] === t ? 'q' : S.CLASSES.includes(t) ? 'y' : API.test(t) && t.match(API)[0] === t ? 'f' : '';
      out += c ? `<i class="${c}">${esc(t)}</i>` : esc(t); last = m.index + t.length;
    }
    return out + esc(src.slice(last)) + '\n';
  }
  let errLine = 0;
  function edLayout() {
    hl.innerHTML = highlight(ta.value);
    const n = ta.value.split('\n').length;
    gut.innerHTML = Array.from({ length: n }, (_, i) => `<span${i + 1 === errLine ? ' class="err"' : ''}>${i + 1}</span>`).join('');
    hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop;
  }
  /* แก้โค้ดระหว่างรัน: หยุดโปรแกรมทันที เหมือนบอร์ดจริงที่ต้องอัปโหลดใหม่ก่อนโค้ดใหม่จะทำงาน */
  ta.addEventListener('input', () => {
    errLine = 0; edLayout(); saveSoon();
    if (!codeEdited) { codeEdited = true; if (running) { rt.stop(); toast('แก้โค้ดแล้ว โปรแกรมหยุดทำงาน · กด อัปโหลดและรัน เพื่อส่งโค้ดใหม่ลงบอร์ด'); } else setRun(false); }
  });
  ta.addEventListener('scroll', () => { hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end'); edLayout(); }
    if (e.key === 'Enter') { const s = ta.selectionStart, line = ta.value.slice(0, s).split('\n').pop(), ind = (line.match(/^\s*/) || [''])[0] + (/\{\s*$/.test(line) ? '  ' : ''); e.preventDefault(); ta.setRangeText('\n' + ind, s, ta.selectionEnd, 'end'); edLayout(); }
  });
  const errBox = $('#err');
  const showErr = (line, msg) => { errLine = line; errBox.hidden = !msg; errBox.innerHTML = msg ? (line ? `<b>บรรทัด ${line}:</b> ` : '') + esc(msg) : ''; edLayout(); if (line) { const lh = parseFloat(getComputedStyle(ta).lineHeight) || 20; ta.scrollTop = Math.max(0, (line - 4) * lh); } };

  /* ---------- Serial monitor ---------- */
  const ser = $('#serial'); let serBuf = '', serDirty = false;
  function serialOut(s) { serBuf += s; if (serBuf.length > 24000) serBuf = serBuf.slice(-20000); serDirty = true; }
  $('#serclr').onclick = () => { serBuf = ''; serDirty = true; };

  /* ---------- รัน/หยุดโปรแกรม ---------- */
  const runBtn = $('#run'), stEl = $('#status'); let codeEdited = false;
  runBtn.innerHTML = ICON('play') + 'อัปโหลดและรัน'; $('#mute').innerHTML = ICON('sound');
  function setRun(on) {
    running = on; runBtn.innerHTML = on ? ICON('stop') + 'หยุด' : ICON('play') + 'อัปโหลดและรัน'; runBtn.classList.toggle('stop', on);
    stEl.textContent = on ? 'ESP32 กำลังทำงาน' : codeEdited ? 'แก้โค้ดแล้ว ยังไม่ได้อัปโหลด' : 'หยุดทำงาน'; stEl.className = 'status ' + (on ? 'on' : codeEdited ? 'edit' : '');
    dirty();
  }
  async function run() {
    audio();
    if (running) { rt.stop(); return; }
    showErr(0, '');
    rt = new S.Runtime(W); C.rt = rt;
    const r = rt.compile(ta.value);
    if (r.err) { showErr(r.err.line, r.err.msg); openTab('code'); toast('คอมไพล์ไม่ผ่าน ดูข้อความสีแดงใต้โค้ด', 'bad'); return; }
    codeEdited = false; serialOut('\n--- ESP32 รีเซ็ตและเริ่มโปรแกรมใหม่ ---\n'); mem = {}; C.mem = mem; parts.forEach((pt) => { pt.st.ver = undefined; });
    setRun(true); toast('อัปโหลดสำเร็จ ESP32 เริ่มทำงาน', 'ok');
    rt.run((e) => {
      setRun(false); rt.gpio.clear(); dirty();
      osc.forEach((o, id) => sound(id, 0));
      if (e) {
        const line = S.errLine(e), msg = e.boot ? e.message : 'โปรแกรมหยุดทำงานเพราะเกิดข้อผิดพลาด: ' + S.thaiError(e);
        showErr(line, msg); openTab('code'); toast('โปรแกรมหยุดเพราะข้อผิดพลาด', 'bad'); serialOut('\n[ข้อผิดพลาด] ' + msg + '\n');
      } else if (sh.stopping) sh.stopping = false; else serialOut(codeEdited ? '\n--- หยุดโปรแกรม เพราะมีการแก้ไขโค้ด (กด อัปโหลดและรัน เพื่อส่งโค้ดใหม่ลงบอร์ด) ---\n' : '\n--- หยุดโปรแกรม ---\n');
    });
  }
  runBtn.onclick = run;

  /* ================= บันทึก ย้อนกลับ ตัวอย่าง ================= */
  const KEY = 'esp32lab.sandbox.v1';
  function serialize() {
    return { v: 1, vsel, code: ta.value, parts: [...parts.values()].map((pt) => ({ uid: pt.uid, id: pt.id, at: pt.at, rot: pt.rot, p: pt.p })), wires: wires.map((w) => ({ id: w.id, a: w.a, b: w.b, col: w.col })) };
  }
  function clearAll() {
    if (running) rt.stop();
    wires.slice().forEach(removeWire); [...parts.values()].forEach(removePart);
    occ.clear(); meterS.red = meterS.black = null; meterS.hand = null; handAt = null; meterS.fuseA = meterS.fuseM = false; buildProbes(); renderMeterUI(); mem = {}; C.mem = mem;
  }
  function load(s) {
    clearAll();
    vsel = s.vsel === '5V' ? '5V' : '3V3'; dock.setV(vsel); $('#vsel').value = vsel;
    if (typeof s.code === 'string') { ta.value = s.code; edLayout(); }
    const bad = [];
    (s.parts || []).forEach((q) => { if (!createPart(q.id, q.at, q.rot || 0, q.p || {}, q.uid)) bad.push(q.id); });
    (s.wires || []).forEach((w) => { if (term(w.a) && term(w.b) && !occ.has(w.a) && !occ.has(w.b) && !coveredBy(w.a) && !coveredBy(w.b)) addWire(w.a, w.b, w.col || 'red', w.id); else bad.push('สาย'); });
    if (s.env) { Object.assign(env, s.env); $$('[data-env]').forEach((el) => { el.value = env[el.dataset.env]; el.dispatchEvent(new Event('input')); }); }
    netDirty = true; dirty(); select(null);
    if (bad.length) console.warn('วางไม่ได้', bad);
    return bad;
  }
  let saveT = 0;
  /* เข้าสู่ระบบแล้ว: เก็บงานไว้ในบัญชี (ตามไปทุกเครื่อง) ไม่งั้นเก็บในเบราว์เซอร์เครื่องนี้ */
  const acct = () => !!(window.AUTH && window.AUTH.user && window.PROG);
  function save() { if (LMODE || VIEW) return; const d = serialize(); if (acct()) { PROG.setSandbox(d); return; } try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* ที่เก็บข้อมูลอาจปิดอยู่ */ } }
  const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(save, 600); };
  const history = [];
  function snapshot() { history.push(JSON.stringify(serialize())); if (history.length > 50) history.shift(); }
  function undo() { const s = history.pop(); if (!s) { toast('ไม่มีขั้นตอนให้ย้อนกลับแล้ว'); return; } const code = ta.value; load(JSON.parse(s)); ta.value = code; edLayout(); save(); hint('ย้อนกลับแล้ว'); }
  $('#undo').onclick = undo;
  $('#clear').onclick = () => { if (!parts.size && !wires.length) return; snapshot(); clearAll(); save(); toast('ล้างโต๊ะแล้ว (กด ย้อนกลับ ได้)'); };
  $('#vsel').onchange = (e) => { snapshot(); vsel = e.target.value; dock.setV(vsel); netDirty = true; dirty(); save(); toast(`ขา V ทุกแถวบนบอร์ดขยายขาเป็น ${vsel} แล้ว`); };
  $('#mute').onclick = () => { mute = !mute; $('#mute').setAttribute('aria-pressed', mute); $('#mute').innerHTML = ICON(mute ? 'mute' : 'sound'); $('#mute').setAttribute('aria-label', mute ? 'เปิดเสียง' : 'ปิดเสียง'); if (mute) osc.forEach((o, id) => sound(id, 0)); };
  /* ตัวอย่าง */
  const EX = window.EXAMPLES || [];
  const exSel = $('#examples');
  exSel.innerHTML = '<option value="">เปิดตัวอย่างวงจร…</option>' + EX.map((x, i) => `<option value="${i}">${esc(x.title)}</option>`).join('');
  exSel.onchange = () => {
    const x = EX[+exSel.value]; exSel.value = ''; if (!x) return;
    snapshot(); const bad = load(x.build()); save();
    toast(bad.length ? 'โหลดตัวอย่างแล้ว แต่วางบางชิ้นไม่ได้' : `เปิดตัวอย่าง: ${x.title}`, bad.length ? 'bad' : 'ok');
    $('#exbody').innerHTML = `<b>${esc(x.title)}</b> ${esc(x.desc || '')}`; $('#exinfo').hidden = false;
    hint(x.hint || 'กด อัปโหลดและรัน เพื่อเริ่มโปรแกรม');
    frameAll();
  };
  $('#exclose').onclick = () => { $('#exinfo').hidden = true; };

  /* ================= กล้อง ================= */
  let tw = null;
  const fly = (pos, tgt, d = 1.0) => { tw = { p0: cam.position.clone(), t0: ctl.target.clone(), p1: pos, t1: tgt, k: 0, d }; };
  ctl.addEventListener('start', () => { tw = null; });
  function frameAll(instant) {
    const box = new T.Box3(V3(-17.6, 0, -3.6), V3(19.6, 3, 11.4));
    parts.forEach((pt) => { if (pt.def.mount === 'free') box.expandByPoint(pt.g.position.clone().add(V3(0, 1, 0))); });
    const c = box.getCenter(V3()), r = box.getSize(V3()).length() / 2, v = (cam.fov * PI) / 360, h = Math.atan(Math.tan(v) * cam.aspect);
    const dist = (r / Math.sin(Math.min(v, h))) * 1.02, dir = V3(0, 1.3, 1).normalize();
    const pos = c.clone().add(dir.multiplyScalar(dist));
    if (instant) { cam.position.copy(pos); ctl.target.copy(c); } else fly(pos, c);
  }
  $('#home').onclick = () => frameAll();
  $('#topview').onclick = () => { const c = V3(-2, 0, 0.5); fly(c.clone().add(V3(0, 34, 0.5)), c); };
  $('#zoombb').onclick = () => { const c = V3(0, BB.H, 0); fly(c.clone().add(V3(0, 13, 10)), c); };
  $('#zoomesp').onclick = () => { const c = V3(DOCKX, 1, 0); fly(c.clone().add(V3(0, 9, 7.5)), c); };
  /* ขยับกล้องตามแป้นที่กดค้างอยู่ ความเร็วเลื่อน/ซูมตามระยะกล้อง เลยรู้สึกเท่ากันทั้งตอนมองใกล้และไกล */
  const kOff = V3(), kFw = V3(), kRt = V3(), kSph = new T.Spherical();
  function camKeyTick(dt) {
    if (!camKeys.size) return;
    const now = performance.now();
    const x = camKeys.has('r') - camKeys.has('l'), y = camKeys.has('u') - camKeys.has('d'), z = camKeys.has('out') - camKeys.has('in');
    const off = kOff.subVectors(cam.position, ctl.target);
    if (camShift && (x || y)) {
      kSph.setFromVector3(off);
      kSph.theta += x * 1.5 * dt;
      kSph.phi = clamp(kSph.phi - y * 1.1 * dt, 0.08, ctl.maxPolarAngle);
      off.setFromSpherical(kSph);
    } else if (x || y) {
      const fw = kFw.copy(off).negate().setY(0);
      if (fw.lengthSq() < 1e-4) fw.set(0, 1, 0).applyQuaternion(cam.quaternion).setY(0);
      fw.normalize(); kRt.set(-fw.z, 0, fw.x);
      const sp = off.length() * 0.75 * dt;
      ctl.target.addScaledVector(kRt, x * sp).addScaledVector(fw, y * sp);
      ctl.target.x = clamp(ctl.target.x, -45, 45); ctl.target.z = clamp(ctl.target.z, -35, 35);
    }
    if (z) off.setLength(clamp(off.length() * Math.exp(z * 1.5 * dt), ctl.minDistance, ctl.maxDistance));
    cam.position.copy(ctl.target).add(off);
    camKeys.forEach((c, n) => { if (now >= c.up) camKeys.delete(n); });
  }
  /* กล่องรายการแป้นลัด (ปุ่มรูปคีย์บอร์ดข้างมุมกล้อง หรือกด ?) */
  const keysEl = $('#keys'), keysBtn = $('#keysbtn');
  function keysPop(open) {
    if (!keysEl) return;
    const on = open === undefined ? keysEl.hidden : open;
    keysEl.hidden = !on; keysBtn.setAttribute('aria-expanded', on);
  }
  if (keysBtn) keysBtn.onclick = (e) => { e.stopPropagation(); keysPop(); };
  document.addEventListener('pointerdown', (e) => { if (keysEl && !keysEl.hidden && !e.target.closest('#keys,#keysbtn')) keysPop(false); });

  /* ================= เริ่มต้น ================= */
  const resize = () => { const r = stage.getBoundingClientRect(); R.setSize(r.width, r.height, false); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(stage); resize();
  let restored = false, viewName = '';
  if (VIEW) {
    if (window.AUTH) await window.AUTH.ready;
    try {
      const r = await fetch(`api/work?c=${VIEW[1]}&u=${VIEW[2]}`, { credentials: 'same-origin', cache: 'no-store' }), d = await r.json();
      if (r.ok && d.sb) { load(d.sb); restored = true; viewName = d.name || 'นักเรียน'; } else viewName = '';
    } catch (e) { /* เปิดไม่ได้ ใช้โต๊ะว่าง */ }
  } else if (!LMODE) {
    if (window.AUTH) await window.AUTH.ready;
    try { const s = acct() ? PROG.sandbox() : JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { load(s); restored = true; } } catch (e) { /* เริ่มใหม่ */ }
  }
  if (!restored && !LMODE && !VIEW) { const x = EX.find((q) => q.start) || EX[0]; if (x) { load(x.build()); $('#exbody').innerHTML = `<b>${esc(x.title)}</b> ${esc(x.desc || '')}`; $('#exinfo').hidden = false; } }
  edLayout(); frameAll(true); applyLight(); setMode('select'); renderSel(); renderMeterTip();
  await step('พร้อมใช้งาน', 1);
  loadEl.hidden = true;
  if (VIEW) { hint(viewName ? `กำลังดูวงจรล่าสุดของ ${viewName} · ดูอย่างเดียว ไม่บันทึก` : 'เปิดวงจรของนักเรียนไม่ได้ (นักเรียนยังไม่ได้ต่อวงจรในแซนด์บ็อกซ์ หรือไม่ได้อยู่ในห้องแล้ว)'); document.title = 'ดูวงจรของนักเรียน · ESPlore'; } else
  hint(LMODE ? 'กำลังเปิดบทเรียน…' : restored ? (acct() ? 'เปิดงานล่าสุดในบัญชีของคุณแล้ว' : 'เปิดงานล่าสุดที่บันทึกไว้ในเครื่องนี้แล้ว') : 'กด อัปโหลดและรัน เพื่อเริ่มโปรแกรม · คลิกรูว่างเพื่อต่อสาย');

  /* ================= ช่องให้บทเรียนสั่งงานแล็บ (window.LAB) ================= */
  const ticks = new Set(); let lastRead = ['', '', false, ''];
  const UNIT = { V: 1, mV: 1e-3, A: 1, mA: 1e-3, 'µA': 1e-6, 'Ω': 1, 'kΩ': 1e3, 'MΩ': 1e6 };
  function meterVal() {
    const [s, u, on, tag] = lastRead, P = MPOS[meterS.pos].k;
    const tr = meterS.red && term(meterS.red), tb = meterS.black && term(meterS.black);
    let v = null; if (on && s && s !== 'OL') v = parseFloat(s) * (UNIT[u] || 1);
    return { k: P, v, s, u, on, ol: s === 'OL', tag, jack: meterS.jack, red: meterS.red, black: meterS.black, hand: meterS.hand, rn: tr ? nodeOf(tr.base) : null, bn: tb ? nodeOf(tb.base) : null, fuse: meterS.fuseA || meterS.fuseM };
  }
  /* เส้นทางสำหรับจุดแสงแสดงการไหลของกระแส ผ่านจุดต่อตามลำดับ (ถ้ามีสายเชื่อมจะไหลตามสาย) */
  function trace(ids) {
    const out = []; const push = (v) => { if (!out.length || out[out.length - 1].distanceTo(v) > 1e-3) out.push(v); };
    const lift = (t) => t.pos.clone().add(V3(0, t.kind === 'hole' ? 0.1 : t.kind === 'leg' ? 0.32 : 0.08, 0));
    for (let i = 0; i < ids.length - 1; i++) {
      const a = ids[i], b = ids[i + 1], A = term(a), B = term(b); if (!A || !B) continue;
      const w = wires.find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a));
      if (w && w.cur) { let pts = [w.s1, ...w.cur.getPoints(64), w.s2]; if (w.a !== a) pts = pts.reverse(); push(A.pos.clone()); pts.forEach((p) => push(p.clone())); push(B.pos.clone()); }
      else { push(lift(A)); push(lift(B)); }
    }
    return out;
  }
  const VIEWS = {
    home: () => frameAll(),
    bb: () => { const c = V3(0, BB.H, 0); fly(c.clone().add(V3(0, 13, 10)), c); },
    esp: () => { const c = V3(DOCKX, 1, 0); fly(c.clone().add(V3(0, 9, 7.5)), c); },
    meter: () => { const c = METER.clone().add(V3(0, 3, 0.8)); fly(c.clone().add(V3(0, 11, 10)), c); },
    top: () => { const c = V3(-2, 0, 0.5); fly(c.clone().add(V3(0, 34, 0.5)), c); },
  };
  function labelPos(which, name) {
    const o = { esp, meter, bb }[which]; if (!o || !o.labels) return null;
    const l = o.labels.find((q) => q[0].startsWith(name)); if (!l) return null;
    o.g.updateMatrixWorld(true); return o.g.localToWorld(V3(...l[1]));
  }
  window.LAB = {
    T, V3, scene, cam, ctl, R, stage, cv, bb, esp, dock, meter, METER, DOCKX, BB, LESSON: LESSON ? +LESSON[1] : null,
    parts, wires, term, nodeOf, pinNode: (uid, i) => nodeOf(`p:${uid}:${i}`), Vn: (n) => { solve(); return Vn(n); }, In: (id) => { solve(); return In(id); }, solve, dirty,
    load: (st) => { const b = load(st); return b; }, clear: () => { clearAll(); dirty(); }, serialize, occ,
    addWire: (a, b, col = 'red') => { const w = addWire(a, b, col); dirty(); return w; }, removeWire: (w) => { removeWire(w); dirty(); },
    createPart: (id, at, rot, p, uid) => { const pt = createPart(id, at, rot, p, uid); dirty(); return pt; }, removePart: (pt) => { removePart(pt); dirty(); },
    setProp(uid, k, v) { const pt = parts.get(uid); if (!pt) return; pt.p[k] = v; const u = (pt.def.ui || []).find((q) => q.k === k); if (u && u.rebuild) { buildVis(pt); occupy(pt, false); place(pt, pt.at, pt.rot); } else if (pt.vis.setProps) pt.vis.setProps(); netDirty = true; dirty(); if (sel === pt) renderSel(); },
    meterS, MPOS, setPos, setJack, grabProbe, dropProbe, meterVal,
    probe(k, t) { meterS[k] = t; if (meterS.hand === k) meterS.hand = null; handAt = null; dirty(); buildProbes(); renderMeterUI(); },
    clearProbes() { meterS.red = meterS.black = null; meterS.hand = null; handAt = null; dirty(); buildProbes(); renderMeterUI(); },
    fuseOk() { meterS.fuseA = meterS.fuseM = false; dirty(); renderMeterUI(); },
    resetMeter(pos = 0) { meterS.pos = pos; meterS.jack = 'V'; meterS.red = meterS.black = null; meterS.hand = null; handAt = null; meterS.fuseA = meterS.fuseM = false; dirty(); buildProbes(); renderMeterUI(); },
    jack(j) { meterS.jack = j; dirty(); buildProbes(); renderMeterUI(); },
    fly: (p, t, d = 1.2) => fly(V3(...p), V3(...t), d), view: (n) => (VIEWS[n] || VIEWS.home)(), frameAll, camState: () => ({ p: cam.position.clone(), t: ctl.target.clone() }),
    setMode, mode: () => mode, openTab, toast, hint, run, isRunning: () => running, stop: () => { if (running && rt) rt.stop(); },
    setCode: (c) => { ta.value = c; edLayout(); }, code: () => ta.value, serial: () => serBuf,
    onTick: (f) => ticks.add(f), offTick: (f) => ticks.delete(f), trace, labelPos, wireOf: (a, b) => wires.find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a)),
    selected: () => sel, sound: click, audio, project(v) { const q = v.clone().project(cam), r = stage.getBoundingClientRect(); return { x: (q.x * 0.5 + 0.5) * r.width, y: (-q.y * 0.5 + 0.5) * r.height, ok: q.z < 1 && q.z > -1 }; },
  };
  document.dispatchEvent(new Event('lab-ready')); window.LAB.ready = true;

  /* ================= วนลูปภาพ ================= */
  const clk = new T.Clock(); let uiT = 0, frameN = 0;
  /* ================= ไฟลัดวงจร: ให้เห็นผลเหมือนของจริง ================= */
  const FX = new T.Group(); scene.add(FX); const fxs = [];
  function spark(pos, n = 10) {
    for (let k = 0; k < n; k++) {
      const m = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: k % 3 ? '#ffb347' : '#fff3c4', blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
      m.position.copy(pos); const sc = 0.12 + Math.random() * 0.22; m.scale.setScalar(sc);
      const a = Math.random() * PI * 2, up = 0.4 + Math.random() * 0.9, sp = 3 + Math.random() * 6;
      fxs.push({ m, v: V3(Math.cos(a) * sp * 0.7, up * sp, Math.sin(a) * sp * 0.7), life: 0, max: 0.25 + Math.random() * 0.35, kind: 'spark', sc }); FX.add(m);
    }
  }
  function smoke(pos) {
    const m = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: '#9aa0a8', transparent: true, depthWrite: false, opacity: 0 }));
    m.position.copy(pos); m.scale.setScalar(0.5);
    fxs.push({ m, v: V3((Math.random() - 0.5) * 0.6, 1.2 + Math.random() * 0.8, (Math.random() - 0.5) * 0.6), life: 0, max: 2.6 + Math.random(), kind: 'smoke' }); FX.add(m);
  }
  function tickFx(dt) {
    for (let k = fxs.length - 1; k >= 0; k--) {
      const f = fxs[k]; f.life += dt; const u = f.life / f.max;
      if (u >= 1) { FX.remove(f.m); f.m.material.dispose(); fxs.splice(k, 1); continue; }
      if (f.kind === 'spark') { f.v.y -= 28 * dt; f.m.position.addScaledVector(f.v, dt); if (f.m.position.y < 0.05) { f.m.position.y = 0.05; f.v.y *= -0.3; f.v.x *= 0.6; f.v.z *= 0.6; } f.m.material.opacity = 1 - u; f.m.scale.setScalar(f.sc * (1 - u * 0.6)); }
      else { f.m.position.addScaledVector(f.v, dt); f.v.multiplyScalar(1 - dt * 0.3); f.m.material.opacity = Math.sin(u * PI) * 0.55; f.m.scale.setScalar(0.5 + u * 2.6); }
    }
  }
  const hotMat = new T.MeshStandardMaterial({ color: '#5a1a08', emissive: '#ff4a12', emissiveIntensity: 1, roughness: 0.5 });
  sharedMats.add(hotMat);
  const sh = { on: false, t: 0, key: '', wires: [], spots: [], pulse: 0, brown: false, wasRun: false, gpioWarn: new Set() };
  function ufWithout(skip) {
    const u = new S.UF(); ['GND', '3V3', '5V', 'VROW'].forEach((n) => u.find(n)); u.union('VROW', vsel);
    parts.forEach((pt) => { if (pt.def.mount === 'bb') pt.holes.forEach((h, i) => u.union(`p:${pt.uid}:${i}`, BB.net(h[0], h[1]))); });
    wires.forEach((w) => { if (w === skip) return; const A = term(w.a), B = term(w.b); if (A && B) u.union(A.base, B.base); });
    return u;
  }
  /* สายที่ถ้าถอดออกแล้วไฟลัดวงจรจะหาย = สายที่เป็นเส้นทางลัด */
  function shortWires(a, b) {
    if (nodeOf(a) !== nodeOf(b)) return [];
    const crit = wires.filter((w) => { const u = ufWithout(w); return u.find(a) !== u.find(b); });
    return crit.length ? crit : wires.filter((w) => { const A = term(w.a); return A && nodeOf(A.base) === nodeOf(a); });
  }
  function setHot(list) {
    sh.wires.forEach((w) => { if (w.g && !list.includes(w)) w.g.traverse((m) => { if (m.userData.mat0) { m.material = m.userData.mat0; delete m.userData.mat0; } }); });
    list.forEach((w) => { if (w.g) w.g.traverse((m) => { if (m.isMesh && m.material === (K.wire[w.col] || K.wire.red)) { m.userData.mat0 = m.material; m.material = hotMat; } }); });
    sh.wires = list;
  }
  function shortTick(dt) {
    const i3 = Math.abs(In('esp:3v3')), i5 = Math.abs(In('esp:5v'));
    const bats = [...parts.values()].filter((pt) => (pt.id === 'bat9v' || pt.id === 'aa') && Math.abs(In(pt.uid)) > 1.0);
    const espShort = i3 > 0.8 || i5 > 0.9;
    const on = espShort || bats.length > 0;
    const key = (espShort ? (i3 > 0.8 ? '3V3' : '5V') : '') + bats.map((b) => b.uid).join(',') + ':' + wires.length;
    if (on && (!sh.on || key !== sh.key)) {
      const list = []; const spots = [];
      if (espShort) { const src = i3 > 0.8 ? '3V3' : '5V'; list.push(...shortWires(src, 'GND')); spots.push(term(src === '3V3' ? 'e:P:3V3:0' : 'e:P:5V:0').pos); }
      bats.forEach((b) => { list.push(...shortWires(`p:${b.uid}:0`, `p:${b.uid}:1`)); spots.push(b.g.position.clone().add(V3(0, 1.2, 0))); });
      setHot([...new Set(list)]);
      sh.spots = spots;
      if (!sh.on) {
        sh.t = 0; stage.classList.add('short');
        const amps = espShort ? Math.max(i3, i5) : Math.abs(In(bats[0].uid));
        toast(espShort ? `ไฟลัดวงจร! ขา ${i3 > 0.8 ? '3V3' : '5V'} ต่อลง GND โดยตรง กระแสพุ่งราว ${amps.toFixed(1)} A · บอร์ดไฟตกและรีเซ็ต · ของจริงสายจะร้อนจัด เรกูเลเตอร์หรือพอร์ต USB อาจเสีย ให้ถอดสายที่เรืองแสงแดงออก` : `แบตเตอรี่ลัดวงจร! กระแสราว ${amps.toFixed(1)} A แบตจะร้อนจัดและเสื่อม อาจรั่วหรือระเบิดได้ ให้ถอดสายที่เรืองแสงแดงออก`, 'bad');
        openTab('check');
      }
      sh.key = key;
    }
    if (!on && sh.on) { setHot([]); stage.classList.remove('short'); sound('short', 0); toast('แก้ไฟลัดวงจรแล้ว', 'ok'); }
    sh.on = on;
    /* บอร์ดไฟตก: หยุดโปรแกรม ไฟ POWER ดับ แล้วบูตใหม่เมื่อแก้วงจร */
    const brown = espShort;
    if (brown && !sh.brown) {
      sh.wasRun = running;
      serialOut('\nBrownout detector was triggered\n\nrst:0xf (BROWNOUT_RST),boot:0x13 (SPI_FAST_FLASH_BOOT)\n[จำลอง] ไฟเลี้ยงตกเพราะลัดวงจร บอร์ดรีเซ็ตวนซ้ำจนกว่าจะแก้วงจร\n');
      if (running) { sh.stopping = true; rt.stop(); }
    }
    if (!brown && sh.brown && sh.wasRun) { sh.wasRun = false; setTimeout(() => { if (!running && !sh.brown) run(); }, 400); }
    sh.brown = brown;
    esp.api.power(brown ? 0 : 1);
    if (on) {
      sh.t += dt; sh.pulse += dt;
      hotMat.emissiveIntensity = 0.9 + Math.sin(sh.t * 18) * 0.25 + Math.random() * 0.2;
      const rate = sh.t < 3 ? 0.09 : 0.35;
      if (sh.pulse > rate) {
        sh.pulse = 0;
        const ends = []; sh.wires.forEach((w) => [w.a, w.b].forEach((t) => { const x = term(t); if (x) ends.push(x.pos.clone().add(V3(0, 0.25, 0))); }));
        const pool = ends.length ? ends : sh.spots;
        if (pool.length) { spark(pool[Math.floor(Math.random() * pool.length)], sh.t < 3 ? 9 : 4); if (AC && !mute) click(); }
        if (sh.t > 0.8 && Math.random() < 0.55) { const w = sh.wires[Math.floor(Math.random() * sh.wires.length)]; const A = w && term(w.a), B = w && term(w.b); smoke(A && B ? A.pos.clone().lerp(B.pos, 0.5).add(V3(0, 1.4, 0)) : (sh.spots[0] || V3()).clone().add(V3(0, 0.8, 0))); }
      }
      sound('short', 95);
    }
    /* ขา GPIO จ่ายกระแสเกิน: มีควันออกจากชิปเล็กน้อย */
    if (rt && running) rt.gpio.forEach((st, p) => { const i = Math.abs(In('gpio:' + p)); if (i > 0.08) { if (!sh.gpioWarn.has(p)) { sh.gpioWarn.add(p); toast(`ขา GPIO${p} จ่ายกระแส ${F.I(i)} เกินพิกัดมาก (ปกติไม่ควรเกิน 20 mA) ขาของชิปจริงจะเสียได้ ต้องต่อตัวต้านทานจำกัดกระแส`, 'bad'); } if (Math.random() < dt * 1.5) smoke(esp.g.position.clone().add(V3(0, 1.2, 0))); } else sh.gpioWarn.delete(p); });
    tickFx(dt);
  }

  /* ---------- สวนจิ๋ว: น้ำจากปั๊มทำให้ดินในกระถางชื้นขึ้น ไม่รดก็ค่อย ๆ แห้ง (เวลาเร่ง)
     ลากเซนเซอร์ความชื้นไปชิดกระถาง ขาส้อมจะปักลงดินและอ่านค่าจากดินนั้น ---------- */
  const garden = { f: env.soil };
  const segDist = (p, a, b) => { const ax = b.x - a.x, az = b.z - a.z, t = clamp(((p.x - a.x) * ax + (p.z - a.z) * az) / (ax * ax + az * az || 1), 0, 1); return Math.hypot(p.x - a.x - ax * t, p.z - a.z - az * t); };
  function gardenTick(dt) {
    const all = [...parts.values()]; if (ghost && !parts.has(ghost.pt.uid)) all.push(ghost.pt);
    const pumps = all.filter((p) => p.id === 'pump' && p.vis && p.vis.api && p.vis.api.pot && p.g.visible), soils = all.filter((p) => p.id === 'soil' && p.vis && p.vis.api && p.vis.api.plant);
    if (!pumps.length && !soils.length) return;
    if (pumps.length) {
      if (Math.round(garden.f) !== env.soil) garden.f = env.soil;
      let flow = 0; pumps.forEach((p) => { const i = parts.has(p.uid) ? Math.abs(In(p.uid)) : 0; if (i > 0.12) flow += Math.min(i / 0.25, 1.6); });
      garden.f = clamp(garden.f + dt * (flow ? flow * 8 : -1), 0, 100);
      const v = Math.round(garden.f);
      if (v !== env.soil) { env.soil = v; dirty(); const el = $('[data-env="soil"]'); if (el) { el.value = v; $('#ev-soil').textContent = v + ' %'; } }
    }
    const pots = pumps.map((p) => { p.g.updateMatrixWorld(); const a = p.vis.api.pot; return { p, a, c: p.vis.g.localToWorld(V3(a.x, a.y, 0)) }; });
    soils.forEach((s) => {
      s.g.updateMatrixWorld();
      const L = s.vis.g, A = L.localToWorld(V3(-1.6, 0, -2.9)), B = L.localToWorld(V3(-1.6, 0, 3.0));
      let best = null, bd = 1e9; pots.forEach((q) => { const d = segDist(q.c, A, B); if (d < bd) { bd = d; best = q; } });
      const inPot = !!best && s.g.visible && bd < best.a.r + (s.st.pot ? 2.4 : 1.7);
      if (inPot) {
        /* ปักครึ่งหลังของกระถาง (ต้นไม้อยู่หน้า มองเห็นจากกล้อง) ฝั่งที่ใกล้โมดูล เลี่ยงฝั่งสายยาง · หัวสายหันออกจากกลางกระถาง */
        const pq = best.p.vis.g, ml = pq.worldToLocal(L.localToWorld(V3(0.68, 0, -0.6)));
        const dx = ml.x - best.a.x, d = V3(dx, 0, Math.min(ml.z, -0.4 * Math.hypot(dx, ml.z)));
        if (d.lengthSq() < 1e-4) d.set(0.6, 0, -0.8); d.normalize();
        if (d.x < -0.6) d.set(-0.6, 0, -0.8);
        const at = L.worldToLocal(pq.localToWorld(V3(best.a.x + d.x * 1.1, best.a.y + 2.8, d.z * 1.1)));
        s.vis.api.plant({ x: at.x, y: at.y, z: at.z, yaw: Math.atan2(d.x, d.z) + best.p.g.rotation.y - s.g.rotation.y });
      } else s.vis.api.plant(null);
      const air = pots.length > 0 && !inPot, m = air ? 0 : env.soil;
      if (s.st.m !== m || !!s.st.air !== air) { s.st.m = m; s.st.air = air; dirty(); }
      const was = !!s.st.pot; s.st.pot = inPot ? best.p.uid : 0;
      if (s.st.seen && was !== inPot) { hint(inPot ? 'ปักเซนเซอร์ลงดินในกระถางแล้ว' : 'ดึงเซนเซอร์ออกจากดินแล้ว'); click(); }
      s.st.seen = true;
    });
  }

  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clk.getDelta(), 0.05); clock += dt; frameN++;
    try {
    if (tw) { tw.k = Math.min(1, tw.k + dt / tw.d); const e = tw.k < 0.5 ? 4 * tw.k ** 3 : 1 - (-2 * tw.k + 2) ** 3 / 2; cam.position.lerpVectors(tw.p0, tw.p1, e); ctl.target.lerpVectors(tw.t0, tw.t1, e); if (tw.k >= 1) tw = null; }
    camKeyTick(dt);
    ctl.update();
    if (motionT > 0) { motionT -= dt; if (motionT <= 0) { env.motion = false; dirty(); } }
    solve();
    gardenTick(dt);
    shortTick(dt);
    if (ticks.size) ticks.forEach((f) => { try { f(dt, clock); } catch (e) { console.error(e); } });
    C.t = clock; C.dt = dt;
    parts.forEach((pt) => { if (pt.def.view) { try { pt.def.view(pt, C); } catch (e) { console.error(pt.id, e); } } });
    esp.api.blue(clamp(In('esp:led') / 0.0008, 0, 1));
    esp.api.wifi(clock, false);
    /* วัตถุหน้าเซนเซอร์วัดระยะ: วางตามระยะที่ตั้งไว้ */
    const us = [...parts.values()].find((pt) => pt.id === 'hcsr04');
    obst.visible = !!us;
    if (us) { const d = clamp(env.dist, 2, 300) / 10; const dir = V3(0, 0, 1).applyAxisAngle(V3(0, 1, 0), us.g.rotation.y); obst.position.copy(us.g.position).add(dir.multiplyScalar(Math.min(d, 14) + 0.3)).setY(0); obst.rotation.y = us.g.rotation.y; obst.scale.setScalar(d > 14 ? 0.6 : 1); }
    /* สวิตช์หมุนนุ่ม ๆ ไปยังตำแหน่งที่เลือก */
    { const tg = -meterS.pos * 0.2 * PI; const d = ((((tg - meterS.ang + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI; meterS.ang += d * Math.min(1, dt * 16); meter.api.knob.rotation.y = meterS.ang; }
    if (meterS.red && meterS.black) {
      const im = Math.abs(In('meter')), P = MPOS[meterS.pos].k;
      if (meterS.jack === 'A' && !meterS.fuseA && im > 12) blowFuse('A');
      else if (meterS.jack === 'V' && (P === 'MA' || P === 'UA') && !meterS.fuseM && im > 0.45) blowFuse('M');
    }
    const [ms, mu, mon, mtag] = meterRead(); lastRead = [ms, mu, mon, mtag]; meter.api.show(ms, mu, mon, mtag);
    if ((uiT += dt) > 0.25) {
      uiT = 0; renderChecks(); updKV(); updFace();
      $('#mread').textContent = mon ? `${ms} ${mu}`.trim() : 'ปิดเครื่อง'; $('#mchip').textContent = (mon ? `${ms} ${mu}`.trim() + ' · ' + MPOS[meterS.pos].n.split(' ')[0] : 'OFF'); renderMeterUI();
    }
    if (serDirty) { serDirty = false; const atBottom = ser.scrollHeight - ser.scrollTop - ser.clientHeight < 40; ser.textContent = serBuf; if (atBottom || $('#autoscroll').checked) ser.scrollTop = ser.scrollHeight; }
    } catch (err) { if (!loop.err) { loop.err = 1; console.error(err); } }
    try { selTick(clock); flowTick(dt); } catch (err) { if (!loop.err2) { loop.err2 = 1; console.error(err); } }
    R.render(scene, cam);
  }
  loop();
  window.__sb = { flow, flowCompute, setFlow, meterS, setPos, removeWire, meterRead, dirty, buildProbes, parts, wires, load, serialize, term, solve, nodeOf, Vn, In, cam, ctl, scene, R, env, run, fitBB, BB, place, clickTerm, setMode, frameAll, checks };
})();
