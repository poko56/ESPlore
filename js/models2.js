/* models2.js : เซนเซอร์ เอาต์พุต ตัวขับ และเครื่องมือ */
(function () {
  'use strict';
  const T = THREE, PI = Math.PI, { M, mat } = K;
  const L = window.MODELS;
  const def = (o) => L.push(o);

  /* PCB รูปทรงอิสระ (ส้อม วงแหวน) : texture ครอบกรอบสี่เหลี่ยมของรูปทรง */
  function shapedPcb(p, shape, box, o = {}) {
    const [x0, z0, x1, z1] = box, w = x1 - x0, d = z1 - z0, S = o.S || 140;
    const tex = K.draw(Math.ceil(w * S), Math.ceil(d * S), (c, W, H) => {
      c.fillStyle = o.color; c.fillRect(0, 0, W, H);
      if (o.draw) o.draw(c, (x) => (x - x0) * S, (z) => (z - z0) * S, S);
    });
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(1 / w, 1 / d); tex.offset.set(-x0 / w, z1 / d);
    const geo = new T.ExtrudeGeometry(shape, { depth: o.t || 0.16, bevelEnabled: false, curveSegments: 48 });
    geo.rotateX(-PI / 2);
    const mats = [M('#ffffff', 0.4, o.metal || 0, { map: tex }), M(new T.Color(o.color).multiplyScalar(0.7), 0.7)];
    /* ด้านใต้ใช้ลายของตัวเอง ไม่งั้นตัวหนังสือด้านบนจะโผล่กลับด้านเมื่อมองจากใต้บอร์ด (ฝาล่างคือครึ่งแรกของกลุ่ม 0) */
    if (o.drawBack) {
      const tb = K.draw(Math.ceil(w * S), Math.ceil(d * S), (c, W, H) => { c.fillStyle = o.color; c.fillRect(0, 0, W, H); o.drawBack(c, (x) => (x - x0) * S, (z) => (z - z0) * S, S); });
      tb.wrapS = tb.wrapT = T.RepeatWrapping; tb.repeat.copy(tex.repeat); tb.offset.copy(tex.offset);
      mats.push(M('#ffffff', 0.4, o.metal || 0, { map: tb }));
      const gs = geo.groups.slice(), g0 = gs[0], h = g0.count / 2;
      geo.clearGroups(); geo.addGroup(g0.start, h, 2); geo.addGroup(g0.start + h, h, 0); gs.slice(1).forEach((q) => geo.addGroup(q.start, q.count, q.materialIndex));
    }
    const m = K.sh(new T.Mesh(geo, mats));
    m.position.y = o.y || 0; p.add(m); return m;
  }
  /* ทริมเมอร์สีฟ้าแบบสกรูทองเหลือง */
  function trimmer(p, x, y, z, s = 1) {
    const q = new T.Group(); q.position.set(x, y, z); q.scale.setScalar(s); p.add(q);
    K.rbox(q, 0.95, 0.5, 0.95, 0.05, M('#2f67d9', 0.45), 0, 0, 0);
    K.cyl(q, 0.17, 0.17, 0.14, mat.brass, 0.25, 0.5, 0.25, 24);
    K.box(q, 0.28, 0.04, 0.05, M('#3b2c12', 0.5), 0.25, 0.62, 0.25);
    return q;
  }
  /* หัวพลาสติกจัมเปอร์ตัวเมียสวมขา */
  function femaleCap(p, x, y, z, color) {
    K.rbox(p, 0.25, 1.4, 0.25, 0.03, mat.blkG, x, y, z);
    return K.wire[color];
  }

  /* =====================================================================
     เซนเซอร์
     ===================================================================== */
  def({
    id: 'dht11', cat: 'sensor', name: 'เซนเซอร์อุณหภูมิและความชื้น DHT11', en: 'DHT11 temperature & humidity module',
    desc: 'วัดอุณหภูมิและความชื้นสัมพัทธ์ในอากาศ ส่งค่าออกมาเป็นสัญญาณดิจิทัลผ่านสายเดียว',
    spec: ['อุณหภูมิ 0–50 °C ความแม่นยำ ±2 °C', 'ความชื้น 20–90 %RH ความแม่นยำ ±5 %', 'อ่านค่าได้ทุก 1 วินาทีขึ้นไป', 'ไฟเลี้ยง 3.3–5 V'],
    esp: 'ต่อ + กับ 3V3, − กับ GND, S กับ GPIO4 แล้วใช้ไลบรารี DHT sensor library อ่านค่า',
    warn: 'ถ้าอ่านถี่เกินไปจะได้ค่า NaN ควรเว้นระยะอย่างน้อย 1–2 วินาที',
    build() {
      const g = new T.Group(), fh = K.foam(g, 2.0, 1.2), I = new T.Group(); g.add(I);
      const b = K.pcb(I, 1.5, 2.6, { color: '#17181b', S: 260, draw(P) { P.txt('DHT11', 0, 0.62, 0.14, { w: 700 }); ['S', '+', '−'].forEach((s, i) => { P.txt(s, (i - 1) * 0.254, 0.8, 0.12); P.pad((i - 1) * 0.254, 1.02, 0.07, 0.035, i === 0); }); P.trace([[0.5, 0.4], [0.5, 0.9], [0.254, 1.02]], 0.025, 'rgba(255,255,255,.06)'); } });
      const top = b.top;
      const blue = M('#3b84d8', 0.45);
      K.rbox(I, 1.2, 0.42, 1.55, 0.05, blue, 0, top, -0.42);
      K.box(I, 1.0, 0.02, 1.3, M('#0f2340', 0.8), 0, top + 0.42, -0.42);
      for (let i = 0; i < 6; i++) K.box(I, 0.06, 0.12, 1.36, blue, -0.5 + i * 0.2, top + 0.42, -0.42);
      for (let j = 0; j < 8; j++) K.box(I, 1.06, 0.12, 0.05, blue, 0, top + 0.42, -1.07 + j * 0.186);
      K.rbox(I, 1.2, 0.06, 0.1, 0.02, blue, 0, top + 0.42, -1.18);
      K.smd(I, 0.45, top, 0.6, 'r', PI / 2); K.smd(I, -0.45, top, 0.6, 'c', PI / 2);
      const led = K.smdLed(I, -0.45, top, 0.35, '#ff2a1a', PI / 2);
      const hd = K.headerRA(I, 3, { y: top, x: 0, z: 1.02, ry: -PI / 2, under: true, tail: 0.12, len: 0.62 });
      K.upright(I, 1.02 + hd.tip(0).x, fh - 0.3);
      return { g, labels: [['ช่องรับอากาศ', [0, 1.95 + fh, 0.75]], ['S = สัญญาณ', [-0.254, fh + 0.15, -0.13]], ['LED ไฟเลี้ยง', [-0.45, fh + 1.3, 0.25]]], tick(t, dt, on) { led.set(on ? 1 : 0); }, api: { power: (b) => led.set(b) } };
    },
  });

  def({
    id: 'hcsr04', cat: 'sensor', name: 'เซนเซอร์วัดระยะอัลตราโซนิก HC-SR04', en: 'HC-SR04 ultrasonic distance sensor',
    desc: 'ยิงคลื่นเสียงความถี่ 40 kHz ออกทางลำโพง T แล้วจับเวลาจนเสียงสะท้อนกลับเข้าไมค์ R นำเวลามาคำนวณระยะทาง',
    spec: ['วัดระยะ 2–400 ซม.', 'ระยะ (ซม.) = เวลา (µs) × 0.0343 ÷ 2', 'ขา VCC, Trig, Echo, GND', 'ไฟเลี้ยง 5 V'],
    esp: 'Trig ต่อ GPIO5 ได้ตรง แต่ Echo ส่งออก 5 V ต้องผ่านวงจรแบ่งแรงดัน (1 kΩ + 2 kΩ) ก่อนเข้า GPIO18',
    warn: 'วัตถุนุ่มหรือเอียง (ผ้า ฟองน้ำ) สะท้อนเสียงได้ไม่ดี ค่าที่วัดได้จะผิดพลาด',
    build() {
      const g = new T.Group(), fh = K.foam(g, 2.0, 1.2), I = new T.Group(); g.add(I);
      const b = K.pcb(I, 4.5, 2.05, {
        color: '#1756b8', S: 200,
        draw(P) {
          P.txt('HC-SR04', 0, -0.72, 0.16, { w: 700 }); P.txt('T', -2.0, -0.8, 0.16, { w: 700 }); P.txt('R', 2.0, -0.8, 0.16, { w: 700 });
          ['Vcc', 'Trig', 'Echo', 'Gnd'].forEach((s, i) => { const x = -0.381 + i * 0.254; P.txt(s, x, 0.62, 0.075, { rot: -PI / 2 }); P.pad(x, 0.88, 0.07, 0.035, i === 0); });
          [[-2.0, 0.85], [2.0, 0.85], [-2.0, -0.85], [2.0, -0.85]].forEach(([x, z]) => P.mhole(x, z, 0.08));
          P.trace([[-0.381, 0.88], [-0.6, 0.6], [-1.0, 0.6]]); P.trace([[0.381, 0.88], [0.6, 0.6], [1.0, 0.6]]);
        },
      });
      const top = b.top, can = M('#c3c8ce', 0.38, 1);
      const meshTex = K.draw(256, 256, (c) => { c.fillStyle = '#2b2d30'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#7d8086'; c.lineWidth = 2; for (let i = 0; i < 256; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); } });
      [-1.3, 1.3].forEach((x) => {
        K.cyl(I, 0.8, 0.8, 1.15, can, x, top, -0.08, 48, { open: true });
        K.cyl(I, 0.66, 0.66, 0.02, M('#ffffff', 0.7, 0.3, { map: meshTex }), x, top + 1.08, -0.08, 48);
        K.mesh(I, new T.TorusGeometry(0.74, 0.07, 12, 48), can, x, top + 1.15, -0.08).rotation.x = PI / 2;
        K.cyl(I, 0.8, 0.8, 0.02, M('#2b2b2b', 0.6), x, top + 0.01, -0.08, 48);
      });
      K.rbox(I, 0.48, 0.36, 0.2, 0.09, mat.chrome, 0, top, -0.3);
      K.ic(I, 0.6, 0.35, 0.09, 0, top, 0.25, { legs: 4, pitch: 0.127, label: 'MAX232' });
      const hd = K.headerRA(I, 4, { y: top, x: 0, z: 0.88, ry: -PI / 2, under: true, tail: 0.12, len: 0.6 });
      const bz = 0.88 + hd.tip(0).x; K.upright(I, bz, fh - 0.3);
      const ty = bz - 0.08 + fh - 0.3, tz = top + 1.15;
      const tx = K.ripples(g, { x: -1.3, y: ty, z: tz, color: '#7fd3ff', n: 4, min: 0.6, max: 1.6, speed: 0.7, move: [0, 0, 5], alpha: 0.5, inner: 0.9 });
      const rx = K.ripples(g, { x: 1.3, y: ty, z: tz + 5, color: '#ffd27a', n: 3, min: 2.0, max: -1.4, speed: 0.7, move: [0, 0, -5], alpha: 0.35, inner: 0.9 });
      return { g, labels: [['T: ลำโพงยิงคลื่น 40 kHz', [-1.3, ty + 1.0, tz]], ['R: ไมค์รับเสียงสะท้อน', [1.3, ty + 1.0, tz]], ['Vcc Trig Echo Gnd', [0, fh + 0.15, -0.13]]], tick(t, dt, on) { tx.tick(t, on); rx.tick(t + 0.3, on); }, api: { ping: (t, on) => { tx.tick(t, on); rx.tick(t + 0.3, on); } } };
    },
  });

  def({
    id: 'ldr', cat: 'sensor', name: 'ตัวต้านทานไวแสง (LDR)', en: 'Photoresistor (LDR) 5 mm',
    desc: 'ความต้านทานลดลงเมื่อได้รับแสงมาก ใช้ทำเซนเซอร์วัดความสว่าง เช่น ไฟเปิดเองตอนกลางคืน',
    spec: ['ที่มืด: ประมาณ 1 MΩ', 'ที่สว่าง: ประมาณ 1–10 kΩ', 'ไม่มีขั้ว', 'ใช้คู่กับตัวต้านทาน 10 kΩ เป็นวงจรแบ่งแรงดัน'],
    esp: 'ต่อ LDR จาก 3V3 ไปขา GPIO34 และต่อ 10 kΩ จาก GPIO34 ลง GND แล้วใช้ analogRead()',
    warn: 'ตอบสนองช้า (หลายสิบมิลลิวินาที) จึงไม่เหมาะกับงานที่ต้องจับแสงกะพริบเร็ว',
    build() {
      const g = new T.Group(), fh = K.foam(g, 2.2, 1.2);
      const tex = K.draw(256, 256, (c) => {
        c.fillStyle = '#e9e2d0'; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill();
        c.fillStyle = '#c4572a'; c.fillRect(30, 40, 196, 176);
        c.strokeStyle = '#efe3c4'; c.lineWidth = 12; c.beginPath(); let y = 52; c.moveTo(40, y);
        for (let i = 0; i < 6; i++) { c.lineTo(216, y); y += 14; c.lineTo(216, y); c.moveTo(40, y); y += 14; c.lineTo(216, y); }
        c.stroke();
        c.fillStyle = '#d8d0b8'; c.fillRect(20, 30, 30, 196); c.fillRect(206, 30, 30, 196);
      });
      [-0.55, 0.55].forEach((x, i) => {
        const y0 = fh + 1.0;
        const body = K.cyl(g, 0.27, 0.27, 0.22, M('#f2ead8', 0.3), x, y0, 0, 40);
        K.decal(g, 0.5, 0.5, K.dmat(tex, { roughness: 0.25 }), x, y0 + 0.22, 0, i * 0.6);
        K.cyl(g, 0.28, 0.28, 0.03, K.PH({ color: '#ffffff', transparent: true, opacity: 0.25, roughness: 0.02, clearcoat: 1 }), x, y0 + 0.22, 0, 40);
        [-0.17, 0.17].forEach((lx) => K.lead(g, [[x + lx, fh - 0.2, 0], [x + lx, fh + 0.4, 0], [x + lx * 0.8, y0 + 0.02, 0]], 0.022));
        body.userData.n = i;
      });
      return { g, labels: [['แถบสาร CdS ไวแสง', [-0.55, fh + 1.4, 0]]] };
    },
  });

  def({
    id: 'pir', cat: 'sensor', name: 'เซนเซอร์ตรวจจับความเคลื่อนไหว PIR', en: 'HC-SR501 passive infrared motion sensor',
    desc: 'ตรวจจับรังสีอินฟราเรดจากร่างกายคนหรือสัตว์ที่เคลื่อนที่ ส่งสัญญาณ HIGH ออกมาเมื่อมีการเคลื่อนไหว',
    spec: ['ระยะตรวจจับสูงสุดประมาณ 7 ม. มุมกว้างราว 110°', 'ไฟเลี้ยง 4.5–20 V สัญญาณออก 3.3 V', 'มีตัวปรับความไวและเวลาหน่วงอยู่ใต้บอร์ด', 'ต้องรอให้เซนเซอร์พร้อมประมาณ 1 นาทีหลังจ่ายไฟ'],
    esp: 'VCC ต่อ 5V (VIN) ของบอร์ด, OUT ต่อ GPIO27 ได้โดยตรง เพราะสัญญาณออกเป็น 3.3 V',
    warn: 'เลนส์ขุ่นสีขาวคือเลนส์เฟรสเนลที่รวมแสงอินฟราเรด อย่าขูดหรือทาสีทับ',
    build() {
      const g = new T.Group(), fh = K.foam(g, 3.0, 2.2), y0 = fh + 0.75;
      const b = K.pcb(g, 3.25, 2.45, { y: y0, color: '#1b7a3c', S: 180, draw(P) { [[-1.4, -1.0], [1.4, -1.0], [-1.4, 1.0], [1.4, 1.0]].forEach(([x, z]) => P.mhole(x, z, 0.1)); } });
      K.box(g, 2.35, 0.28, 2.35, M('#efede6', 0.55), 0, b.top, 0);
      const dome = K.mesh(g, new T.SphereGeometry(1.12, 16, 8, 0, PI * 2, 0, PI / 2), M('#f4f2ec', 0.5, 0, { flatShading: true }), 0, b.top + 0.28, 0);
      dome.scale.set(1, 0.92, 1);
      K.header(g, 3, { y: y0 - 0.25, z: 0.95, x: 0, sp: 0.25, up: 0.39, dn: y0 - fh });
      K.solder(g, [[-0.254, 0.95], [0, 0.95], [0.254, 0.95]], b.top, 0.08);
      trimmer(g, -0.95, y0, 0.75, 0.7).rotation.x = PI;
      trimmer(g, 0.95, y0, 0.75, 0.7).rotation.x = PI;
      K.ic(g, 0.9, 0.5, 0.12, 0, y0 - 0.12, -0.8, { label: 'BISS0001', legs: 8 });
      const cone = new T.Mesh(new T.ConeGeometry(3.2, 3.6, 48, 1, true), new T.MeshBasicMaterial({ color: '#ff7a59', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
      cone.rotation.x = PI; cone.position.y = b.top + 2.2; cone.raycast = () => {}; cone.userData.nopick = true; g.add(cone);
      return { g, labels: [['เลนส์เฟรสเนล', [0, b.top + 1.4, 0]], ['ปรับความไว / เวลา (ใต้บอร์ด)', [-0.95, y0 - 0.3, 0.75]], ['ขา VCC · OUT · GND', [0, fh + 0.2, 0.95]]], tick(t, dt, on) { const k = (t * 0.5) % 1; cone.material.opacity = on ? Math.sin(k * PI) * 0.1 : 0; cone.scale.setScalar(on ? 0.6 + k * 0.5 : 1); }, api: { motion: (t, on) => { const k = (t * 0.8) % 1; cone.material.opacity = on ? Math.sin(k * PI) * 0.14 : 0; cone.scale.setScalar(on ? 0.6 + k * 0.5 : 1); } } };
    },
  });

  def({
    id: 'soil', cat: 'sensor', name: 'เซนเซอร์วัดความชื้นในดิน', en: 'Soil moisture probe + LM393 comparator module',
    desc: 'ปักขาส้อมลงดิน ดินยิ่งชื้น ไฟฟ้ายิ่งไหลผ่านง่าย โมดูลจะแปลงเป็นแรงดันแอนะล็อกและสัญญาณดิจิทัล',
    spec: ['ขา AO: แรงดันแอนะล็อก (ดินแห้งได้ค่าสูง ดินชื้นได้ค่าต่ำ)', 'ขา DO: HIGH/LOW เทียบกับค่าที่ตั้งด้วยทริมเมอร์', 'ไฟเลี้ยง 3.3–5 V'],
    esp: 'VCC ต่อ 3V3, AO ต่อ GPIO35 แล้ว analogRead() · ใช้คุมปั๊มน้ำผ่านรีเลย์ในโครงงานรดน้ำต้นไม้อัตโนมัติ',
    warn: 'ขาส้อมจะกัดกร่อนถ้าจ่ายไฟตลอดเวลา ควรจ่ายไฟเฉพาะตอนอ่านค่า หรือใช้เซนเซอร์แบบ capacitive',
    build() {
      const g = new T.Group();
      const s = new T.Shape(); s.moveTo(-1.0, 0); s.lineTo(1.0, 0); s.lineTo(1.0, -1.3); s.lineTo(0.85, -5.6); s.lineTo(0.7, -5.9); s.lineTo(0.55, -5.6); s.lineTo(0.4, -1.5); s.lineTo(-0.4, -1.5); s.lineTo(-0.55, -5.6); s.lineTo(-0.7, -5.9); s.lineTo(-0.85, -5.6); s.lineTo(-1.0, -1.3); s.closePath();
      const fork = new T.Group(); fork.position.set(-1.6, 0, -2.9); g.add(fork);
      shapedPcb(fork, s, [-1.0, 0, 1.0, 5.9], {
        color: '#1d56b8', S: 120, y: 0.02,
        draw(c, X, Y, S) {
          c.strokeStyle = '#d7d9dc'; c.lineWidth = 0.22 * S; c.lineCap = 'round';
          [-0.7, 0.7].forEach((x) => { c.beginPath(); c.moveTo(X(x), Y(0.6)); c.lineTo(X(x), Y(5.5)); c.stroke(); });
          c.fillStyle = '#f2f2ee'; c.font = K.font(0.2 * S, 700); c.textAlign = 'center'; c.fillText('SOIL', X(0), Y(0.8));
        },
        drawBack(c, X, Y, S) {
          c.strokeStyle = '#d7d9dc'; c.lineWidth = 0.22 * S; c.lineCap = 'round';
          [-0.7, 0.7].forEach((x) => { c.beginPath(); c.moveTo(X(x), Y(1.6)); c.lineTo(X(x), Y(5.5)); c.stroke(); });
        },
      });
      K.header(fork, 2, { x: 0, y: 0.18, z: 0.35, sp: 0.25, up: 0.6, dn: 0.0 });
      const mod = new T.Group(); mod.position.set(2.0, 0, -0.6); g.add(mod);
      const b = K.pcb(mod, 3.0, 1.45, {
        color: '#1d56b8', S: 220,
        draw(P) { ['VCC', 'GND', 'DO', 'AO'].forEach((t2, i) => { P.txt(t2, 0.9, -0.381 + i * 0.254, 0.08); P.pad(1.2, -0.381 + i * 0.254, 0.07, 0.035, !i); }); P.pad(-1.32, -0.127, 0.07, 0.035); P.pad(-1.32, 0.127, 0.07, 0.035); P.mhole(-1.2, -0.5, 0.1); P.txt('PWR', -0.3, 0.55, 0.07); P.txt('DO', 0.15, 0.55, 0.07); },
      });
      trimmer(mod, -0.65, b.top, 0, 0.8);
      K.ic(mod, 0.5, 0.4, 0.1, 0.25, b.top, -0.1, { legs: 4, pitch: 0.127, label: 'LM393' });
      K.smd(mod, 0.75, b.top, 0.2, 'r', PI / 2); K.smd(mod, 0.75, b.top, -0.35, 'c', PI / 2);
      const l1 = K.smdLed(mod, -0.3, b.top, 0.45, '#ff2a1a'), l2 = K.smdLed(mod, 0.15, b.top, 0.45, '#22e05a');
      K.headerRA(mod, 4, { y: b.top, x: 1.2, z: 0, ry: 0, tail: 0.05 });
      K.header(mod, 2, { y: b.top, x: -1.32, ry: PI / 2, sp: 0.25, up: 0.6, dn: 0 });
      [[-0.127, 'red'], [0.127, 'black']].forEach(([dz, c]) => { femaleCap(fork, dz, 0.43, 0.35, c); femaleCap(mod, -1.32, b.top + 0.25, dz, c); });
      /* สายจากขาส้อมไปโมดูล: วาดใหม่ทุกครั้งที่ขาส้อมย้าย (วางราบบนโต๊ะ หรือปักตั้งในกระถาง) */
      const cables = [];
      const route = (planted) => {
        cables.splice(0).forEach((m) => { g.remove(m); m.geometry.dispose(); });
        fork.updateMatrix();
        [[-0.127, 'red'], [0.127, 'black']].forEach(([dz, c]) => {
          const P = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(fork.matrix);
          const a = P(dz, 1.83, 0.35), a2 = P(dz, 2.43, 0.55), e = new T.Vector3(2.0 - 1.32, b.top + 1.65, -0.6 + dz), e2 = e.clone().setY(e.y + 0.7);
          const mid = planted ? a2.clone().lerp(e2, 0.5).setY(Math.max(a2.y, e2.y) + 0.3 + 0.06 * a2.distanceTo(e2)) : new T.Vector3(0.2, 2.6, -1.4 + dz);
          const m = K.tube(g, [a, a2, mid, e2, e].map((v) => v.toArray()), 0.055, K.wire[c], { raw: true });
          if (fork.userData.uid !== undefined) m.userData.uid = fork.userData.uid;
          cables.push(m);
        });
      };
      route(false);
      /* p = null วางราบตามเดิม · p = {x,y,z,yaw} ปักตั้งให้ปลายส้อมชี้ลง (พิกัดในกลุ่มของโมดูล) */
      let fk = '';
      const plant = (p) => {
        const k = p ? [p.x, p.y, p.z, p.yaw].map((v) => v.toFixed(2)).join() : '';
        if (k === fk) return; fk = k;
        if (p) { fork.rotation.order = 'YXZ'; fork.rotation.set(PI / 2, p.yaw, 0); fork.position.set(p.x, p.y, p.z); }
        else { fork.rotation.set(0, 0, 0); fork.position.set(-1.6, 0, -2.9); }
        route(!!p);
      };
      return { g, labels: [['ขาส้อมปักลงดิน', [-1.6, 0.3, 1.5]], ['ทริมเมอร์ตั้งระดับ DO', [1.35, b.top + 0.5, -0.6]], ['VCC GND DO AO', [3.75, b.top + 0.15, -0.6]]], tick(t, dt, on) { l1.set(on ? 1 : 0); l2.set(on && t % 3 < 1.5 ? 1 : 0); }, api: { leds: (p, d) => { l1.set(p); l2.set(d); }, plant } };
    },
  });

  def({
    id: 'mq2', cat: 'sensor', name: 'เซนเซอร์ก๊าซและควัน MQ-2', en: 'MQ-2 gas / smoke sensor module',
    desc: 'มีขดลวดความร้อนอยู่ข้างในตาข่าย เมื่อมีก๊าซหุงต้ม ควัน หรือไฮโดรเจน ความต้านทานของสารรับรู้จะลดลง',
    spec: ['ตรวจจับ LPG, ควัน, H₂, มีเทน (แยกชนิดไม่ได้)', 'ขดลวดความร้อนใช้ 5 V ประมาณ 150 mA', 'ต้องอุ่นเครื่อง 1–2 นาทีก่อนอ่านค่า', 'ขา AO, DO, GND, VCC'],
    esp: 'VCC ต่อ 5V (VIN) · AO ส่งแรงดันได้ถึง 5 V ต้องแบ่งแรงดันก่อนเข้า GPIO34 · DO ใช้แจ้งเตือนแบบเกินค่าที่ตั้ง',
    warn: 'ตัวเซนเซอร์ร้อนขณะทำงาน และไม่ใช่อุปกรณ์ความปลอดภัยที่ผ่านมาตรฐาน ใช้เพื่อการเรียนรู้เท่านั้น',
    build() {
      const g = new T.Group(), SX = 0.55;
      const b = K.pcb(g, 3.6, 2.2, { color: '#1d56b8', S: 220, draw(P) { ['AO', 'DO', 'GND', 'VCC'].forEach((t2, i) => { P.txt(t2, -1.27, -0.381 + i * 0.254, 0.08); P.pad(-1.55, -0.381 + i * 0.254, 0.07, 0.035, !i); }); P.mhole(1.5, -0.85, 0.1); P.mhole(1.5, 0.85, 0.1); P.txt('PWR', -1.2, -0.95, 0.06); P.txt('DO', -1.2, 0.95, 0.06); P.txt('MQ-2', SX, 1.0, 0.1, { w: 700 }); } });
      const top = b.top;
      /* ฐานเบกาไลต์ + ตาข่ายสแตนเลส: ลายตาข่ายใช้ map + emissiveMap ให้เห็นแสงขดลวดร้อนลอดออกมาตามช่อง */
      K.cyl(g, 0.95, 0.95, 0.3, M('#8a4b22', 0.55), SX, top, 0, 48);
      const cell = 16, wire = 6;
      const meshCol = K.draw(256, 256, (c) => { c.fillStyle = '#26282b'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#d9dde2'; for (let i = 0; i < 256; i += cell) { c.fillRect(i, 0, wire, 256); c.fillRect(0, i, 256, wire); } c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 256; i += cell) for (let j = 0; j < 256; j += cell) c.fillRect(i + 1, j + 1, 2, 2); });
      const meshGlow = K.draw(256, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff'; for (let i = 0; i < 256; i += cell) for (let j = 0; j < 256; j += cell) c.fillRect(i + wire, j + wire, cell - wire, cell - wire); }, false);
      [meshCol, meshGlow].forEach((t2) => { t2.wrapS = t2.wrapT = T.RepeatWrapping; t2.repeat.set(9, 3); t2.anisotropy = 8; });
      const heat = M('#ffffff', 0.38, 0.85, { map: meshCol, emissiveMap: meshGlow, emissive: '#ff5a1a', emissiveIntensity: 0 });
      K.cyl(g, 0.82, 0.82, 0.85, heat, SX, top + 0.3, 0, 64, { open: true });
      const capT = meshCol.clone(), capG = meshGlow.clone(); capT.needsUpdate = capG.needsUpdate = true; capT.repeat.set(3, 3); capG.repeat.set(3, 3);
      const heatTop = M('#ffffff', 0.38, 0.85, { map: capT, emissiveMap: capG, emissive: '#ff5a1a', emissiveIntensity: 0 });
      K.cyl(g, 0.82, 0.82, 0.02, heatTop, SX, top + 1.14, 0, 64);
      K.mesh(g, new T.TorusGeometry(0.84, 0.05, 10, 64), mat.chrome, SX, top + 1.15, 0).rotation.x = PI / 2;
      K.mesh(g, new T.TorusGeometry(0.86, 0.06, 10, 64), mat.chrome, SX, top + 0.33, 0).rotation.x = PI / 2;
      const hh = K.halo(g, '#ff6a2a', 2.2, SX, top + 0.8, 0);
      trimmer(g, -0.75, top, -0.55, 0.7);
      K.ic(g, 0.5, 0.4, 0.1, -0.72, top, 0.5, { legs: 4, label: 'LM393' });
      K.smd(g, -0.25, top, 0.95, 'r'); K.smd(g, -0.25, top, -0.95, 'r');
      const l1 = K.smdLed(g, -1.2, top, -0.75, '#ff2a1a'), l2 = K.smdLed(g, -1.2, top, 0.75, '#22e05a');
      K.headerRA(g, 4, { y: top, x: -1.55, z: 0, ry: PI, tail: 0.05 });
      return { g, labels: [['ตาข่ายสแตนเลสกันเปลวไฟ', [SX, top + 1.3, 0]], ['ขดลวดความร้อนด้านใน', [SX + 0.6, top + 0.7, 0.55]], ['ทริมเมอร์ตั้งระดับ DO', [-0.75, top + 0.6, -0.55]], ['ขา AO DO GND VCC', [-2.45, top + 0.15, 0]]], tick(t, dt, on) { const b2 = on ? 0.6 + 0.15 * Math.sin(t * 2) : 0; heat.emissiveIntensity = heatTop.emissiveIntensity = b2 * 0.1; hh.material.opacity = b2 * 0.3; l1.set(on ? 1 : 0); l2.set(on && t % 4 > 2.5 ? 1 : 0); }, api: { set: (h, p, d) => { heat.emissiveIntensity = heatTop.emissiveIntensity = h * 0.1; hh.material.opacity = h * 0.3; l1.set(p); l2.set(d); } } };
    },
  });

  /* =====================================================================
     เอาต์พุตและตัวขับ
     ===================================================================== */
  def({
    id: 'buzzer', cat: 'out', name: 'บัซเซอร์แบบแอคทีฟ', en: 'Active piezo buzzer 5 V',
    desc: 'มีวงจรกำเนิดเสียงในตัว แค่จ่ายไฟก็ดังเป็นเสียงความถี่เดียว ใช้ทำเสียงเตือน',
    spec: ['ใช้ไฟ 3.3–5 V กินกระแสประมาณ 30 mA', 'เสียงความถี่ประมาณ 2.3 kHz', 'ขายาว = ขั้วบวก'],
    esp: 'ต่อผ่านทรานซิสเตอร์ BC547 แล้วสั่ง digitalWrite() เปิด/ปิด ถ้าเป็นแบบพาสซีฟต้องใช้ tone() กำหนดความถี่',
    warn: 'แถบสติกเกอร์ด้านบนกันน้ำเข้าตอนล้างบอร์ด ลอกออกก่อนใช้จะได้เสียงดังขึ้น',
    build() {
      const g = new T.Group(), fh = K.foam(g, 2.0, 1.6), y0 = fh + 0.3;
      const body = new T.Group(); g.add(body);
      K.cyl(body, 0.6, 0.6, 0.95, M('#141416', 0.3), 0, y0, 0, 48);
      K.mesh(body, new T.TorusGeometry(0.57, 0.04, 10, 48), M('#141416', 0.3), 0, y0 + 0.94, 0).rotation.x = PI / 2;
      const st = K.draw(256, 256, (c) => { c.fillStyle = '#f6f5f0'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.fillStyle = '#222'; c.textAlign = 'center'; c.font = K.font(24, 700); c.fillText('REMOVE SEAL', 128, 88); c.fillText('AFTER', 128, 118); c.fillText('WASHING', 128, 148); c.font = K.font(40, 800); c.fillText('+', 60, 200); });
      K.decal(body, 1.05, 1.05, K.dmat(st, { roughness: 0.6 }), 0, y0 + 0.97, 0);
      [-0.38, 0.38].forEach((x, i) => K.lead(g, [[x, fh - 0.2, 0], [x, y0 + 0.05, 0]], 0.025));
      const rip = K.ripples(g, { x: 0, y: y0 + 1.1, z: 0, axis: 'y', color: '#ffd166', n: 3, min: 0.65, max: 1.05, speed: 1.4, alpha: 0.5 });
      return { g, labels: [['สติกเกอร์กันน้ำ', [0, y0 + 1.1, 0]], ['ขายาว (+)', [-0.38, fh + 0.2, 0]]], tick(t, dt, on) { rip.tick(t, on); body.position.x = on ? Math.sin(t * 90) * 0.004 : 0; }, api: { sound: (t, on) => { rip.tick(t, on); body.position.x = on ? Math.sin(t * 90) * 0.004 : 0; } } };
    },
  });

  def({
    id: 'relay', cat: 'out', name: 'โมดูลรีเลย์ 1 ช่อง 5 V', en: '1-channel 5 V relay module',
    desc: 'สวิตช์ที่ใช้ไฟน้อยฝั่งขดลวด ควบคุมหน้าสัมผัสฝั่งโหลด แยกวงจรควบคุมออกจากวงจรกำลัง',
    spec: ['ขดลวด 5 V ฝั่งสั่งงาน: DC+, DC−, IN', 'หน้าสัมผัส COM, NO (ปกติเปิด), NC (ปกติปิด)', 'มีทรานซิสเตอร์ ไดโอดกันกลับ และไฟแสดงสถานะบนบอร์ด'],
    esp: 'DC+ ต่อ 5V (VIN), DC− ต่อ GND, IN ต่อ GPIO26 · บางรุ่นทำงานเมื่อสั่ง LOW (active-low) ต้องทดสอบก่อน',
    warn: 'งานไฟบ้าน 220 V อันตรายถึงชีวิต ห้ามต่อโหลดไฟบ้านโดยไม่มีครูควบคุม ฝึกกับโหลดแรงดันต่ำก่อนเสมอ',
    build() {
      const g = new T.Group();
      const b = K.pcb(g, 5.0, 2.6, {
        color: '#1d56b8', S: 160,
        draw(P) { ['DC+', 'DC-', 'IN'].forEach((t2, i) => { P.txt(t2, -1.98, -0.254 + i * 0.254, 0.09, { align: 'left' }); P.pad(-2.2, -0.254 + i * 0.254, 0.07, 0.035, !i); }); ['NO', 'COM', 'NC'].forEach((t2, i) => P.txt(t2, 1.7, -0.5 + i * 0.5, 0.1, { rot: -PI / 2 })); P.mhole(-2.15, -1.05, 0.12); P.mhole(-2.15, 1.05, 0.12); P.txt('HIGH/LOW', -1.0, 1.05, 0.08); P.trace([[-0.6, 0.0], [0.6, 0.0]], 0.05); P.trace([[1.95, -0.5], [1.4, -0.9], [0.5, -0.9]], 0.1); },
      });
      const top = b.top, rel = M('#2a5fd6', 0.42);
      K.rbox(g, 1.95, 1.55, 1.55, 0.04, rel, 0.35, top, 0);
      const rt = K.draw(512, 400, (c) => { c.fillStyle = '#e9eefc'; c.textAlign = 'center'; c.font = K.font(56, 800); c.fillText('RELAY 5VDC', 256, 90); c.font = K.font(36, 600); c.fillText('10A 250VAC  10A 125VAC', 256, 170); c.fillText('10A 30VDC  10A 28VDC', 256, 225); c.font = K.font(30, 600); c.fillText('SPDT · COIL 5V', 256, 310); });
      K.decal(g, 1.85, 1.45, K.dmat(rt), 0.35, top + 1.55, 0);
      const tb = M('#2c6ef0', 0.5);
      K.box(g, 1.0, 1.0, 1.55, tb, 1.95, top, 0);
      [-0.5, 0, 0.5].forEach((z) => { K.cyl(g, 0.2, 0.2, 0.06, mat.chrome, 1.95, top + 1.0, z, 24); K.box(g, 0.32, 0.03, 0.05, M('#3a3a3a', 0.5), 1.95, top + 1.06, z); K.box(g, 0.02, 0.36, 0.32, mat.hole, 2.46, top + 0.25, z); });
      K.mesh(g, new T.CylinderGeometry(0.24, 0.24, 0.5, 32, 1, false, PI / 2, PI), mat.chip, -1.2, top + 0.25, 0.65);
      K.box(g, 0.48, 0.5, 0.01, mat.chip, -1.2, top, 0.65);
      K.cylX(g, 0.1, 0.4, M('#151515', 0.4), -1.2, top + 0.15, -0.55, 24);
      K.cylX(g, 0.102, 0.06, M('#d9d9d9', 0.4), -1.06, top + 0.15, -0.55, 24);
      K.resistor(g, K.bands(1000), -0.6, top + 0.15, -0.95, { yb: -0.15, lx: 0.35 }).g.scale.setScalar(0.8);
      const lp = K.smdLed(g, -1.65, top, -0.85, '#ff2a1a'), ls = K.smdLed(g, -1.65, top, 0.95, '#22e05a');
      K.headerRA(g, 3, { y: top, x: -2.2, z: 0, ry: PI, tail: 0.05 });
      return { g, labels: [['รีเลย์ (ขดลวด + หน้าสัมผัส)', [0.35, top + 1.7, 0]], ['ขั้วต่อโหลด NO · COM · NC', [1.95, top + 1.2, 0]], ['DC+ DC− IN', [-3.1, top + 0.15, 0]], ['ไฟแสดงสถานะ', [-1.65, top + 0.15, 0.95]]], tick(t, dt, on) { lp.set(on ? 1 : 0); ls.set(on && t % 3 < 1.5 ? 1 : 0); }, api: { set: (p, s) => { lp.set(p); ls.set(s); } } };
    },
  });

  def({
    id: 'servo', cat: 'out', name: 'เซอร์โวมอเตอร์ SG90', en: 'SG90 9 g micro servo',
    desc: 'มอเตอร์ที่สั่งให้หมุนไปค้างที่มุมที่ต้องการได้ 0–180° ข้างในมีมอเตอร์ เฟืองทด และวงจรควบคุม',
    spec: ['ไฟเลี้ยง 4.8–6 V', 'สั่งด้วยสัญญาณ PWM 50 Hz (พัลส์ประมาณ 0.5–2.4 ms)', 'สาย น้ำตาล = GND, แดง = +5 V, ส้ม = สัญญาณ', 'แรงบิดราว 1.8 kg·cm'],
    esp: 'สายส้มต่อ GPIO13 ใช้ไลบรารี ESP32Servo แล้วสั่ง myservo.write(90) · ใช้ไฟ 5 V แยก แล้วต่อ GND ร่วมกับบอร์ด',
    warn: 'ขณะหมุนกินกระแสสูง ถ้าดึงไฟจากบอร์ดตรง ๆ ESP32 อาจรีเซ็ตเอง อย่าหมุนแขนด้วยมือแรง ๆ เฟืองพลาสติกจะหัก',
    build() {
      const g = new T.Group();
      const shell = K.PH({ color: '#2f6fe0', transparent: true, opacity: 0.62, roughness: 0.22, clearcoat: 0.8, depthWrite: false });
      K.rbox(g, 2.28, 1.6, 1.22, 0.06, shell, 0, 0, 0);
      K.rbox(g, 3.25, 0.22, 1.22, 0.05, shell, 0, 1.55, 0);
      K.rbox(g, 2.28, 0.45, 1.22, 0.06, shell, 0, 1.77, 0);
      [-1.42, 1.42].forEach((x) => K.cyl(g, 0.1, 0.1, 0.24, mat.hole, x, 1.54, 0, 16));
      K.cyl(g, 0.45, 0.45, 1.3, mat.brushed, -0.35, 0.12, 0, 32);
      [[0.55, 0.42, 1.85], [0.05, 0.32, 1.95], [-0.45, 0.28, 1.85]].forEach(([x, r, y]) => K.cyl(g, r, r, 0.08, M('#f2f2ee', 0.5), x, y, 0, 24));
      K.box(g, 1.4, 0.06, 0.9, M('#2f7a3a', 0.6), 0.15, 0.2, 0);
      K.cyl(g, 0.58, 0.58, 0.22, shell, 0.55, 2.22, 0, 40);
      K.cyl(g, 0.24, 0.24, 0.3, M('#f2f2ee', 0.5), 0.55, 2.44, 0, 24);
      const horn = new T.Group(); horn.position.set(0.55, 2.74, 0); g.add(horn);
      const hs = new T.Shape(); hs.absarc(0, 0, 0.36, PI / 2, PI * 1.5, false); hs.lineTo(1.65, -0.17); hs.absarc(1.65, 0, 0.17, -PI / 2, PI / 2, false); hs.closePath();
      [0.75, 1.0, 1.25, 1.5].forEach((x) => { const h2 = new T.Path(); h2.absarc(x, 0, 0.05, 0, PI * 2, true); hs.holes.push(h2); });
      K.extrude(horn, hs, 0.16, M('#f4f4f0', 0.45));
      K.cyl(horn, 0.1, 0.1, 0.18, mat.steel, 0, 0, 0, 16);
      const lab = K.draw(512, 256, (c) => { c.fillStyle = '#eef3ff'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#1b2a4a'; c.textAlign = 'center'; c.font = K.font(80, 800); c.fillText('SG90', 256, 110); c.font = K.font(40, 600); c.fillText('9g Micro Servo', 256, 180); });
      K.face(g, 1.6, 0.8, K.dmat(lab, { transparent: false, roughness: 0.4 }), -0.1, 0.8, 0.615);
      /* สาย 3 เส้นเข้าหัวต่อตัวเมีย 3 ช่อง ระยะ 2.54 มม. */
      ['brown', 'red', 'orange'].forEach((c, i) => K.tube(g, [[-1.1, 0.25, -0.08 + i * 0.08], [-1.6, 0.25, -0.08 + i * 0.08], [-2.4, 0.14, 0.25 + i * 0.16], [-3.0, 0.14, 0.246 + i * 0.254], [-3.16, 0.14, 0.246 + i * 0.254]], 0.04, K.wire[c], { raw: true }));
      K.rbox(g, 0.8, 0.26, 0.78, 0.03, mat.blkG, -3.55, 0.01, 0.5);
      for (let i = 0; i < 3; i++) K.box(g, 0.012, 0.1, 0.1, mat.hole, -3.956, 0.09, 0.246 + i * 0.254);
      return { g, labels: [['แขนเซอร์โว (horn)', [1.6, 2.95, 0]], ['มอเตอร์และเฟืองด้านใน', [-0.35, 1.2, 0.62]], ['น้ำตาล–แดง–ส้ม', [-2.6, 0.3, 0.6]]], tick(t, dt, on) { if (on) horn.rotation.y = Math.sin(t * 1.2) * 1.3; }, api: { angle: (a) => { horn.rotation.y = a; } } };
    },
  });

  def({
    id: 'ttmotor', cat: 'out', name: 'มอเตอร์เกียร์ TT พร้อมล้อ', en: 'TT gear motor 1:48 with 65 mm wheel',
    desc: 'มอเตอร์ไฟตรงพร้อมชุดเฟืองทดรอบ ให้แรงบิดสูงพอขับล้อหุ่นยนต์ นิยมใช้ในโครงงานรถบังคับ',
    spec: ['ไฟเลี้ยง 3–6 V', 'อัตราทด 1:48 ความเร็วล้อประมาณ 200 รอบ/นาทีที่ 5 V', 'กระแสขณะหมุนตัวเปล่า ~150 mA ขณะติดขัดสูงกว่า 1 A'],
    esp: 'ห้ามต่อตรงกับขา GPIO ต้องใช้วงจรขับมอเตอร์ เช่น L298N หรือ TB6612 แล้วใช้ PWM คุมความเร็ว',
    warn: 'มอเตอร์สร้างสัญญาณรบกวน ควรบัดกรีตัวเก็บประจุ 100 nF คร่อมขั้วมอเตอร์',
    build() {
      const g = new T.Group(), R = 3.25, ay = R + 0.02;
      const acr = K.PH({ color: '#dff3ff', transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, depthWrite: false });
      K.box(g, 3.4, ay - 0.95, 2.1, acr, 0.4, 0, 0);
      const yel = M('#f2c21b', 0.5);
      K.rbox(g, 3.7, 1.88, 2.25, 0.12, yel, 0.4, ay - 0.94, 0);
      [-0.95, 0.95].forEach((z) => K.box(g, 0.6, 0.25, 0.3, yel, -1.65, ay + 0.94, z * 0.6));
      const can = K.mesh(g, new T.CylinderGeometry(0.76, 0.76, 2.4, 40), mat.brushed, -2.6, ay, 0); can.rotation.z = PI / 2; can.scale.set(1, 1, 0.8);
      K.cylX(g, 0.5, 0.2, M('#f0ede6', 0.6), -3.9, ay, 0, 32);
      [-0.3, 0.3].forEach((z, i) => { K.box(g, 0.05, 0.25, 0.12, mat.tin, -4.0, ay + 0.25, z); K.tube(g, [[-4.02, ay + 0.45, z], [-4.4, ay + 0.9, z], [-4.8, 0.3, z * 3], [-5.4, 0.07, z * 5]], 0.05, i ? K.wire.black : K.wire.red, { raw: true }); });
      K.cylZ(g, 0.27, 3.9, M('#f7f5ee', 0.5), 1.4, ay, -0.55, 6);
      const wheel = new T.Group(); wheel.position.set(1.4, ay, -2.55); g.add(wheel);
      const hub = M('#f2c21b', 0.45), tire = M('#18181a', 0.85);
      K.cylZ(wheel, R - 0.55, 2.0, hub, 0, 0, 0, 48);
      K.cylZ(wheel, R - 0.85, 2.04, M('#d9aa12', 0.5), 0, 0, 0, 48);
      K.cylZ(wheel, 0.55, 2.3, hub, 0, 0, 0, 32);
      for (let i = 0; i < 6; i++) { const s2 = K.box(wheel, 0.35, R - 1.0, 1.4, hub, 0, 0, 0); s2.geometry.translate(0, -(R - 1.0) / 2 + 0.3, 0); s2.position.y = 0; s2.rotation.z = (i / 6) * PI * 2; s2.rotation.order = 'ZXY'; }
      K.cylZ(wheel, R, 2.6, tire, 0, 0, 0, 72);
      for (let i = 0; i < 36; i++) { const a = (i / 36) * PI * 2, q = K.box(wheel, 0.35, 0.14, 2.62, tire, 0, 0, 0); q.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); q.rotation.z = a - PI / 2; q.geometry.translate(0, -0.05, 0); }
      return { g, labels: [['ชุดเฟืองทด 1:48', [0.4, ay + 1.1, 0]], ['มอเตอร์ไฟตรง', [-2.6, ay + 0.9, 0]], ['แกนเพลาออกสองด้าน', [1.4, ay + 0.3, 1.4]], ['ล้อยาง 65 มม.', [1.4, ay + R, -2.55]]], tick(t, dt, on) { if (on) wheel.rotation.z -= dt * 2.2; }, api: { spin: (dt, k) => { wheel.rotation.z -= dt * 21 * k; } } };
    },
  });

  def({
    id: 'pump', cat: 'out', name: 'ปั๊มน้ำจิ๋ว 3–5 V', en: 'Mini submersible water pump',
    desc: 'ปั๊มน้ำไฟตรงแบบจุ่ม ใช้ดูดน้ำขึ้นไปรดต้นไม้ในโครงงานสวนอัจฉริยะ',
    spec: ['ไฟเลี้ยง 3–5 V กินกระแส 100–200 mA', 'อัตราการไหลราว 1–2 ลิตร/นาที', 'ต่อสายยางซิลิโคนที่ปากทางออก'],
    esp: 'ควบคุมผ่านรีเลย์หรือมอสเฟต (เช่น IRLZ44N) แล้วสั่งเปิดตามค่าจากเซนเซอร์ความชื้นในดิน',
    warn: 'ต้องจุ่มอยู่ในน้ำเสมอ ถ้าเดินเครื่องตอนแห้งจะเสียเร็ว และต้องใส่ไดโอดคร่อมขั้วมอเตอร์',
    build() {
      const g = new T.Group();
      const glass = K.PH({ color: '#ffffff', transparent: true, opacity: 0.14, roughness: 0.02, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
      K.cyl(g, 2.0, 2.0, 3.6, glass, 0, 0, 0, 64, { open: true });
      K.cyl(g, 2.0, 2.0, 0.08, glass, 0, 0, 0, 64);
      K.mesh(g, new T.TorusGeometry(2.0, 0.04, 8, 64), glass, 0, 3.6, 0).rotation.x = PI / 2;
      const water = K.PH({ color: '#3d9be9', transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false });
      K.cyl(g, 1.96, 1.96, 2.5, water, 0, 0.08, 0, 64);
      K.cyl(g, 1.95, 1.95, 0.01, K.PH({ color: '#9fd3ff', transparent: true, opacity: 0.45, roughness: 0.02, clearcoat: 1, depthWrite: false }), 0, 2.58, 0, 64);
      /* กระถางต้นไม้รับน้ำ: ดินเข้มขึ้นเมื่อชื้น ต้นไม้เหี่ยวเมื่อดินแห้ง · ปักเซนเซอร์ความชื้นลงดินนี้ได้ */
      const PX = 4.45, PY = 3.35, terra = M('#c0643a', 0.85, 0, { side: T.DoubleSide });
      K.cyl(g, 2.1, 1.6, 3.6, terra, PX, 0, 0, 56, { open: true });
      K.cyl(g, 1.6, 1.6, 0.06, terra, PX, 0, 0, 40);
      K.mesh(g, new T.TorusGeometry(2.1, 0.1, 10, 56), terra, PX, 3.6, 0).rotation.x = PI / 2;
      const soilM = M('#a07a55', 1);
      K.cyl(g, 2.04, 2.04, 0.05, soilM, PX, PY - 0.05, 0, 56);
      const sprout = new T.Group(); sprout.position.set(PX + 0.2, PY, 0.1); g.add(sprout);
      const leafM = M('#4fbf48', 0.5);
      K.cyl(sprout, 0.04, 0.06, 1.25, M('#3f9b3a', 0.6), 0, 0, 0, 8);
      const leaves = [[0.5, 0.3, 0.36], [0.8, 1.9, 0.34], [1.05, 3.5, 0.32], [1.22, 5.0, 0.27]].map(([h, a, s]) => {
        const pv = new T.Group(); pv.position.y = h; pv.rotation.y = a; sprout.add(pv);
        const lf = K.sph(pv, s, leafM, s * 0.95, 0, 0, { ws: 16, hs: 10 }); lf.scale.set(1, 0.18, 0.5);
        return pv;
      });
      const DRY = new T.Color('#a8835e'), WET = new T.Color('#3a2819'), LDRY = new T.Color('#b9a23c'), LWET = new T.Color('#4fbf48');
      let hp = 0.8;
      /* m = ความชื้น 0–1 · ต้นไม้ค่อย ๆ เหี่ยวหรือฟื้น ไม่เปลี่ยนทันที */
      const soil = (m, dt = 1) => {
        soilM.color.copy(DRY).lerp(WET, m); soilM.roughness = 1 - 0.6 * Math.max(0, (m - 0.75) / 0.25);
        const want = Math.min(1, Math.max(0, (m - 0.12) / 0.3)); hp += (want - hp) * Math.min(1, dt * 1.5);
        leafM.color.copy(LDRY).lerp(LWET, hp); sprout.rotation.z = (1 - hp) * 0.28;
        leaves.forEach((pv, i) => { pv.rotation.z = -1.0 + 1.35 * hp + (i % 2) * 0.06; });
      };
      soil(0.5);
      const body = M('#f2f2ee', 0.45);
      K.cylX(g, 0.75, 2.2, body, 0, 0.85, 0, 40);
      K.cylX(g, 0.77, 0.25, M('#2b2b2e', 0.5), -1.0, 0.85, 0, 40);
      for (let i = 0; i < 8; i++) K.box(g, 0.02, 0.5, 0.06, mat.hole, -1.12, 0.6, -0.35 + i * 0.1);
      K.cyl(g, 0.22, 0.22, 0.7, body, 0.6, 1.5, 0, 24);
      const hose = K.PH({ color: '#eaf6ff', transparent: true, opacity: 0.55, roughness: 0.2, clearcoat: 0.6, depthWrite: false });
      const HX = PX - 0.85;
      K.tube(g, [[0.6, 2.1, 0], [0.6, 3.8, 0], [0.95, 5.0, 0], [2.1, 5.45, 0], [3.15, 5.15, 0], [HX, 4.6, 0], [HX, 4.1, 0]], 0.2, hose, { raw: true });
      [['red', -0.12], ['black', 0.12]].forEach(([c, z]) => K.tube(g, [[-0.3, 1.5, z], [-0.4, 3.0, z], [-0.8, 4.2, z], [-2.6, 3.0, z * 4], [-3.0, 0.07, z * 6]], 0.05, K.wire[c], { raw: true }));
      const drops = []; for (let i = 0; i < 6; i++) { const d = K.sph(g, 0.09, K.PH({ color: '#7cc7ff', transparent: true, opacity: 0.8, roughness: 0.05 }), HX, 4.0, 0, { ws: 12, hs: 8 }); d.raycast = () => {}; d.userData.nopick = true; drops.push(d); }
      const flow = (t, on) => drops.forEach((d, i) => { const k = (t * 1.6 + i / 6) % 1; d.visible = on; d.position.set(HX, 4.0 - k * (4.0 - PY), Math.sin(i) * 0.05); d.scale.set(1, 1 + k, 1); });
      let vm = 0.5;
      return { g, labels: [['ตัวปั๊ม (จุ่มในน้ำ)', [0, 1.7, 0]], ['ช่องดูดน้ำเข้า', [-1.1, 1.2, 0]], ['ทางน้ำออก', [2.1, 5.6, 0]], ['ดินเข้มขึ้นเมื่อชื้น', [PX, PY + 0.1, 1.5]]], tick(t, dt, on) { flow(t, on); vm += ((on ? 0.85 : 0.2) - vm) * Math.min(1, dt * 0.5); soil(vm, dt); }, api: { flow, soil, pot: { x: PX, y: PY, r: 2.0 } } };
    },
  });

  def({
    id: 'oled', cat: 'out', name: 'จอ OLED 0.96 นิ้ว (I²C)', en: 'SSD1306 128×64 OLED, I²C',
    desc: 'จอแสดงผลขนาดเล็ก พิกเซลเปล่งแสงเองจึงคมชัดแม้ไม่มีไฟพื้นหลัง รุ่นนี้แถบบนเป็นสีเหลือง ด้านล่างสีฟ้า',
    spec: ['ความละเอียด 128 × 64 พิกเซล', 'สื่อสารแบบ I²C ที่แอดเดรส 0x3C', 'ไฟเลี้ยง 3.3–5 V กินไฟราว 20 mA', 'ขา GND, VCC, SCL, SDA'],
    esp: 'SDA ต่อ GPIO21, SCL ต่อ GPIO22 (ขา I²C มาตรฐานของ ESP32) ใช้ไลบรารี Adafruit SSD1306',
    warn: 'บางล็อตสลับตำแหน่งขา VCC กับ GND ให้อ่านป้ายบนบอร์ดทุกครั้งก่อนต่อ',
    build() {
      const g = new T.Group(), fh = K.foam(g, 1.6, 0.9, 0.45, 0, -1.05), y0 = fh + 0.35;
      const b = K.pcb(g, 2.7, 2.75, { y: y0, color: '#1a4fb0', S: 220, draw(P) { ['GND', 'VCC', 'SCL', 'SDA'].forEach((t2, i) => { const x = -0.381 + i * 0.254; P.pad(x, -1.12, 0.075, 0.038, !i); P.txt(t2, x, -0.88, 0.075, { rot: -PI / 2 }); }); [[-1.15, -1.17], [1.15, -1.17], [-1.15, 1.17], [1.15, 1.17]].forEach(([x, z]) => P.mhole(x, z, 0.1)); } });
      K.header(g, 4, { y: y0 - 0.25, z: -1.12, sp: 0.25, up: 0.27, dn: 0.62 });
      const top = b.top;
      K.rbox(g, 2.62, 0.12, 1.86, 0.02, M('#111216', 0.2), 0, top, 0.22);
      const scr = K.draw(512, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); });
      const sm = M('#000000', 0.2, 0, { emissiveMap: scr, emissive: '#ffffff', emissiveIntensity: 1.3 });
      K.decal(g, 2.2, 1.1, sm, 0, top + 0.12, 0.12);
      K.decal(g, 2.6, 1.84, K.PH({ color: '#ffffff', transparent: true, opacity: 0.08, roughness: 0.02, clearcoat: 1, metalness: 0.1 }), 0, top + 0.125, 0.22);
      K.box(g, 1.0, 0.02, 0.3, M('#c8781e', 0.35), 0, top, 1.18);
      K.cylX(g, 0.06, 1.0, M('#c8781e', 0.35), 0, top - 0.06, 1.36, 16);
      let last = -1, val = 28.5; const hist = Array.from({ length: 40 }, (_, i) => 26 + Math.sin(i / 4) * 2);
      const draw = (on) => scr.userData.redraw((c, w, h) => {
        c.fillStyle = '#000'; c.fillRect(0, 0, w, h); if (!on) return;
        c.fillStyle = '#ffd23a'; c.font = K.font(30, 700, 'mono'); c.textBaseline = 'middle'; c.fillText('ESP32 LAB', 10, 30); c.fillText('WiFi', 420, 30);
        c.fillStyle = '#5ccaff'; c.font = K.font(96, 700, 'mono'); c.fillText(val.toFixed(1), 10, 130); c.font = K.font(40, 700, 'mono'); c.fillText('°C', 260, 112);
        c.font = K.font(30, 600); c.fillText('ความชื้น 65%', 10, 205);
        c.strokeStyle = '#5ccaff'; c.lineWidth = 4; c.beginPath(); hist.forEach((v, i) => { const x = 330 + i * 4.5, y = 240 - (v - 24) * 14; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
        c.fillStyle = 'rgba(0,0,0,.55)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y + 3, w, 1); for (let x = 0; x < w; x += 4) c.fillRect(x + 3, 0, 1, h);
      });
      draw(true);
      const frame = (buf, on) => scr.userData.redraw((c, w, h) => {
        c.fillStyle = '#000'; c.fillRect(0, 0, w, h); if (!on || !buf) return;
        c.imageSmoothingEnabled = false; c.drawImage(buf, 0, 0, w, h);
        c.globalCompositeOperation = 'multiply'; c.fillStyle = '#ffd23a'; c.fillRect(0, 0, w, h / 4); c.fillStyle = '#5ccaff'; c.fillRect(0, h / 4, w, h);
        c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(0,0,0,.55)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y + 3, w, 1); for (let x = 0; x < w; x += 4) c.fillRect(x + 3, 0, 1, h);
      });
      return { api: { frame }, g, labels: [['แถบสีเหลือง 16 แถวบน', [0, top + 0.2, -0.35]], ['GND VCC SCL SDA', [0, top + 0.1, -1.12]], ['สายแพเชื่อมจอ', [0, top + 0.05, 1.3]]], tick(t, dt, on) { const k = Math.floor(t * 2); if (k !== last || on !== draw.on) { last = k; draw.on = on; val = 28.5 + Math.sin(t * 0.7) * 0.8; hist.push(val); hist.shift(); draw(on); } } };
    },
  });

  def({
    id: 'lcd', cat: 'out', name: 'จอ LCD 16×2 พร้อมบอร์ด I²C', en: 'LCD1602 with PCF8574 I²C backpack',
    desc: 'จอตัวอักษร 2 บรรทัด บรรทัดละ 16 ตัว มีไฟพื้นหลัง บอร์ด I²C ด้านหลังช่วยลดสายเหลือเพียง 4 เส้น',
    spec: ['แสดงผล 16 ตัวอักษร × 2 บรรทัด ตัวละ 5×8 จุด', 'แอดเดรส I²C ปกติ 0x27 หรือ 0x3F', 'ไฟเลี้ยง 5 V ปรับความคมชัดด้วยทริมเมอร์สีฟ้า'],
    esp: 'VCC ต่อ 5V (VIN), SDA ต่อ GPIO21, SCL ต่อ GPIO22 ใช้ไลบรารี LiquidCrystal_I2C',
    warn: 'ถ้าเปิดแล้วเห็นแต่กล่องสี่เหลี่ยมหรือจอว่าง ให้หมุนทริมเมอร์ปรับความคมชัดก่อนแก้โค้ด',
    build() {
      const g = new T.Group(), y0 = 1.05;
      [[-3.7, -1.5], [3.7, -1.5], [-3.7, 1.5], [3.7, 1.5]].forEach(([x, z]) => K.cyl(g, 0.16, 0.16, y0, M('#f2f2ee', 0.6), x, 0, z, 6));
      const b = K.pcb(g, 8.0, 3.6, { y: y0, color: '#1c7d3d', S: 120, draw(P) { for (let i = 0; i < 16; i++) P.pad(-3.3 + i * 0.254, -1.6, 0.075, 0.038, !i); [[-3.7, -1.5], [3.7, -1.5], [-3.7, 1.5], [3.7, 1.5]].forEach(([x, z]) => P.mhole(x, z, 0.14)); } });
      const top = b.top;
      K.rbox(g, 7.15, 0.32, 2.45, 0.03, M('#121316', 0.35, 0.6), 0, top, 0.1);
      const scr = K.draw(1024, 232, () => {});
      const sm = M('#ffffff', 0.25, 0, { map: scr, emissiveMap: scr, emissive: '#ffffff', emissiveIntensity: 0.9 });
      K.decal(g, 6.45, 1.46, sm, 0, top + 0.32, 0.1);
      K.decal(g, 6.6, 1.6, K.PH({ color: '#ffffff', transparent: true, opacity: 0.07, roughness: 0.02, clearcoat: 1 }), 0, top + 0.325, 0.1);
      const bp = K.pcb(g, 4.2, 1.95, { y: 0.3, x: -1.3, z: -0.75, color: '#121316', S: 160, draw(P) { ['GND', 'VCC', 'SDA', 'SCL'].forEach((t2, i) => { P.txt(t2, -1.75, -0.381 + i * 0.254, 0.08, { align: 'left' }); P.pad(-1.9, -0.381 + i * 0.254, 0.07, 0.035, !i); }); } });
      trimmer(g, 0.0, bp.top, -0.9, 0.8);
      K.ic(g, 1.0, 0.5, 0.12, -1.3, bp.top, -0.35, { legs: 8, label: 'PCF8574' });
      K.header(g, 16, { y: bp.top, x: -1.39, z: -1.6, sp: 0.25, up: y0 - bp.top - 0.25 + 0.2, dn: 0 });
      K.headerRA(g, 4, { y: bp.top, x: -3.2, z: -0.75, ry: PI, tail: 0.05 });
      let last = '';
      /* วาดจอ 16×2: ตัวอักษรที่จอไม่มีในชุดตัวอักษร (เช่น ภาษาไทย) จะขึ้นเป็นบล็อกเหมือนจอจริง · k = ความคมชัดตามแรงดัน */
      const paint = (on, l1, l2, k = 1) => {
        const key = on + l1 + '|' + l2 + k; if (key === last) return; last = key;
        scr.userData.redraw((c, w, h) => {
          const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, on ? '#3d6bff' : '#1b2a55'); gr.addColorStop(1, on ? '#2449d8' : '#142045'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
          const cw = w / 16.6, chh = h / 2.3;
          for (let r = 0; r < 2; r++) for (let q = 0; q < 16; q++) {
            const x = 8 + q * cw, y = 14 + r * (chh + 14);
            c.fillStyle = on ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.03)'; c.fillRect(x, y, cw - 8, chh);
            const ch = (r ? l2 : l1)[q] || ' ';
            if (ch !== ' ' && on) {
              c.globalAlpha = k; c.fillStyle = '#f4f7ff';
              if (ch.charCodeAt(0) > 126) { for (let dy = 0; dy < 8; dy++) for (let dx = 0; dx < 5; dx++) if ((dx * 7 + dy * 3 + ch.charCodeAt(0)) % 3) c.fillRect(x + dx * (cw - 8) / 5, y + dy * chh / 8, (cw - 8) / 5, chh / 8); }
              else { c.font = K.font(chh * 0.95, 700, 'mono'); c.textBaseline = 'top'; c.fillText(ch, x + 2, y + 2); }
              c.globalAlpha = 1;
            }
            c.fillStyle = on ? 'rgba(46,80,220,.9)' : 'rgba(20,32,69,.9)';
            for (let dx = 1; dx < 5; dx++) c.fillRect(x + dx * (cw - 8) / 5 - 1, y, 2, chh);
            for (let dy = 1; dy < 8; dy++) c.fillRect(x, y + dy * chh / 8 - 1, cw - 8, 2);
          }
        });
        sm.emissiveIntensity = on ? 0.9 : 0.05;
      };
      const draw = (on, t) => {
        const temp = (28.5 + Math.sin(t * 0.4) * 0.6).toFixed(1), l1 = `Temp:  ${temp} C`, l2 = t % 4 < 2 ? 'Hum :  65 %  OK ' : 'Soil:  42 %  ' + (Math.floor(t * 2) % 2 ? '_' : ' ');
        paint(on, l1, l2);
      };
      draw(true, 0);
      return { g, labels: [['จอตัวอักษร 16×2', [0, top + 0.5, 0.1]], ['บอร์ด I²C (PCF8574)', [-1.3, bp.top + 0.15, -0.35]], ['ทริมเมอร์ปรับความคมชัด', [0, bp.top + 0.45, -0.9]], ['GND VCC SDA SCL', [-4.4, bp.top + 0.15, -0.75]]], tick(t, dt, on) { draw(on, t); }, api: { text: paint } };
    },
  });

  def({
    id: 'seg7', cat: 'out', name: 'ตัวแสดงผล 7 ส่วน', en: '0.56″ 7-segment display, common cathode',
    desc: 'มี LED 7 ขีด (a–g) และจุดทศนิยม ใช้แสดงตัวเลข 0–9 แบบนาฬิกาดิจิทัล',
    spec: ['10 ขา: a–g, dp และขาร่วม 2 ขา', 'แบบแคโทดร่วม: ขาร่วมต่อ GND', 'แต่ละขีดต้องมีตัวต้านทานจำกัดกระแส'],
    esp: 'ต่อขา a–g ผ่าน R 220 Ω เข้า GPIO 7 ขา หรือใช้โมดูลขับอย่าง TM1637 จะเหลือแค่ 2 ขา',
    warn: 'มีแบบแอโนดร่วมด้วย สั่ง HIGH/LOW กลับกัน ต้องเช็กรุ่นก่อนเขียนโปรแกรม',
    build() {
      const g = new T.Group(), fh = K.foam(g, 1.9, 2.4), y0 = fh + 0.3;
      K.box(g, 1.25, 0.8, 1.9, M('#ececea', 0.6), 0, y0, 0);
      const SEG = { a: [[0.28, 0.12], [0.72, 0.12]], b: [[0.76, 0.16], [0.72, 0.48]], c: [[0.72, 0.54], [0.68, 0.86]], d: [[0.24, 0.9], [0.66, 0.9]], e: [[0.24, 0.54], [0.2, 0.86]], f: [[0.28, 0.16], [0.24, 0.48]], g: [[0.27, 0.51], [0.7, 0.51]] };
      const DIG = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
      const face = (lit, emis) => (c, w, h) => {
        c.fillStyle = emis ? '#000' : '#232325'; c.fillRect(0, 0, w, h);
        Object.entries(SEG).forEach(([k, [p, q]]) => { const on = lit.includes(k); if (emis && !on) return; c.strokeStyle = emis ? '#ff3a22' : on ? '#ff3a22' : '#3d3d40'; c.lineWidth = w * 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0] * w, p[1] * h); c.lineTo(q[0] * w, q[1] * h); c.stroke(); });
        if (!emis || lit.includes('p')) { c.fillStyle = emis ? '#ff3a22' : '#3d3d40'; c.beginPath(); c.arc(0.85 * w, 0.9 * h, w * 0.05, 0, 7); c.fill(); }
      };
      const base = K.draw(250, 380, face('', false)), em = K.draw(250, 380, face('', true));
      const fm = M('#ffffff', 0.35, 0, { map: base, emissiveMap: em, emissive: '#ffffff', emissiveIntensity: 1.6 });
      K.decal(g, 1.2, 1.85, fm, 0, y0 + 0.8, 0);
      [-1, 1].forEach((s) => { for (let i = 0; i < 5; i++) K.box(g, 0.05, 0.75, 0.05, mat.tin, -0.508 + i * 0.254, fh - 0.2, s * 0.76); });
      let last = -1;
      return { g, labels: [['ขีด a–g และจุด dp', [0, y0 + 1.0, 0]]], tick(t, dt, on) { const k = on ? Math.floor(t * 1.2) % 10 : -2; if (k === last) return; last = k; const s = k < 0 ? '' : DIG[k] + (k % 2 ? 'p' : ''); base.userData.redraw(face(s, false)); em.userData.redraw(face(s, true)); } };
    },
  });

  def({
    id: 'ring', cat: 'out', name: 'วงแหวน LED RGB 12 ดวง (WS2812)', en: 'WS2812B addressable LED ring ×12',
    desc: 'LED สีอัจฉริยะ ทุกดวงมีชิปควบคุมในตัว สั่งสีแต่ละดวงแยกกันได้ด้วยสายสัญญาณเส้นเดียว',
    spec: ['12 ดวง แต่ละดวงเป็น LED 5050 ที่มีชิป WS2812B', 'ไฟเลี้ยง 5 V แต่ละดวงกินสูงสุด ~60 mA ที่สีขาวเต็มความสว่าง', 'ขา DI (เข้า), DO (ส่งต่อ), 5V, GND'],
    esp: 'DI ต่อ GPIO15 ผ่าน R 330 Ω ใช้ไลบรารี Adafruit NeoPixel หรือ FastLED · ใช้ไฟ 5 V แยกเมื่อเปิดหลายดวง',
    warn: '12 ดวงสว่างเต็มที่กินไฟรวมถึง ~0.7 A อย่าดึงจากพอร์ต USB ของคอมพิวเตอร์โดยตรง',
    build() {
      const g = new T.Group();
      const s = new T.Shape(); s.absarc(0, 0, 1.85, 0, PI * 2, false); const h = new T.Path(); h.absarc(0, 0, 1.15, 0, PI * 2, true); s.holes.push(h);
      shapedPcb(g, s, [-1.85, -1.85, 1.85, 1.85], { color: '#151517', S: 140, y: 0.0, draw(c, X, Y, S) { c.fillStyle = '#e9e9e4'; c.font = K.font(0.12 * S, 600); c.textAlign = 'center'; for (let i = 0; i < 11; i++) { const a = (i / 12) * PI * 2 + PI / 12; c.fillText(String(i + 1), X(Math.cos(a) * 1.62), Y(Math.sin(a) * 1.62)); } } });
      const leds = [], halos = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2, x = Math.cos(a) * 1.5, z = Math.sin(a) * 1.5, q = new T.Group(); q.position.set(x, 0.16, z); q.rotation.y = -a; g.add(q);
        K.rbox(q, 0.5, 0.15, 0.5, 0.03, M('#e4e4de', 0.55), 0, 0, 0);
        [-0.1, 0, 0.1].forEach((dx, k) => K.box(q, 0.05, 0.01, 0.05, M(['#ff3030', '#30ff60', '#3070ff'][k], 0.4), dx, 0.12, 0.02));
        K.box(q, 0.07, 0.01, 0.07, mat.chip, 0, 0.12, -0.1);
        const lm = K.PH({ color: '#d8d8d2', roughness: 0.2, clearcoat: 1, emissive: '#000000', emissiveIntensity: 1.6 });
        K.cyl(q, 0.21, 0.21, 0.02, lm, 0, 0.14, 0, 32);
        leds.push(lm); halos.push(K.halo(g, '#ffffff', 1.1, x, 0.42, z));
      }
      /* แพด DI · 5V · GND อยู่ระหว่าง LED ดวงที่ 12 กับดวงที่ 1 สายบัดกรีที่แพดแล้วโค้งออกด้านนอก */
      const pa = -PI / 12, ca = Math.cos(pa), sa = Math.sin(pa);
      [['green', 1.3], ['red', 1.5], ['black', 1.7]].forEach(([c, r], k) => {
        const px = ca * r, pz = sa * r, off = (k - 1) * 0.28;
        K.box(g, 0.13, 0.01, 0.13, mat.gold, px, 0.16, pz);
        K.solder(g, [[px, pz]], 0.165, 0.07);
        K.tube(g, [[px, 0.2, pz], [px + ca * 0.15, 0.32, pz + sa * 0.15], [ca * 2.3 - sa * off * 0.4, 0.3, sa * 2.3 + ca * off * 0.4], [ca * 3.1 - sa * off, 0.07, sa * 3.1 + ca * off], [ca * 4.0 - sa * off * 1.3, 0.06, sa * 4.0 + ca * off * 1.3]], 0.045, K.wire[c], { raw: true });
      });
      const col = new T.Color();
      return { g, labels: [['LED 5050 + ชิปควบคุม', [-1.5, 0.45, 0]], ['แพด DI · 5V · GND', [1.5, 0.3, -0.4]]], tick(t, dt, on) { leds.forEach((m, i) => { const k = (i / 12 + t * 0.25) % 1, w = 0.35 + 0.65 * Math.max(0, Math.cos((i / 12 - (t * 0.4) % 1) * PI * 2)); col.setHSL(k, 1, 0.5); if (on) m.color.copy(col).multiplyScalar(0.35); else m.color.set('#d8d8d2'); m.emissive.copy(on ? col : col.setRGB(0, 0, 0)); m.emissiveIntensity = on ? 2.4 * w : 0; halos[i].material.color.copy(m.emissive); halos[i].material.opacity = on ? 0.7 * w : 0; }); }, api: { colors: (arr) => leds.forEach((m, i) => { const c = arr[i] || [0, 0, 0], w = Math.max(c[0], c[1], c[2]); if (w > 0.004) { col.setRGB(c[0], c[1], c[2]).multiplyScalar(1 / w); m.color.copy(col).multiplyScalar(0.35); m.emissive.copy(col); m.emissiveIntensity = 0.4 + 2.2 * w; halos[i].material.color.copy(col); halos[i].material.opacity = 0.75 * w; } else { m.color.set('#d8d8d2'); m.emissiveIntensity = 0; halos[i].material.opacity = 0; } }) } };
    },
  });

  /* =====================================================================
     เครื่องมือ
     ===================================================================== */
  /* ตัวเลข 7 ส่วนแบบจอมิเตอร์ จัดชิดขวาที่ xr และย่อให้พอดีความกว้าง maxW */
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '', _: 'd',
    O: 'abcdef', L: 'def', E: 'adefg', r: 'eg', n: 'ceg', o: 'cdeg', P: 'abefg', H: 'bcefg', U: 'bcdef', C: 'adef', A: 'abcefg', b: 'cdefg', d: 'bcdeg', F: 'aefg', t: 'defg' };
  function seg7(c, s, xr, y, h, col, maxW = 1e9) {
    const glyphs = [...s].filter((ch) => ch !== '.').length, dots = s.length - glyphs;
    let H = h, w, t, gap;
    const size = () => { w = H * 0.5; t = H * 0.12; gap = t * 1.7; return glyphs * (w + gap) + dots * t * 1.6; };
    if (size() > maxW) { H *= maxW / size(); size(); }
    const yb = y + (h - H);
    let cx = xr - size() + gap;
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = t; c.lineCap = 'round';
    const P = { a: [[0, 0], [1, 0]], b: [[1, 0], [1, 0.5]], c: [[1, 0.5], [1, 1]], d: [[0, 1], [1, 1]], e: [[0, 0.5], [0, 1]], f: [[0, 0], [0, 0.5]], g: [[0, 0.5], [1, 0.5]] };
    const sk = (q) => cx + q[0] * w + (1 - q[1]) * t * 0.9;
    for (const ch of s) {
      if (ch === '.') { c.fillRect(cx - gap * 0.55 - t * 0.5, yb + H - t * 0.5, t, t); cx += t * 1.6; continue; }
      for (const k of SEG[ch] || '') { const [p, q] = P[k]; c.beginPath(); c.moveTo(sk(p), yb + p[1] * H); c.lineTo(sk(q), yb + q[1] * H); c.stroke(); }
      cx += w + gap;
    }
  }
  /* วาดจอ LCD ของมัลติมิเตอร์ */
  function paintMeter(c, w, h, str, unit, on, tag) {
    c.fillStyle = '#b4bea6'; c.fillRect(0, 0, w, h);
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.10)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    if (!on) return;
    const ink = '#1d2219';
    seg7(c, str, 418, 72, 150, ink, 380);
    c.fillStyle = ink; c.textBaseline = 'alphabetic'; c.textAlign = 'center';
    c.font = K.font(unit.length > 1 ? 44 : 52, 800); c.fillText(unit, 488, 218);
    c.textAlign = 'left'; c.font = K.font(28, 700); if (tag) c.fillText(tag, 22, 46);
    c.textAlign = 'right'; c.fillText('AUTO', w - 22, 46);
  }

  def({
    id: 'meter', cat: 'tool', name: 'มัลติมิเตอร์แบบดิจิทัล', en: 'Digital multimeter with test probes',
    desc: 'เครื่องมือประจำตัวช่างไฟฟ้า วัดแรงดัน กระแส ความต้านทาน และเช็กความต่อเนื่องของสาย',
    spec: ['วัดแรงดัน: ต่อขนานกับจุดที่วัด', 'วัดกระแส: ต่ออนุกรม และย้ายสายแดงไปช่อง mA หรือ 10A', 'วัดความต้านทานและเช็กสายขาด: ปิดไฟวงจรก่อนวัด', 'สายดำต่อช่อง COM เสมอ'],
    esp: 'วัดขา 3V3 เทียบกับ GND ต้องได้ประมาณ 3.3 V · วัดขา GPIO ขณะสั่ง HIGH ก็ควรได้ค่าใกล้ 3.3 V เช่นกัน',
    warn: 'อย่าวัดแรงดันขณะที่สายแดงยังเสียบอยู่ในช่องวัดกระแส จะเท่ากับลัดวงจรและฟิวส์ในเครื่องขาด',
    build(o = {}) {
      const g = new T.Group();
      K.rbox(g, 7.6, 3.0, 14.6, 0.55, M('#f2b705', 0.75), 0, 0, 0, 4);
      K.rbox(g, 6.6, 0.12, 13.4, 0.2, M('#2a2d32', 0.5), 0, 2.95, 0);
      const pt = K.draw(660, 1340, (c, w, h) => {
        c.fillStyle = '#2a2d32'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#d9dde2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = K.font(30, 700); c.fillText('DIGITAL MULTIMETER', w / 2, 70);
        const cx = w / 2, cy = 835, R = 245, /* จุดศูนย์กลางตรงกับปุ่มหมุนที่ z = 1.65 */ items = [['OFF', '#d9dde2'], ['V⎓', '#ffffff'], ['V~', '#ffffff'], ['Ω', '#7fe0a0'], ['•)))', '#7fe0a0'], ['▶|', '#7fe0a0'], ['hFE', '#d9dde2'], ['10A', '#ff6b5a'], ['mA', '#ff6b5a'], ['µA', '#ff6b5a']];
        items.forEach(([s, col], i) => { const a = -PI / 2 + (i / items.length) * PI * 2; c.fillStyle = col; c.font = K.font(36, 700); c.fillText(s, cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.strokeStyle = 'rgba(217,221,226,.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R - 55), cy + Math.sin(a) * (R - 55)); c.lineTo(cx + Math.cos(a) * (R - 35), cy + Math.sin(a) * (R - 35)); c.stroke(); });
        c.lineWidth = 6;
        [['#f2b705', 1, 2], ['#7fe0a0', 3, 5], ['#ff6b5a', 7, 9]].forEach(([col, i0, i1]) => { c.strokeStyle = col; c.beginPath(); c.arc(cx, cy, R - 70, -PI / 2 + (i0 - 0.4) * 0.2 * PI, -PI / 2 + (i1 + 0.4) * 0.2 * PI); c.stroke(); });
        [['10A', 140], ['COM', 330], ['VΩmA', 520]].forEach(([s, x]) => { c.fillStyle = s === 'COM' ? '#d9dde2' : '#ff6b5a'; c.font = K.font(30, 700); c.fillText(s, x, 1290); });
        c.fillStyle = '#d9dde2'; c.font = K.font(24, 600); ['HOLD', 'SEL', 'LIGHT'].forEach((s, i) => c.fillText(s, 150 + i * 180, 528));
      });
      K.decal(g, 6.6, 13.4, K.dmat(pt, { transparent: false, roughness: 0.55 }), 0, 3.07, 0);
      K.rbox(g, 5.6, 0.1, 2.6, 0.08, M('#101114', 0.3), 0, 3.07, -4.2);
      const lcd = K.draw(560, 260, (c, w, h) => paintMeter(c, w, h, '', 'V', false));
      /* ยกผิวจอให้สูงกว่ากรอบชัดเจน กันผิวซ้อนกันจนเป็นลายกะพริบเมื่อมองจากไกล */
      const lm = M('#ffffff', 0.4, 0, { map: lcd, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      K.decal(g, 5.2, 2.3, lm, 0, 3.2, -4.2);
      K.decal(g, 5.4, 2.45, K.PH({ color: '#ffffff', transparent: true, opacity: 0.06, roughness: 0.02, clearcoat: 1, depthWrite: false }), 0, 3.24, -4.2);
      [-1.8, 0, 1.8].forEach((x) => K.rbox(g, 1.2, 0.22, 0.6, 0.12, M('#4a4e56', 0.45), x, 3.07, -2.0));
      const knob = new T.Group(); knob.position.set(0, 3.07, 1.65); g.add(knob);
      K.cyl(knob, 1.55, 1.6, 0.3, M('#1a1b1e', 0.5), 0, 0, 0, 64);
      K.rbox(knob, 0.75, 0.55, 3.0, 0.2, M('#25272b', 0.45), 0, 0.25, 0);
      K.box(knob, 0.12, 0.02, 1.0, M('#f2f2ee', 0.4), 0, 0.8, -0.85);
      knob.rotation.y = -PI * 0.2;
      const jx = [-2.35, -0.45, 1.45];
      jx.forEach((x, i) => { K.cyl(g, 0.42, 0.42, 0.1, i === 1 ? M('#202022', 0.4) : M('#c8231b', 0.4), x, 3.0, 5.25, 32); K.cyl(g, 0.22, 0.22, 0.12, mat.hole, x, 3.02, 5.25, 24); });
      const probe = (jx0, col, tip, ang) => {
        const wm = K.wire[col === 'red' ? 'red' : 'black'], pm = M(col === 'red' ? '#c8231b' : '#18181a', 0.45);
        K.cyl(g, 0.24, 0.2, 0.75, pm, jx0, 3.05, 5.25, 24);
        const q = new T.Group(); q.position.set(tip[0], 0.3, tip[1]); q.rotation.y = ang; g.add(q);
        const ph = K.lathe(q, [[0, -2.2], [0.24, -2.2], [0.28, -1.0], [0.42, -0.95], [0.42, -0.85], [0.22, -0.8], [0.2, 0.2], [0.06, 0.25], [0, 0.25]], pm, 0, 0, 0, 32); ph.rotation.z = PI / 2;
        K.cylX(q, 0.04, 1.0, mat.chrome, -0.75, 0, 0, 12);
        const e = new T.Vector3(2.2, 0, 0).applyAxisAngle(new T.Vector3(0, 1, 0), ang).add(q.position);
        K.tube(g, [[jx0, 3.8, 5.25], [jx0 * 0.8, 4.2, 6.6], [(jx0 + e.x) / 2, 1.2, (5.25 + e.z) / 2 + 2.5], [e.x + 0.8 * Math.cos(ang), 0.3, e.z - 0.8 * Math.sin(ang)], [e.x, 0.3, e.z]], 0.07, wm, { raw: true });
      };
      if (!o.noProbes) { probe(-0.45, 'black', [-3.2, 9.6], 0.35); probe(1.45, 'red', [3.6, 9.8], -0.2 + PI); }
      let last = '';
      return {
        g,
        labels: [['จอแสดงค่า', [0, 3.3, -4.2]], ['สวิตช์เลือกย่านวัด', [0, 3.9, 1.65]], ['COM (สายดำ)', [-0.45, 3.4, 5.25]], ['VΩmA (สายแดง)', [1.45, 3.4, 5.25]], ['10A', [-2.35, 3.3, 5.25]]],
        api: {
          show(str, unit, on, tag = 'DC') {
            const key = 's' + str + unit + on + tag; if (key === last) return; last = key;
            lcd.userData.redraw((c, w, h) => paintMeter(c, w, h, str, unit, on, tag));
          },
          /* หมุนสวิตช์เลือกย่าน: 0 OFF, 1 V⎓, 3 Ω, 4 ต่อเนื่อง */
          mode(i) { knob.rotation.y = -i * PI * 0.2; },
          knob,
        },
        tick(t, dt, on) {
          const v = on ? (3.3 + Math.sin(t * 3.1) * 0.006 + (Math.floor(t * 3) % 3) * 0.003).toFixed(2) : '';
          if (v === last) return; last = v;
          lcd.userData.redraw((c, w, h) => paintMeter(c, w, h, v, 'V', on, 'DC'));
        },
      };
    },
  });

  def({
    id: 'phone', cat: 'tool', name: 'สมาร์ตโฟนสั่งงาน IoT', en: 'Smartphone with Wi-Fi control app',
    desc: 'ใช้ควบคุมและดูค่าจาก ESP32 ผ่าน Wi-Fi เช่น เปิดปั๊มน้ำ อ่านความชื้นในดิน หรือดูอุณหภูมิแบบเรียลไทม์',
    spec: ['เชื่อมต่อ Wi-Fi เครือข่ายเดียวกับ ESP32', 'เปิดหน้าเว็บที่ ESP32 สร้างขึ้น (WebServer) หรือใช้แอป IoT', 'ส่งคำสั่งเป็น HTTP หรือ MQTT'],
    esp: 'ESP32 สร้างหน้าเว็บด้วยไลบรารี WebServer แล้วโทรศัพท์เปิดผ่านเลข IP ของบอร์ด เช่น 192.168.1.50',
    warn: 'ESP32 รองรับแค่ Wi-Fi 2.4 GHz ถ้าเราเตอร์ตั้งเป็น 5 GHz อย่างเดียวจะเชื่อมต่อไม่ได้',
    build() {
      const g = new T.Group(), st = M('#2b2e33', 0.45, 0.2);
      K.rbox(g, 6.0, 0.35, 4.6, 0.15, st, 0, 0, 0);
      const back = K.rbox(g, 5.2, 0.3, 4.2, 0.12, st, 0, 0, 0); back.position.set(0, 1.9, -1.2); back.rotation.x = -1.15;
      K.rbox(g, 5.6, 0.55, 0.35, 0.1, st, 0, 0.3, 1.4);
      const ph = new T.Group(); ph.position.set(0, 0.42, 1.05); ph.rotation.x = -0.36; g.add(ph);
      K.rbox(ph, 7.1, 14.7, 0.8, 0.9, M('#5a5f66', 0.25, 0.9), 0, 0, -0.4, 5);
      K.rbox(ph, 6.95, 14.55, 0.2, 0.85, M('#0b0c0e', 0.08), 0, 0.075, 0.02, 5);
      const ui = K.draw(560, 1160, () => {});
      const um = M('#000000', 0.15, 0, { emissiveMap: ui, emissive: '#ffffff', emissiveIntensity: 1 });
      K.face(ph, 6.6, 14.1, um, 0, 7.35, 0.125);
      K.cylZ(ph, 0.14, 0.02, M('#050505', 0.2), 0, 14.1, 0.13, 24);
      let last = '';
      const draw = (on, t) => {
        const pump = Math.floor(t / 3) % 2 === 1, moist = Math.round(38 + 10 * Math.sin(t * 0.3)), key = on + '' + pump + moist; if (key === last) return; last = key;
        ui.userData.redraw((c, w, h) => {
          c.fillStyle = '#f4f6f9'; c.fillRect(0, 0, w, h); if (!on) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); return; }
          c.fillStyle = '#1b1f24'; c.font = K.font(26, 600); c.textAlign = 'left'; c.fillText('10:24', 36, 52); c.textAlign = 'right'; c.fillText('Wi-Fi  86%', w - 36, 52);
          c.fillStyle = '#1b5fd6'; c.fillRect(0, 80, w, 150); c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = K.font(48, 700); c.fillText('สวนอัจฉริยะ', 36, 160); c.font = K.font(24, 500); c.fillText('ESP32 · 192.168.1.50', 36, 205);
          c.fillStyle = '#27c46b'; c.beginPath(); c.arc(w - 60, 150, 12, 0, 7); c.fill();
          const card = (y, hh) => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect ? c.roundRect(28, y, w - 56, hh, 24) : c.rect(28, y, w - 56, hh); c.fill(); };
          card(260, 360); c.fillStyle = '#1b1f24'; c.textAlign = 'left'; c.font = K.font(30, 600); c.fillText('ความชื้นในดิน', 60, 315);
          c.lineWidth = 30; c.strokeStyle = '#e3e8ef'; c.beginPath(); c.arc(w / 2, 470, 110, 0.75 * PI, 2.25 * PI); c.stroke();
          c.strokeStyle = '#1b9bd6'; c.beginPath(); c.arc(w / 2, 470, 110, 0.75 * PI, 0.75 * PI + 1.5 * PI * moist / 100); c.stroke();
          c.fillStyle = '#1b1f24'; c.textAlign = 'center'; c.font = K.font(64, 700); c.fillText(moist + '%', w / 2, 490); c.font = K.font(24, 500); c.fillStyle = '#6b7480'; c.fillText(moist < 40 ? 'ดินเริ่มแห้ง' : 'ความชื้นพอดี', w / 2, 540);
          card(645, 150); card(645, 150);
          c.fillStyle = '#fff'; c.fillRect(28, 645, (w - 70) / 2, 150); c.fillRect(42 + (w - 70) / 2, 645, (w - 70) / 2, 150);
          c.fillStyle = '#6b7480'; c.textAlign = 'left'; c.font = K.font(24, 500); c.fillText('อุณหภูมิ', 56, 695); c.fillText('ความชื้นอากาศ', 70 + (w - 70) / 2, 695);
          c.fillStyle = '#1b1f24'; c.font = K.font(52, 700); c.fillText('28.5°', 56, 765); c.fillText('65%', 70 + (w - 70) / 2, 765);
          card(820, 130); c.fillStyle = '#1b1f24'; c.font = K.font(34, 600); c.fillText('ปั๊มน้ำ', 60, 895);
          c.fillStyle = pump ? '#27c46b' : '#c9d0d9'; c.beginPath(); c.arc(w - 150, 885, 34, PI / 2, PI * 1.5); c.arc(w - 90, 885, 34, -PI / 2, PI / 2); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(pump ? w - 90 : w - 150, 885, 28, 0, 7); c.fill();
          c.fillStyle = '#1b5fd6'; c.beginPath(); c.roundRect ? c.roundRect(28, 980, w - 56, 110, 55) : c.rect(28, 980, w - 56, 110); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = K.font(34, 700); c.fillText('รดน้ำ 10 วินาที', w / 2, 1048);
        });
      };
      draw(true, 0);
      return { g, labels: [['หน้าแอปควบคุมผ่าน Wi-Fi', [0, 9.0, 0.5]], ['สวิตช์สั่งปั๊มน้ำ', [1.8, 4.5, 2.0]]], tick(t, dt, on) { draw(on, t); } };
    },
  });
})();
