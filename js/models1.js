/* models1.js : บอร์ด การต่อวงจร และอุปกรณ์อิเล็กทรอนิกส์พื้นฐาน */
(function () {
  'use strict';
  const T = THREE, PI = Math.PI, { M, mat } = K;
  const L = (window.MODELS = window.MODELS || []);
  const def = (o) => L.push(o);
  const RC = ['#161616', '#7a4a22', '#d0281f', '#ef7a1a', '#f3d222', '#2c9a3c', '#2457c9', '#7d3fb5', '#8c8c8c', '#f5f5f5'];
  const GOLD = '#c8a13a';
  K.RC = RC; K.GOLD = GOLD;

  /* ---------- ชิ้นส่วนย่อยที่ใช้ซ้ำ ---------- */
  K.resistor = (p, bands, x, y, z, o = {}) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; p.add(g);
    const prof = [[0, -0.315], [0.075, -0.315], [0.11, -0.3], [0.124, -0.265], [0.126, -0.21], [0.118, -0.175], [0.104, -0.15], [0.102, 0], [0.104, 0.15], [0.118, 0.175], [0.126, 0.21], [0.124, 0.265], [0.11, 0.3], [0.075, 0.315], [0, 0.315]];
    const body = K.lathe(g, prof, M(o.body || '#d9c49b', 0.4), 0, 0, 0, 40); body.rotation.z = PI / 2;
    const bx = [-0.23, -0.135, -0.06, 0.22], br = [0.1275, 0.108, 0.106, 0.1275];
    const bm = bx.map((xx, i) => { const m = K.mesh(g, new T.CylinderGeometry(br[i], br[i], 0.045, 40, 1, true), M('#000', 0.45), xx, 0, 0); m.rotation.z = PI / 2; return m; });
    const set = (cols) => cols.forEach((c, i) => { bm[i].material.color.set(c); bm[i].material.metalness = c === GOLD ? 0.8 : 0; bm[i].material.roughness = c === GOLD ? 0.3 : 0.45; });
    set(bands);
    const yb = o.yb ?? -1, lx = o.lx ?? 0.5;
    if (!o.noLegs) [-1, 1].forEach((s) => K.lead(g, [[s * 0.3, 0, 0], [s * lx, 0, 0], [s * lx, yb, 0]], 0.03));
    return { g, set };
  };
  K.bands = (R) => { const e = Math.floor(Math.log10(R)) - 1, d = Math.round(R / 10 ** e); return [RC[Math.floor(d / 10)], RC[d % 10], RC[e], GOLD]; };

  K.led5 = (p, color, x, z, yb, o = {}) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = o.ry || 0; p.add(g);
    const y0 = yb + (o.legH ?? 1.35), col = new T.Color(color);
    const ep = K.PH({ color: col.clone().lerp(new T.Color('#ffffff'), o.diffused ? 0.55 : 0.2), transparent: true, opacity: o.diffused ? 0.9 : 0.6, roughness: o.diffused ? 0.38 : 0.05, clearcoat: 1, clearcoatRoughness: 0.06, emissive: col, emissiveIntensity: 0, depthWrite: false });
    const a = Math.acos(0.25 / 0.29), s = new T.Shape(); s.absarc(0, 0, 0.29, a, 2 * PI - a, false); s.closePath();
    const fl = K.extrude(g, s, 0.1, ep); fl.position.y = y0;
    K.cyl(g, 0.25, 0.25, 0.48, ep, 0, y0 + 0.1, 0, 40, { open: true });
    K.sph(g, 0.25, ep, 0, y0 + 0.58, 0, { tl: PI / 2, ws: 40, hs: 14 });
    const legs = o.legs || [-0.127, 0.127];
    if (legs.length === 2) {
      K.box(g, 0.05, 0.44, 0.035, mat.tin, -0.127, y0 - 0.02, 0);
      K.box(g, 0.05, 0.3, 0.035, mat.tin, 0.127, y0 - 0.02, 0);
      K.box(g, 0.18, 0.1, 0.05, mat.tin, 0.075, y0 + 0.28, 0);
      K.box(g, 0.06, 0.035, 0.06, M('#222', 0.4), 0.075, y0 + 0.38, 0);
      K.tube(g, [[-0.127, y0 + 0.42, 0], [-0.04, y0 + 0.52, 0], [0.075, y0 + 0.42, 0]], 0.006, mat.gold, { raw: true });
      if (!o.noLegs) {
        K.lead(g, [[-0.127, yb - 0.2, 0], [-0.127, yb + 0.3, 0], [-0.21, yb + 0.42, 0], [-0.21, yb + 0.58, 0], [-0.127, yb + 0.7, 0], [-0.127, y0 + 0.02, 0]], 0.022);
        K.lead(g, [[0.127, yb - 0.2, 0], [0.127, y0 + 0.02, 0]], 0.022);
      }
    } else {
      /* ขาออกจากตัวห่างกัน ~1.1 มม. (อยู่ในตัว LED) แล้วถ่างออกเป็นระยะ 2.54 มม. ด้านล่างสำหรับเสียบเบรดบอร์ด */
      const n = legs.length;
      legs.forEach((lx, i) => {
        const tx = (i - (n - 1) / 2) * 0.11;
        if (!o.noLegs) K.lead(g, [[lx, yb - 0.2, 0], [lx, yb + 0.35, 0], [tx, yb + 0.72, 0], [tx, y0 + 0.02, 0]], 0.022);
        K.box(g, 0.045, i === 1 ? 0.42 : 0.3, 0.03, mat.tin, tx, y0 - 0.02, 0);
      });
      ['#ff2a1a', '#22d04a', '#2a6bff'].forEach((c, i) => K.box(g, 0.05, 0.03, 0.05, M(c, 0.4), (i - 1) * 0.08, y0 + 0.3, 0));
    }
    const h = K.halo(g, color, 1.6, 0, y0 + 0.5, 0), base = ep.color.clone(), cur = col.clone(), op0 = ep.opacity;
    /* แกนเรืองแสงข้างในหลอด: สีอิ่มไม่ถูกปรับโทน จึงเห็นชัดแม้วางบนพื้นขาว */
    const coreM = new T.MeshBasicMaterial({ color: col, toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
    const core = new T.Mesh(new T.SphereGeometry(0.2, 24, 14), coreM); core.scale.set(1, 1.95, 1); core.position.y = y0 + 0.42; core.renderOrder = 3; core.raycast = () => {}; core.userData.nopick = true; g.add(core);
    /* แสงสีที่ตกกระทบรอบ ๆ (ผสมแบบปกติ ไม่ใช่บวกแสง จึงย้อมพื้นขาวให้เป็นสีได้) */
    const tint = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: col, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    tint.position.set(0, y0 + 0.45, 0); tint.raycast = () => {}; tint.userData.nopick = true; tint.renderOrder = 2; g.add(tint);
    const pool = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: K.haloTex, color: col, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    pool.rotation.x = -PI / 2; pool.position.y = yb + 0.01; pool.raycast = () => {}; pool.userData.nopick = true; g.add(pool);
    return {
      g, ep, y0, base,
      set(b, c) {
        if (c) { cur.set(c); ep.emissive.copy(cur); h.material.color.copy(cur); coreM.color.copy(cur); tint.material.color.copy(cur); pool.material.color.copy(cur); }
        const k = Math.min(1, b);
        /* เนื้อ LED เป็นสีของแสงเมื่อสว่าง ไม่ใช่ขาวซีด */
        ep.color.copy(base).lerp(cur, k * (o.diffused ? 0.85 : 0.8));
        ep.opacity = op0 + (1 - op0) * k * 0.6;
        ep.emissiveIntensity = b * (o.diffused ? 1.1 : 0.7);
        coreM.opacity = Math.min(0.92, b * 1.4); core.visible = b > 0.01;
        h.material.opacity = b * 0.55; h.scale.setScalar(1.0 + b * 1.0);
        tint.material.opacity = k * 0.5; tint.scale.setScalar(1.3 + b * 1.2); tint.visible = b > 0.01;
        pool.material.opacity = k * 0.75; pool.scale.setScalar(1.4 + b * 1.4); pool.visible = b > 0.01;
      },
    };
  };

  /* =====================================================================
     บอร์ดและการต่อวงจร
     ===================================================================== */
  def({
    id: 'esp32', cat: 'board', name: 'บอร์ด ESP32 DevKit 38 ขา', en: 'ESP32 DevKitC · โมดูล ESP32-WROOM-32',
    desc: 'บอร์ดไมโครคอนโทรลเลอร์ที่มี Wi-Fi และบลูทูธในตัว เหมาะกับงาน IoT เขียนโปรแกรมด้วย Arduino IDE ได้',
    spec: ['ซีพียู 2 คอร์ สูงสุด 240 MHz', 'Wi-Fi 2.4 GHz และ Bluetooth', 'ไฟเลี้ยง 5 V ผ่าน USB ทำงานที่ลอจิก 3.3 V', 'ADC 12 บิต อ่านค่าได้ 0–4095', 'ขาสัมผัส (Touch) 10 ขา'],
    esp: 'จ่ายไฟผ่าน micro-USB หรือขา 5V ส่วนขา GPIO ให้แรงดันออกได้แค่ 3.3 V',
    warn: 'ขา 34–39 รับสัญญาณเข้าได้อย่างเดียว · ขา 6–11 (CLK, D0–D3, CMD) ต่อกับหน่วยความจำแฟลช ห้ามใช้ · ขา 0, 2, 12, 15 มีผลตอนบูต · ขา ADC2 ใช้ไม่ได้ขณะเปิด Wi-Fi',
    build() {
      const g = new T.Group(), W = 5.48, D = 2.79, y0 = 0.85;
      const J2 = ['3V3', 'EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', 'GND', '13', 'D2', 'D3', 'CMD', '5V'];
      const J3 = ['GND', '23', '22', 'TX', 'RX', '21', 'GND', '19', '18', '5', '17', '16', '4', '0', '2', '15', 'D1', 'D0', 'CLK'];
      const px = (i) => 2.286 - i * 0.254;
      const b = K.pcb(g, W, D, {
        y: y0, color: '#151619', S: 220, silk: '#ecebe5', trace: 'rgba(255,255,255,.055)',
        draw(P) {
          for (let i = 0; i < 19; i++) {
            const x = px(i), j = (i * 7) % 5;
            if (x < 0.15) {
              P.trace([[x, 1.27], [x, 1.0 - j * 0.04], [x + 0.18, 0.82 - j * 0.05], [x + 0.18, 0.4 - j * 0.03]]);
              P.trace([[x, -1.27], [x, -1.0 + j * 0.04], [x - 0.15, -0.84 + j * 0.05]]);
            }
          }
          P.trace([[-2.3, 0], [-1.9, 0], [-1.6, 0.25], [-1.0, 0.25]], 0.05);
          P.trace([[-1.05, 0.3], [-0.4, 0.3], [0.2, 0.0]], 0.035);
          P.fill([[-2.6, 1.1], [-1.4, 1.1], [-1.4, 0.95], [-2.6, 0.95]]);
          for (let i = 0; i < 19; i++) {
            P.pad(px(i), 1.27, 0.085, 0.042, i === 0); P.pad(px(i), -1.27, 0.085, 0.042, i === 0);
            P.txt(J2[i], px(i), 1.03, 0.082, { rot: -PI / 2 }); P.txt(J3[i], px(i), -1.03, 0.082, { rot: -PI / 2 });
          }
          P.rect(-2.15, -0.72, 0.52, 0.46); P.rect(-2.15, 0.72, 0.52, 0.46);
          P.txt('EN', -1.72, -0.72, 0.1); P.txt('BOOT', -1.66, 0.75, 0.09);
          P.txt('ESP32 DevKit', -0.62, 0.68, 0.11, { w: 700 });
          P.line([[0.25, -0.93], [2.74, -0.93]]); P.line([[0.25, 0.93], [2.74, 0.93]]);
          P.txt('+', -1.98, 0.42, 0.1);
        },
      });
      const top = b.top;
      [1.27, -1.27].forEach((z) => K.header(g, 19, { y: y0 - 0.25, z, sp: 0.25, up: 0.27, dn: 0.6 }));
      const sp = []; for (let i = 0; i < 19; i++) sp.push([px(i), 1.27], [px(i), -1.27]);
      K.solder(g, sp, top, 0.075);
      // โมดูล WROOM
      const mx = 1.52;
      K.pcb(g, 2.55, 1.8, {
        x: mx, y: top, t: 0.08, color: '#20232b', S: 240, edge: '#30333b',
        draw(P) {
          for (let i = 0; i < 14; i++) { const xx = -1.2 + i * 0.127; P.spad(xx, 0.86, 0.07, 0.1); P.spad(xx, -0.86, 0.07, 0.1); }
          for (let i = 0; i < 10; i++) P.spad(-1.235, -0.57 + i * 0.127, 0.1, 0.07);
          const a = [[0.7, -0.78]];
          for (let z = -0.78; z < 0.6; z += 0.18) a.push([1.18, z], [1.18, z + 0.09], [0.82, z + 0.09], [0.82, z + 0.18]);
          P.trace(a, 0.04, '#c49a45');
          P.trace([[0.7, -0.78], [0.62, -0.78], [0.62, -0.5]], 0.04, '#c49a45');
        },
      });
      const shTex = K.draw(600, 560, (c, w, h) => {
        c.fillStyle = '#c4c8cd'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; c.fillRect(0, Math.random() * h, w, 1); }
        c.fillStyle = '#4f5359'; c.textAlign = 'left';
        c.font = K.font(64, 700); c.fillText('ESP32-WROOM-32', 36, 110);
        c.font = K.font(34, 500); c.fillText('Wi-Fi · Bluetooth · 4MB', 36, 170);
        c.fillText('2.4 GHz', 300, 300); c.fillText('3.3V', 300, 350);
        for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) if ((Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1 > 0.0 && (i < 3 && j < 3 || i > 9 && j < 3 || i < 3 && j > 9 || Math.random() < 0.5)) c.fillRect(40 + i * 15, 240 + j * 15, 14, 14);
      });
      K.rbox(g, 1.75, 0.26, 1.62, 0.035, M('#c8ccd1', 0.3, 1), mx - 0.36, top + 0.08, 0);
      K.decal(g, 1.66, 1.53, K.dmat(shTex, { metalness: 0.85, roughness: 0.3, transparent: false }), mx - 0.36, top + 0.34, 0);
      // พอร์ต USB
      K.rbox(g, 0.6, 0.28, 0.78, 0.04, mat.chrome, -2.52, top, 0);
      K.box(g, 0.02, 0.13, 0.56, mat.hole, -2.83, top + 0.075, 0);
      K.box(g, 0.03, 0.045, 0.34, M('#2a2a2c', 0.5), -2.8, top + 0.115, 0);
      [-1, 1].forEach((s) => K.box(g, 0.12, 0.05, 0.1, mat.tin, -2.36, top, s * 0.46));
      // ชิปต่างๆ
      K.ic(g, 0.5, 0.5, 0.09, -1.55, top, -0.35, { label: 'CP2102' });
      [-1, 1].forEach((s) => { K.box(g, 0.5, 0.02, 0.03, mat.tin, -1.55, top, -0.35 + s * 0.26); K.box(g, 0.03, 0.02, 0.5, mat.tin, -1.55 + s * 0.26, top, -0.35); });
      K.ic(g, 0.66, 0.36, 0.16, -1.05, top + 0.02, 0.5, { label: 'AMS1117', dot: false });
      K.box(g, 0.32, 0.03, 0.17, mat.tin, -1.05, top, 0.75);
      [-1, 0, 1].forEach((i) => K.box(g, 0.07, 0.03, 0.15, mat.tin, -1.05 + i * 0.23, top, 0.26));
      // ปุ่ม EN / BOOT
      [-0.72, 0.72].forEach((z) => {
        K.box(g, 0.42, 0.1, 0.36, mat.brushed, -2.15, top, z);
        K.box(g, 0.3, 0.02, 0.26, M('#2a2a2c', 0.5), -2.15, top + 0.1, z);
        K.cyl(g, 0.1, 0.1, 0.09, mat.blkG, -2.15, top + 0.1, z, 24);
        [-1, 1].forEach((s) => [-1, 1].forEach((q) => K.box(g, 0.06, 0.03, 0.08, mat.tin, -2.15 + s * 0.17, top, z + q * 0.2)));
      });
      const ledP = K.smdLed(g, -1.95, top, 0.22, '#ff2a1a'), ledB = K.smdLed(g, -0.62, top, -0.58, '#2f7bff');
      [[-0.35, -0.2, 0, 'r'], [-0.35, 0.02, 0, 'c'], [-0.35, 0.22, 0, 'r'], [-0.12, -0.45, 1, 'c'], [-0.12, 0.42, 1, 'c'], [0.05, -0.12, 1, 'r'], [0.05, 0.12, 1, 'r'], [-0.75, 0.02, 0, 'c'], [-0.82, 0.24, 1, 'r'], [-1.95, -0.2, 1, 'c'], [-1.95, 0.0, 1, 'r'], [-1.3, 0.12, 0, 'c'], [-1.55, 0.12, 0, 'big'], [-0.12, 0.0, 1, 'big']]
        .forEach(([x, z, r, k]) => K.smd(g, x, top, z, k, r * PI / 2));
      [[-0.85, -0.4], [-0.85, -0.18]].forEach(([x, z]) => K.ic(g, 0.16, 0.1, 0.06, x, top + 0.02, z, { dot: false, mat: M('#1a1a1a', 0.45) }));
      const rip = K.ripples(g, { x: 2.48, y: top + 0.12, z: 0, axis: 'y', color: '#4ea8ff', max: 2.4, speed: 0.45, n: 3, alpha: 0.5 });
      return {
        g,
        labels: [['โมดูล ESP32-WROOM-32', [mx - 0.36, top + 0.4, 0]], ['เสาอากาศ Wi-Fi (ลายวงจร)', [2.45, top + 0.12, 0]], ['พอร์ต micro-USB', [-2.6, top + 0.3, 0]], ['ชิปแปลง USB เป็น Serial', [-1.55, top + 0.12, -0.35]], ['ตัวลดแรงดันเป็น 3.3 V', [-1.05, top + 0.2, 0.5]], ['ปุ่ม EN (รีเซ็ต)', [-2.15, top + 0.2, -0.72]], ['ปุ่ม BOOT', [-2.15, top + 0.2, 0.72]], ['ขา 3V3', [px(0), top + 0.3, 1.27]], ['ขา 5V', [px(18), top + 0.3, 1.27]], ['LED ไฟเลี้ยง', [-1.95, top + 0.1, 0.22]]],
        tick(t, dt, on) { ledP.set(on ? 1 : 0); ledB.set(on && t % 1 < 0.5 ? 1 : 0); rip.tick(t, on); },
        api: { power: (b) => ledP.set(b), blue: (b) => ledB.set(b), wifi: (t, on) => rip.tick(t, on) },
      };
    },
  });

  def({
    id: 'breadboard', cat: 'board', name: 'เบรดบอร์ด 830 รู', en: 'Solderless breadboard 830',
    desc: 'แผงต่อวงจรทดลองที่ไม่ต้องบัดกรี เสียบขาอุปกรณ์และสายจัมเปอร์ลงรูได้เลย',
    spec: ['รูห่างกัน 2.54 มม. (0.1 นิ้ว)', 'แถวแนวตั้ง a–e และ f–j เชื่อมกันแถวละ 5 รู', 'รางไฟ + และ − ยาวตลอดแนวทั้งสองด้าน', 'ร่องกลางไว้ให้ไอซีหรือบอร์ดวางคร่อม'],
    esp: 'บอร์ด ESP32 แบบ 38 ขาค่อนข้างกว้าง วางบนเบรดบอร์ดแผ่นเดียวจะเหลือรูข้างละ 1 แถว จึงนิยมต่อเบรดบอร์ด 2 แผ่นเข้าด้วยกัน',
    warn: 'บางรุ่นรางไฟขาดช่วงกลางแผง ควรเช็กด้วยมัลติมิเตอร์ก่อนใช้งาน',
    build() {
      const g = new T.Group(), W = 16.5, D = 5.46, H = 0.85, S = 130;
      const cx = (i) => -7.874 + i * 0.254;
      const rowZ = { a: 1.397, b: 1.143, c: 0.889, d: 0.635, e: 0.381, f: -0.381, g: -0.635, h: -0.889, i: -1.143, j: -1.397 };
      const rails = [2.235, 1.98, -1.98, -2.235];
      const tex = K.draw(Math.ceil(W * S), Math.ceil(D * S), (c, w, h) => {
        const X = (x) => (x + W / 2) * S, Y = (z) => (z + D / 2) * S;
        const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f1f0ea'); gr.addColorStop(0.5, '#f7f6f1'); gr.addColorStop(1, '#efeee8'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        const hole = (x, z) => { const s = 0.1 * S, X0 = X(x) - s / 2, Y0 = Y(z) - s / 2; c.fillStyle = '#c9c8c1'; c.fillRect(X0 - 1.5, Y0 - 1.5, s + 3, s + 3); c.fillStyle = '#1d1d1d'; c.fillRect(X0, Y0, s, s); c.fillStyle = '#4c4c4a'; c.fillRect(X0 + s * 0.3, Y0 + s * 0.45, s * 0.4, s * 0.12); };
        for (let i = 0; i < 63; i++) Object.values(rowZ).forEach((z) => hole(cx(i), z));
        for (let i = 2; i < 61; i++) if ((i - 2) % 6 !== 5) rails.forEach((z) => hole(cx(i), z));
        c.lineWidth = 0.03 * S;
        [[2.45, '#d8312a'], [1.77, '#2a5bd8'], [-1.77, '#d8312a'], [-2.45, '#2a5bd8']].forEach(([z, col]) => { c.strokeStyle = col; c.beginPath(); c.moveTo(X(-7.6), Y(z)); c.lineTo(X(7.6), Y(z)); c.stroke(); });
        c.fillStyle = '#7d7c76'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = K.font(0.15 * S, 600);
        Object.entries(rowZ).forEach(([k, z]) => { c.fillText(k, X(-8.08), Y(z)); c.fillText(k, X(8.08), Y(z)); });
        for (let i = 0; i < 63; i++) if (i === 0 || (i + 1) % 5 === 0) { c.fillText(String(i + 1), X(cx(i)), Y(1.66)); c.fillText(String(i + 1), X(cx(i)), Y(-1.66)); }
        c.font = K.font(0.24 * S, 700);
        [[2.235, '+', '#d8312a'], [1.98, '−', '#2a5bd8'], [-1.98, '+', '#d8312a'], [-2.235, '−', '#2a5bd8']].forEach(([z, s, col]) => { c.fillStyle = col; c.fillText(s, X(-7.95), Y(z)); c.fillText(s, X(7.95), Y(z)); });
      });
      const base = M('#f2f1ec', 0.62);
      K.rbox(g, W, H - 0.2, D, 0.06, base, 0, 0, 0, 2);
      K.box(g, W - 0.1, 0.01, 0.26, M('#d9d8d1', 0.7), 0, H - 0.2, 0);
      [[0.13, D / 2], [-D / 2, -0.13]].forEach(([a, b2]) => {
        const t2 = tex.clone(); t2.needsUpdate = true; t2.repeat.set(1, (b2 - a) / D); t2.offset.set(0, 1 - (b2 + D / 2) / D);
        const top = M('#ffffff', 0.6, 0, { map: t2 });
        const m = K.sh(new T.Mesh(new T.BoxGeometry(W, 0.2, b2 - a), [base, base, top, base, base, base]));
        m.position.set(0, H - 0.1, (a + b2) / 2); g.add(m);
      });
      // ตัวล็อกข้างแผง
      for (let i = -3; i <= 3; i++) K.box(g, 0.5, 0.4, 0.08, base, i * 2.2, 0.15, D / 2 + 0.02);
      const hl = new T.Mesh(new T.PlaneGeometry(0.2, 1.24), new T.MeshBasicMaterial({ color: '#33e07a', transparent: true, opacity: 0.55, depthWrite: false }));
      hl.rotation.x = -PI / 2; hl.position.set(0, H + 0.004, 0.889); hl.raycast = () => {}; hl.userData.nopick = true; g.add(hl);
      return {
        g,
        labels: [['แถวแนวตั้ง 5 รูเชื่อมกัน', [cx(10), H, 0.9]], ['ร่องกลาง', [cx(31), H - 0.1, 0]], ['รางไฟ + / −', [cx(40), H, 2.1]]],
        tick(t, dt, on) { hl.visible = on; if (on) { const k = Math.floor(t * 1.6) % 63; hl.position.x = cx(k); hl.position.z = Math.floor(t * 1.6 / 63) % 2 ? -0.889 : 0.889; } },
      };
    },
  });

  def({
    id: 'jumper', cat: 'board', name: 'สายจัมเปอร์ ผู้–ผู้', en: 'Dupont jumper wires (male–male)',
    desc: 'สายต่อวงจรบนเบรดบอร์ด ปลายเป็นขาโลหะ (ผู้) หรือรูเสียบ (เมีย) เลือกแบบตามจุดที่จะต่อ',
    spec: ['แบบ ผู้–ผู้ / ผู้–เมีย / เมีย–เมีย', 'หัวพลาสติก Dupont ระยะ 2.54 มม.', 'นิยมใช้สีแดงกับไฟบวก และสีดำกับ GND'],
    esp: 'ต่อจากขา GPIO ของ ESP32 บนเบรดบอร์ดไปยังเซนเซอร์หรือโมดูล',
    warn: 'สายราคาถูกบางเส้นขาดใน ถ้าวงจรไม่ทำงานให้เช็กความต่อเนื่องด้วยมัลติมิเตอร์',
    build() {
      const g = new T.Group(), cols = ['red', 'black', 'yellow', 'green', 'blue', 'orange'];
      const plug = (x, z, dir) => {
        K.rbox(g, 1.4, 0.25, 0.25, 0.03, mat.blkG, x + dir * 0.7, 0.02, z);
        K.box(g, 0.35, 0.01, 0.14, M('#3a3a3d', 0.4), x + dir * 0.45, 0.27, z);
        K.box(g, 0.6, 0.064, 0.064, mat.gold, x - dir * 0.3, 0.115, z);
      };
      cols.forEach((c, i) => {
        const z = -1.5 + i * 0.6, z2 = z + (i % 2 ? 0.35 : -0.25);
        plug(-3.9, z, 1); plug(3.9, z2, -1);
        K.tube(g, [[-2.5, 0.145, z], [-1.7, 0.2 + i * 0.03, z + 0.05], [0, 0.42 + (i % 3) * 0.08, z + (i - 2.5) * 0.12], [1.7, 0.25, z2 - 0.05], [2.5, 0.145, z2]], 0.055, K.wire[c], { raw: true });
      });
      return { g, labels: [['หัวผู้ (ขาโลหะ)', [-4.4, 0.2, -1.5]], ['ใช้สีแยกหน้าที่ของสาย', [0, 0.6, 0]]] };
    },
  });

  def({
    id: 'bat9v', cat: 'board', name: 'แบตเตอรี่ 9V และขั้วต่อ', en: '9V battery with snap connector',
    desc: 'แหล่งจ่ายไฟพกพาสำหรับวงจรทดลอง ขั้วบวกเป็นหมุดกลมเล็ก ขั้วลบเป็นรูหกเหลี่ยม',
    spec: ['แรงดัน 9 V', 'ความจุประมาณ 400–600 mAh (อัลคาไลน์)', 'ต่อผ่านขั้ว snap ที่มีสายแดง (+) ดำ (−)'],
    esp: 'ห้ามต่อ 9 V เข้าขา GPIO หรือขา 3V3 เด็ดขาด ถ้าจะใช้กับ ESP32 ให้ผ่านโมดูลลดแรงดันเป็น 5 V ก่อน',
    warn: 'อย่าให้ขั้วทั้งสองแตะโลหะพร้อมกัน แบตจะลัดวงจรและร้อนจัด',
    build() {
      const g = new T.Group();
      K.rbox(g, 4.65, 1.75, 2.65, 0.14, M('#17181b', 0.4), -0.1, 0, 0);
      const wrap = (w, h) => K.draw(w, h, (c) => {
        const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#c8742a'); gr.addColorStop(0.55, '#e3a24c'); gr.addColorStop(0.62, '#17181b'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.fillStyle = '#17181b'; c.fillRect(w * 0.62, 0, w, h);
        c.fillStyle = '#17181b'; c.font = K.font(h * 0.55, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('9V', w * 0.3, h * 0.52);
        c.fillStyle = '#e9e9e4'; c.font = K.font(h * 0.14, 700); c.fillText('ALKALINE', w * 0.81, h * 0.42); c.font = K.font(h * 0.1, 500); c.fillText('6LR61 · 9 VOLT', w * 0.81, h * 0.6);
      });
      K.decal(g, 4.35, 2.4, K.dmat(wrap(870, 480), { roughness: 0.35, metalness: 0.3, transparent: false }), -0.12, 1.75, 0);
      K.face(g, 4.35, 1.5, K.dmat(wrap(870, 300), { roughness: 0.35, metalness: 0.3, transparent: false }), -0.12, 0.875, 1.327);
      K.box(g, 0.06, 1.5, 2.4, mat.steel, 2.25, 0.12, 0);
      K.cylX(g, 0.26, 0.32, mat.chrome, 2.42, 0.875, -0.55, 32);
      K.cylX(g, 0.38, 0.3, mat.chrome, 2.42, 0.875, 0.55, 6);
      K.cylX(g, 0.25, 0.32, mat.hole, 2.44, 0.875, 0.55, 6);
      K.text(g, '+', 0.4, 0.4, 1.9, 1.756, -0.55, { col: '#17181b', k: 0.9, S: 200 });
      // ขั้ว snap
      K.rbox(g, 0.32, 1.05, 2.0, 0.08, mat.blkG, 3.45, 0.35, 0);
      K.cylX(g, 0.24, 0.3, mat.chrome, 3.2, 0.875, -0.55, 6);
      K.cylX(g, 0.26, 0.3, mat.chrome, 3.2, 0.875, 0.55, 24);
      K.tube(g, [[3.6, 0.85, -0.3], [4.4, 0.9, -0.4], [5.2, 0.15, -0.2], [6.4, 0.08, 0.6]], 0.06, K.wire.red, { raw: true });
      K.tube(g, [[3.6, 0.85, 0.3], [4.3, 0.8, 0.5], [5.0, 0.15, 0.9], [6.2, 0.08, 1.6]], 0.06, K.wire.black, { raw: true });
      return { g, labels: [['ขั้วบวก (+) หมุดกลม', [2.5, 1.2, -0.55]], ['ขั้วลบ (−) รูหกเหลี่ยม', [2.5, 1.2, 0.55]], ['ขั้วต่อ snap', [3.45, 1.45, 0]]] };
    },
  });

  def({
    id: 'aa', cat: 'board', name: 'รางถ่าน AA 2 ก้อน', en: '2 × AA battery holder',
    desc: 'ใส่ถ่าน AA สองก้อนต่ออนุกรมกัน ได้แรงดันรวม 3 V เหมาะกับวงจร LED และมอเตอร์เล็ก',
    spec: ['ถ่าน 1.5 V × 2 = 3.0 V', 'ขั้วลบเป็นสปริง ขั้วบวกเป็นแผ่นโลหะเรียบ', 'สายแดง = +, สายดำ = −'],
    esp: '3 V ต่ำกว่าที่ ESP32 ต้องการเล็กน้อย จึงเหมาะใช้จ่ายไฟให้อุปกรณ์ภายนอกมากกว่า',
    warn: 'ใส่ถ่านให้ตรงขั้วตามสัญลักษณ์ในราง ถ้าใส่กลับ ถ่านอาจรั่วหรือร้อน',
    build() {
      const g = new T.Group(), dark = M('#1c1d20', 0.6);
      K.rbox(g, 5.95, 0.14, 3.25, 0.05, dark, 0, 0, 0);
      [-1.58, 1.58].forEach((z) => K.box(g, 5.95, 1.15, 0.1, dark, 0, 0.1, z));
      [-2.85, 2.85].forEach((x) => K.rbox(g, 0.25, 1.35, 3.25, 0.05, dark, x, 0.1, 0));
      K.box(g, 5.3, 0.5, 0.06, dark, 0, 0.1, 0);
      const cellTex = K.draw(512, 256, (c, w, h) => {
        const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0f4f2a'); gr.addColorStop(0.5, '#2a9b56'); gr.addColorStop(1, '#0f4f2a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.fillStyle = '#111'; c.fillRect(0, 0, w, h * 0.12);
        c.save(); c.translate(w * 0.55, h * 0.55); c.rotate(PI / 2); c.fillStyle = '#f5f5f0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = K.font(54, 800); c.fillText('1.5V', -40, -60); c.font = K.font(36, 600); c.fillText('AA', 70, -60); c.restore();
      });
      [-0.78, 0.78].forEach((z, i) => {
        const cell = K.mesh(g, new T.CylinderGeometry(0.72, 0.72, 4.85, 48), M('#ffffff', 0.32, 0.25, { map: cellTex }), 0, 0.86, z);
        cell.rotation.z = i ? PI / 2 : -PI / 2;
        const s = i ? -1 : 1;
        K.cylX(g, 0.24, 0.14, mat.chrome, s * 2.5, 0.86, z, 24);
        K.cylX(g, 0.7, 0.04, mat.steel, -s * 2.43, 0.86, z, 32);
        const pts = []; for (let k = 0; k <= 80; k++) { const a = k / 80 * PI * 2 * 4; pts.push([-s * 2.5 - s * 0.2 * (k / 80) + -s * 0.05, 0.86 + 0.32 * Math.cos(a), z + 0.32 * Math.sin(a)]); }
        K.tube(g, pts, 0.025, mat.steel, { raw: true, seg: 200 });
        K.box(g, 0.05, 0.9, 0.9, mat.tin, s * 2.72, 0.42, z);
      });
      K.tube(g, [[2.9, 1.1, -0.8], [3.4, 0.9, -1.0], [4.0, 0.1, -1.1], [5.0, 0.07, -0.6]], 0.055, K.wire.red, { raw: true });
      K.tube(g, [[2.9, 1.1, 0.8], [3.5, 0.8, 1.0], [4.0, 0.1, 1.2], [4.9, 0.07, 1.6]], 0.055, K.wire.black, { raw: true });
      return { g, labels: [['สปริง = ขั้วลบ', [-2.6, 1.7, -0.78]], ['แผ่นเรียบ = ขั้วบวก', [2.6, 1.7, -0.78]]] };
    },
  });

  /* =====================================================================
     อุปกรณ์อิเล็กทรอนิกส์พื้นฐาน
     ===================================================================== */
  def({
    id: 'resistor', cat: 'basic', name: 'ตัวต้านทาน', en: 'Carbon-film resistors ¼ W',
    desc: 'จำกัดกระแสและแบ่งแรงดันในวงจร บอกค่าด้วยแถบสี ไม่มีขั้ว ใส่กลับด้านได้',
    spec: ['ชุดนี้: 220 Ω, 1 kΩ, 10 kΩ ความคลาดเคลื่อน ±5%', 'อ่านแถบสี: 2 แถบแรกเป็นตัวเลข แถบที่ 3 คือจำนวนศูนย์', 'กำลังไฟสูงสุด 0.25 W'],
    esp: '220 Ω ใช้กับ LED ที่ขา GPIO · 10 kΩ ใช้เป็น pull-up/pull-down ของปุ่มกด หรือแบ่งแรงดันกับ LDR',
    warn: 'ถ้ากำลังไฟเกินพิกัด ตัวต้านทานจะร้อนจนไหม้ ควรคำนวณ P = I² × R ก่อนเลือกใช้',
    build() {
      const g = new T.Group(), fh = K.foam(g, 3.0, 2.0);
      const vals = [220, 1000, 10000];
      vals.forEach((v, i) => K.resistor(g, K.bands(v), 0, fh + 0.5, -0.6 + i * 0.6, { yb: -0.62, lx: 0.55 }));
      return { g, labels: [['220 Ω แดง-แดง-น้ำตาล', [0, fh + 0.7, -0.6]], ['1 kΩ น้ำตาล-ดำ-แดง', [0, fh + 0.7, 0]], ['10 kΩ น้ำตาล-ดำ-ส้ม', [0, fh + 0.7, 0.6]]] };
    },
  });

  def({
    id: 'led', cat: 'basic', name: 'LED 5 มม.', en: '5 mm LEDs (red, yellow, green, blue)',
    desc: 'ไดโอดเปล่งแสง กระแสไหลได้ทางเดียว ขายาวคือขั้วบวก (แอโนด) ขาสั้นและขอบแบนคือขั้วลบ (แคโทด)',
    spec: ['แรงดันตกคร่อม: แดง ~2.0 V, เหลือง/เขียว ~2.1 V, น้ำเงิน ~3.0 V', 'กระแสใช้งาน 10–20 mA', 'ต้องต่อตัวต้านทานจำกัดกระแสเสมอ'],
    esp: 'ESP32 จ่าย 3.3 V: LED แดงใช้ตัวต้านทาน 100–220 Ω · LED น้ำเงินที่ 3.3 V จะสว่างน้อยเพราะแรงดันเหลือแค่ ~0.3 V',
    warn: 'ห้ามต่อ LED ตรงกับแหล่งจ่ายโดยไม่มีตัวต้านทาน กระแสจะสูงจน LED เสีย',
    build() {
      const g = new T.Group(), fh = K.foam(g, 3.6, 1.3);
      const cols = ['#ff2a1a', '#ffc21a', '#1fd655', '#2a6bff'];
      const leds = cols.map((c, i) => K.led5(g, c, -1.2 + i * 0.8, 0, fh - 0.25, { legH: 1.25 }));
      return {
        g,
        labels: [['ขายาว = ขั้วบวก (+)', [-1.33, fh + 0.5, 0]], ['ขอบแบน = ขั้วลบ (−)', [1.5, fh + 1.15, 0]], ['โครงโลหะด้านใน', [-0.4, fh + 1.35, 0]]],
        tick(t, dt, on) { const k = Math.floor(t * 2.5) % 4; leds.forEach((l, i) => l.set(on ? (i === k ? 1 : 0.08) : 0)); },
      };
    },
  });

  def({
    id: 'rgb', cat: 'basic', name: 'LED RGB 4 ขา', en: 'RGB LED, common cathode',
    desc: 'มีหลอด 3 สี (แดง เขียว น้ำเงิน) ในตัวเดียว ผสมความสว่างแต่ละสีให้เกิดสีใหม่ได้',
    spec: ['4 ขา: R, ขาร่วม (ยาวที่สุด), G, B', 'แบบแคโทดร่วม: ขายาวต่อ GND', 'แต่ละสีต้องมีตัวต้านทานของตัวเอง'],
    esp: 'ต่อ R, G, B เข้า GPIO ที่สร้าง PWM ได้ แล้วใช้ analogWrite() หรือ ledcWrite() ปรับความสว่างแต่ละสี',
    warn: 'บางรุ่นเป็นแบบแอโนดร่วม (ขายาวต่อ 3.3 V) ต้องดูให้ดีก่อนต่อ',
    build() {
      const g = new T.Group(), fh = K.foam(g, 1.8, 1.2);
      const l = K.led5(g, '#ffffff', 0, 0, fh - 0.25, { legH: 1.25, diffused: true, legs: [-0.381, -0.127, 0.127, 0.381] });
      const c = new T.Color();
      return { g, labels: [['ขาร่วม (ยาวสุด)', [-0.127, fh + 0.55, 0]], ['R', [-0.381, fh + 0.2, 0]], ['G', [0.127, fh + 0.2, 0]], ['B', [0.381, fh + 0.2, 0]]], tick(t, dt, on) { c.setHSL((t * 0.15) % 1, 1, 0.5); l.set(on ? 1 : 0, c); } };
    },
  });

  def({
    id: 'button', cat: 'basic', name: 'สวิตช์ปุ่มกด', en: 'Tactile push buttons 12×12 and 6×6 mm',
    desc: 'กดแล้ววงจรต่อ ปล่อยแล้ววงจรขาด ใช้เป็นอินพุตสั่งงานไมโครคอนโทรลเลอร์',
    spec: ['4 ขา เป็น 2 คู่ที่เชื่อมกันอยู่ภายใน', 'ปุ่มจะเชื่อมสองคู่เข้าหากันเมื่อกด', 'วางคร่อมร่องกลางเบรดบอร์ด'],
    esp: 'ต่อขาหนึ่งเข้า GPIO อีกขาลง GND แล้วตั้ง pinMode(ขา, INPUT_PULLUP) จะอ่านได้ LOW เมื่อกด',
    warn: 'หน้าสัมผัสมีการเด้ง (bounce) ทำให้อ่านค่าได้หลายครั้งในการกดครั้งเดียว ควรหน่วงเวลาหรือเขียนโค้ดกันเด้ง',
    build() {
      const g = new T.Group(), fh = K.foam(g, 3.4, 1.8);
      const tact = (x, s, capCol) => {
        const q = new T.Group(); q.position.set(x, 0, 0); q.scale.setScalar(s); g.add(q);
        const yb = fh / s - 0.2, y0 = yb + 0.3;
        K.rbox(q, 1.2, 0.36, 1.2, 0.04, mat.blkG, 0, y0, 0);
        K.box(q, 1.22, 0.025, 1.22, mat.brushed, 0, y0 + 0.36, 0);
        [-1, 1].forEach((sz) => K.box(q, 0.3, 0.32, 0.025, mat.brushed, 0, y0 + 0.06, sz * 0.62));
        [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => K.box(q, 0.1, 0.45, 0.025, mat.tin, sx * 0.5, yb - 0.15, sz * 0.6)));
        [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([a, b]) => K.cyl(q, 0.06, 0.06, 0.02, M('#2b2b2e', 0.5), a, y0 + 0.385, b, 12));
        const act = new T.Group(); q.add(act);
        K.cyl(act, 0.34, 0.34, 0.14, mat.blk, 0, y0 + 0.385, 0, 32);
        if (capCol) K.lathe(act, [[0, 0], [0.56, 0], [0.57, 0.04], [0.57, 0.27], [0.54, 0.34], [0.46, 0.38], [0, 0.39]], M(capCol, 0.38), 0, y0 + 0.45, 0, 48);
        return act;
      };
      const a1 = tact(-0.75, 1, '#e23a2c'), a2 = tact(1.0, 0.5, null);
      return { g, labels: [['ปุ่ม 12×12 มม. พร้อมฝาครอบ', [-0.75, fh + 1.3, 0]], ['ปุ่ม 6×6 มม.', [1.0, fh + 0.6, 0]]], tick(t, dt, on) { const p = on && t % 1.6 < 0.35; a1.position.y = p ? -0.08 : 0; a2.position.y = on && (t + 0.8) % 1.6 < 0.35 ? -0.06 : 0; } };
    },
  });

  def({
    id: 'pot', cat: 'basic', name: 'โพเทนชิโอมิเตอร์ 10 kΩ', en: 'Rotary potentiometer B10K',
    desc: 'ตัวต้านทานปรับค่าได้ หมุนแกนเพื่อเลื่อนขากลางไปตามแถบความต้านทาน ใช้ทำปุ่มหมุนปรับค่า',
    spec: ['3 ขา: ขาริมสองข้างคือปลายแถบ ขากลางคือขาปรับ (wiper)', 'B = ค่าเปลี่ยนแบบเชิงเส้น', 'หมุนได้ประมาณ 300°'],
    esp: 'ขาริมต่อ 3V3 และ GND ขากลางต่อขาแอนะล็อก เช่น GPIO34 แล้ว analogRead() ได้ค่า 0–4095',
    warn: 'อย่าต่อขาริมเข้า 5 V เพราะขากลางจะส่งแรงดันเกิน 3.3 V เข้า ESP32',
    build() {
      const g = new T.Group(), fh = K.foam(g, 2.4, 2.4), y0 = fh + 0.25;
      K.cyl(g, 0.8, 0.8, 0.12, M('#6b4a2b', 0.6), 0, y0, 0, 48);
      K.cyl(g, 0.81, 0.81, 0.5, mat.brushed, 0, y0 + 0.12, 0, 48);
      K.box(g, 0.25, 0.2, 0.08, mat.brushed, 0.62, y0 + 0.62, 0.25);
      K.text(g, ['B10K'], 0.5, 0.2, -0.32, y0 + 0.62, 0.45, { col: '#4a4d52', k: 0.8, S: 500, metal: 0.8, rough: 0.35 });
      const shaft = new T.Group(); shaft.position.y = y0 + 0.62; g.add(shaft);
      K.cyl(g, 0.36, 0.36, 0.6, mat.brass, 0, y0 + 0.62, 0, 32);
      for (let i = 0; i < 6; i++) K.mesh(g, new T.TorusGeometry(0.365, 0.015, 6, 32), mat.brass, 0, y0 + 0.7 + i * 0.08, 0).rotation.x = PI / 2;
      K.cyl(g, 0.55, 0.55, 0.18, mat.chrome, 0, y0 + 0.66, 0, 6);
      K.cyl(g, 0.58, 0.58, 0.03, mat.chrome, 0, y0 + 0.63, 0, 32);
      const kg = new T.CylinderGeometry(0.3, 0.3, 1.0, 36, 1), pa = kg.attributes.position;
      for (let i = 0; i < 2 * 37; i++) { const k = i % 37 % 2 ? 1.0 : 1.09; pa.setX(i, pa.getX(i) * k); pa.setZ(i, pa.getZ(i) * k); }
      kg.computeVertexNormals();
      K.mesh(shaft, kg, mat.steel, 0, 1.1, 0);
      K.box(shaft, 0.62, 0.12, 0.08, mat.hole, 0, 1.53, 0);
      /* ขาบัดกรีแบนสามขา ยื่นออกจากฐานฟีนอลิก ระยะห่าง 5 มม. แล้วงอลงเสียบ */
      K.box(g, 1.45, 0.12, 0.5, M('#6b4a2b', 0.6), 0, y0, 0.62);
      [-0.5, 0, 0.5].forEach((x) => {
        K.box(g, 0.2, 0.035, 0.55, mat.tin, x, y0 + 0.04, 0.9);
        K.box(g, 0.2, 0.28, 0.035, mat.tin, x, y0 - 0.2, 1.16);
        K.box(g, 0.09, (y0 - 0.2) - (fh - 0.25), 0.035, mat.tin, x, fh - 0.25, 1.16);
        K.cyl(g, 0.045, 0.045, 0.04, mat.hole, x, y0 + 0.03, 0.98, 12);
      });
      return { g, labels: [['แกนหมุนแบบเฟือง', [0, y0 + 2.2, 0]], ['ขากลาง = wiper', [0, fh + 0.15, 1.16]], ['ขาริม', [-0.5, fh + 0.15, 1.16]]], tick(t, dt, on) { if (on) shaft.rotation.y = Math.sin(t * 0.9) * 2.4; } };
    },
  });

  def({
    id: 'caps', cat: 'basic', name: 'ตัวเก็บประจุ', en: 'Electrolytic and ceramic capacitors',
    desc: 'เก็บพลังงานไฟฟ้าไว้ชั่วคราวแล้วปล่อยออกอย่างรวดเร็ว ช่วยกรองไฟให้เรียบและกันสัญญาณรบกวน',
    spec: ['อิเล็กโทรไลต์: มีขั้ว แถบสีอ่อนข้างตัวคือขาลบ', 'เซรามิก "104" = 10 × 10⁴ pF = 100 nF ไม่มีขั้ว', 'หน่วยฟารัด (F) งานทั่วไปใช้ µF และ nF'],
    esp: 'วาง 100 nF ใกล้ขาไฟของเซนเซอร์ และ 100–470 µF คร่อมไฟเลี้ยงเซอร์โวหรือมอเตอร์ ช่วยลดอาการบอร์ดรีเซ็ตเอง',
    warn: 'ต่อขั้วกลับหรือใช้เกินแรงดันที่พิมพ์ไว้ ตัวเก็บประจุอิเล็กโทรไลต์อาจบวมหรือระเบิดได้',
    build() {
      const g = new T.Group(), fh = K.foam(g, 3.8, 1.8);
      const ecap = (x, r, h, label) => {
        const y0 = fh + 0.35;
        const tex = K.draw(512, 256, (c, w, hh) => {
          c.fillStyle = '#18234f'; c.fillRect(0, 0, w, hh);
          c.fillStyle = '#b9c6e3'; c.fillRect(0, 0, 92, hh);
          c.fillStyle = '#18234f'; for (let i = 0; i < 4; i++) c.fillRect(30, 30 + i * 56, 32, 10);
          c.save(); c.translate(430, hh / 2); c.rotate(-PI / 2); c.fillStyle = '#e8c76a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = K.font(40, 700); c.fillText(label[0], 0, -22); c.font = K.font(30, 600); c.fillText(label[1], 0, 22); c.restore();
          c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(0, 0, w, 6);
        });
        const q = new T.Group(); q.position.x = x; q.rotation.y = -0.5; g.add(q);
        const body = K.cyl(q, r, r, h, M('#ffffff', 0.32, 0, { map: tex }), 0, y0, 0, 48, { open: true });
        body.rotation.y = PI;
        K.cyl(q, r * 0.9, r * 0.9, 0.06, M('#2f2f33', 0.7), 0, y0 - 0.02, 0, 32);
        K.torus(q, r * 0.95, 0.035, M('#18234f', 0.35), 0, y0 + h - 0.01, 0);
        K.cyl(q, r * 0.93, r * 0.93, 0.02, mat.alu || mat.brushed, 0, y0 + h - 0.04, 0, 40);
        K.text(q, '', 0.1, 0.1, 0, 0, 0);
        const vt = K.draw(128, 128, (c) => { c.strokeStyle = 'rgba(40,40,40,.55)'; c.lineWidth = 5; c.beginPath(); c.moveTo(64, 20); c.lineTo(64, 108); c.moveTo(20, 64); c.lineTo(108, 64); c.stroke(); });
        K.decal(q, r * 1.4, r * 1.4, K.dmat(vt), 0, y0 + h - 0.02, 0);
        K.lead(q, [[-r * 0.4, fh - 0.2, 0], [-r * 0.4, y0, 0]], 0.03);
        K.lead(q, [[r * 0.4, fh - 0.2, 0], [r * 0.4, y0, 0]], 0.03);
      };
      ecap(-1.15, 0.5, 2.0, ['1000µF', '16V 105°C']);
      ecap(0.1, 0.32, 1.1, ['100µF', '25V']);
      const cer = new T.Group(); cer.position.set(1.25, 0, 0); g.add(cer);
      const d = K.sph(cer, 0.3, M('#c76f2c', 0.28, 0, {}), 0, fh + 0.85, 0, { ws: 40, hs: 24 }); d.scale.set(1, 1, 0.32);
      K.text(cer, '104', 0.36, 0.2, 0, fh + 0.88, 0.1, { vertical: true, col: '#1d1208', k: 0.85, S: 600 });
      [-1, 1].forEach((s) => K.lead(cer, [[s * 0.127, fh - 0.2, 0], [s * 0.127, fh + 0.25, 0], [s * 0.2, fh + 0.35, 0], [s * 0.12, fh + 0.6, 0]], 0.022));
      return { g, labels: [['แถบสีอ่อน = ขาลบ', [-1.4, fh + 1.6, 0.25]], ['ร่องกันระเบิดด้านบน', [-1.15, fh + 2.45, 0]], ['เซรามิก 100 nF', [1.25, fh + 1.3, 0]]] };
    },
  });

  def({
    id: 'diode', cat: 'basic', name: 'ไดโอด', en: 'Diodes 1N4007 and 1N4148',
    desc: 'ยอมให้กระแสไหลทางเดียว จากแอโนดไปแคโทด ขีดสีบนตัวคือด้านแคโทด',
    spec: ['1N4007: ทนกระแส 1 A, 1000 V ใช้งานกำลัง', '1N4148: ไดโอดสัญญาณ สลับเร็ว ทน 200 mA', 'แรงดันตกคร่อมประมาณ 0.7 V'],
    esp: 'ต่อ 1N4007 คร่อมขดลวดรีเลย์หรือมอเตอร์แบบกลับขั้ว (flyback) เพื่อกันแรงดันย้อนกลับทำลายทรานซิสเตอร์และ ESP32',
    warn: 'ใส่กลับด้าน วงจรจะไม่ทำงาน หรือถ้าใช้กันแรงดันย้อนกลับจะลัดวงจรแหล่งจ่าย',
    build() {
      const g = new T.Group(), fh = K.foam(g, 2.4, 1.6);
      const ax = (z, body, band, len, r, legR, glass) => {
        const y = fh + 0.45;
        const m = glass ? K.PH({ color: body, transparent: true, opacity: 0.55, roughness: 0.05, clearcoat: 1 }) : M(body, 0.4);
        K.cylX(g, r, len, m, 0, y, z, 32);
        [-1, 1].forEach((s) => K.sph(g, r, m, s * len / 2, y, z, { ws: 24, hs: 12 }).scale.set(0.25, 1, 1));
        K.cylX(g, r + 0.004, 0.07, M(band, 0.4), len / 2 - 0.1, y, z, 32);
        if (glass) K.cylX(g, 0.04, len * 0.6, mat.tin, 0, y, z, 12);
        [-1, 1].forEach((s) => K.lead(g, [[s * len / 2, y, z], [s * 0.62, y, z], [s * 0.62, fh - 0.2, z]], legR));
      };
      ax(-0.35, '#1a1a1b', '#d9d9d9', 0.52, 0.135, 0.04, false);
      ax(0.4, '#ff8a2a', '#1a1a1a', 0.38, 0.09, 0.025, true);
      K.text(g, '1N4007', 0.3, 0.09, -0.05, fh + 0.585, -0.35, { col: '#cfcfcf', k: 0.8, S: 900 });
      return { g, labels: [['ขีดเทา = แคโทด', [0.16, fh + 0.7, -0.35]], ['1N4148 (แก้ว)', [0, fh + 0.65, 0.4]]] };
    },
  });

  def({
    id: 'transistor', cat: 'basic', name: 'ทรานซิสเตอร์และมอสเฟต', en: 'NPN transistor BC547 · MOSFET IRLZ44N',
    desc: 'สวิตช์อิเล็กทรอนิกส์ ใช้สัญญาณเล็กจากขา GPIO ไปควบคุมโหลดที่กินกระแสมากกว่า',
    spec: ['BC547 (TO-92): NPN ทนกระแสคอลเลกเตอร์ 100 mA ขาเรียง C-B-E เมื่อมองด้านแบน', 'IRLZ44N (TO-220): มอสเฟตแบบ logic-level ขา G-D-S', 'แผ่นโลหะของ TO-220 ใช้ยึดแผ่นระบายความร้อน'],
    esp: 'ขับรีเลย์ด้วย BC547 ผ่านตัวต้านทานเบส 1 kΩ · ขับปั๊มหรือแถบ LED ด้วย IRLZ44N (ต่อ R 10 kΩ จาก Gate ลง GND)',
    warn: 'ที่ 3.3 V มอสเฟตบางรุ่นเปิดได้ไม่เต็มที่และร้อน ควรเลือกรุ่น logic-level และดูค่าในดาต้าชีต',
    build() {
      const g = new T.Group(), fh = K.foam(g, 3.0, 1.6);
      const q = new T.Group(); q.position.set(-0.75, 0, 0); g.add(q);
      const y0 = fh + 0.45;
      K.mesh(q, new T.CylinderGeometry(0.24, 0.24, 0.5, 32, 1, false, PI / 2, PI), mat.chip, 0, y0 + 0.25, 0);
      K.box(q, 0.48, 0.5, 0.01, mat.chip, 0, y0, 0.0);
      K.text(q, ['BC547', 'C 21'], 0.4, 0.3, 0, y0 + 0.28, 0.006, { vertical: true, col: '#a8a8ad', k: 0.72, S: 800 });
      [-0.127, 0, 0.127].forEach((x, i) => K.lead(q, [[x, fh - 0.2, -0.08], [x, fh + 0.1, -0.08], [x * (i === 1 ? 1 : 0.9), y0, -0.08]], 0.022));
      const m = new T.Group(); m.position.set(0.75, 0, 0); g.add(m);
      const b0 = fh + 0.55;
      K.rbox(m, 1.0, 0.9, 0.45, 0.03, mat.chip, 0, b0, 0.05);
      K.box(m, 1.0, 1.35, 0.13, mat.tin, 0, b0 + 0.2, -0.22);
      K.cylZ(m, 0.18, 0.16, mat.hole, 0, b0 + 1.2, -0.22, 24);
      K.text(m, ['IRLZ44N', 'MOSFET'], 0.85, 0.42, 0, b0 + 0.5, 0.281, { vertical: true, col: '#a8a8ad', k: 0.62, S: 600 });
      [-0.254, 0, 0.254].forEach((x) => { K.box(m, 0.14, 0.25, 0.05, mat.tin, x, b0 - 0.25, 0.05); K.box(m, 0.08, 0.8, 0.04, mat.tin, x, fh - 0.2, 0.05); });
      return { g, labels: [['C · B · E', [-0.75, y0 + 0.75, 0]], ['G · D · S', [0.75, b0 + 0.95, 0.3]], ['แผ่นระบายความร้อน', [0.75, b0 + 1.6, -0.22]]] };
    },
  });

  def({
    id: 'bulb', cat: 'basic', name: 'หลอดไส้พร้อมขั้ว', en: '6 V incandescent bulb, E10 holder',
    desc: 'หลอดไฟแบบมีไส้ ใช้สาธิตวงจรอนุกรม–ขนาน ความสว่างเปลี่ยนตามกำลังไฟที่ได้รับ',
    spec: ['หลอด 6 V 0.3 A (ประมาณ 1.8 W)', 'ขั้วเกลียว E10 พร้อมสกรูขันสายไฟ', 'ไส้ทังสเตนร้อนจนเปล่งแสง'],
    esp: 'กินกระแสเกินขา GPIO จะจ่ายได้ ถ้าจะควบคุมด้วย ESP32 ต้องผ่านทรานซิสเตอร์หรือรีเลย์',
    warn: 'หลอดร้อนขณะใช้งาน อย่าจับทันทีหลังปิดไฟ',
    build() {
      const g = new T.Group();
      K.rbox(g, 2.8, 0.25, 1.9, 0.08, M('#ece9e1', 0.55), 0, 0, 0);
      [-1.05, 1.05].forEach((x) => { K.box(g, 0.5, 0.06, 0.5, mat.brass, x, 0.25, 0); K.cyl(g, 0.17, 0.17, 0.1, mat.brass, x, 0.31, 0, 24); K.box(g, 0.26, 0.02, 0.04, M('#3a2f18', 0.5), x, 0.41, 0); });
      K.cyl(g, 0.62, 0.66, 0.65, M('#f3f1ea', 0.5), 0, 0.25, 0, 48);
      K.cyl(g, 0.5, 0.5, 0.06, M('#2b2b2b', 0.6), 0, 0.88, 0, 40);
      const by = 0.85;
      K.cyl(g, 0.49, 0.49, 0.55, mat.brushed, 0, by, 0, 40);
      for (let i = 0; i < 5; i++) K.mesh(g, new T.TorusGeometry(0.495, 0.03, 8, 40), mat.brushed, 0, by + 0.1 + i * 0.09, 0).rotation.x = PI / 2;
      const glass = K.PH({ color: '#ffffff', transparent: true, opacity: 0.2, roughness: 0.02, clearcoat: 1, metalness: 0, emissive: '#ffd27a', emissiveIntensity: 0, depthWrite: false });
      K.cyl(g, 0.42, 0.47, 0.3, glass, 0, by + 0.55, 0, 40, { open: true });
      K.sph(g, 0.62, glass, 0, by + 1.4, 0, { ws: 48, hs: 32 });
      const fil = M('#3b3b3b', 0.4, 0.2, { emissive: '#ffae42', emissiveIntensity: 0 });
      [-1, 1].forEach((s) => K.tube(g, [[s * 0.08, by + 0.6, 0], [s * 0.12, by + 1.1, 0], [s * 0.2, by + 1.45, 0]], 0.012, mat.steel, { raw: true }));
      K.cyl(g, 0.07, 0.1, 0.25, K.PH({ color: '#ffffff', transparent: true, opacity: 0.5, roughness: 0.1 }), 0, by + 0.75, 0, 16);
      const pts = []; for (let k = 0; k <= 120; k++) { const u = k / 120, a = u * PI * 2 * 9; pts.push([-0.2 + 0.4 * u, by + 1.45 + 0.04 * Math.cos(a), 0.04 * Math.sin(a)]); }
      K.tube(g, pts, 0.008, fil, { raw: true, seg: 300 });
      const h = K.halo(g, '#ffc46b', 3, 0, by + 1.45, 0);
      return { g, labels: [['ไส้หลอด', [0, by + 1.55, 0]], ['ขั้วเกลียว E10', [0.5, by + 0.3, 0]], ['สกรูขันสายไฟ', [1.05, 0.45, 0]]], tick(t, dt, on) { const b = on ? 0.85 + 0.05 * Math.sin(t * 30) : 0; fil.emissiveIntensity = b * 6; glass.emissiveIntensity = b * 0.25; h.material.opacity = b * 0.8; } };
    },
  });
})();
