/* parts.js : ชิ้นส่วนของแซนด์บ็อกซ์ ตำแหน่งขา วิธีเสียบ และพฤติกรรมทางไฟฟ้าของแต่ละชิ้น */
(function () {
  'use strict';
  const T = THREE, PI = Math.PI, { M, mat } = K;
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ================= กริดรูของเบรดบอร์ด 830 รู (ศูนย์กลางที่จุดกำเนิด) ================= */
  const BB = (window.BB = {
    H: 0.85, P: 0.254,
    rz: [2.235, 1.98, 1.397, 1.143, 0.889, 0.635, 0.381, -0.381, -0.635, -0.889, -1.143, -1.397, -1.98, -2.235],
    rn: ['+', '−', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', '+', '−'],
    cx: (c) => -7.874 + c * 0.254,
    exists(c, r) { if (!(c >= 0 && c <= 62 && r >= 0 && r <= 13)) return false; if (r < 2 || r > 11) return c >= 2 && c <= 60 && (c - 2) % 6 !== 5; return true; },
    net(c, r) { return r === 0 ? 'RAIL_TP' : r === 1 ? 'RAIL_TN' : r === 12 ? 'RAIL_BP' : r === 13 ? 'RAIL_BN' : (r <= 6 ? 'T' : 'B') + c; },
    pos: (c, r) => V3(BB.cx(c), BB.H, BB.rz[r]),
    id: (c, r) => 'h:' + c + ':' + r,
    parse(id) { const m = /^h:(\d+):(\d+)$/.exec(id); return m ? [+m[1], +m[2]] : null; },
    nearest(x, z, tol = 0.16) {
      const c = Math.round((x + 7.874) / 0.254); let r = -1, d = 9;
      BB.rz.forEach((zz, i) => { const dd = Math.abs(zz - z); if (dd < d) { d = dd; r = i; } });
      if (!BB.exists(c, r)) return null;
      return Math.hypot(x - BB.cx(c), d) < tol ? [c, r] : null;
    },
    name(c, r) { return r >= 2 && r <= 11 ? BB.rn[r] + (c + 1) : `ราง ${BB.rn[r]} ${r < 2 ? 'ฝั่งล่าง' : 'ฝั่งบน'}`; },
    strip(c, r) {
      if (r < 2 || r > 11) { const o = []; for (let i = 0; i < 63; i++) if (BB.exists(i, r)) o.push([i, r]); return o; }
      const r0 = r <= 6 ? 2 : 7; return [0, 1, 2, 3, 4].map((k) => [c, r0 + k]);
    },
    stripName(c, r) { return r < 2 || r > 11 ? `ราง ${BB.rn[r]} ${r < 2 ? 'ฝั่งล่าง' : 'ฝั่งบน'} (ต่อถึงกันตลอดแนว)` : `แถวที่ ${c + 1} ช่อง ${r <= 6 ? 'a–e' : 'f–j'} (5 รูต่อถึงกัน)`; },
  });

  const byModel = (id) => window.MODELS.find((m) => m.id === id);
  const bare = (id, o) => { K.BARE = true; try { return byModel(id).build(o); } finally { K.BARE = false; } };

  /* หัว Dupont ตัวผู้ที่ย้ำไว้ปลายสายของอุปกรณ์ (แบตเตอรี่ มอเตอร์ ปั๊ม) */
  function crimp(g, end, dir) {
    const d = dir.clone().setY(0).normalize(), q = new T.Group();
    q.position.copy(end); q.rotation.y = Math.atan2(-d.z, d.x); g.add(q);
    K.rbox(q, 1.0, 0.25, 0.25, 0.03, mat.blkG, 0.5, -0.05, 0);
    K.box(q, 0.32, 0.01, 0.14, M('#3a3a3d', 0.4), 0.45, 0.2, 0);
    K.box(q, 0.55, 0.064, 0.064, mat.gold, 1.27, 0.045, 0);
    return { pos: end.clone().add(d.clone().multiplyScalar(1.55)).setY(end.y + 0.077), dir: d, kind: 'pin' };
  }
  const lead = (L, pts, r = 0.024) => K.lead(L, pts, r);
  /* ขาลงรู: จากจุดออกจากตัวอุปกรณ์ -> เหนือรู -> ลงรู */
  const legTo = (L, from, q, r = 0.024, hy = 0.22) => lead(L, [from, [q.x, Math.min(hy, from[1]), q.z], [q.x, -0.3, q.z]], r);

  const LEDC = {
    red: { hex: '#ff2a1a', vf: 1.9, th: 'แดง' }, yellow: { hex: '#ffc21a', vf: 2.0, th: 'เหลือง' }, green: { hex: '#1fd655', vf: 2.2, th: 'เขียว' },
    blue: { hex: '#2a6bff', vf: 2.8, th: 'น้ำเงิน' }, white: { hex: '#f4f7ff', vf: 2.9, th: 'ขาว' },
  };
  const RES = [[100, '100 Ω'], [220, '220 Ω'], [330, '330 Ω'], [470, '470 Ω'], [1000, '1 kΩ'], [2000, '2 kΩ'], [4700, '4.7 kΩ'], [10000, '10 kΩ'], [100000, '100 kΩ']];
  const fmtR = (r) => (r >= 1e6 ? +(r / 1e6).toFixed(2) + ' MΩ' : r >= 1000 ? +(r / 1000).toFixed(2) + ' kΩ' : +r.toFixed(1) + ' Ω');
  const fmtI = (i) => { const a = Math.abs(i); return a >= 1 ? a.toFixed(2) + ' A' : a >= 0.001 ? (a * 1000).toFixed(1) + ' mA' : a >= 1e-6 ? (a * 1e6).toFixed(0) + ' µA' : '0 mA'; };
  const fmtV = (v) => (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2)) + ' V';
  window.FMT = { R: fmtR, I: fmtI, V: fmtV };

  const D = (window.PARTS = {});
  const ORDER = (window.PART_ORDER = []);
  const def = (o) => { D[o.id] = o; ORDER.push(o.id); };

  /* =====================================================================
     ชิ้นส่วนพื้นฐาน (ขางอได้ เสียบตามรูจริง)
     ===================================================================== */
  def({
    id: 'resistor', cat: 'basic', name: 'ตัวต้านทาน', short: 'R', mount: 'bb', flex: true, fp: [[0, 0], [4, 0]], pins: ['ขา 1', 'ขา 2'],
    props: { r: 220 }, ui: [{ k: 'r', label: 'ค่าความต้านทาน', type: 'select', opts: RES }],
    tip: 'จำกัดกระแส ไม่มีขั้ว · ค่าดูจากแถบสี',
    build(pt) {
      const g = new T.Group(), y = 0.3, r = K.resistor(g, K.bands(pt.p.r), 0, y, 0, { noLegs: true });
      return { g, legs(L, P) { P.forEach((q, i) => legTo(L, [(i ? 1 : -1) * 0.3, y, 0], q, 0.03, y)); }, setProps() { r.set(K.bands(pt.p.r)); } };
    },
    elems: (pt, n) => [{ t: 'R', id: pt.uid, a: n(0), b: n(1), r: pt.p.r }],
    info: (pt, c) => [['ค่า', fmtR(pt.p.r)], ['กระแส', fmtI(c.I(pt.uid))], ['แรงดันตกคร่อม', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 1)))], ['กำลังไฟ', (c.I(pt.uid) ** 2 * pt.p.r * 1000).toFixed(1) + ' mW']],
    view(pt, c) { const p = c.I(pt.uid) ** 2 * pt.p.r; if (p > 0.25) c.warn(pt, `ตัวต้านทาน ${fmtR(pt.p.r)} รับกำลังไฟ ${(p * 1000).toFixed(0)} mW เกินพิกัด 250 mW จะร้อนจนไหม้`); },
  });

  def({
    id: 'led', cat: 'basic', name: 'LED 5 มม.', short: 'LED', mount: 'bb', flex: true, fp: [[0, 0], [1, 0]], pins: ['ขายาว + (แอโนด)', 'ขาสั้น − (แคโทด)'],
    props: { c: 'red' }, ui: [{ k: 'c', label: 'สี', type: 'select', opts: Object.entries(LEDC).map(([k, v]) => [k, v.th]), rebuild: true }],
    tip: 'ขายาวคือขั้วบวก ต้องต่อตัวต้านทานจำกัดกระแสเสมอ',
    build(pt) {
      const g = new T.Group(), l = K.led5(g, LEDC[pt.p.c].hex, 0, 0, 0, { legH: 0.95, noLegs: true }), y0 = l.y0;
      return {
        g, led: l,
        legs(L, P) {
          const a = P[0], k = P[1];
          lead(L, [[-0.127, y0 + 0.02, 0], [-0.127, 0.66, 0], [-0.2, 0.56, 0], [-0.2, 0.44, 0], [a.x, 0.3, a.z], [a.x, -0.3, a.z]], 0.022);
          lead(L, [[0.127, y0 + 0.02, 0], [0.127, 0.5, 0], [k.x, 0.3, k.z], [k.x, -0.3, k.z]], 0.022);
        },
      };
    },
    elems: (pt, n) => (pt.st.burnt ? [] : [{ t: 'D', id: pt.uid, a: n(0), k: n(1), vf: LEDC[pt.p.c].vf, rs: 14 }]),
    info: (pt, c) => [['สี', LEDC[pt.p.c].th], ['กระแส', pt.st.burnt ? 'ไหม้แล้ว (วงจรขาด)' : fmtI(c.I(pt.uid))], ['แรงดันคร่อม', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 1)))]],
    view(pt, c) {
      const i = pt.st.burnt ? 0 : c.I(pt.uid), m = pt.vis.led;
      if (i > 0.05 && c.dt > 0) { pt.st.hot = (pt.st.hot || 0) + c.dt; if (pt.st.hot > 0.25) { pt.st.burnt = true; c.event(pt, 'burn'); } } else pt.st.hot = 0;
      if (pt.st.burnt) { m.set(0); m.ep.color.set('#2b2420'); m.ep.opacity = 0.95; c.warn(pt, 'LED ไหม้แล้ว เพราะกระแสเกิน (ไม่มีตัวต้านทานจำกัดกระแส) กดปุ่ม "เปลี่ยนชิ้นใหม่" ในแผงคุณสมบัติ'); return; }
      m.set(i < 1e-5 ? 0 : clamp(Math.pow(i / 0.006, 0.5), 0.06, 1.3));
      if (i > 0.03) c.warn(pt, `กระแสผ่าน LED ${fmtI(i)} เกิน 20 mA เพิ่มค่าตัวต้านทานก่อน LED จะเสีย`);
    },
  });

  def({
    id: 'rgb', cat: 'basic', name: 'LED RGB (แคโทดร่วม)', short: 'RGB', mount: 'bb', flex: true, fp: [[0, 0], [1, 0], [2, 0], [3, 0]], pins: ['R (แดง)', 'ขาร่วม − (ยาวสุด)', 'G (เขียว)', 'B (น้ำเงิน)'],
    props: {}, tip: 'ขายาวสุดต่อ GND · ขาสีต่อ GPIO ผ่าน R ของตัวเอง',
    build(pt) {
      const g = new T.Group(), l = K.led5(g, '#ffffff', 0, 0, 0, { legH: 0.95, diffused: true, legs: [-0.381, -0.127, 0.127, 0.381], noLegs: true }), y0 = l.y0;
      return { g, led: l, legs(L, P) { P.forEach((q, i) => { const tx = (i - 1.5) * 0.11; lead(L, [[tx, y0 + 0.02, 0], [tx, 0.62, 0], [q.x, 0.3, q.z], [q.x, -0.3, q.z]], 0.022); }); } };
    },
    elems: (pt, n) => [[0, 1.9], [2, 2.6], [3, 2.8]].map(([p, vf]) => ({ t: 'D', id: pt.uid + ':' + p, a: n(p), k: n(1), vf, rs: 16 })),
    info: (pt, c) => [['แดง', fmtI(c.I(pt.uid + ':0'))], ['เขียว', fmtI(c.I(pt.uid + ':2'))], ['น้ำเงิน', fmtI(c.I(pt.uid + ':3'))]],
    view(pt, c) {
      const k = [0, 2, 3].map((p) => clamp(Math.pow(c.I(pt.uid + ':' + p) / 0.01, 0.6), 0, 1.2)), mx = Math.max(...k);
      pt.vis.led.set(mx < 0.02 ? 0 : mx, mx < 0.02 ? undefined : new T.Color(k[0] / mx, k[1] / mx, k[2] / mx));
    },
  });

  def({
    id: 'button', cat: 'basic', name: 'สวิตช์ปุ่มกด', short: 'SW', mount: 'bb', flex: true, fp: [[0, 0], [4, 0], [0, 3], [4, 3]], pins: ['ขา 1 (ฝั่ง A)', 'ขา 2 (ฝั่ง A)', 'ขา 3 (ฝั่ง B)', 'ขา 4 (ฝั่ง B)'],
    props: { cap: '#e23a2c' }, ui: [{ k: 'cap', label: 'สีฝาปุ่ม', type: 'select', opts: [['#e23a2c', 'แดง'], ['#2c6fe2', 'น้ำเงิน'], ['#f2c21b', 'เหลือง'], ['#2aa84a', 'เขียว'], ['#2a2a2e', 'ดำ']], rebuild: true }],
    tip: 'วางคร่อมร่องกลาง ขาฝั่งเดียวกันต่อถึงกันเสมอ · คลิกค้างที่ปุ่มเพื่อกด', press: true, bridge: [[0, 1], [2, 3]],
    build(pt) {
      const g = new T.Group(), y0 = 0.32;
      K.rbox(g, 1.2, 0.36, 1.2, 0.04, mat.blkG, 0, y0, 0);
      K.box(g, 1.22, 0.025, 1.22, mat.brushed, 0, y0 + 0.36, 0);
      [-1, 1].forEach((sz) => K.box(g, 0.3, 0.32, 0.025, mat.brushed, 0, y0 + 0.06, sz * 0.62));
      [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([a, b]) => K.cyl(g, 0.06, 0.06, 0.02, M('#2b2b2e', 0.5), a, y0 + 0.385, b, 12));
      const act = new T.Group(); g.add(act);
      K.cyl(act, 0.34, 0.34, 0.14, mat.blk, 0, y0 + 0.385, 0, 32);
      K.lathe(act, [[0, 0], [0.56, 0], [0.57, 0.04], [0.57, 0.27], [0.54, 0.34], [0.46, 0.38], [0, 0.39]], M(pt.p.cap, 0.38), 0, y0 + 0.45, 0, 48);
      return {
        g, act,
        legs(L, P) { P.forEach((q) => { const sx = Math.sign(q.x) * 0.5, sz = Math.sign(q.z) * 0.6; K.box(L, 0.1, 0.12, 0.03, mat.tin, sx, y0 - 0.05, sz); lead(L, [[sx, y0, sz], [sx, 0.12, sz], [q.x, 0.05, q.z], [q.x, -0.3, q.z]], 0.03); }); },
      };
    },
    elems: (pt, n) => [{ t: 'R', id: pt.uid + ':a', a: n(0), b: n(1), r: 0.02 }, { t: 'R', id: pt.uid + ':b', a: n(2), b: n(3), r: 0.02 }, { t: 'SW', id: pt.uid, a: n(0), b: n(2), on: !!pt.st.pressed }],
    info: (pt) => [['สถานะ', pt.st.pressed ? 'กดอยู่ (วงจรต่อ)' : 'ปล่อย (วงจรขาด)']],
    view(pt) { pt.vis.act.position.y = pt.st.pressed ? -0.08 : 0; },
  });

  def({
    id: 'pot', cat: 'basic', name: 'โพเทนชิโอมิเตอร์ 10 kΩ', short: 'POT', mount: 'bb', flex: true, fp: [[0, 0], [2, 0], [4, 0]], pins: ['ขาริม 1', 'ขากลาง (wiper)', 'ขาริม 3'],
    props: { pos: 50 }, ui: [{ k: 'pos', label: 'ตำแหน่งการหมุน', type: 'range', min: 0, max: 100, unit: '%' }],
    tip: 'หมุนด้วยแถบเลื่อน หรือเลื่อนล้อเมาส์บนตัวโพเทนชิโอมิเตอร์', wheel: 'pos',
    build(pt) {
      const g = new T.Group(), B = new T.Group(); B.position.z = -1.16; g.add(B);
      const y0 = 0.25;
      K.cyl(B, 0.8, 0.8, 0.12, M('#6b4a2b', 0.6), 0, y0, 0, 48);
      K.cyl(B, 0.81, 0.81, 0.5, mat.brushed, 0, y0 + 0.12, 0, 48);
      K.text(B, ['B10K'], 0.5, 0.2, -0.32, y0 + 0.62, 0.45, { col: '#4a4d52', k: 0.8, S: 500, metal: 0.8, rough: 0.35 });
      K.cyl(B, 0.36, 0.36, 0.6, mat.brass, 0, y0 + 0.62, 0, 32);
      K.cyl(B, 0.55, 0.55, 0.18, mat.chrome, 0, y0 + 0.66, 0, 6);
      const shaft = new T.Group(); shaft.position.y = y0 + 0.62; B.add(shaft);
      const kg = new T.CylinderGeometry(0.3, 0.3, 1.0, 36, 1), pa = kg.attributes.position;
      for (let i = 0; i < 2 * 37; i++) { const k = i % 37 % 2 ? 1.0 : 1.09; pa.setX(i, pa.getX(i) * k); pa.setZ(i, pa.getZ(i) * k); }
      kg.computeVertexNormals();
      K.mesh(shaft, kg, mat.steel, 0, 1.1, 0);
      K.box(shaft, 0.62, 0.12, 0.08, mat.hole, 0, 1.53, 0);
      K.box(shaft, 0.06, 0.012, 0.22, M('#f2f2ee', 0.4), 0, 1.6, 0.16);
      K.box(B, 1.45, 0.12, 0.5, M('#6b4a2b', 0.6), 0, y0, 0.62);
      return {
        g, shaft,
        legs(L, P) { P.forEach((q) => { K.box(L, 0.2, 0.035, 0.55, mat.tin, q.x, y0 + 0.04, -0.26); K.box(L, 0.2, 0.28, 0.035, mat.tin, q.x, y0 - 0.2, 0); K.box(L, 0.09, y0 - 0.2 + 0.3, 0.035, mat.tin, q.x, -0.3, 0); }); },
      };
    },
    elems(pt, n) { const k = clamp(pt.p.pos / 100, 0, 1); return [{ t: 'R', id: pt.uid + ':a', a: n(0), b: n(1), r: Math.max(1, 10000 * k) }, { t: 'R', id: pt.uid + ':b', a: n(1), b: n(2), r: Math.max(1, 10000 * (1 - k)) }]; },
    info: (pt, c) => [['ตำแหน่ง', pt.p.pos + ' %'], ['ขา 1 ถึงขากลาง', fmtR(Math.max(1, 100 * pt.p.pos))], ['แรงดันขากลาง', fmtV(c.V(c.n(pt, 1)))]],
    view(pt) { pt.vis.shaft.rotation.y = (0.5 - pt.p.pos / 100) * 2 * 2.6; },
  });

  def({
    id: 'ldr', cat: 'basic', name: 'ตัวต้านทานไวแสง LDR', short: 'LDR', mount: 'bb', flex: true, fp: [[0, 0], [1, 0]], pins: ['ขา 1', 'ขา 2'],
    props: {}, tip: 'ยิ่งสว่าง ความต้านทานยิ่งลดลง · ปรับแสงที่แผง "สภาพแวดล้อม"',
    build() {
      const g = new T.Group(), y0 = 0.8;
      const tex = K.draw(256, 256, (c) => { c.fillStyle = '#e9e2d0'; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill(); c.fillStyle = '#c4572a'; c.fillRect(30, 40, 196, 176); c.strokeStyle = '#efe3c4'; c.lineWidth = 12; c.beginPath(); let y = 52; c.moveTo(40, y); for (let i = 0; i < 6; i++) { c.lineTo(216, y); y += 14; c.lineTo(216, y); c.moveTo(40, y); y += 14; c.lineTo(216, y); } c.stroke(); c.fillStyle = '#d8d0b8'; c.fillRect(20, 30, 30, 196); c.fillRect(206, 30, 30, 196); });
      K.cyl(g, 0.27, 0.27, 0.22, M('#f2ead8', 0.3), 0, y0, 0, 40);
      K.decal(g, 0.5, 0.5, K.dmat(tex, { roughness: 0.25 }), 0, y0 + 0.22, 0);
      K.cyl(g, 0.28, 0.28, 0.03, K.PH({ color: '#ffffff', transparent: true, opacity: 0.25, roughness: 0.02, clearcoat: 1 }), 0, y0 + 0.22, 0, 40);
      return { g, legs(L, P) { P.forEach((q, i) => lead(L, [[(i ? 1 : -1) * 0.14, y0 + 0.02, 0], [(i ? 1 : -1) * 0.17, 0.45, 0], [q.x, 0.25, q.z], [q.x, -0.3, q.z]], 0.022)); } };
    },
    elems: (pt, n, E) => [{ t: 'R', id: pt.uid, a: n(0), b: n(1), r: Math.pow(10, 6 - 2.8 * clamp(E.light / 100, 0, 1)) }],
    info: (pt, c) => [['แสงตอนนี้', c.env.light + ' %'], ['ความต้านทาน', fmtR(Math.pow(10, 6 - 2.8 * c.env.light / 100))]],
  });


  /* เทอร์มิสเตอร์ NTC 10 kΩ (B = 3950) ค่าตามอุณหภูมิในแผงสภาพแวดล้อม */
  const ENAM = M('#b4562e', 0.3, 0.8);
  const ntcR = (tc) => 10000 * Math.exp(3950 * (1 / (tc + 273.15) - 1 / 298.15));
  def({
    id: 'ntc', cat: 'basic', name: 'เทอร์มิสเตอร์ NTC 10 kΩ', short: 'NTC', mount: 'bb', flex: true, fp: [[0, 0], [1, 0]], pins: ['ขา 1', 'ขา 2'],
    props: {}, tip: 'ยิ่งร้อน ความต้านทานยิ่งลด · ปรับอุณหภูมิที่แผง "สภาพแวดล้อม"',
    build() {
      const g = new T.Group(), y0 = 0.75;
      K.sph(g, 0.17, M('#121213', 0.25), 0, y0 + 0.05, 0, { ws: 28, hs: 18 }).scale.set(1, 1.3, 0.75);
      return { g, legs(L, P) { P.forEach((q, i) => K.tube(L, [[(i ? 1 : -1) * 0.06, y0, 0], [(i ? 1 : -1) * 0.13, 0.45, 0], [q.x, 0.2, q.z], [q.x, -0.3, q.z]], 0.02, ENAM, { bend: 0.08 })); } };
    },
    elems: (pt, n, E) => [{ t: 'R', id: pt.uid, a: n(0), b: n(1), r: ntcR(E.temp) }],
    info: (pt, c) => [['อุณหภูมิตอนนี้', c.env.temp + ' °C'], ['ความต้านทาน', fmtR(ntcR(c.env.temp))], ['กระแส', fmtI(c.I(pt.uid))]],
  });

  /* สวิตช์เลื่อน SPDT: คลิกเพื่อสลับ ขากลางต่อกับขาซ้ายหรือขาขวา */
  def({
    id: 'slide', cat: 'basic', name: 'สวิตช์เลื่อน SPDT', short: 'SS', mount: 'bb', flex: true, fp: [[0, 0], [1, 0], [2, 0]], pins: ['ขา 1', 'ขากลาง (COM)', 'ขา 3'],
    props: {}, tip: 'คลิกที่สวิตช์เพื่อเลื่อน · ขากลางต่อกับขา 1 หรือขา 3', toggle: true,
    build() {
      const g = new T.Group(), y0 = 0.35;
      K.box(g, 0.86, 0.38, 0.37, mat.brushed, 0, y0, 0);
      K.box(g, 0.86, 0.08, 0.37, mat.chip, 0, y0 - 0.08, 0);
      const knob = K.box(g, 0.16, 0.42, 0.17, mat.chip, -0.12, y0 + 0.38, 0);
      return { g, knob, legs(L, P) { P.forEach((q, i) => lead(L, [[(i - 1) * 0.25, y0 - 0.08, 0], [(i - 1) * 0.25, 0.2, 0], [q.x, 0.12, q.z], [q.x, -0.3, q.z]], 0.025)); } };
    },
    elems: (pt, n) => [{ t: 'SW', id: pt.uid + ':a', a: n(1), b: n(0), on: !pt.st.on }, { t: 'SW', id: pt.uid + ':b', a: n(1), b: n(2), on: !!pt.st.on }],
    info: (pt) => [['ตำแหน่ง', pt.st.on ? 'ขวา: ขากลางต่อขา 3' : 'ซ้าย: ขากลางต่อขา 1']],
    view(pt) { pt.vis.knob.position.x = pt.st.on ? 0.12 : -0.12; },
  });

  def({
    id: 'diode', cat: 'basic', name: 'ไดโอด 1N4007', short: 'D', mount: 'bb', flex: true, fp: [[0, 0], [4, 0]], pins: ['แอโนด (+)', 'แคโทด (−, ขีดเทา)'],
    props: {}, tip: 'กระแสไหลทางเดียวจากแอโนดไปแคโทด (ด้านขีดเทา)',
    build() {
      const g = new T.Group(), y = 0.3, len = 0.52, r = 0.135, m = M('#1a1a1b', 0.4);
      K.cylX(g, r, len, m, 0, y, 0, 32);
      [-1, 1].forEach((s) => K.sph(g, r, m, s * len / 2, y, 0, { ws: 24, hs: 12 }).scale.set(0.25, 1, 1));
      K.cylX(g, r + 0.004, 0.07, M('#d9d9d9', 0.4), len / 2 - 0.1, y, 0, 32);
      K.text(g, '1N4007', 0.3, 0.09, -0.05, y + 0.135, 0, { col: '#cfcfcf', k: 0.8, S: 900 });
      return { g, legs(L, P) { P.forEach((q, i) => legTo(L, [(i ? 1 : -1) * 0.29, y, 0], q, 0.04, y)); } };
    },
    elems: (pt, n) => [{ t: 'D', id: pt.uid, a: n(0), k: n(1), vf: 0.7, rs: 0.3 }],
    info: (pt, c) => [['กระแส', fmtI(c.I(pt.uid))], ['สถานะ', c.I(pt.uid) > 1e-5 ? 'นำกระแส (ไบแอสตรง)' : 'ไม่นำกระแส']],
  });

  def({
    id: 'bc547', cat: 'basic', name: 'ทรานซิสเตอร์ NPN BC547', short: 'Q', mount: 'bb', flex: true, fp: [[0, 0], [1, 0], [2, 0]], pins: ['C (คอลเลกเตอร์)', 'B (เบส)', 'E (อิมิตเตอร์)'],
    props: {}, tip: 'มองด้านแบน ขาเรียง C B E · ต่อ R 1 kΩ ที่เบสเสมอ',
    build() {
      const g = new T.Group(), y0 = 0.5, q = new T.Group(); q.position.z = 0.08; g.add(q);
      K.mesh(q, new T.CylinderGeometry(0.24, 0.24, 0.5, 32, 1, false, PI / 2, PI), mat.chip, 0, y0 + 0.25, 0);
      K.box(q, 0.48, 0.5, 0.01, mat.chip, 0, y0, 0.0);
      K.text(q, ['BC547', 'C B E'], 0.4, 0.3, 0, y0 + 0.28, 0.006, { vertical: true, col: '#a8a8ad', k: 0.72, S: 800 });
      return { g, legs(L, P) { P.forEach((p, i) => lead(L, [[(i - 1) * 0.11, y0, 0], [(i - 1) * 0.127, 0.32, 0], [p.x, 0.18, p.z], [p.x, -0.3, p.z]], 0.022)); } };
    },
    elems(pt, n, E, V, mem) {
      const c = n(0), b = n(1), e = n(2), k = 'q' + pt.uid;
      const ib = Math.max(0, (V(b) - V(e) - 0.65) / 40), vce = V(c) - V(e);
      let want = 1e8; if (ib > 1e-8 && vce > 0) want = clamp(Math.max(0.02, vce) / (200 * ib), 1.2, 1e8);
      const prev = mem[k] ?? 1e8, r = Math.exp(0.5 * Math.log(prev) + 0.5 * Math.log(want)); mem[k] = r;
      return [{ t: 'D', id: pt.uid + ':be', a: b, k: e, vf: 0.65, rs: 40 }, { t: 'R', id: pt.uid + ':ce', a: c, b: e, r }];
    },
    info: (pt, c) => [['กระแสเบส Ib', fmtI(c.I(pt.uid + ':be'))], ['กระแสคอลเลกเตอร์ Ic', fmtI(c.I(pt.uid + ':ce'))], ['Vce', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 2)))], ['สถานะ', c.I(pt.uid + ':ce') > 1e-4 ? (c.V(c.n(pt, 0)) - c.V(c.n(pt, 2)) < 0.3 ? 'อิ่มตัว (สวิตช์ปิดวงจร)' : 'ขยายสัญญาณ') : 'คัตออฟ (สวิตช์เปิดวงจร)']],
    view(pt, c) { if (c.I(pt.uid + ':ce') > 0.1) c.warn(pt, 'กระแสคอลเลกเตอร์เกิน 100 mA ซึ่งเป็นพิกัดของ BC547 ใช้มอสเฟตแทนสำหรับโหลดใหญ่'); if (c.I(pt.uid + ':be') > 0.01) c.warn(pt, 'กระแสเบสสูงเกินไป ต้องมีตัวต้านทานต่ออนุกรมที่ขาเบส (เช่น 1 kΩ)'); },
  });

  def({
    id: 'mosfet', cat: 'basic', name: 'มอสเฟต IRLZ44N', short: 'MOS', mount: 'bb', flex: true, fp: [[0, 0], [1, 0], [2, 0]], pins: ['G (เกต)', 'D (เดรน)', 'S (ซอร์ส)'],
    props: {}, tip: 'ขา G D S · ใช้ขับมอเตอร์ ปั๊ม แถบไฟ ที่กินกระแสมาก',
    build() {
      const g = new T.Group(), b0 = 0.75;
      K.rbox(g, 1.0, 0.9, 0.45, 0.03, mat.chip, 0, b0, 0.05);
      K.box(g, 1.0, 1.35, 0.13, mat.tin, 0, b0 + 0.2, -0.22);
      K.cylZ(g, 0.18, 0.16, mat.hole, 0, b0 + 1.2, -0.22, 24);
      K.text(g, ['IRLZ44N', 'G  D  S'], 0.85, 0.42, 0, b0 + 0.5, 0.281, { vertical: true, col: '#a8a8ad', k: 0.62, S: 600 });
      return { g, legs(L, P) { P.forEach((p, i) => { const x = (i - 1) * 0.254; K.box(L, 0.14, 0.25, 0.05, mat.tin, x, b0 - 0.25, 0.05); lead(L, [[x, b0 - 0.2, 0.05], [x, 0.3, 0.05], [p.x, 0.15, p.z], [p.x, -0.3, p.z]], 0.035); }); } };
    },
    elems(pt, n, E, V) {
      const vgs = V(n(0)) - V(n(2)), k = clamp((vgs - 1.0) / 1.8, 0, 1), r = Math.exp(Math.log(1e8) * (1 - k) + Math.log(0.035) * k);
      return [{ t: 'R', id: pt.uid + ':ds', a: n(1), b: n(2), r }];
    },
    info: (pt, c) => [['Vgs', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 2)))], ['กระแสเดรน', fmtI(c.I(pt.uid + ':ds'))], ['สถานะ', c.V(c.n(pt, 0)) - c.V(c.n(pt, 2)) > 2 ? 'นำกระแส (ON)' : 'ไม่นำกระแส (OFF)']],
    view(pt, c) { if (!c.isDriven(c.n(pt, 0))) c.warn(pt, 'ขาเกตของมอสเฟตลอย ควรต่อตัวต้านทาน 10 kΩ จากเกตลง GND เพื่อให้ปิดสนิท'); },
  });

  def({
    id: 'buzzer', cat: 'basic', name: 'บัซเซอร์แอคทีฟ', short: 'BZ', mount: 'bb', flex: true, fp: [[0, 0], [3, 0]], pins: ['ขายาว (+)', 'ขาสั้น (−)'],
    props: {}, tip: 'จ่ายไฟก็ดังเอง ขายาวคือขั้วบวก',
    build() {
      const g = new T.Group(), y0 = 0.3, body = new T.Group(); g.add(body);
      K.cyl(body, 0.6, 0.6, 0.95, M('#141416', 0.3), 0, y0, 0, 48);
      K.mesh(body, new T.TorusGeometry(0.57, 0.04, 10, 48), M('#141416', 0.3), 0, y0 + 0.94, 0).rotation.x = PI / 2;
      K.cyl(body, 0.12, 0.12, 0.02, mat.hole, 0, y0 + 0.95, 0, 20);
      K.text(body, '+', 0.3, 0.3, -0.36, y0 + 0.96, 0, { col: '#dfdfdf', k: 0.9, S: 300 });
      const rip = K.ripples(g, { x: 0, y: y0 + 1.1, z: 0, axis: 'y', color: '#ffd166', n: 3, min: 0.65, max: 1.05, speed: 1.4, alpha: 0.5 });
      return { g, body, rip, legs(L, P) { P.forEach((q) => lead(L, [[q.x, y0 + 0.05, 0], [q.x, -0.3, q.z]], 0.025)); } };
    },
    elems: (pt, n) => [{ t: 'D', id: pt.uid, a: n(0), k: n(1), vf: 0.6, rs: 110 }],
    info: (pt, c) => [['กระแส', fmtI(c.I(pt.uid))], ['เสียง', c.I(pt.uid) > 0.006 ? 'ดัง' : 'เงียบ']],
    view(pt, c) { const on = c.I(pt.uid) > 0.006; pt.vis.rip.tick(c.t, on); pt.vis.body.position.x = on ? Math.sin(c.t * 90) * 0.004 : 0; c.sound(pt.uid, on ? c.toneOn(pt, 0) || 2300 : 0); },
  });

  /* =====================================================================
     โมดูลเซนเซอร์ที่เสียบลงเบรดบอร์ด (ขาแข็ง ต้องตรงรู)
     ===================================================================== */
  const powered = (c, pt, vi, gi, min) => c.V(c.n(pt, vi)) - c.V(c.n(pt, gi)) >= min;
  def({
    id: 'dht11', cat: 'sensor', name: 'DHT11 อุณหภูมิ/ความชื้น', short: 'DHT', mount: 'bb', yOff: 0,
    pinsLocal: [V3(-0.254, -0.3, -0.127), V3(0, -0.3, -0.127), V3(0.254, -0.3, -0.127)], pins: ['S (สัญญาณ)', '+ (ไฟเลี้ยง)', '− (GND)'],
    props: {}, tip: 'S ต่อ GPIO · + ต่อ 3V3 · − ต่อ GND · ใช้ไลบรารี DHT',
    build() { const m = bare('dht11'); return { g: m.g, api: m.api }; },
    elems: (pt, n) => [{ t: 'R', id: pt.uid + ':pw', a: n(1), b: n(2), r: 3300 }, { t: 'R', id: pt.uid + ':pu', a: n(0), b: n(1), r: 10000 }],
    info: (pt, c) => [['ไฟเลี้ยง', fmtV(c.V(c.n(pt, 1)) - c.V(c.n(pt, 2)))], ['อุณหภูมิจริง', c.env.temp + ' °C'], ['ความชื้นจริง', c.env.hum + ' %']],
    view(pt, c) { const on = powered(c, pt, 1, 2, 3.0); pt.st.on = on; pt.vis.api.power(on ? 1 : 0); },
  });

  def({
    id: 'hcsr04', cat: 'sensor', name: 'HC-SR04 วัดระยะ', short: 'US', mount: 'bb', yOff: 0,
    pinsLocal: [-0.381, -0.127, 0.127, 0.381].map((x) => V3(x, -0.3, -0.127)), pins: ['Vcc (5V)', 'Trig', 'Echo', 'Gnd'],
    props: {}, tip: 'ต้องใช้ไฟ 5V · Echo ส่งออก 5V ควรแบ่งแรงดันก่อนเข้า GPIO', obstacle: true,
    build() { const m = bare('hcsr04'); return { g: m.g, api: m.api }; },
    elems: (pt, n) => [{ t: 'R', id: pt.uid + ':pw', a: n(0), b: n(3), r: 330 }, { t: 'V', id: pt.uid + ':echo', a: n(2), b: n(3), v: pt.st.echo ? 5 : 0, r: 150 }, { t: 'R', id: pt.uid + ':trig', a: n(1), b: n(3), r: 10000 }],
    info: (pt, c) => [['ไฟเลี้ยง', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 3)))], ['ระยะวัตถุจริง', c.env.dist + ' ซม.'], ['เวลาเสียงสะท้อน', Math.round(c.env.dist * 58.3) + ' µs']],
    view(pt, c) {
      const v = c.V(c.n(pt, 0)) - c.V(c.n(pt, 3)); pt.st.on = v >= 4.5;
      if (v > 2.5 && v < 4.5) c.warn(pt, `HC-SR04 ได้ไฟเลี้ยงแค่ ${v.toFixed(1)} V ต้องการ 5 V (ต่อขา Vcc กับ 5V) ไม่งั้นวัดค่าไม่ได้`);
      pt.vis.api.ping(c.t, pt.st.on && c.t - (pt.st.lastPing || -9) < 0.6);
    },
  });

  def({
    id: 'pir', cat: 'sensor', name: 'PIR ตรวจจับคนเคลื่อนไหว', short: 'PIR', mount: 'bb', yOff: 0,
    pinsLocal: [-0.254, 0, 0.254].map((x) => V3(x, -0.25, 0.95)), pins: ['VCC (5V)', 'OUT', 'GND'],
    props: {}, tip: 'VCC ต่อ 5V · OUT ให้ 3.3 V เมื่อมีคนเคลื่อนไหว · กดปุ่ม "เดินผ่าน" ที่แผงสภาพแวดล้อม',
    build() { const m = bare('pir'); return { g: m.g, api: m.api }; },
    elems: (pt, n, E) => [{ t: 'R', id: pt.uid + ':pw', a: n(0), b: n(2), r: 5000 }, { t: 'V', id: pt.uid + ':out', a: n(1), b: n(2), v: pt.st.on && E.motion ? 3.3 : 0, r: 120 }],
    info: (pt, c) => [['ไฟเลี้ยง', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 2)))], ['การเคลื่อนไหว', c.env.motion ? 'มี' : 'ไม่มี'], ['ขา OUT', fmtV(c.V(c.n(pt, 1)) - c.V(c.n(pt, 2)))]],
    view(pt, c) {
      const v = c.V(c.n(pt, 0)) - c.V(c.n(pt, 2)), was = pt.st.on; pt.st.on = v >= 4.4; if (was !== pt.st.on) c.dirty();
      if (v > 2.5 && v < 4.4) c.warn(pt, `PIR ได้ไฟเลี้ยง ${v.toFixed(1)} V ต่ำกว่าที่ต้องการ (4.5–20 V) ให้ต่อ VCC กับขา 5V`);
      pt.vis.api.motion(c.t, pt.st.on && c.env.motion);
    },
  });


  /* เซนเซอร์อินฟราเรดหลบสิ่งกีดขวาง: OUT เป็น LOW เมื่อวัตถุอยู่ใกล้กว่าระยะที่ตั้ง */
  def({
    id: 'irobs', cat: 'sensor', name: 'IR หลบสิ่งกีดขวาง', short: 'IR', mount: 'bb', yOff: 0,
    pinsLocal: [-0.254, 0, 0.254].map((x) => V3(x, -0.25, -1.3)), pins: ['VCC', 'GND', 'OUT'],
    props: { th: 20 }, ui: [{ k: 'th', label: 'ระยะตรวจจับ', type: 'range', min: 2, max: 30, unit: ' ซม.' }],
    tip: 'OUT เป็น LOW เมื่อวัตถุใกล้กว่าระยะที่ตั้ง · ปรับระยะวัตถุที่แผงสภาพแวดล้อม',
    build() { const m = bare('irobs'); return { g: m.g, api: m.api }; },
    elems: (pt, n, E) => {
      const near = E.dist <= pt.p.th, on = pt.st.on;
      return [{ t: 'R', id: pt.uid + ':pw', a: n(0), b: n(1), r: 200 }, { t: 'V', id: pt.uid + ':out', a: n(2), b: n(1), v: on && !near ? (pt.st.vcc || 3.3) : 0, r: on && near ? 50 : 10000 }];
    },
    info: (pt, c) => [['ไฟเลี้ยง', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 1)))], ['ระยะวัตถุ', c.env.dist + ' ซม. (ตั้งไว้ ' + pt.p.th + ' ซม.)'], ['ขา OUT', fmtV(c.V(c.n(pt, 2)) - c.V(c.n(pt, 1))) + (c.env.dist <= pt.p.th ? ' · เจอวัตถุ' : ' · ไม่มีวัตถุ')]],
    view(pt, c) {
      const v = c.V(c.n(pt, 0)) - c.V(c.n(pt, 1)), was = pt.st.on, wv = pt.st.vcc || 0;
      pt.st.on = v >= 2.8; pt.st.vcc = Math.round(v * 10) / 10;
      if (was !== pt.st.on || Math.abs(wv - pt.st.vcc) > 0.05) c.dirty();
      if (v > 5.5) c.warn(pt, `โมดูล IR ได้ไฟ ${v.toFixed(1)} V เกิน 5 V`);
      pt.vis.api.set(pt.st.on, pt.st.on && c.env.dist <= pt.p.th);
    },
  });
  def({
    id: 'oled', cat: 'out', name: 'จอ OLED 0.96″ I²C', short: 'OLED', mount: 'bb', yOff: -0.1,
    pinsLocal: [-0.381, -0.127, 0.127, 0.381].map((x) => V3(x, -0.52, -1.12)), pins: ['GND', 'VCC', 'SCL', 'SDA'],
    props: {}, tip: 'SDA ต่อ GPIO21 · SCL ต่อ GPIO22 · ไลบรารี Adafruit SSD1306',
    build() { const m = bare('oled'); m.api.frame(null, false); return { g: m.g, api: m.api }; },
    elems: (pt, n) => [{ t: 'R', id: pt.uid + ':pw', a: n(1), b: n(0), r: 160 }, { t: 'R', id: pt.uid + ':sda', a: n(3), b: n(1), r: 10000 }, { t: 'R', id: pt.uid + ':scl', a: n(2), b: n(1), r: 10000 }],
    info: (pt, c) => [['ไฟเลี้ยง', fmtV(c.V(c.n(pt, 1)) - c.V(c.n(pt, 0)))], ['การสื่อสาร', pt.st.link ? 'เชื่อมต่อแล้ว (0x3C)' : 'ยังไม่ได้เชื่อมต่อ']],
    view(pt, c) {
      pt.st.on = powered(c, pt, 1, 0, 2.8);
      const d = pt.st.on && c.rt && c.rt.oleds.find((o) => o.ok && o.shown);
      pt.st.link = !!(pt.st.on && c.i2c(pt, 3, 2));
      const ver = d && pt.st.link ? d.ver : -1;
      if (ver !== pt.st.ver) { pt.st.ver = ver; pt.vis.api.frame(ver >= 0 ? d.out : null, ver >= 0); }
    },
  });

  /* =====================================================================
     โมดูลที่วางบนโต๊ะ (ต่อด้วยสายจัมเปอร์)
     ===================================================================== */
  const PIN = (x, y, z, dx, n) => ({ n, pos: V3(x, y, z), dir: V3(dx, 0, 0), kind: 'pin' });
  def({
    id: 'relay', cat: 'out', name: 'โมดูลรีเลย์ 5V', short: 'RLY', mount: 'free',
    ends: [PIN(-3.18, 0.287, -0.254, -1, 'DC+'), PIN(-3.18, 0.287, 0, -1, 'DC−'), PIN(-3.18, 0.287, 0.254, -1, 'IN'),
      { n: 'NO (ปกติเปิด)', pos: V3(2.5, 0.59, -0.5), dir: V3(1, 0, 0), kind: 'screw' }, { n: 'COM (ขาร่วม)', pos: V3(2.5, 0.59, 0), dir: V3(1, 0, 0), kind: 'screw' }, { n: 'NC (ปกติปิด)', pos: V3(2.5, 0.59, 0.5), dir: V3(1, 0, 0), kind: 'screw' }],
    props: { trig: 'H' }, ui: [{ k: 'trig', label: 'สั่งทำงานเมื่อ IN เป็น', type: 'select', opts: [['H', 'HIGH (ทริกเกอร์ระดับสูง)'], ['L', 'LOW (ทริกเกอร์ระดับต่ำ)']] }],
    tip: 'DC+ ต่อ 5V · DC− ต่อ GND · IN ต่อ GPIO · ฝั่งโหลดใช้ COM กับ NO',
    build() { const m = bare('relay'); return { g: m.g, api: m.api }; },
    elems(pt, n, E, V, mem) {
      const vcc = V(n(0)) - V(n(1)), vin = V(n(2)) - V(n(1)), k = 'r' + pt.uid;
      const want = vcc >= 3.8 && (pt.p.trig === 'H' ? vin >= 1.6 : vin <= 1.2);
      mem[k] = want; const on = !!mem[k];
      return [{ t: 'R', id: pt.uid + ':coil', a: n(0), b: n(1), r: on ? 70 : 2200 }, { t: 'R', id: pt.uid + ':in', a: n(2), b: pt.p.trig === 'H' ? n(1) : n(0), r: 4700 },
        { t: 'SW', id: pt.uid + ':no', a: n(4), b: n(3), on }, { t: 'SW', id: pt.uid + ':nc', a: n(4), b: n(5), on: !on }];
    },
    info: (pt, c) => [['ไฟเลี้ยงขดลวด', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 1)))], ['ขา IN', fmtV(c.V(c.n(pt, 2)) - c.V(c.n(pt, 1)))], ['หน้าสัมผัส', pt.st.on ? 'COM ต่อกับ NO' : 'COM ต่อกับ NC'], ['กระแสโหลด', fmtI(c.I(pt.uid + (pt.st.on ? ':no' : ':nc')))]],
    view(pt, c) {
      const vcc = c.V(c.n(pt, 0)) - c.V(c.n(pt, 1));
      const on = !!c.mem['r' + pt.uid]; if (on !== pt.st.on) { if (pt.st.on !== undefined) c.click(); pt.st.on = on; }
      pt.vis.api.set(vcc > 2.5 ? 1 : 0, on ? 1 : 0);
      if (vcc > 2.5 && vcc < 3.8 && (c.V(c.n(pt, 2)) - c.V(c.n(pt, 1))) > 1.6) c.warn(pt, `รีเลย์ 5V ได้ไฟเลี้ยงแค่ ${vcc.toFixed(1)} V ขดลวดดูดหน้าสัมผัสไม่ได้ ให้ต่อ DC+ กับขา 5V`);
    },
  });

  def({
    id: 'soil', cat: 'sensor', name: 'เซนเซอร์ความชื้นในดิน', short: 'SOIL', mount: 'free',
    ends: ['VCC', 'GND', 'DO', 'AO'].map((n, i) => PIN(4.18, 0.287, -0.6 - 0.381 + i * 0.254, 1, n)),
    props: {}, tip: 'AO ต่อ GPIO34 · ดินแห้งค่าสูง · ลากไปชิดกระถางของปั๊มเพื่อปักลงดิน',
    build() { const m = bare('soil'); return { g: m.g, api: m.api }; },
    /* pt.st.m = ความชื้นที่ขาส้อมสัมผัสอยู่ (sandbox ตั้งให้ทุกเฟรม: ปักในกระถาง = ดินในกระถาง, อยู่นอกดิน = 0) */
    elems(pt, n, E, V) {
      const m = clamp((pt.st.m ?? E.soil) / 100, 0, 1), vcc = Math.max(pt.st.vcc || 0, V ? V(n(0)) - V(n(1)) : 0);
      return [{ t: 'R', id: pt.uid + ':pw', a: n(0), b: n(1), r: 1500 }, { t: 'V', id: pt.uid + ':ao', a: n(3), b: n(1), v: vcc * (0.95 - 0.7 * m), r: 1000 }, { t: 'V', id: pt.uid + ':do', a: n(2), b: n(1), v: m > 0.45 ? 0 : vcc, r: 1000 }];
    },
    info: (pt, c) => { const m = pt.st.m ?? c.env.soil; return [['ความชื้นดิน', pt.st.air ? 'ยังไม่ได้ปักลงดิน' : Math.round(m) + ' %'], ['ขา AO', fmtV(c.V(c.n(pt, 3)) - c.V(c.n(pt, 1)))], ['ขา DO', m > 45 ? 'LOW (ชื้นพอ)' : 'HIGH (ดินแห้ง)']]; },
    view(pt, c) {
      const v = Math.max(0, c.V(c.n(pt, 0)) - c.V(c.n(pt, 1))), vv = v > 2.5 ? v : 0;
      if (Math.abs(vv - (pt.st.vcc || 0)) > 0.02) { pt.st.vcc = vv; c.dirty(); }
      pt.vis.api.leds(vv ? 1 : 0, vv && (pt.st.m ?? c.env.soil) > 45 ? 1 : 0);
    },
  });

  def({
    id: 'mq2', cat: 'sensor', name: 'เซนเซอร์ก๊าซ MQ-2', short: 'MQ2', mount: 'free',
    ends: ['AO', 'DO', 'GND', 'VCC'].map((n, i) => PIN(-2.53, 0.287, -0.381 + i * 0.254, -1, n)),
    props: {}, tip: 'VCC ต่อ 5V (ขดลวดร้อนกินไฟ 150 mA) · AO ออกได้ถึง 5V ต้องแบ่งแรงดันก่อนเข้า GPIO',
    build() { const m = bare('mq2'); return { g: m.g, api: m.api }; },
    elems(pt, n, E) {
      const g = clamp(E.gas / 100, 0, 1), vcc = pt.st.vcc || 0;
      return [{ t: 'R', id: pt.uid + ':heat', a: n(3), b: n(2), r: 33 }, { t: 'V', id: pt.uid + ':ao', a: n(0), b: n(2), v: vcc * (0.08 + 0.8 * g), r: 1000 }, { t: 'V', id: pt.uid + ':do', a: n(1), b: n(2), v: g > 0.5 ? 0 : vcc, r: 1000 }];
    },
    info: (pt, c) => [['ไฟเลี้ยง', fmtV(c.V(c.n(pt, 3)) - c.V(c.n(pt, 2)))], ['ระดับก๊าซ', c.env.gas + ' %'], ['ขา AO', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 2)))]],
    view(pt, c) {
      const v = Math.max(0, c.V(c.n(pt, 3)) - c.V(c.n(pt, 2))), vv = v > 2.5 ? v : 0;
      if (Math.abs(vv - (pt.st.vcc || 0)) > 0.02) { pt.st.vcc = vv; c.dirty(); }
      pt.vis.api.set(clamp(v / 5, 0, 1) * (0.7 + 0.1 * Math.sin(c.t * 2)), vv ? 1 : 0, vv && c.env.gas > 50 ? 1 : 0);
      if (vv && v < 4.5) c.warn(pt, `MQ-2 ได้ไฟ ${v.toFixed(1)} V ขดลวดร้อนไม่พอ ค่าที่อ่านได้จะเพี้ยน ควรต่อ VCC กับ 5V`);
    },
  });

  def({
    id: 'servo', cat: 'out', name: 'เซอร์โว SG90', short: 'SRV', mount: 'free',
    ends: [{ n: 'GND (น้ำตาล)', pos: V3(-3.96, 0.14, 0.246), dir: V3(-1, 0, 0), kind: 'socket' }, { n: 'V+ (แดง 5V)', pos: V3(-3.96, 0.14, 0.5), dir: V3(-1, 0, 0), kind: 'socket' }, { n: 'สัญญาณ (ส้ม)', pos: V3(-3.96, 0.14, 0.754), dir: V3(-1, 0, 0), kind: 'socket' }],
    props: {}, tip: 'น้ำตาล GND · แดง 5V · ส้ม ต่อ GPIO · ใช้ไลบรารี ESP32Servo',
    build() { const m = bare('servo'); m.api.angle(0); return { g: m.g, api: m.api }; },
    elems: (pt, n) => [{ t: 'R', id: pt.uid + ':pw', a: n(1), b: n(0), r: pt.st.moving ? 25 : 600 }],
    info: (pt, c) => [['ไฟเลี้ยง', fmtV(c.V(c.n(pt, 1)) - c.V(c.n(pt, 0)))], ['มุมตอนนี้', Math.round(pt.st.a ?? 90) + '°']],
    view(pt, c) {
      const v = c.V(c.n(pt, 1)) - c.V(c.n(pt, 0)), s = c.rt && c.rt.servos.find((q) => q.pin >= 0 && c.linked(c.n(pt, 2), q.pin));
      if (pt.st.a === undefined) pt.st.a = 90;
      let target = s && v > 3.0 ? s.a : pt.st.a;
      if (s && v > 3.0 && v < 4.3) { c.warn(pt, `เซอร์โวได้ไฟเลี้ยง ${v.toFixed(1)} V แรงบิดไม่พอและสั่น ควรใช้ 5 V`); target += Math.sin(c.t * 40) * 3; }
      const step = 600 * c.dt, d = target - pt.st.a, mv = Math.abs(d) > 0.5;
      pt.st.a += clamp(d, -step, step); if (mv !== !!pt.st.moving) { pt.st.moving = mv; c.dirty(); }
      pt.vis.api.angle(((pt.st.a - 90) * PI) / 180);
    },
  });

  def({
    id: 'ttmotor', cat: 'out', name: 'มอเตอร์เกียร์ TT', short: 'M', mount: 'free',
    tails: [[V3(-5.4, 0.07, -1.5), V3(-0.7, 0, -0.7)], [V3(-5.4, 0.07, 1.5), V3(-0.7, 0, 0.7)]], pins: ['สายแดง (+)', 'สายดำ (−)'],
    props: {}, tip: 'กินกระแสมาก ห้ามต่อตรงกับขา GPIO ใช้มอสเฟตหรือรีเลย์ขับ',
    build() { const m = bare('ttmotor'); return { g: m.g, api: m.api }; },
    elems: (pt, n) => [{ t: 'R', id: pt.uid, a: n(0), b: n(1), r: 8 }],
    info: (pt, c) => [['แรงดัน', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 1)))], ['กระแส', fmtI(c.I(pt.uid))], ['ทิศการหมุน', Math.abs(c.I(pt.uid)) < 0.05 ? 'หยุด' : c.I(pt.uid) > 0 ? 'ตามเข็ม' : 'ทวนเข็ม']],
    view(pt, c) { const v = c.V(c.n(pt, 0)) - c.V(c.n(pt, 1)); pt.vis.api.spin(c.dt, Math.abs(v) < 0.6 ? 0 : v / 5); },
  });

  def({
    id: 'pump', cat: 'out', name: 'ปั๊มน้ำจิ๋ว', short: 'P', mount: 'free',
    tails: [[V3(-3.0, 0.07, -0.72), V3(-1, 0, -0.25)], [V3(-3.0, 0.07, 0.72), V3(-1, 0, 0.25)]], pins: ['สายแดง (+)', 'สายดำ (−)'],
    props: {}, tip: 'ใช้ไฟ 3–5 V กินกระแส 100–200 mA ควบคุมผ่านรีเลย์หรือมอสเฟต',
    build() { const m = bare('pump'); m.api.flow(0, false); return { g: m.g, api: m.api }; },
    elems: (pt, n) => [{ t: 'R', id: pt.uid, a: n(0), b: n(1), r: 12 }],
    info: (pt, c) => [['แรงดัน', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 1)))], ['กระแส', fmtI(c.I(pt.uid))], ['น้ำ', c.I(pt.uid) > 0.12 ? 'ไหล' : 'ไม่ไหล'], ['ดินในกระถาง', 'ชื้น ' + c.env.soil + ' %']],
    view(pt, c) { pt.vis.api.flow(c.t, c.I(pt.uid) > 0.12); pt.vis.api.soil(c.env.soil / 100, c.dt); },
  });

  def({
    id: 'lcd', cat: 'out', name: 'จอ LCD 16×2 I²C', short: 'LCD', mount: 'free',
    ends: ['GND', 'VCC', 'SDA', 'SCL'].map((n, i) => PIN(-4.18, 0.587, -0.75 - 0.381 + i * 0.254, -1, n)),
    props: {}, tip: 'VCC ต่อ 5V · SDA GPIO21 · SCL GPIO22 · ไลบรารี LiquidCrystal_I2C',
    build() { const m = bare('lcd'); m.api.text(false, '', ''); return { g: m.g, api: m.api }; },
    elems: (pt, n) => [{ t: 'R', id: pt.uid + ':pw', a: n(1), b: n(0), r: 200 }, { t: 'R', id: pt.uid + ':sda', a: n(2), b: n(1), r: 4700 }, { t: 'R', id: pt.uid + ':scl', a: n(3), b: n(1), r: 4700 }],
    info: (pt, c) => [['ไฟเลี้ยง', fmtV(c.V(c.n(pt, 1)) - c.V(c.n(pt, 0)))], ['การสื่อสาร', pt.st.link ? 'เชื่อมต่อแล้ว (0x27)' : 'ยังไม่ได้เชื่อมต่อ']],
    view(pt, c) {
      const v = c.V(c.n(pt, 1)) - c.V(c.n(pt, 0)), on = v > 2.8;
      pt.st.link = on && !!c.i2c(pt, 2, 3);
      const l = pt.st.link && c.rt && c.rt.lcds.find((q) => q.ready);
      if (on && v < 4.4) c.warn(pt, `จอ LCD ได้ไฟ ${v.toFixed(1)} V ตัวอักษรจะจางมาก ให้ต่อ VCC กับขา 5V`);
      pt.vis.api.text(on && (!l || l.bl), l ? l.buf[0] : '', l ? l.buf[1] : '', v >= 4.4 ? 1 : 0.22);
    },
  });

  def({
    id: 'ring', cat: 'out', name: 'วงแหวน LED RGB 12 ดวง', short: 'RING', mount: 'free',
    tails: [0, 1, 2].map((k) => { const pa = -PI / 12, ca = Math.cos(pa), sa = Math.sin(pa), off = (k - 1) * 0.28; return [V3(ca * 4.0 - sa * off * 1.3, 0.06, sa * 4.0 + ca * off * 1.3), V3(ca, 0, sa)]; }), pins: ['DI (สายเขียว สัญญาณ)', '5V (สายแดง)', 'GND (สายดำ)'],
    props: {}, tip: 'DI ต่อ GPIO ผ่าน R 330 Ω · ใช้ไลบรารี Adafruit NeoPixel',
    build() { const m = bare('ring'); m.api.colors([]); return { g: m.g, api: m.api }; },
    elems: (pt, n) => [{ t: 'R', id: pt.uid + ':pw', a: n(1), b: n(2), r: 5 / Math.max(0.002, (pt.st.load || 0) + 0.006) }],
    info: (pt, c) => [['ไฟเลี้ยง', fmtV(c.V(c.n(pt, 1)) - c.V(c.n(pt, 2)))], ['กระแสรวม', fmtI(c.I(pt.uid + ':pw'))]],
    view(pt, c) {
      const v = c.V(c.n(pt, 1)) - c.V(c.n(pt, 2)), px = v > 2.7 && c.rt && c.rt.pixels.find((q) => c.linked(c.n(pt, 0), q.pin));
      const k = clamp(v / 5, 0, 1), arr = [], load = [];
      for (let i = 0; i < 12; i++) { const col = px ? px.shown[i] || 0 : 0, r = ((col >> 16) & 255) / 255, g = ((col >> 8) & 255) / 255, b = (col & 255) / 255; arr.push([r * k, g * k, b * k]); load.push(0.02 * (r + g + b)); }
      const L = load.reduce((a, b) => a + b, 0); if (Math.abs(L - (pt.st.load || 0)) > 0.005) { pt.st.load = L; c.dirty(); }
      pt.vis.api.colors(arr);
    },
  });

  def({
    id: 'bat9v', cat: 'power', name: 'แบตเตอรี่ 9V', short: '9V', mount: 'free',
    tails: [[V3(6.4, 0.08, 0.6), V3(0.83, 0, 0.55)], [V3(6.2, 0.08, 1.6), V3(0.86, 0, 0.5)]], pins: ['สายแดง (+9V)', 'สายดำ (−)'],
    props: {}, tip: 'ห้ามต่อเข้าขา ESP32 โดยตรง ใช้กับวงจร LED หลอดไฟ หรือฝั่งโหลดของรีเลย์',
    build() { const m = bare('bat9v'); return { g: m.g }; },
    elems: (pt, n) => [{ t: 'V', id: pt.uid, a: n(0), b: n(1), v: 9, r: 1.8 }],
    info: (pt, c) => [['แรงดันขั้ว', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 1)))], ['กระแสที่จ่าย', fmtI(c.I(pt.uid))]],
    view(pt, c) { if (c.I(pt.uid) > 1.5) c.warn(pt, 'แบตเตอรี่ 9V ลัดวงจร! กระแสสูงมากจนแบตร้อน ตรวจว่าขั้ว + กับ − ต่อชนกันหรือเปล่า'); },
  });

  def({
    id: 'aa', cat: 'power', name: 'รางถ่าน AA ×2 (3V)', short: '3V', mount: 'free',
    tails: [[V3(5.0, 0.07, -0.6), V3(0.89, 0, 0.45)], [V3(4.9, 0.07, 1.6), V3(0.91, 0, 0.4)]], pins: ['สายแดง (+3V)', 'สายดำ (−)'],
    props: { cond: 'new' }, ui: [{ k: 'cond', label: 'สภาพถ่าน', type: 'select', opts: [['new', 'ถ่านใหม่ (ราว 3.1 V)'], ['weak', 'ถ่านเก่า ใช้มานาน (ราว 2.2 V)']] }],
    tip: 'ถ่าน 1.5 V สองก้อนต่ออนุกรม ได้ 3 V · ถ่านเก่าแรงดันจะตกและจ่ายกระแสได้น้อยลง',
    build() { const m = bare('aa'); return { g: m.g }; },
    elems: (pt, n) => [{ t: 'V', id: pt.uid, a: n(0), b: n(1), v: pt.p.cond === 'weak' ? 2.2 : 3.1, r: pt.p.cond === 'weak' ? 6 : 0.5 }],
    info: (pt, c) => [['แรงดันขั้ว', fmtV(c.V(c.n(pt, 0)) - c.V(c.n(pt, 1)))], ['กระแสที่จ่าย', fmtI(c.I(pt.uid))]],
    view(pt, c) { if (c.I(pt.uid) > 1.5) c.warn(pt, 'รางถ่าน AA ลัดวงจร! ถ่านจะร้อน ตรวจการต่อสาย'); },
  });

  /* ขาของชิ้นที่มีสายติดมา: เติมหัว Dupont ตัวผู้ไว้ที่ปลายสาย */
  Object.values(D).forEach((d) => {
    if (d.tails) d.ends = d.tails.map((t, i) => ({ n: d.pins[i], pos: t[0], dir: t[1], kind: 'pin', crimp: true }));
    if (d.ends && !d.pins) d.pins = d.ends.map((e) => e.n);
  });
  K.crimp = crimp;

  /* =====================================================================
     บอร์ดขยายขา ESP32 (ฐานเสียบ + ขา S/V/G ครบทุกขา)
     ===================================================================== */
  const J2 = SIM.J2, J3 = SIM.J3, EX = -0.4, px = (i) => EX + 2.286 - i * 0.254;
  window.DOCK = {
    EX, px, yPCB: 0.5,
    build() {
      const g = new T.Group(), W = 7.6, Dp = 6.2, y = 0.5, ends = [];
      [[-3.55, -2.85], [3.55, -2.85], [-3.55, 2.85], [3.55, 2.85]].forEach(([x, z]) => { K.cyl(g, 0.16, 0.16, y, M('#c8ccd1', 0.3, 1), x, 0, z, 6); });
      const lab = (s) => (s.length > 3 ? s : s);
      const b = K.pcb(g, W, Dp, {
        y, color: '#15171c', S: 150, silk: '#f0efe8',
        draw(P) {
          [[-3.55, -2.85], [3.55, -2.85], [-3.55, 2.85], [3.55, 2.85]].forEach(([x, z]) => P.mhole(x, z, 0.12));
          for (let i = 0; i < 19; i++) {
            [[J2, 1], [J3, -1]].forEach(([J, s]) => {
              const x = px(i), t = J[i], c = t === 'GND' ? '#9aa3ad' : t === '3V3' || t === '5V' ? '#ff8a7a' : SIM.FLASH.has(SIM.labelGpio(t)) ? '#7f8690' : '#f0efe8';
              P.txt(lab(t), x, s * 2.68, 0.1, { rot: -PI / 2, col: c, w: 700 });
              P.pad(x, s * 1.27, 0.085, 0.042, i === 0);
              [1.82, 2.074, 2.328].forEach((z) => P.pad(x, s * z, 0.075, 0.035));
            });
          }
          [[1.82, 'S'], [2.074, 'V'], [2.328, 'G']].forEach(([z, t]) => { P.txt(t, px(0) + 0.42, z, 0.12, { w: 800, col: t === 'S' ? '#ffd23a' : t === 'V' ? '#ff6b5b' : '#c8cdd4' }); P.txt(t, px(0) + 0.42, -z, 0.12, { w: 800, col: t === 'S' ? '#ffd23a' : t === 'V' ? '#ff6b5b' : '#c8cdd4' }); });
          P.txt('ESP32 EXPANSION', -1.0, 0, 0.16, { w: 700, col: '#c8cdd4' });
          P.txt('S = สัญญาณ  V = ไฟ  G = กราวด์', -1.0, 0.32, 0.11, { col: '#9aa3ad' });
          [['5V', -0.55], ['3V3', 0.05], ['GND', 0.65]].forEach(([t, z]) => { P.txt(t, 3.42, z, 0.11, { w: 700, col: t === 'GND' ? '#c8cdd4' : '#ff8a7a' }); P.pad(2.58, z, 0.075, 0.035); P.pad(2.834, z, 0.075, 0.035); });
          P.txt('ขา V', 2.71, -1.62, 0.1, { col: '#ff8a7a' }); P.txt('3V3', 2.44, -1.36, 0.09); P.txt('5V', 2.98, -1.36, 0.09);
          [2.458, 2.712, 2.966].forEach((x) => P.pad(x, -1.13, 0.075, 0.035));
          P.txt('PWR', 3.2, 1.25, 0.09);
          P.rect(2.71, 0.05, 0.85, 1.65);
        },
      });
      const top = b.top;
      /* ฐานตัวเมียสำหรับเสียบบอร์ด ESP32 */
      [1.27, -1.27].forEach((z) => K.header(g, 19, { female: true, x: EX, y: top, z, dn: 0.05 }));
      /* แถว S (เหลือง) V (แดง) G (ดำ) */
      const hc = { S: M('#e7b416', 0.45), V: M('#c8322a', 0.45), G: M('#1a1a1d', 0.5) };
      [1, -1].forEach((s) => [['S', 1.82], ['V', 2.074], ['G', 2.328]].forEach(([k, z]) => K.header(g, 19, { x: EX, y: top, z: s * z, sp: 0.25, up: 0.6, dn: 0.05, body: hc[k] })));
      for (let i = 0; i < 19; i++) [[J2, 'J2', 1], [J3, 'J3', -1]].forEach(([J, jn, s]) => [['S', 1.82], ['V', 2.074], ['G', 2.328]].forEach(([k, z]) => {
        const lbl = J[i], node = k === 'S' ? SIM.labelNode(lbl) : k === 'V' ? 'VROW' : 'GND';
        ends.push({ id: `e:${jn}:${i}:${k}`, n: k === 'S' ? (lbl.match(/^\d+$/) ? 'GPIO' + lbl : lbl) + ' (S)' : k === 'V' ? `ไฟ V ข้างขา ${lbl}` : `GND ข้างขา ${lbl}`, node, pos: V3(px(i), top + 0.85, s * z), dir: V3(0, 1, 0), kind: 'pin', col: k });
      }));
      /* ขั้วจ่ายไฟ 5V / 3V3 / GND */
      [['5V', -0.55], ['3V3', 0.05], ['GND', 0.65]].forEach(([t, z]) => {
        K.header(g, 2, { x: 2.707, y: top, z, sp: 0.25, up: 0.6, dn: 0.05, body: t === 'GND' ? hc.G : hc.V });
        [2.58, 2.834].forEach((x, k) => ends.push({ id: `e:P:${t}:${k}`, n: 'ขั้วไฟ ' + t, node: t, pos: V3(x, top + 0.85, z), dir: V3(0, 1, 0), kind: 'pin', col: t === 'GND' ? 'G' : 'V' }));
      });
      /* จัมเปอร์เลือกแรงดันแถว V */
      K.header(g, 3, { x: 2.712, y: top, z: -1.13, sp: 0.25, up: 0.6, dn: 0.05 });
      const jcap = new T.Group(); g.add(jcap);
      K.rbox(jcap, 0.5, 0.6, 0.25, 0.03, M('#f2c21b', 0.45), 0, top + 0.3, -1.13);
      const led = K.smdLed(g, 3.2, top, 1.5, '#ff2a1a');
      led.set(1);
      const setV = (v) => { jcap.position.x = v === '5V' ? 2.839 : 2.585; };
      setV('3V3');
      return { g, ends, top, setV, espY: top + 0.85 - 0.6 };
    },
  };
})();

/* คำอธิบายหน้าที่ของแต่ละขา ใช้แสดงตอนชี้เมาส์ */
(function () {
  'use strict';
  const NR = 'ไม่มีขั้ว ต่อสลับด้านได้';
  const P = {
    resistor: [NR, NR],
    led: ['ขั้วบวก ต่อไปทางขา GPIO หรือไฟ + (ผ่านตัวต้านทาน 220 Ω)', 'ขั้วลบ ต่อลง GND · ฝั่งนี้ขอบ LED จะแบน'],
    rgb: ['ขาสีแดง ต่อ GPIO ผ่าน R 220 Ω', 'ขาร่วม ต่อลง GND', 'ขาสีเขียว ต่อ GPIO ผ่าน R 220 Ω', 'ขาสีน้ำเงิน ต่อ GPIO ผ่าน R 220 Ω'],
    button: ['ขา 1 กับขา 2 ต่อถึงกันตลอด', 'ขา 1 กับขา 2 ต่อถึงกันตลอด', 'ขา 3 กับขา 4 ต่อถึงกันตลอด · กดปุ่มแล้วฝั่ง A ต่อกับฝั่ง B', 'ขา 3 กับขา 4 ต่อถึงกันตลอด · กดปุ่มแล้วฝั่ง A ต่อกับฝั่ง B'],
    pot: ['ต่อ 3V3 (หรือ GND)', 'แรงดันออกตามตำแหน่งที่หมุน ต่อขา ADC เช่น GPIO34', 'ต่อ GND (หรือ 3V3)'],
    ldr: [NR + ' · มืดความต้านทานสูง สว่างความต้านทานต่ำ', NR + ' · มืดความต้านทานสูง สว่างความต้านทานต่ำ'],
    diode: ['กระแสไหลเข้าทางขานี้', 'กระแสไหลออกทางขานี้ · ฝั่งที่มีแถบสีเทา'],
    bc547: ['ต่อโหลด เช่น บัซเซอร์ อีกด้านของโหลดต่อไฟ +', 'ขาควบคุม ต่อ GPIO ผ่าน R 1 kΩ', 'ต่อลง GND'],
    mosfet: ['ขาควบคุม ต่อ GPIO ได้ตรง (ใส่ R 100–220 Ω กันกระชาก)', 'ต่อโหลด เช่น มอเตอร์ ปั๊ม', 'ต่อลง GND'],
    buzzer: ['ต่อขา GPIO หรือไฟ + · ขายาวกว่าและมีเครื่องหมาย + บนตัว', 'ต่อลง GND'],
    dht11: ['ส่งข้อมูลดิจิทัล ต่อ GPIO เช่น GPIO4', 'ไฟเลี้ยง 3.3–5 V', 'กราวด์ 0 V'],
    hcsr04: ['ไฟเลี้ยง 5 V', 'รับคำสั่งยิงคลื่น ต่อ GPIO ได้ตรง', 'ส่งพัลส์กลับสูง 5 V ต้องแบ่งแรงดันก่อนเข้า GPIO', 'กราวด์ 0 V'],
    pir: ['ไฟเลี้ยง 5 V', 'ให้ HIGH 3.3 V เมื่อพบการเคลื่อนไหว ต่อ GPIO ได้ตรง', 'กราวด์ 0 V'],
    oled: ['กราวด์ 0 V', 'ไฟเลี้ยง 3.3–5 V', 'สัญญาณนาฬิกา I²C ต่อ GPIO22', 'ข้อมูล I²C ต่อ GPIO21'],
    relay: ['ไฟเลี้ยงขดลวด 5 V', 'กราวด์ 0 V', 'สัญญาณสั่งงาน ต่อ GPIO', 'NO ปกติเปิด: ต่อกับ COM เมื่อรีเลย์ทำงาน', 'COM ขาร่วมของหน้าสัมผัส ต่อไฟที่จะส่งไปโหลด', 'NC ปกติปิด: ต่อกับ COM ตอนรีเลย์ไม่ทำงาน'],
    soil: ['ไฟเลี้ยง 3.3–5 V', 'กราวด์ 0 V', 'ดิจิทัล: HIGH เมื่อดินแห้งกว่าค่าที่ตั้งด้วยวอลุ่มบนบอร์ด', 'แอนะล็อก: ดินยิ่งแห้งแรงดันยิ่งสูง ต่อขา ADC เช่น GPIO34'],
    mq2: ['แอนะล็อก: ก๊าซยิ่งมากแรงดันยิ่งสูง ต่อขา ADC', 'ดิจิทัล: LOW เมื่อก๊าซเกินค่าที่ตั้ง', 'กราวด์ 0 V', 'ไฟเลี้ยง 5 V (ขดลวดให้ความร้อนกินไฟราว 150 mA)'],
    servo: ['กราวด์ 0 V', 'ไฟเลี้ยง 5 V', 'สัญญาณ PWM 50 Hz ต่อ GPIO'],
    ttmotor: ['ขั้วมอเตอร์ สลับขั้วแล้วหมุนกลับทาง · ห้ามต่อ GPIO ตรง ให้ขับผ่านทรานซิสเตอร์หรือมอสเฟต', 'ขั้วมอเตอร์ สลับขั้วแล้วหมุนกลับทาง'],
    pump: ['ขั้วบวก ขับผ่านรีเลย์หรือมอสเฟต', 'ขั้วลบ'],
    lcd: ['กราวด์ 0 V', 'ไฟเลี้ยง 5 V', 'ข้อมูล I²C ต่อ GPIO21', 'สัญญาณนาฬิกา I²C ต่อ GPIO22'],
    ring: ['รับข้อมูลสี ต่อ GPIO', 'ไฟเลี้ยง 5 V', 'กราวด์ 0 V'],
    bat9v: ['ขั้วบวก +9 V', 'ขั้วลบ'],
    aa: ['ขั้วบวก +3 V', 'ขั้วลบ'],
  };
  Object.entries(P).forEach(([id, a]) => { if (window.PARTS[id]) window.PARTS[id].pinInfo = a; });

  const IO = 'ขาดิจิทัลเข้า/ออก และ PWM';
  const ESP = {
    '3V3': 'ไฟเลี้ยง 3.3 V จากเรกูเลเตอร์บนบอร์ด ใช้เลี้ยงเซนเซอร์ส่วนใหญ่',
    EN: 'ขารีเซ็ต: ต่อ GND ชั่วขณะเท่ากับกดปุ่ม EN',
    VP: 'GPIO36 รับสัญญาณเข้าอย่างเดียว · อ่านแอนะล็อกได้ (ADC1)',
    VN: 'GPIO39 รับสัญญาณเข้าอย่างเดียว · อ่านแอนะล็อกได้ (ADC1)',
    34: 'รับสัญญาณเข้าอย่างเดียว ไม่มี pull-up ในตัว · อ่านแอนะล็อกได้ (ADC1) เหมาะกับเซนเซอร์',
    35: 'รับสัญญาณเข้าอย่างเดียว ไม่มี pull-up ในตัว · อ่านแอนะล็อกได้ (ADC1) เหมาะกับเซนเซอร์',
    32: IO + ' · อ่านแอนะล็อกได้ (ADC1) · ขาสัมผัส Touch',
    33: IO + ' · อ่านแอนะล็อกได้ (ADC1) · ขาสัมผัส Touch',
    25: IO + ' · DAC ส่งแรงดันแอนะล็อกได้จริง · ADC2 ใช้ไม่ได้ขณะเปิด Wi-Fi',
    26: IO + ' · DAC ส่งแรงดันแอนะล็อกได้จริง · ADC2 ใช้ไม่ได้ขณะเปิด Wi-Fi',
    27: IO + ' · ADC2 · ขาสัมผัส Touch',
    14: IO + ' · ADC2 · ขาสัมผัส Touch',
    12: IO + ' · ระวัง! ขา strapping ต้องเป็น LOW ตอนเปิดเครื่อง ไม่อย่างนั้นบอร์ดอาจไม่บูต',
    13: IO + ' · ADC2 · ขาสัมผัส Touch',
    GND: 'กราวด์ 0 V จุดอ้างอิงของทุกวงจร',
    D2: 'ต่อกับชิปแฟลชภายใน (GPIO9) ห้ามใช้งาน', D3: 'ต่อกับชิปแฟลชภายใน (GPIO10) ห้ามใช้งาน', CMD: 'ต่อกับชิปแฟลชภายใน (GPIO11) ห้ามใช้งาน',
    CLK: 'ต่อกับชิปแฟลชภายใน (GPIO6) ห้ามใช้งาน', D0: 'ต่อกับชิปแฟลชภายใน (GPIO7) ห้ามใช้งาน', D1: 'ต่อกับชิปแฟลชภายใน (GPIO8) ห้ามใช้งาน',
    '5V': 'ไฟ 5 V จากสาย USB ใช้เลี้ยงโมดูล 5 V เช่น รีเลย์ เซอร์โว จอ LCD',
    23: IO + ' · SPI MOSI',
    22: IO + ' · สาย SCL ของ I²C (ค่าเริ่มต้นของ Wire)',
    TX: 'GPIO1 ส่งข้อมูล Serial ไปคอมพิวเตอร์ (ใช้ตอนอัปโหลดโค้ด) ไม่ควรต่ออย่างอื่น',
    RX: 'GPIO3 รับข้อมูล Serial จากคอมพิวเตอร์ ไม่ควรต่ออย่างอื่น',
    21: IO + ' · สาย SDA ของ I²C (ค่าเริ่มต้นของ Wire)',
    19: IO + ' · SPI MISO',
    18: IO + ' · SPI SCK',
    5: IO + ' · SPI CS · ขา strapping (ควรเป็น HIGH ตอนเปิดเครื่อง)',
    17: IO + ' · UART2 TX',
    16: IO + ' · UART2 RX',
    4: IO + ' · ADC2 · ขาสัมผัส Touch',
    0: 'ขา BOOT (ต่อปุ่ม BOOT) ถ้าเป็น LOW ตอนเปิดเครื่องจะเข้าโหมดอัปโหลด · ADC2',
    2: 'ต่อ LED สีน้ำเงินบนบอร์ด (LED_BUILTIN) · ADC2 · ขา strapping',
    15: IO + ' · ADC2 · ขาสัมผัส Touch · ขา strapping',
  };
  window.PININFO = {
    esp: (lb) => ESP[lb] || IO,
    espName: (lb) => (/^\d+$/.test(lb) ? 'GPIO' + lb : lb === 'VP' ? 'VP (GPIO36)' : lb === 'VN' ? 'VN (GPIO39)' : lb === 'TX' ? 'TX (GPIO1)' : lb === 'RX' ? 'RX (GPIO3)' : lb),
  };
})();
