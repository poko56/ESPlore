/* models3.js : อุปกรณ์พื้นฐานเพิ่มเติม และเซนเซอร์ (หน่วย 1 = 1 ซม.) */
(function () {
  'use strict';
  const T = THREE, PI = Math.PI, { M, mat } = K;
  const L = window.MODELS;
  const def = (o) => L.push(o);

  /* ---------- ชิ้นส่วนย่อยที่ใช้ซ้ำ (ใช้ใน models4.js ด้วย) ---------- */
  /* ไอซีตัวถังขายาว DIP : y = ใต้ลำตัว ขาลงไปต่ำกว่า y เท่ากับ leg */
  K.dip = (p, n, x, y, z, o = {}) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; p.add(g);
    const half = n / 2, w = half * 0.254, d = o.d || 0.64, h = o.h || 0.33, leg = o.leg ?? 0.45;
    K.rbox(g, w, h, d, 0.03, o.mat || mat.chip, 0, 0.04, 0, 2);
    K.mesh(g, new T.CylinderGeometry(0.07, 0.07, 0.012, 20, 1, false, 0, PI), M('#060607', 0.7), -w / 2, 0.04 + h, 0);
    for (let i = 0; i < half; i++) {
      const lx = -w / 2 + 0.127 + i * 0.254;
      [-1, 1].forEach((s) => {
        K.box(g, 0.07, 0.03, 0.1, mat.tin, lx, 0.13, s * (d / 2 + 0.04));
        K.box(g, 0.045, 0.16 + leg, 0.025, mat.tin, lx, -leg, s * (d / 2 + 0.08));
      });
    }
    if (o.label) K.text(g, o.label, w * 0.86, d * 0.6, 0.04, 0.04 + h, 0, { col: o.col || '#b9b9be', k: 0.6, S: 700 });
    return g;
  };
  /* ทรานซิสเตอร์/ไอซีตัวถัง TO-220 : y = ใต้ลำตัว */
  K.to220 = (p, x, y, z, o = {}) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; p.add(g);
    K.box(g, 1.0, 0.92, 0.45, mat.chip, 0, 0, 0);
    K.box(g, 1.02, 0.78, 0.13, mat.tin, 0, 0.6, -0.16);
    K.cylZ(g, 0.18, 0.15, mat.hole, 0, 1.08, -0.16, 24);
    [-0.254, 0, 0.254].forEach((lx) => { K.box(g, 0.09, 0.22, 0.05, mat.tin, lx, -0.22, 0); K.box(g, 0.05, o.leg ?? 0.7, 0.04, mat.tin, lx, -0.22 - (o.leg ?? 0.7), 0); });
    if (o.label) K.text(g, o.label, 0.9, 0.55, 0, 0.42, 0.227, { vertical: true, col: '#cfcfd3', k: 0.62, S: 600 });
    return g;
  };
  /* ตัวถัง TO-92 (ครึ่งวงกลม หน้าเรียบหันไป +z) */
  K.to92 = (p, x, y, z, o = {}) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; p.add(g);
    K.mesh(g, new T.CylinderGeometry(0.24, 0.24, 0.5, 32, 1, false, -PI / 2, PI), mat.chip, 0, 0.25, 0).rotation.y = PI;
    K.box(g, 0.48, 0.5, 0.01, mat.chip, 0, 0, 0);
    if (o.label) K.text(g, o.label, 0.44, 0.3, 0, 0.28, 0.006, { vertical: true, col: '#c4c4c8', k: 0.6, S: 900 });
    [-0.127, 0, 0.127].forEach((lx) => K.lead(g, [[lx, 0.02, 0], [lx, -(o.leg ?? 0.6), 0]], 0.02));
    return g;
  };
  /* ทริมเมอร์หลายรอบ 3296W สีฟ้า สกรูทองเหลืองด้านบน */
  K.trim3296 = (p, x, y, z, s = 1, ry = 0) => {
    const q = new T.Group(); q.position.set(x, y, z); q.rotation.y = ry; q.scale.setScalar(s); p.add(q);
    K.rbox(q, 0.95, 0.98, 0.48, 0.03, M('#2f67d9', 0.42), 0, 0, 0);
    const scr = new T.Group(); scr.position.set(-0.31, 0.98, 0); q.add(scr);
    K.cyl(scr, 0.11, 0.11, 0.08, mat.brass, 0, 0, 0, 20); K.box(scr, 0.2, 0.03, 0.035, M('#3b2c12', 0.5), 0, 0.06, 0);
    K.text(q, '103', 0.5, 0.26, 0.1, 0.62, 0.242, { vertical: true, col: '#f1f4ff', k: 0.8, S: 500 });
    return { g: q, scr };
  };
  /* ทริมเมอร์สี่เหลี่ยมเล็ก (บนโมดูลเซนเซอร์) */
  K.trimSq = (p, x, y, z, s = 1) => {
    const q = new T.Group(); q.position.set(x, y, z); q.scale.setScalar(s); p.add(q);
    K.rbox(q, 0.95, 0.5, 0.95, 0.05, M('#2f67d9', 0.45), 0, 0, 0);
    K.cyl(q, 0.3, 0.3, 0.08, M('#f2f2ee', 0.5), 0, 0.5, 0, 28); K.box(q, 0.5, 0.05, 0.08, M('#2f67d9', 0.5), 0, 0.56, 0);
    return q;
  };
  K.lm393 = (p, x, y, z, ry = 0) => K.ic(p, 0.5, 0.4, 0.14, x, y, z, { legs: 4, label: 'LM393', ry });
  /* โมดูลบน PCB ที่มีขาก้างปลาตรงลง (ปักโฟมในคลัง / ปักเบรดบอร์ดในแซนด์บ็อกซ์)
     ขาเรียงตามแกน x ที่ z = hz · ใต้ขาอยู่ที่ y = fh − 0.25 (โหมด BARE คือ −0.25) */
  K.module = (g, w, d, o) => {
    const fh = K.foam(g, o.fw || w * 0.92, o.fd || d * 0.92), y0 = fh + 0.75;
    const n = o.pins.length, hx = o.hx || 0, Lp = (n - 1) * 0.254, hz = o.hz;
    const xs = o.pins.map((_, i) => hx - Lp / 2 + i * 0.254);
    const b = K.pcb(g, w, d, {
      y: y0, color: o.color || '#1d56b8', S: o.S || 180,
      draw(P) {
        o.pins.forEach((t, i) => { P.pad(xs[i], hz, 0.075, 0.035, !i); P.txt(t, xs[i], hz + (o.tz ?? -0.3), 0.075, { rot: -PI / 2 }); });
        (o.holes || []).forEach(([x, z]) => P.mhole(x, z, 0.1));
        if (o.draw) o.draw(P);
      },
    });
    K.header(g, n, { y: y0 - 0.25, x: hx, z: hz, sp: 0.25, up: 0.39, dn: y0 - fh });
    K.solder(g, xs.map((x) => [x, hz]), b.top, 0.08);
    return { b, top: b.top, y0, fh, xs, hz };
  };
  /* หลอด LED 5 มม. นอนชี้ทิศ +z (ใช้กับตัวส่ง/ตัวรับอินฟราเรด) */
  K.ledSide = (p, x, y, z, m) => {
    const q = new T.Group(); q.position.set(x, y, z); p.add(q);
    K.cylZ(q, 0.25, 0.5, m, 0, 0, 0, 32); K.cylZ(q, 0.29, 0.08, m, 0, 0, -0.27, 32);
    K.sph(q, 0.25, m, 0, 0, 0.25, { ws: 32, hs: 12, tl: PI / 2 }).rotation.x = PI / 2;
    return q;
  };

  /* =====================================================================
     อุปกรณ์พื้นฐานเพิ่มเติม
     ===================================================================== */
  def({
    id: 'switches', cat: 'basic', name: 'สวิตช์เลื่อนและสวิตช์โยก', en: 'SS12D00 slide switch · MTS-102 toggle switch (SPDT)',
    desc: 'สวิตช์ที่ค้างสถานะไว้ได้ ต่างจากปุ่มกดที่ปล่อยแล้วเด้งกลับ ทั้งสองแบบเป็น SPDT คือขากลางต่อได้ทีละข้าง',
    spec: ['3 ขา: ขากลาง (COM) ต่อกับขาซ้ายหรือขาขวา', 'สวิตช์เลื่อน SS12D00 รับกระแส 0.5 A ที่ 50 V DC', 'สวิตช์โยก MTS-102 รับ 6 A ที่ 125 V AC'],
    esp: 'ขากลางต่อ GPIO ที่ตั้ง INPUT_PULLUP ขาข้างหนึ่งต่อ GND แล้ว digitalRead() ได้ LOW หรือ HIGH ตามตำแหน่ง',
    warn: 'สวิตช์เลื่อนตัวเล็กใช้กับไฟแรงดันต่ำเท่านั้น ถ้าจะตัดไฟบ้านต้องใช้สวิตช์ที่มีพิกัดไฟบ้านและให้ครูตรวจ',
    build() {
      const g = new T.Group(), fh = K.foam(g, 4.4, 1.8);
      // สวิตช์เลื่อน
      const s = new T.Group(); s.position.set(-1.1, fh + 0.2, 0); g.add(s);
      K.box(s, 0.86, 0.38, 0.37, mat.brushed, 0, 0, 0);
      K.box(s, 0.86, 0.08, 0.37, mat.chip, 0, -0.08, 0);
      const knob = K.box(s, 0.16, 0.42, 0.17, mat.chip, -0.12, 0.38, 0);
      [-0.25, 0, 0.25].forEach((x) => K.box(s, 0.05, 0.5, 0.03, mat.tin, x, -0.55, 0));
      [-1, 1].forEach((k) => K.box(s, 0.06, 0.45, 0.03, mat.tin, k * 0.43, -0.45, 0));
      // สวิตช์โยก
      const t = new T.Group(); t.position.set(1.0, fh + 0.35, 0); g.add(t);
      K.rbox(t, 1.3, 0.95, 0.8, 0.03, M('#121214', 0.55), 0, 0, 0);
      K.box(t, 1.32, 0.12, 0.82, mat.brushed, 0, 0.95, 0);
      K.cyl(t, 0.3, 0.3, 0.9, mat.chrome, 0, 1.07, 0, 32);
      K.cyl(t, 0.47, 0.47, 0.14, mat.chrome, 0, 1.25, 0, 6);
      const lev = new T.Group(); lev.position.set(0, 1.95, 0); t.add(lev);
      K.cyl(lev, 0.09, 0.13, 1.2, mat.chrome, 0, 0, 0, 20); K.sph(lev, 0.12, mat.chrome, 0, 1.2, 0);
      lev.rotation.z = 0.32;
      [-0.4, 0, 0.4].forEach((x) => K.box(t, 0.15, 0.45, 0.04, mat.brass, x, -0.45, 0));
      return {
        g, labels: [['สวิตช์เลื่อน (ขากลาง = COM)', [-1.1, fh + 1.2, 0]], ['สวิตช์โยก', [1.0, fh + 3.3, 0]], ['ขาบัดกรี 3 ขา', [1.0, fh, 0.4]]],
        tick(tt, dt, on) { const k = on ? (Math.floor(tt / 1.2) % 2 ? 1 : -1) : -1; knob.position.x += (k * 0.12 - knob.position.x) * 0.25; lev.rotation.z += (-k * 0.32 - lev.rotation.z) * 0.25; },
      };
    },
  });

  def({
    id: 'ntc', cat: 'basic', name: 'เทอร์มิสเตอร์ NTC 10 kΩ', en: 'NTC thermistor 10 kΩ, B = 3950 (MF52)',
    desc: 'ตัวต้านทานที่ค่าเปลี่ยนตามอุณหภูมิ NTC แปลว่ายิ่งร้อนค่ายิ่งลด ใช้วัดอุณหภูมิแบบง่ายและราคาถูก',
    spec: ['10 kΩ ที่ 25 °C', 'ประมาณ 20 kΩ ที่ 10 °C และ 3.6 kΩ ที่ 50 °C', 'ค่า B = 3950 ใช้คำนวณอุณหภูมิจากความต้านทาน'],
    esp: 'ต่อเป็นวงจรแบ่งแรงดันกับตัวต้านทาน 10 kΩ ระหว่าง 3V3 กับ GND จุดกลางต่อ GPIO34 แล้วอ่านด้วย analogRead()',
    warn: 'ขาเป็นลวดเคลือบฉนวน ต้องขูดหรือบัดกรีด้วยความร้อนพอ ไม่อย่างนั้นวงจรจะไม่ต่อ',
    build() {
      const g = new T.Group(), fh = K.foam(g, 2.2, 1.4), y0 = fh + 1.0;
      const enam = M('#b4562e', 0.3, 0.8);
      K.sph(g, 0.17, M('#121213', 0.25), 0, y0 + 0.05, 0, { ws: 28, hs: 18 }).scale.set(1, 1.3, 0.75);
      [-1, 1].forEach((sx) => K.tube(g, [[sx * 0.06, y0, 0], [sx * 0.13, y0 - 0.35, 0], [sx * 0.13, fh - 0.25, 0]], 0.018, enam, { bend: 0.1 }));
      K.text(g, ['10K 3950'], 1.2, 0.3, 0, fh, 0.55, { col: '#7a6a5c', k: 0.75, S: 300 });
      return { g, labels: [['หัววัดเคลือบอีพ็อกซี', [0, y0 + 0.3, 0]], ['ขาลวดเคลือบ', [0.13, fh + 0.4, 0]]] };
    },
  });

  def({
    id: 'regulator', cat: 'basic', name: 'ไอซีควบคุมแรงดัน 7805 และ AMS1117', en: 'L7805 linear regulator (TO-220) · AMS1117-3.3 (SOT-223)',
    desc: 'รับไฟที่สูงกว่าแล้วปล่อยแรงดันคงที่ออกมา 7805 ให้ 5 V ส่วน AMS1117-3.3 ให้ 3.3 V แบบเดียวกับที่อยู่บนบอร์ด ESP32',
    spec: ['7805: ไฟเข้า 7–35 V ออก 5 V สูงสุดราว 1.5 A ขาเรียง IN GND OUT', 'AMS1117-3.3: ไฟเข้าไม่เกิน 15 V ออก 3.3 V สูงสุด 1 A', 'แรงดันส่วนเกินกลายเป็นความร้อน จึงต้องมีแผ่นระบายความร้อน'],
    esp: 'บอร์ด ESP32 มี AMS1117 อยู่แล้ว ถ้าจะใช้แบต 9V ให้ผ่าน 7805 ก่อนแล้วเข้าขา 5V ของบอร์ด',
    warn: 'ใส่ตัวเก็บประจุ 0.33 µF ขาเข้าและ 0.1 µF ขาออกให้ใกล้ตัวไอซีที่สุด ไม่อย่างนั้นแรงดันอาจแกว่ง',
    build() {
      const g = new T.Group(), fh = K.foam(g, 2.4, 1.7);
      const r = K.to220(g, -0.2, fh + 0.5, 0.1, { label: ['L7805CV', '5V'] });
      const al = M('#c9ccd0', 0.45, 0.9);
      K.box(g, 1.5, 1.9, 0.1, al, -0.2, fh + 0.5, -0.33);
      for (let k = 0; k < 6; k++) K.box(g, 0.06, 1.9, 0.75, al, -0.9 + k * 0.28, fh + 0.5, -0.75);
      // AMS1117 บนบอร์ดเล็ก
      const b = K.pcb(g, 1.5, 1.1, { x: 2.3, y: 0, color: '#1d56b8', S: 220, draw(P) { ['VIN', 'GND', 'VOUT'].forEach((t2, i) => { P.pad(-0.254 + i * 0.254, 0.38, 0.07, 0.035, !i); P.txt(t2, -0.254 + i * 0.254, 0.18, 0.06, { rot: -PI / 2 }); }); } });
      K.ic(g, 0.65, 0.35, 0.16, 2.3, b.top, -0.2, { label: 'AMS1117', dot: false });
      K.box(g, 0.3, 0.02, 0.14, mat.tin, 2.3, b.top, -0.45);
      [-0.22, 0, 0.22].forEach((x) => K.box(g, 0.07, 0.02, 0.12, mat.tin, 2.3 + x, b.top, 0.03));
      return { g, labels: [['IN · GND · OUT', [-0.2, fh + 0.2, 0.4]], ['แผ่นระบายความร้อน', [-0.2, fh + 2.5, -0.75]], ['AMS1117-3.3', [2.3, b.top + 0.4, -0.2]]] };
    },
  });

  def({
    id: 'ic555', cat: 'basic', name: 'ไอซีตั้งเวลา 555 และซ็อกเก็ต', en: 'NE555 timer, DIP-8 · 8-pin IC socket',
    desc: 'ไอซียอดนิยมสำหรับสร้างสัญญาณกะพริบและหน่วงเวลาโดยไม่ต้องเขียนโปรแกรม ใช้ตัวต้านทานกับตัวเก็บประจุกำหนดความถี่',
    spec: ['ไฟเลี้ยง 4.5–16 V ขาออกจ่ายได้ราว 200 mA', 'ขา 1 GND · 2 TRIG · 3 OUT · 4 RESET · 5 CTRL · 6 THR · 7 DIS · 8 VCC', 'นับขาจากรอยบากทวนเข็มนาฬิกาเมื่อมองจากด้านบน'],
    esp: 'ไม่ต้องใช้ ESP32 ก็ทำไฟกะพริบได้ ถ้าจะให้ ESP32 อ่านจังหวะ ต่อขา 3 ผ่านตัวแบ่งแรงดันให้เหลือไม่เกิน 3.3 V',
    warn: 'ใช้ซ็อกเก็ตแทนการบัดกรีไอซีลงบอร์ดตรง ๆ จะเปลี่ยนไอซีได้ง่ายและไม่ร้อนเกินตอนบัดกรี',
    build() {
      const g = new T.Group(), fh = K.foam(g, 3.4, 1.7);
      K.dip(g, 8, -0.8, fh + 0.05, 0, { label: ['NE555P', 'TIMER'] });
      const s = new T.Group(); s.position.set(0.9, fh + 0.05, 0); g.add(s);
      K.rbox(s, 1.08, 0.3, 0.98, 0.03, mat.blkG, 0, 0, 0);
      K.box(s, 0.6, 0.31, 0.38, M('#0b0b0c', 0.8), 0, 0, 0);
      for (let i = 0; i < 4; i++) [-1, 1].forEach((k) => { const x = -0.381 + i * 0.254; K.box(s, 0.12, 0.012, 0.12, mat.hole, x, 0.3, k * 0.381); K.box(s, 0.045, 0.45, 0.025, mat.tin, x, -0.45, k * 0.381); });
      return { g, labels: [['รอยบาก = ด้านขา 1', [-1.3, fh + 0.6, 0]], ['ซ็อกเก็ต 8 ขา', [0.9, fh + 0.6, 0]]] };
    },
  });

  def({
    id: 'opto', cat: 'basic', name: 'ออปโตคัปเปลอร์ PC817', en: 'PC817 optocoupler, DIP-4',
    desc: 'ข้างในมี LED อินฟราเรดส่องไปที่โฟโตทรานซิสเตอร์ ส่งสัญญาณข้ามสองวงจรด้วยแสง ไฟสองฝั่งจึงไม่ต่อถึงกัน',
    spec: ['ขา 1 แอโนด · 2 แคโทด (ฝั่ง LED)', 'ขา 3 อิมิตเตอร์ · 4 คอลเลกเตอร์ (ฝั่งทรานซิสเตอร์)', 'ทนแรงดันระหว่างสองฝั่ง 5,000 Vrms'],
    esp: 'GPIO ต่อผ่าน R 330 Ω เข้าขา 1 ขา 2 ต่อ GND ฝั่งขา 3–4 ใช้เป็นสวิตช์ของอีกวงจรหนึ่ง',
    warn: 'ใช้แยกไฟสูงกับไฟต่ำได้ แต่ตัวบอร์ดต้องเว้นระยะห่างของลายทองแดงสองฝั่งด้วย',
    build() {
      const g = new T.Group(), fh = K.foam(g, 2.0, 1.5);
      K.dip(g, 4, 0, fh + 0.05, 0, { mat: M('#ecebe5', 0.55), col: '#2a2a2e', label: ['PC817'] });
      const io = new T.Group(); io.position.set(0, fh + 1.3, 0); g.add(io);
      const led = K.sph(io, 0.07, M('#ff4a3a', 0.3, 0, { emissive: '#ff2a1a', emissiveIntensity: 0 }), -0.25, 0, 0);
      const beam = K.box(io, 0.4, 0.03, 0.03, M('#ff6a5a', 0.4, 0, { emissive: '#ff3a2a', emissiveIntensity: 0, transparent: true, opacity: 0.6 }), 0, -0.015, 0);
      K.box(io, 0.1, 0.2, 0.1, M('#222', 0.4), 0.27, -0.1, 0);
      return { g, labels: [['ภายใน: LED → แสง → ทรานซิสเตอร์', [0, fh + 1.6, 0]], ['ขา 1 (จุดวงกลม)', [-0.35, fh + 0.2, -0.45]]], tick(t, dt, on) { const k = on && Math.sin(t * 6) > 0 ? 2 : 0; led.material.emissiveIntensity = k; beam.material.emissiveIntensity = k; beam.visible = k > 0; } };
    },
  });

  def({
    id: 'crystal', cat: 'basic', name: 'คริสตัล 16 MHz', en: 'HC-49S quartz crystal 16 MHz + 22 pF load capacitors',
    desc: 'ผลึกควอตซ์ที่สั่นด้วยความถี่คงที่มาก ใช้เป็นนาฬิกาจับจังหวะให้ไมโครคอนโทรลเลอร์ทำงานตรงเวลา',
    spec: ['ความถี่ 16.000 MHz ความคลาดเคลื่อนราว ±20 ppm', 'ต่อคู่กับตัวเก็บประจุ 22 pF ลง GND ข้างละตัว', 'ESP32 ใช้คริสตัล 40 MHz ซ่อนอยู่ใต้ฝาโลหะของโมดูล'],
    esp: 'ไม่ต้องต่อเพิ่ม บอร์ด ESP32 มีคริสตัลในโมดูลอยู่แล้ว ชิ้นนี้ใช้กับวงจรไมโครคอนโทรลเลอร์ที่ประกอบเอง',
    warn: 'ทำตกพื้นแรง ๆ ผลึกข้างในอาจร้าว วงจรจะไม่ทำงานทั้งที่ภายนอกดูปกติ',
    build() {
      const g = new T.Group(), fh = K.foam(g, 2.8, 1.5), y0 = fh + 0.25;
      const can = K.extrude(g, K.rrShape(1.1, 0.46, 0.2), 0.35, mat.chrome); can.position.y = y0;
      K.extrude(g, K.rrShape(1.2, 0.56, 0.24), 0.04, mat.chrome).position.y = y0 - 0.04;
      K.text(g, ['16.000', 'MHz'], 0.9, 0.36, 0, y0 + 0.35, 0, { col: '#5d6168', k: 0.62, S: 900 });
      [-0.244, 0.244].forEach((x) => K.lead(g, [[x, y0 - 0.04, 0], [x, fh - 0.25, 0]], 0.022));
      const cer = M('#e68a2a', 0.45);
      [-1.0, 1.0].forEach((x) => { K.cylZ(g, 0.22, 0.12, cer, x, fh + 0.55, 0, 28); [-0.1, 0.1].forEach((dx) => K.lead(g, [[x + dx, fh + 0.4, 0], [x + dx, fh - 0.25, 0]], 0.018)); K.text(g, '22', 0.25, 0.15, x, fh + 0.58, 0.062, { vertical: true, col: '#5a3108', k: 0.9, S: 900 }); });
      return { g, labels: [['คริสตัล HC-49S', [0, y0 + 0.7, 0]], ['C 22 pF', [-1.0, fh + 0.9, 0]]] };
    },
  });

  def({
    id: 'inductor', cat: 'basic', name: 'ตัวเหนี่ยวนำ (ขดลวด)', en: 'Toroidal inductor · colour-coded axial inductor',
    desc: 'ขดลวดเก็บพลังงานในรูปสนามแม่เหล็ก ต้านการเปลี่ยนแปลงของกระแส พบในวงจรแปลงไฟแบบสวิตชิ่งและวงจรกรองสัญญาณ',
    spec: ['หน่วยเป็นเฮนรี (H) ที่ใช้บ่อยคือ µH', 'แบบมีแถบสีอ่านค่าเหมือนตัวต้านทาน หน่วย µH: น้ำตาล ดำ น้ำตาล = 100 µH', 'แบบทอรอยด์พันลวดรอบแกนเฟอร์ไรต์รูปโดนัท'],
    esp: 'ไม่ได้ต่อกับ ESP32 ตรง ๆ แต่อยู่ในโมดูลแปลงไฟ เช่น LM2596 ที่ใช้จ่ายไฟให้บอร์ด',
    warn: 'ตัวเหนี่ยวนำที่มีกระแสไหลอยู่จะเกิดแรงดันสูงชั่วขณะเมื่อตัดวงจร ต้องมีไดโอดกันกลับเหมือนขดลวดรีเลย์',
    build() {
      const g = new T.Group(), fh = K.foam(g, 3.8, 1.8);
      /* ทอรอยด์ยืน แกนวงแหวนชี้ไปทาง z : ขดลวดพันรอบเนื้อวงแหวน */
      const tor = new T.Group(); tor.position.set(-0.9, fh + 0.85, 0); g.add(tor);
      K.mesh(tor, new T.TorusGeometry(0.55, 0.22, 16, 48), M('#3b3c40', 0.6));
      const pts = [];
      for (let i = 0; i <= 420; i++) { const a = -PI / 2 + 0.35 + (i / 420) * (PI * 2 - 0.7), b = i * 0.9, R = 0.55 + 0.245 * Math.cos(b); pts.push([R * Math.cos(a), R * Math.sin(a), 0.245 * Math.sin(b)]); }
      K.tube(tor, pts, 0.028, mat.copper, { raw: true, seg: 2400, rs: 6 });
      [-1, 1].forEach((s) => K.tube(g, [[-0.9 + s * 0.27, fh + 0.2, 0], [-0.9 + s * 0.27, fh - 0.25, 0]], 0.028, mat.copper));
      K.resistor(g, [K.RC[1], K.RC[0], K.RC[1], '#b9bcc2'], 1.2, fh + 0.5, 0, { body: '#3f8f5a', yb: -0.75 });
      return { g, labels: [['ทอรอยด์ (แกนเฟอร์ไรต์)', [-0.9, fh + 1.9, 0]], ['แถบสี 100 µH', [1.2, fh + 0.9, 0]]] };
    },
  });

  def({
    id: 'fuse', cat: 'basic', name: 'ฟิวส์หลอดแก้วและกระบอกฟิวส์', en: '5 × 20 mm glass fuse with PCB holder',
    desc: 'เส้นลวดเล็ก ๆ ที่จะหลอมขาดเมื่อกระแสเกินพิกัด ตัดวงจรก่อนสายไฟหรืออุปกรณ์จะร้อนจนเสียหายหรือไฟไหม้',
    spec: ['ขนาด 5 × 20 มม. พิมพ์พิกัดไว้ที่ฝาโลหะ เช่น F1A 250V', 'F = ขาดเร็ว (fast) · T = ขาดช้า (time-lag) ทนกระแสกระชากตอนเปิดเครื่อง', 'ฟิวส์ขาดจะเห็นลวดข้างในขาดหรือแก้วดำ'],
    esp: 'ใส่ฟิวส์ไว้ที่ขั้วบวกของแหล่งจ่ายก่อนเข้าวงจรมอเตอร์หรือปั๊ม ถ้ามีลัดวงจรฟิวส์จะขาดแทนบอร์ด',
    warn: 'เปลี่ยนฟิวส์ด้วยพิกัดเท่าเดิมเสมอ ห้ามใช้ลวดหรือฟิวส์ค่าสูงกว่าแทน เพราะจะไม่มีอะไรป้องกันไฟไหม้',
    build() {
      const g = new T.Group();
      const glass = K.PH({ color: '#e9f3ff', transparent: true, opacity: 0.32, roughness: 0.04, clearcoat: 1, transmission: 0.2 });
      const fuse = (x, z, blown) => {
        const q = new T.Group(); q.position.set(x, 0.32, z); g.add(q);
        K.cylX(q, 0.25, 1.5, blown ? K.PH({ color: '#5c5248', transparent: true, opacity: 0.75, roughness: 0.2 }) : glass, 0, 0, 0, 32);
        [-1, 1].forEach((s) => { K.cylX(q, 0.265, 0.27, mat.chrome, s * 0.86, 0, 0, 32); });
        if (blown) { K.cylX(q, 0.01, 0.5, mat.tin, -0.45, 0, 0, 6); K.cylX(q, 0.01, 0.45, mat.tin, 0.48, 0, 0, 6); }
        else K.cylX(q, 0.012, 1.5, mat.tin, 0, 0, 0, 6);
        K.text(q, 'F1A 250V', 0.24, 0.12, -0.86, 0.268, 0, { col: '#55595f', k: 0.7, S: 1400, rot: PI / 2 });
        return q;
      };
      const base = K.pcb(g, 2.9, 1.2, { color: '#e7d8a8', S: 120, draw(P) { P.txt('F1', -1.2, -0.42, 0.14, { col: '#3a3a3a' }); } });
      [-0.86, 0.86].forEach((x) => { K.box(g, 0.28, 0.08, 0.5, mat.tin, x, base.top, 0); [-1, 1].forEach((s) => K.box(g, 0.28, 0.42, 0.04, mat.tin, x, base.top, s * 0.24)); });
      fuse(0, 0, false).position.y = base.top + 0.27;
      fuse(0, 1.3, true);
      return { g, labels: [['ฟิวส์ดี: เห็นลวดต่อกันตลอด', [0, base.top + 0.9, 0]], ['ฟิวส์ขาด: ลวดขาด แก้วดำ', [0, 0.9, 1.3]]] };
    },
  });

  def({
    id: 'trimpot', cat: 'basic', name: 'ตัวต้านทานปรับค่าแบบทริมเมอร์', en: '3296W multi-turn trimmer · single-turn trimmer 10 kΩ',
    desc: 'ตัวต้านทานปรับค่าตัวเล็กที่ตั้งครั้งเดียวแล้วทิ้งไว้ ใช้ไขควงหมุนปรับ เช่น ปรับความไวเซนเซอร์หรือแรงดันขาออกของโมดูลแปลงไฟ',
    spec: ['3296W หมุนได้ 25 รอบ ปรับได้ละเอียดมาก', 'รหัส 103 = 10 × 10³ = 10 kΩ', 'มี 3 ขาเหมือนโพเทนชิโอมิเตอร์ ขากลางคือตัวกวาด'],
    esp: 'ต่อเหมือนโพเทนชิโอมิเตอร์ ขาข้างต่อ 3V3 กับ GND ขากลางต่อ GPIO34 แล้วอ่าน analogRead()',
    warn: 'ใช้ไขควงขนาดพอดีร่อง หมุนแรงจนสุดทางบ่อย ๆ จะทำให้กลไกข้างในหลวม',
    build() {
      const g = new T.Group(), fh = K.foam(g, 3.0, 1.6);
      const a = K.trim3296(g, -0.7, fh + 0.05, 0);
      [-0.254, 0, 0.254].forEach((x) => K.box(g, 0.045, 0.3, 0.025, mat.tin, -0.7 + x, fh - 0.25, 0));
      const r = new T.Group(); r.position.set(0.9, fh + 0.3, 0); g.add(r);
      K.cyl(r, 0.45, 0.45, 0.22, M('#2f67d9', 0.45), 0, 0, 0, 36);
      const rot = new T.Group(); rot.position.y = 0.22; r.add(rot);
      K.cyl(rot, 0.3, 0.3, 0.12, M('#f2f2ee', 0.5), 0, 0, 0, 28); K.box(rot, 0.06, 0.05, 0.5, M('#2f67d9', 0.5), 0, 0.1, 0);
      [-0.254, 0, 0.254].forEach((x, i) => K.box(r, 0.05, 0.55, 0.03, mat.tin, x, -0.55, i === 1 ? 0.3 : -0.2));
      return { g, labels: [['สกรูปรับหลายรอบ', [-1.0, fh + 1.3, 0]], ['แบบรอบเดียว', [0.9, fh + 0.8, 0]]], tick(t, dt, on) { if (on) { a.scr.rotation.y += dt * 3; rot.rotation.y = Math.sin(t) * 2; } } };
    },
  });

  /* =====================================================================
     เซนเซอร์เพิ่มเติม
     ===================================================================== */
  def({
    id: 'irobs', cat: 'sensor', name: 'เซนเซอร์อินฟราเรดหลบสิ่งกีดขวาง', en: 'FC-51 IR obstacle avoidance module',
    desc: 'ยิงแสงอินฟราเรดออกไปแล้วดูว่ามีแสงสะท้อนกลับหรือไม่ ถ้ามีวัตถุอยู่ใกล้ขา OUT จะเป็น LOW ใช้ในหุ่นยนต์หลบสิ่งกีดขวางและนับชิ้นงาน',
    spec: ['ไฟเลี้ยง 3.3–5 V', 'ระยะตรวจจับประมาณ 2–30 ซม. ปรับด้วยทริมเมอร์', 'ขา OUT เป็น LOW เมื่อเจอวัตถุ ไฟเขียวบนบอร์ดติด'],
    esp: 'VCC ต่อ 3V3, GND ต่อ GND, OUT ต่อ GPIO27 แล้วเช็ก if (digitalRead(27) == LOW)',
    warn: 'แดดจัดและพื้นผิวสีดำมันวาวทำให้ตรวจจับพลาด ควรทดสอบในสถานที่ใช้งานจริง',
    build() {
      const g = new T.Group();
      const m = K.module(g, 1.45, 3.1, {
        pins: ['VCC', 'GND', 'OUT'], hz: -1.3, tz: 0.32, color: '#1d56b8', fd: 2.4,
        draw(P) { P.txt('FC-51', 0, 0.25, 0.14, { w: 700 }); P.txt('PWR', -0.42, -0.45, 0.07); P.txt('OBS', 0.42, -0.45, 0.07); },
      });
      const top = m.top;
      K.trimSq(g, 0, top, -0.25, 0.55);
      K.lm393(g, 0, top, 0.55);
      const lp = K.smdLed(g, -0.42, top, -0.65, '#ff2a1a'), lo = K.smdLed(g, 0.42, top, -0.65, '#22e05a');
      [[-0.4, 0.9], [0.4, 0.9], [-0.45, 0.2], [0.45, 0.2]].forEach(([x, z]) => K.smd(g, x, top, z, 'r', PI / 2));
      const clear = K.PH({ color: '#cfe0ff', transparent: true, opacity: 0.55, roughness: 0.05, clearcoat: 1 });
      K.ledSide(g, -0.33, top + 0.3, 1.45, clear);
      K.ledSide(g, 0.33, top + 0.3, 1.45, M('#0d0d0f', 0.18));
      [-0.33, 0.33].forEach((x) => [-0.1, 0.1].forEach((dx) => K.lead(g, [[x + dx, top + 0.3, 1.2], [x + dx, top + 0.3, 1.05], [x + dx, top, 1.05]], 0.02)));
      const rip = K.ripples(g, { x: -0.33, y: top + 0.3, z: 1.75, color: '#ff5a5a', n: 3, min: 0.1, max: 0.45, move: [0, 0, 2.2], alpha: 0.35, speed: 0.9 });
      return {
        g,
        labels: [['ตัวส่ง IR (ใส)', [-0.33, top + 0.7, 1.45]], ['ตัวรับ IR (ดำ)', [0.33, top + 0.7, 1.45]], ['ปรับระยะ', [0, top + 0.6, -0.25]], ['VCC · GND · OUT', [0, m.fh, m.hz - 0.3]]],
        tick(t, dt, on) { rip.tick(t, on); lp.set(on ? 1 : 0); lo.set(on && Math.sin(t * 1.3) > 0 ? 1 : 0); },
        api: { set(pwr, det) { lp.set(pwr ? 1 : 0); lo.set(pwr && det ? 1 : 0); } },
      };
    },
  });

  def({
    id: 'ds18b20', cat: 'sensor', name: 'เซนเซอร์อุณหภูมิ DS18B20 แบบกันน้ำ', en: 'DS18B20 1-Wire temperature sensor (TO-92 and waterproof probe)',
    desc: 'วัดอุณหภูมิแบบดิจิทัล ส่งค่าทางสายข้อมูลเส้นเดียว (1-Wire) แบบหัวสแตนเลสจุ่มน้ำหรือฝังดินได้',
    spec: ['วัดได้ −55 ถึง 125 °C แม่นยำ ±0.5 °C ในช่วง −10 ถึง 85 °C', 'ไฟเลี้ยง 3.0–5.5 V', 'สายแดง VDD · ดำ GND · เหลือง DATA'],
    esp: 'DATA ต่อ GPIO4 และต่อตัวต้านทาน 4.7 kΩ ระหว่าง DATA กับ 3V3 ใช้ไลบรารี OneWire และ DallasTemperature',
    warn: 'ลืมตัวต้านทาน 4.7 kΩ จะอ่านได้ −127 °C ซึ่งหมายถึงอ่านเซนเซอร์ไม่เจอ',
    build() {
      const g = new T.Group(), fh = K.foam(g, 1.3, 1.2, 0.45, -2.6, 0);
      K.to92(g, -2.6, fh + 0.45, 0, { label: ['DALLAS', '18B20'], leg: 0.7 });
      const ss = M('#c9cdd2', 0.25, 1);
      K.cylX(g, 0.3, 2.6, ss, -0.3, 0.3, 0, 40); K.sph(g, 0.3, ss, -1.6, 0.3, 0, { ws: 32, hs: 16 }).scale.set(0.5, 1, 1);
      K.cylX(g, 0.24, 0.6, M('#151517', 0.6), 1.2, 0.3, 0, 28);
      K.tube(g, [[1.4, 0.22, 0], [2.4, 0.22, 0.1], [3.2, 0.22, 0.9], [3.6, 0.22, 1.9]], 0.2, M('#18181a', 0.55), { bend: 0.6 });
      [['#d22b22', -0.12], ['#1e1f22', 0], ['#f2c418', 0.12]].forEach(([c, dx], i) => { K.tube(g, [[3.6 + dx, 0.12, 1.9], [3.62 + dx * 2.5, 0.12, 2.5 + i * 0.05], [3.62 + dx * 2.5, 0.12, 2.9]], 0.06, M(c, 0.45)); K.cylZ(g, 0.035, 0.35, mat.tin, 3.62 + dx * 2.5, 0.12, 3.05, 10); });
      return { g, labels: [['หัววัดสแตนเลส', [-0.6, 0.8, 0]], ['แดง VDD · ดำ GND · เหลือง DATA', [3.6, 0.5, 2.7]], ['แบบตัวถัง TO-92', [-2.6, fh + 1.2, 0]]] };
    },
  });

  def({
    id: 'sound', cat: 'sensor', name: 'เซนเซอร์เสียง (ไมโครโฟน)', en: 'KY-038 sound sensor module (electret mic + LM393)',
    desc: 'ไมโครโฟนรับเสียงแล้วแปลงเป็นแรงดัน ขา AO ให้ค่าแรงดันตามเสียง ขา DO เป็น HIGH เมื่อเสียงดังกว่าระดับที่ตั้งไว้',
    spec: ['ไฟเลี้ยง 3.3–5 V', 'AO: ค่าแอนะล็อก · DO: ดิจิทัลตามระดับที่ตั้งด้วยทริมเมอร์', 'เหมาะกับจับเสียงดังสั้น ๆ เช่น ตบมือ มากกว่าวัดความดังละเอียด'],
    esp: 'DO ต่อ GPIO27 ใช้ digitalRead() ตรวจเสียงตบมือ หรือ AO ต่อ GPIO34 ใช้ analogRead()',
    warn: 'หมุนทริมเมอร์ทีละน้อยจนไฟ DO ดับตอนเงียบ แล้วติดตอนตบมือ ถ้าตั้งไวเกินไฟจะติดค้างตลอด',
    build() {
      const g = new T.Group();
      const m = K.module(g, 1.55, 3.4, { pins: ['AO', 'G', '+', 'DO'], hz: -1.5, tz: 0.32, color: '#1b1b1d', draw(P) { P.txt('SOUND', 0, 0.35, 0.12, { w: 700 }); } });
      const top = m.top;
      const mic = new T.Group(); mic.position.set(0, top + 0.15, 1.2); g.add(mic);
      K.cyl(mic, 0.48, 0.48, 0.55, M('#1a1a1c', 0.4, 0.3), 0, 0, 0, 40);
      const mesh = K.draw(128, 128, (c) => { c.fillStyle = '#2b2b2e'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#0c0c0d'; for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) c.fillRect(i * 7 + 2, j * 7 + 2, 4, 4); });
      K.cyl(mic, 0.42, 0.42, 0.01, M('#ffffff', 0.7, 0, { map: mesh }), 0, 0.55, 0, 40);
      [-0.12, 0.12].forEach((x) => K.lead(g, [[x, top + 0.15, 1.2], [x, top - 0.05, 1.2]], 0.02));
      const tr = K.trim3296(g, 0, top, 0.25, 0.7, PI / 2);
      K.lm393(g, 0, top, -0.55);
      const lp = K.smdLed(g, -0.45, top, -0.95, '#ff2a1a'), ld = K.smdLed(g, 0.45, top, -0.95, '#22e05a');
      const rip = K.ripples(g, { x: 0, y: top + 2.2, z: 1.2, axis: 'y', color: '#ffd166', n: 3, min: 1.6, max: -1.3, alpha: 0.4, speed: 0.8 });
      return {
        g, labels: [['ไมโครโฟนคอนเดนเซอร์', [0, top + 1.0, 1.2]], ['ปรับระดับเสียง', [0, top + 1.0, 0.25]], ['AO · G · + · DO', [0, m.fh, m.hz - 0.3]]],
        tick(t, dt, on) { rip.tick(t, on); lp.set(on ? 1 : 0); ld.set(on && (t * 0.8) % 1 > 0.7 ? 1 : 0); tr.scr.rotation.y = on ? t : 0; },
      };
    },
  });

  def({
    id: 'joystick', cat: 'sensor', name: 'จอยสติกสองแกน', en: 'KY-023 dual-axis joystick module',
    desc: 'คันโยกที่ข้างในเป็นโพเทนชิโอมิเตอร์สองตัว แกน X และแกน Y และกดลงเป็นปุ่มได้ ใช้บังคับหุ่นยนต์หรือเกม',
    spec: ['ขา GND · +5V · VRx · VRy · SW', 'ปล่อยมือคันโยกจะเด้งกลับตรงกลาง', 'SW เป็นปุ่มกดลง GND ต้องใช้ตัวต้านทานพูลอัป'],
    esp: '+5V ต่อ 3V3 (ให้ค่าไม่เกินช่วง ADC), VRx ต่อ GPIO34, VRy ต่อ GPIO35, SW ต่อ GPIO27 ตั้ง INPUT_PULLUP ตรงกลางอ่านได้ประมาณ 1,800–2,000',
    warn: 'ถ้าจ่าย 5V ที่ขา +5V แรงดัน VRx VRy จะเกิน 3.3 V ซึ่งเกินที่ขา ESP32 รับได้',
    build() {
      const g = new T.Group();
      const b = K.pcb(g, 3.4, 2.6, { color: '#1b1b1d', S: 170, draw(P) { [[-1.45, -1.05], [1.45, -1.05], [-1.45, 1.05], [1.45, 1.05]].forEach(([x, z]) => P.mhole(x, z, 0.12)); ['GND', '+5V', 'VRx', 'VRy', 'SW'].forEach((t2, i) => P.txt(t2, 1.3, -0.5 + i * 0.254, 0.08, { align: 'right' })); } });
      const top = b.top;
      K.headerRA(g, 5, { y: top, x: 1.5, z: 0, tail: 0.05 });
      K.rbox(g, 1.6, 0.85, 1.6, 0.06, M('#2a2a2d', 0.5), -0.35, top, 0);
      [-1, 1].forEach((s) => { K.rbox(g, 0.5, 0.5, 0.5, 0.03, M('#202022', 0.5), -0.35 + s * 1.05, top, 0); K.rbox(g, 0.5, 0.5, 0.5, 0.03, M('#202022', 0.5), -0.35, top, s * 1.05); });
      K.sph(g, 0.6, M('#5d5f63', 0.35, 0.4), -0.35, top + 0.85, 0, { tl: PI / 2 });
      const st = new T.Group(); st.position.set(-0.35, top + 1.1, 0); g.add(st);
      K.cyl(st, 0.12, 0.12, 0.7, M('#6d7075', 0.3, 0.6), 0, 0, 0, 20);
      K.lathe(st, [[0, 0], [0.55, 0], [0.62, 0.12], [0.6, 0.35], [0.45, 0.48], [0, 0.5]], M('#18181a', 0.45), 0, 0.65, 0, 40);
      return { g, labels: [['คันโยก (กดลง = SW)', [-0.35, top + 2.5, 0]], ['GND +5V VRx VRy SW', [2.3, top + 0.3, 0]]], tick(t, dt, on) { st.rotation.x = on ? Math.sin(t * 1.6) * 0.35 : 0; st.rotation.z = on ? Math.cos(t * 1.6) * 0.35 : 0; } };
    },
  });

  def({
    id: 'rain', cat: 'sensor', name: 'เซนเซอร์ตรวจน้ำฝน', en: 'Raindrop sensor plate + LM393 module (YL-83)',
    desc: 'แผ่นที่มีลายทองแดงสองชุดสลับกัน เมื่อหยดน้ำเกาะ น้ำจะต่อลายสองชุดเข้าหากัน ค่าความต้านทานจึงลดลง',
    spec: ['ไฟเลี้ยง 3.3–5 V', 'แห้ง: AO สูง · เปียก: AO ต่ำ', 'DO เป็น LOW เมื่อเปียกเกินระดับที่ตั้งไว้'],
    esp: 'AO ต่อ GPIO34 อ่าน analogRead() หรือ DO ต่อ GPIO27 ใช้แจ้งเตือนฝนตกให้เก็บผ้า',
    warn: 'จ่ายไฟค้างไว้ตลอดลายทองแดงจะกัดกร่อนเร็ว ควรจ่ายไฟเฉพาะตอนอ่านค่าผ่านขา GPIO',
    build() {
      const g = new T.Group();
      const pl = K.pcb(g, 5.4, 4.0, {
        x: -1.6, color: '#1d56b8', S: 120, pad: '#c9ccd0',
        draw(P) { const cu = '#cfd3d8'; P.line([[-2.4, -1.7], [-2.4, 1.6]], 0.12, cu); P.line([[2.4, -1.7], [2.4, 1.6]], 0.12, cu); for (let i = 0; i < 9; i++) { const z = -1.5 + i * 0.37; P.line(i % 2 ? [[2.4, z], [-2.1, z]] : [[-2.4, z], [2.1, z]], 0.13, cu); } P.pad(-0.15, 1.85, 0.09, 0.04); P.pad(0.15, 1.85, 0.09, 0.04); },
      });
      const drops = [];
      const water = K.PH({ color: '#dff0ff', transparent: true, opacity: 0.55, roughness: 0.02, clearcoat: 1, transmission: 0.4 });
      [[-2.6, -0.8], [-1.2, 0.4], [-0.3, -1.2], [-2.0, 1.0], [-0.9, -0.3], [0.2, 0.9]].forEach(([x, z], i) => { const d = K.sph(g, 0.22 + (i % 3) * 0.06, water, x, pl.top, z, { tl: PI / 2 }); d.scale.y = 0.45; drops.push(d); });
      const mb = K.pcb(g, 1.6, 3.0, { x: 2.6, color: '#1d56b8', S: 180, draw(P) { ['VCC', 'GND', 'DO', 'AO'].forEach((t2, i) => P.txt(t2, -0.381 + i * 0.254, 1.05, 0.065, { rot: -PI / 2 })); } });
      K.headerRA(g, 4, { y: mb.top, x: 2.6, z: 1.35, ry: -PI / 2, tail: 0.05 });
      K.header(g, 2, { y: mb.top, x: 2.6, z: -1.3, up: 0.6, dn: 0.14 });
      K.trimSq(g, 2.6, mb.top, -0.4, 0.6); K.lm393(g, 2.6, mb.top, 0.4);
      [['#d22b22', -0.127], ['#1e1f22', 0.127]].forEach(([c, dx], i) => K.tube(g, [[-1.6 + (i ? 0.15 : -0.15), pl.top + 0.1, 2.0], [0.4, 0.7, 2.4 - i * 0.2], [2.6 + dx, 1.0, -1.3], [2.6 + dx, mb.top + 0.6, -1.3]], 0.05, M(c, 0.45), { bend: 0.5 }));
      return { g, labels: [['แผ่นรับน้ำ (ลายสลับ)', [-1.6, pl.top + 0.6, 0]], ['บอร์ดเปรียบเทียบ LM393', [2.6, mb.top + 0.8, 0]]], tick(t, dt, on) { drops.forEach((d, i) => { d.visible = on ? (t * 0.7 + i * 0.17) % 1 < 0.75 : true; }); } };
    },
  });

  def({
    id: 'mpu6050', cat: 'sensor', name: 'เซนเซอร์วัดความเร่งและการหมุน MPU6050', en: 'GY-521 MPU6050 6-axis accelerometer + gyroscope',
    desc: 'วัดความเร่ง 3 แกนและความเร็วการหมุน 3 แกน บอกได้ว่าวัตถุเอียงหรือหมุนไปทางไหน ใช้ทำหุ่นยนต์ทรงตัวหรือนับก้าว',
    spec: ['สื่อสารแบบ I²C ที่แอดเดรส 0x68 (ต่อ AD0 กับ VCC จะเป็น 0x69)', 'ไฟเลี้ยง 3.3–5 V มีตัวควบคุมแรงดันบนบอร์ด', 'ขา VCC GND SCL SDA XDA XCL AD0 INT'],
    esp: 'SDA ต่อ GPIO21, SCL ต่อ GPIO22 ใช้ไลบรารี Adafruit MPU6050 แล้วอ่านค่าแกน X Y Z',
    warn: 'ขัดสีหรือวางไม่แน่นจะอ่านค่าแกว่ง ควรยึดบอร์ดให้แน่นกับชิ้นงานและสอบเทียบตอนวางนิ่ง',
    build() {
      const g = new T.Group();
      const m = K.module(g, 2.1, 1.6, { pins: ['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT'], hz: -0.62, tz: 0.25, color: '#2a54b8', S: 260, holes: [[-0.85, 0.55], [0.85, 0.55]], draw(P) { P.txt('GY-521', -0.35, 0.55, 0.1, { w: 700 }); P.line([[0.3, 0.55], [0.6, 0.55]], 0.025); P.line([[0.3, 0.55], [0.3, 0.25]], 0.025); P.txt('X', 0.7, 0.55, 0.08); P.txt('Y', 0.3, 0.15, 0.08); } });
      const top = m.top;
      K.ic(g, 0.4, 0.4, 0.09, 0, top, 0.15, { label: 'MPU', dot: true });
      K.ic(g, 0.3, 0.16, 0.1, -0.6, top, 0.2, { legs: 3, pitch: 0.095 });
      [[0.5, 0.0], [0.6, 0.25], [-0.35, -0.2], [0.35, -0.2]].forEach(([x, z]) => K.smd(g, x, top, z, 'c'));
      const ax = new T.Group(); ax.position.set(0, top + 0.2, 0.15); ax.visible = false; g.add(ax);
      [['#e5484d', [0, 0, -PI / 2]], ['#30a46c', [PI / 2, 0, 0]], ['#3e63dd', [0, 0, 0]]].forEach(([c, r]) => { const a = new T.Group(); a.rotation.set(r[0], r[1], r[2]); ax.add(a); const mm = M(c, 0.4, 0, { emissive: c, emissiveIntensity: 0.6 }); K.cyl(a, 0.025, 0.025, 0.8, mm, 0, 0, 0, 10); K.mesh(a, new T.ConeGeometry(0.07, 0.18, 14), mm, 0, 0.88, 0); });
      return { g, labels: [['ชิป MPU6050', [0, top + 0.5, 0.15]], ['แกน X Y Z', [0, top + 1.2, 0.15]]], tick(t, dt, on) { ax.visible = on; ax.rotation.y = on ? t * 0.6 : 0; } };
    },
  });

  def({
    id: 'encoder', cat: 'sensor', name: 'โรตารีเอนโค้ดเดอร์', en: 'KY-040 rotary encoder with push switch',
    desc: 'ลูกบิดที่หมุนได้ไม่สิ้นสุด ทุกครั้งที่หมุนหนึ่งคลิกจะส่งสัญญาณสองเส้นที่เหลื่อมกัน บอกได้ทั้งจำนวนคลิกและทิศทางการหมุน',
    spec: ['หมุนหนึ่งรอบได้ 20 คลิก', 'ขา CLK DT SW + GND', 'กดลูกบิดลงเป็นปุ่ม SW ได้'],
    esp: 'CLK ต่อ GPIO32, DT ต่อ GPIO33, SW ต่อ GPIO25 ตั้ง INPUT_PULLUP เทียบ CLK กับ DT เพื่อรู้ทิศการหมุน',
    warn: 'หน้าสัมผัสมีการเด้ง (bounce) ถ้าอ่านค่ากระโดด ให้หน่วงเวลาสั้น ๆ หรือใช้ไลบรารีจัดการ',
    build() {
      const g = new T.Group();
      const b = K.pcb(g, 2.6, 1.9, { color: '#1b1b1d', S: 200, draw(P) { ['GND', '+', 'SW', 'DT', 'CLK'].forEach((t2, i) => P.txt(t2, 0.95, -0.5 + i * 0.254, 0.07, { align: 'right' })); P.mhole(-1.05, 0.75, 0.1); P.mhole(-1.05, -0.75, 0.1); } });
      const top = b.top;
      K.headerRA(g, 5, { y: top, x: 1.1, z: 0, tail: 0.05 });
      K.box(g, 1.25, 0.65, 1.25, mat.brushed, -0.3, top, 0);
      K.cyl(g, 0.36, 0.36, 0.55, mat.brass, -0.3, top + 0.65, 0, 28);
      const knob = new T.Group(); knob.position.set(-0.3, top + 1.2, 0); g.add(knob);
      K.cyl(knob, 0.3, 0.3, 0.3, mat.steel, 0, 0, 0, 24);
      const kt = K.draw(256, 32, (c) => { c.fillStyle = '#1f2022'; c.fillRect(0, 0, 256, 32); c.fillStyle = '#3a3b3e'; for (let i = 0; i < 64; i++) c.fillRect(i * 4, 0, 2, 32); });
      K.cyl(knob, 0.62, 0.62, 0.7, M('#ffffff', 0.4, 0.6, { map: kt }), 0, 0.3, 0, 48);
      K.box(knob, 0.08, 0.02, 0.45, M('#f2f2f2', 0.4), 0, 1.0, -0.2);
      return { g, labels: [['ลูกบิด (กด = SW)', [-0.3, top + 2.2, 0]], ['CLK DT SW + GND', [1.9, top + 0.3, 0]]], tick(t, dt, on) { if (on) knob.rotation.y = Math.floor(t * 4) * (PI / 10); } };
    },
  });

  def({
    id: 'keypad', cat: 'sensor', name: 'แผงปุ่มกดเมมเบรน 4×4', en: '4 × 4 matrix membrane keypad',
    desc: 'ปุ่ม 16 ปุ่มจัดเป็นตาราง 4 แถว 4 คอลัมน์ ใช้สาย 8 เส้นแทน 16 เส้น โดยสแกนทีละแถวเพื่อหาว่าปุ่มไหนถูกกด',
    spec: ['8 ขา: แถว R1–R4 และคอลัมน์ C1–C4', 'แผ่นบางมีกาวด้านหลัง ติดกับกล่องได้', 'ปุ่ม 0–9 A–D * #'],
    esp: 'ต่อ 8 ขาเข้า GPIO 8 ขา เช่น 13 12 14 27 26 25 33 32 ใช้ไลบรารี Keypad ทำรหัสผ่านเปิดประตู',
    warn: 'อย่าพับสายแพตรงคอที่ต่อกับแผ่นปุ่ม ลายตัวนำข้างในจะหักแล้วปุ่มทั้งแถวจะกดไม่ติด',
    build() {
      const g = new T.Group(), W = 6.9, Dp = 7.6;
      const tex = K.draw(690, 760, (c) => {
        c.fillStyle = '#1f2a44'; c.fillRect(0, 0, 690, 760);
        const K4 = [['1', '2', '3', 'A'], ['4', '5', '6', 'B'], ['7', '8', '9', 'C'], ['*', '0', '#', 'D']];
        K4.forEach((row, r) => row.forEach((k, ci) => {
          const x = 45 + ci * 155, y = 60 + r * 170, letter = ci === 3, sym = k === '*' || k === '#';
          c.fillStyle = letter ? '#d8372f' : sym ? '#2c63d1' : '#f3f3ee'; c.beginPath(); if (c.roundRect) c.roundRect(x, y, 130, 130, 14); else c.rect(x, y, 130, 130); c.fill();
          c.fillStyle = letter || sym ? '#ffffff' : '#18181b'; c.font = K.font(70, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, x + 65, y + 70);
        }));
      });
      K.rbox(g, W, 0.08, Dp, 0.25, M('#1f2a44', 0.6), 0, 0, 0);
      K.decal(g, W - 0.1, Dp - 0.1, K.dmat(tex, { roughness: 0.35 }), 0, 0.08, 0);
      K.box(g, 2.0, 0.03, 3.2, M('#2a2a2e', 0.55), 0, 0.01, -Dp / 2 - 1.6);
      K.decal(g, 1.9, 3.1, K.dmat(K.draw(64, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#b9a26a' : '#8a7a50'; c.fillRect(i * 8, 0, 6, 64); } }), { roughness: 0.4, metalness: 0.5 }), 0, 0.04, -Dp / 2 - 1.6);
      K.rbox(g, 2.15, 0.3, 0.9, 0.04, mat.blkG, 0, 0, -Dp / 2 - 3.6);
      for (let i = 0; i < 8; i++) K.box(g, 0.1, 0.01, 0.1, mat.hole, -0.889 + i * 0.254, 0.3, -Dp / 2 - 3.6);
      return { g, labels: [['ปุ่ม 4 แถว × 4 คอลัมน์', [0, 0.5, 0]], ['สายแพ 8 เส้น R1–R4 C1–C4', [0, 0.5, -Dp / 2 - 3.6]]] };
    },
  });

  def({
    id: 'rfid', cat: 'sensor', name: 'เครื่องอ่านบัตร RFID RC522', en: 'MFRC522 13.56 MHz RFID reader + card + key tag',
    desc: 'ส่งคลื่นวิทยุจากขดลวดบนบอร์ดไปปลุกชิปในบัตร แล้วอ่านรหัสประจำบัตร (UID) ใช้ทำระบบเข้าออกหรือเช็กชื่อ',
    spec: ['ความถี่ 13.56 MHz อ่านได้ระยะประมาณ 3–5 ซม.', 'สื่อสารแบบ SPI ไฟเลี้ยง 3.3 V เท่านั้น', 'ขา SDA SCK MOSI MISO IRQ GND RST 3.3V'],
    esp: 'SDA ต่อ GPIO5, SCK ต่อ 18, MOSI ต่อ 23, MISO ต่อ 19, RST ต่อ 22, 3.3V ต่อ 3V3 ใช้ไลบรารี MFRC522',
    warn: 'ห้ามจ่าย 5V เข้าบอร์ดนี้ ชิปจะเสีย และอย่าวางบนโต๊ะโลหะ คลื่นจะถูกดูดจนอ่านบัตรไม่ได้',
    build() {
      const g = new T.Group();
      const b = K.pcb(g, 4.0, 6.0, {
        color: '#1d56b8', S: 130,
        draw(P) { for (let k = 0; k < 4; k++) P.rect(0, -0.7, 3.4 - k * 0.22, 3.6 - k * 0.22, 0.07, '#c9a24a'); ['SDA', 'SCK', 'MOSI', 'MISO', 'IRQ', 'GND', 'RST', '3.3V'].forEach((t2, i) => P.txt(t2, -0.889 + i * 0.254, 2.55, 0.08, { rot: -PI / 2 })); [[-1.7, -2.7], [1.7, -2.7], [-1.4, 1.8], [1.4, 1.8]].forEach(([x, z]) => P.mhole(x, z, 0.14)); },
      });
      const top = b.top;
      K.ic(g, 0.6, 0.6, 0.1, 0, top, 1.75, { label: 'RC522', dot: true });
      K.extrude(g, K.rrShape(0.55, 0.22, 0.08, 0.9, -2.2), 0.2, mat.chrome).position.y = top;
      K.headerRA(g, 8, { y: top, x: 0, z: 2.85, ry: -PI / 2, tail: 0.05 });
      const card = new T.Group(); card.position.set(0, top + 1.2, -0.7); g.add(card);
      K.rbox(card, 5.4, 0.08, 8.56, 0.3, M('#f5f5f2', 0.4), 0, 0, 0);
      K.text(card, 'RFID 13.56MHz', 3, 0.6, 0, 0.08, 2.8, { col: '#7a7d83', k: 0.6, S: 120 });
      const tag = new T.Group(); tag.position.set(3.8, 0, 2.2); g.add(tag);
      K.cyl(tag, 1.0, 1.0, 0.35, M('#2c63d1', 0.35), 0, 0, 0, 40).scale.set(0.8, 1, 1.15);
      K.torus(tag, 0.22, 0.06, mat.chrome, 0, 0.18, -1.35);
      const rip = K.ripples(g, { x: 0, y: top + 0.05, z: -0.7, axis: 'y', color: '#5cb0ff', n: 3, min: 0.6, max: 1.8, alpha: 0.35, speed: 0.7 });
      return { g, labels: [['ขดลวดเสาอากาศ', [0, top + 0.3, -2.3]], ['บัตร RFID', [0, top + 1.5, -0.7]], ['พวงกุญแจ RFID', [3.8, 0.6, 2.2]]], tick(t, dt, on) { card.position.y = top + (on ? 0.6 + Math.sin(t * 1.5) * 0.4 : 1.2); rip.tick(t, on); } };
    },
  });

  def({
    id: 'reed', cat: 'sensor', name: 'สวิตช์แม่เหล็ก (รีดสวิตช์)', en: 'Reed switch (NO) with magnet',
    desc: 'หน้าสัมผัสเหล็กสองแผ่นอยู่ในหลอดแก้ว เมื่อแม่เหล็กเข้าใกล้แผ่นทั้งสองจะดูดเข้าหากันจนวงจรต่อ ใช้ตรวจประตูหน้าต่างเปิดปิด',
    spec: ['แบบปกติเปิด (NO): ไม่มีแม่เหล็กวงจรขาด', 'ไม่มีขั้ว ต่อทางไหนก็ได้', 'ตอบสนองเมื่อแม่เหล็กห่างประมาณ 1–2 ซม.'],
    esp: 'ขาหนึ่งต่อ GPIO27 ตั้ง INPUT_PULLUP อีกขาต่อ GND ประตูปิด (แม่เหล็กใกล้) จะอ่านได้ LOW',
    warn: 'หลอดแก้วเปราะ ดัดขาต้องจับขาไว้ใกล้ตัวหลอดก่อนแล้วค่อยงอ อย่างอที่โคนแก้ว',
    build() {
      const g = new T.Group(), fh = K.foam(g, 3.4, 1.5), y0 = fh + 0.45;
      const glass = K.PH({ color: '#f0f7ff', transparent: true, opacity: 0.3, roughness: 0.03, clearcoat: 1 });
      K.cylX(g, 0.14, 1.5, glass, 0, y0, 0, 28);
      [-1, 1].forEach((s) => K.sph(g, 0.14, glass, s * 0.75, y0, 0, { ws: 20, hs: 10 }).scale.set(0.5, 1, 1));
      const ra = K.box(g, 0.75, 0.02, 0.1, M('#9da2a8', 0.35, 0.9), -0.33, y0 + 0.012, 0), rb = K.box(g, 0.75, 0.02, 0.1, M('#9da2a8', 0.35, 0.9), 0.33, y0 - 0.03, 0);
      [-1, 1].forEach((s) => K.lead(g, [[s * 0.8, y0, 0], [s * 1.1, y0, 0], [s * 1.1, fh - 0.25, 0]], 0.025));
      const mg = new T.Group(); g.add(mg);
      K.box(mg, 0.6, 0.5, 1.0, M('#c9231d', 0.45), -0.3, 0, 0); K.box(mg, 0.6, 0.5, 1.0, M('#2a56c9', 0.45), 0.3, 0, 0);
      K.text(mg, 'N', 0.4, 0.4, -0.3, 0.5, 0, { col: '#fff', k: 0.9, S: 200 }); K.text(mg, 'S', 0.4, 0.4, 0.3, 0.5, 0, { col: '#fff', k: 0.9, S: 200 });
      return { g, labels: [['หน้าสัมผัสในหลอดแก้ว', [0, y0 + 0.4, 0]], ['แม่เหล็ก', [0, 0.8, 1.6]]], tick(t, dt, on) { const k = on ? (Math.sin(t * 1.2) + 1) / 2 : 0; mg.position.set(0, 0, 2.4 - k * 1.3); const close = k > 0.7; ra.rotation.z = close ? -0.045 : 0; rb.rotation.z = close ? -0.045 : 0; } };
    },
  });
})();
