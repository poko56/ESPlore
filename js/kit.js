/* kit.js : เครื่องมือสร้างชิ้นส่วน 3D ที่ทุกโมเดลใช้ร่วมกัน (หน่วย 1 = 1 ซม., แกน y ชี้ขึ้น) */
(function () {
  'use strict';
  const T = THREE;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;
  const PI = Math.PI;
  const K = (window.K = { T, PI });

  /* ---------- วัสดุ ---------- */
  const M = (K.M = (color, rough = 0.5, metal = 0, o) =>
    new T.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, o || {})));
  K.PH = (o) => new T.MeshPhysicalMaterial(o);
  K.mat = {
    gold: M('#e3b65c', 0.24, 1),
    tin: M('#b8bcc2', 0.32, 1),
    steel: M('#aab0b8', 0.36, 1),
    chrome: M('#eef1f4', 0.14, 1),
    brushed: M('#c9cdd2', 0.32, 1),
    brass: M('#caa04a', 0.3, 1),
    copper: M('#c97b4b', 0.32, 1),
    blk: M('#1d1d20', 0.55),
    blkG: M('#121214', 0.28),
    chip: M('#151517', 0.42),
    hdr: M('#18181b', 0.5),
    hole: M('#050505', 0.95),
    wht: M('#f1f0ec', 0.55),
    ivory: M('#ebe4d2', 0.6),
    gry: M('#6a6e75', 0.55),
    red: M('#c9231d', 0.45),
    blkWire: M('#202124', 0.45),
  };
  K.wire = {
    red: M('#d22b22', 0.42), black: M('#1e1f22', 0.45), yellow: M('#f2c418', 0.42), green: M('#1f9a4a', 0.42),
    blue: M('#2160d8', 0.42), orange: M('#f07a1a', 0.42), brown: M('#6e3c1e', 0.45), white: M('#f2f2ef', 0.45),
  };

  /* ---------- ตัวช่วยวาง mesh (y คือ "ฐาน" ของชิ้น) ---------- */
  const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
  K.sh = sh;
  K.mesh = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = sh(new T.Mesh(geo, mat)); m.position.set(x, y, z); if (p) p.add(m); return m; };
  K.box = (p, w, h, d, mat, x = 0, y = 0, z = 0) => K.mesh(p, new T.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
  K.rbox = (p, w, h, d, r, mat, x = 0, y = 0, z = 0, seg = 3) => {
    r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
    const g = T.RoundedBoxGeometry && r > 0.002 ? new T.RoundedBoxGeometry(w, h, d, seg, r) : new T.BoxGeometry(w, h, d);
    return K.mesh(p, g, mat, x, y + h / 2, z);
  };
  K.cyl = (p, rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 32, o = {}) =>
    K.mesh(p, new T.CylinderGeometry(rt, rb, h, seg, 1, !!o.open, o.ts || 0, o.tl || PI * 2), mat, x, y + h / 2, z);
  K.cylX = (p, r, len, mat, x = 0, y = 0, z = 0, seg = 24, r2) => { const m = K.mesh(p, new T.CylinderGeometry(r, r2 ?? r, len, seg), mat, x, y, z); m.rotation.z = PI / 2; return m; };
  K.cylZ = (p, r, len, mat, x = 0, y = 0, z = 0, seg = 24, r2) => { const m = K.mesh(p, new T.CylinderGeometry(r, r2 ?? r, len, seg), mat, x, y, z); m.rotation.x = PI / 2; return m; };
  K.sph = (p, r, mat, x = 0, y = 0, z = 0, o = {}) =>
    K.mesh(p, new T.SphereGeometry(r, o.ws || 32, o.hs || 16, 0, PI * 2, o.t0 || 0, o.tl || PI), mat, x, y, z);
  K.lathe = (p, pts, mat, x = 0, y = 0, z = 0, seg = 40) =>
    K.mesh(p, new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), seg), mat, x, y, z);
  K.torus = (p, R, r, mat, x = 0, y = 0, z = 0, seg = 48) => { const m = K.mesh(p, new T.TorusGeometry(R, r, 10, seg), mat, x, y, z); m.rotation.x = PI / 2; return m; };
  K.extrude = (p, shape, depth, mat, o = {}) => {
    const g = new T.ExtrudeGeometry(shape, Object.assign({ depth, bevelEnabled: false, curveSegments: 32 }, o));
    g.rotateX(-PI / 2); // ให้ความหนาชี้ขึ้นแกน y
    return K.mesh(p, g, mat);
  };
  K.rrShape = (w, d, r, cx = 0, cz = 0) => {
    const s = new T.Shape(), x = cx - w / 2, y = -cz - d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };

  /* ---------- สายไฟ / ขาอุปกรณ์ ---------- */
  K.round = (pts, r = 0.12) => {
    const v = pts.map((q) => new T.Vector3(q[0], q[1], q[2]));
    if (v.length < 3) return v;
    const o = [v[0]];
    for (let i = 1; i < v.length - 1; i++) {
      const a = v[i - 1], b = v[i], c = v[i + 1];
      const d1 = b.clone().sub(a), d2 = c.clone().sub(b);
      const k = Math.min(r, d1.length() / 2.05, d2.length() / 2.05);
      o.push(b.clone().sub(d1.normalize().multiplyScalar(k)), b.clone().add(d2.normalize().multiplyScalar(k)));
    }
    o.push(v[v.length - 1]);
    return o;
  };
  K.tube = (p, pts, r, mat, o = {}) => {
    const v = o.raw ? pts.map((q) => new T.Vector3(q[0], q[1], q[2])) : K.round(pts, o.bend ?? Math.max(r * 2.5, 0.06));
    const c = new T.CatmullRomCurve3(v, false, o.raw ? 'catmullrom' : 'centripetal', 0.5);
    const m = K.mesh(p, new T.TubeGeometry(c, o.seg || Math.max(24, v.length * 12), r, o.rs || 10, false), mat);
    if (o.caps) [0, 1].forEach((u) => { const q = c.getPointAt(u); K.sph(p, r, mat, q.x, q.y, q.z, { ws: 10, hs: 8 }); });
    m.userData.curve = c;
    return m;
  };
  K.lead = (p, pts, r = 0.023) => K.tube(p, pts, r, K.mat.tin, { bend: 0.07 });

  /* ---------- texture จาก canvas ---------- */
  K.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  K.tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  K.draw = (w, h, fn, srgb = true) => { const c = K.canvas(w, h), x = c.getContext('2d'); fn(x, w, h); const t = K.tex(c, srgb); t.userData.ctx = x; t.userData.redraw = (f) => { f(x, w, h); t.needsUpdate = true; }; return t; };
  K.font = (px, w = 600, fam) => `${w} ${Math.max(1, Math.round(px))}px ${fam === 'mono' ? '"IBM Plex Mono",monospace' : '"IBM Plex Sans Thai","IBM Plex Sans",Arial,sans-serif'}`;
  K.dmat = (tex, o = {}) => new T.MeshStandardMaterial(Object.assign({ map: tex, transparent: true, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o));
  /* แผ่นแปะแนวนอน (หันขึ้น) */
  K.decal = (p, w, d, mat, x = 0, y = 0, z = 0, rot = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.set(-PI / 2, 0, rot); m.position.set(x, y + 0.002, z); m.receiveShadow = true; if (p) p.add(m); return m; };
  /* แผ่นแปะแนวตั้ง หันทิศ +z แล้วหมุนรอบแกน y ได้ */
  K.face = (p, w, h, mat, x = 0, y = 0, z = 0, ry = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; if (p) p.add(m); return m; };
  /* ข้อความบนชิ้นส่วน */
  K.text = (p, lines, w, d, x, y, z, o = {}) => {
    const S = o.S || 400, W = Math.ceil(w * S), H = Math.ceil(d * S);
    const tex = K.draw(W, H, (c) => {
      if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, W, H); }
      c.fillStyle = o.col || '#e8e8e8'; c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
      const L = [].concat(lines), lh = H / L.length;
      L.forEach((s, i) => { c.font = K.font(lh * (o.k || 0.7), o.w || 600, o.fam); c.fillText(s, o.align === 'left' ? 4 : W / 2, lh * (i + 0.55)); });
    });
    const mt = K.dmat(tex, { roughness: o.rough ?? 0.5, metalness: o.metal || 0 });
    return o.vertical ? K.face(p, w, d, mt, x, y, z, o.ry || 0) : K.decal(p, w, d, mt, x, y, z, o.rot || 0);
  };

  /* ---------- แผ่นวงจรพิมพ์ (PCB) พร้อมลายทองแดง silkscreen และแพดทอง ---------- */
  K.pcb = (p, w, d, o = {}) => {
    const t = o.t || 0.16, S = o.S || 160, W = Math.ceil(w * S), H = Math.ceil(d * S), y = o.y || 0;
    const cc = K.canvas(W, H), mc = K.canvas(W, H), c = cc.getContext('2d'), m = mc.getContext('2d');
    const base = o.color || '#1d5fb8';
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    // เนื้อแผ่นมีจุดด่างเล็กน้อยให้ดูเหมือนจริง
    c.globalAlpha = 0.05;
    for (let i = 0; i < (W * H) / 900; i++) { c.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    c.globalAlpha = 1;
    m.fillStyle = '#000'; m.fillRect(0, 0, W, H);
    const X = (x) => (x + w / 2) * S, Y = (z) => (z + d / 2) * S;
    const silk = o.silk || '#f2f2ee', pad = o.pad || '#dcb35c';
    const P = {
      c, m, X, Y, S, w, d,
      trace(pts, wd = 0.022, col) { c.save(); c.strokeStyle = col || o.trace || 'rgba(255,255,255,.075)'; c.lineWidth = wd * S; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); c.stroke(); c.restore(); },
      fill(pts, col) { c.save(); c.fillStyle = col || o.trace || 'rgba(255,255,255,.06)'; c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); c.closePath(); c.fill(); c.restore(); },
      pad(x, z, r = 0.075, hole = 0.035, sq) {
        [c, m].forEach((k, i) => {
          k.fillStyle = i ? '#fff' : pad; k.beginPath();
          if (sq) k.rect(X(x) - r * S, Y(z) - r * S, 2 * r * S, 2 * r * S); else k.arc(X(x), Y(z), r * S, 0, 7);
          k.fill();
          if (hole) { k.fillStyle = i ? '#000' : '#17130c'; k.beginPath(); k.arc(X(x), Y(z), hole * S, 0, 7); k.fill(); }
        });
      },
      spad(x, z, pw, pd, col) { [c, m].forEach((k, i) => { k.fillStyle = i ? '#fff' : col || pad; k.fillRect(X(x - pw / 2), Y(z - pd / 2), pw * S, pd * S); }); },
      txt(s, x, z, size = 0.1, q = {}) { c.save(); c.translate(X(x), Y(z)); c.rotate(q.rot || 0); c.fillStyle = q.col || silk; c.font = K.font(size * S, q.w || 600, q.fam); c.textAlign = q.align || 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore(); },
      line(pts, wd = 0.014, col) { c.save(); c.strokeStyle = col || silk; c.lineWidth = wd * S; c.lineCap = 'round'; c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); c.stroke(); c.restore(); },
      rect(x, z, rw, rd, wd = 0.014, col) { c.save(); c.strokeStyle = col || silk; c.lineWidth = wd * S; c.strokeRect(X(x - rw / 2), Y(z - rd / 2), rw * S, rd * S); c.restore(); },
      circ(x, z, r, wd = 0.014, col, fillc) { c.save(); c.beginPath(); c.arc(X(x), Y(z), r * S, 0, 7); if (fillc) { c.fillStyle = fillc; c.fill(); } else { c.strokeStyle = col || silk; c.lineWidth = wd * S; c.stroke(); } c.restore(); },
      mhole(x, z, r = 0.16) { P.pad(x, z, r + 0.07, r); },
    };
    if (o.draw) o.draw(P);
    const top = new T.MeshStandardMaterial({ map: K.tex(cc), metalnessMap: K.tex(mc, false), metalness: 1, roughness: o.rough ?? 0.36 });
    const side = M(o.edge || new T.Color(base).multiplyScalar(0.7), 0.7);
    const mesh = sh(new T.Mesh(new T.BoxGeometry(w, t, d), [side, side, top, side, side, side]));
    mesh.position.set(o.x || 0, y + t / 2, o.z || 0);
    p.add(mesh);
    return { mesh, top: y + t, P };
  };

  /* ---------- ก้างปลา (pin header) : ขาเรียงตามแกน x ---------- */
  const pinGeo = new T.BoxGeometry(0.064, 1, 0.064);
  K.header = (p, n, o = {}) => {
    const pitch = 0.254, rows = o.rows || 1, g = new T.Group();
    g.position.set(o.x || 0, o.y || 0, o.z || 0);
    g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    p.add(g);
    const L = n * pitch, D = rows * pitch, sp = o.sp ?? 0.25, up = o.up ?? 0.6, dn = o.dn ?? 0.3;
    const bodyH = o.female ? 0.85 : sp;
    K.rbox(g, L, bodyH, D, 0.012, o.body || K.mat.hdr, 0, 0, 0, 2);
    const top = o.female ? bodyH : bodyH + up;
    const im = new T.InstancedMesh(pinGeo, o.pinMat || K.mat.gold, n * rows);
    const q = new T.Matrix4(), pos = new T.Vector3(), sc = new T.Vector3(1, top + dn, 1), rot = new T.Quaternion();
    const at = (i, r) => [-L / 2 + pitch / 2 + i * pitch, (r - (rows - 1) / 2) * pitch];
    let k = 0;
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const [x, z] = at(i, r); pos.set(x, (top - dn) / 2, z); q.compose(pos, rot, sc); im.setMatrixAt(k++, q); }
    im.castShadow = im.receiveShadow = true;
    g.add(im);
    if (o.female) {
      const hm = new T.InstancedMesh(new T.BoxGeometry(0.1, 0.01, 0.1), K.mat.hole, n * rows);
      k = 0;
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const [x, z] = at(i, r); q.makeTranslation(x, bodyH + 0.004, z); hm.setMatrixAt(k++, q); }
      g.add(hm);
    }
    return { g, pin: (i, r = 0) => { const [x, z] = at(i, r); return new T.Vector3(x, -dn, z); } };
  };
  /* จุดบัดกรีบนแพด */
  K.solder = (p, pts, y, r = 0.07) => {
    const im = new T.InstancedMesh(new T.ConeGeometry(r, 0.07, 12), K.mat.tin, pts.length), q = new T.Matrix4();
    pts.forEach((v, i) => { q.makeTranslation(v[0], y + 0.035, v[1]); im.setMatrixAt(i, q); });
    im.castShadow = true; p.add(im); return im;
  };

  /* ---------- อุปกรณ์ SMD เล็กๆ บนบอร์ด ---------- */
  const smdBody = { r: M('#1b1b1c', 0.5), c: M('#b8a074', 0.55), cy: M('#c7a64a', 0.5), l: M('#f3f3ef', 0.4) };
  K.smd = (p, x, y, z, kind = 'r', ry = 0, s = 1) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); p.add(g);
    const bw = kind === 'big' ? 0.32 : 0.16, bd = kind === 'big' ? 0.16 : 0.08, bh = kind === 'c' ? 0.07 : 0.05;
    K.box(g, bw - 0.06, bh, bd, kind === 'c' ? smdBody.c : kind === 'cy' ? smdBody.cy : smdBody.r, 0, 0, 0);
    K.box(g, 0.03, bh + 0.004, bd + 0.004, K.mat.tin, -bw / 2 + 0.015, 0, 0);
    K.box(g, 0.03, bh + 0.004, bd + 0.004, K.mat.tin, bw / 2 - 0.015, 0, 0);
    return g;
  };
  /* LED SMD ที่เรืองแสงได้ */
  K.smdLed = (p, x, y, z, color, ry = 0) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
    K.box(g, 0.16, 0.035, 0.09, smdBody.l, 0, 0, 0);
    const mt = K.PH({ color, emissive: color, emissiveIntensity: 0, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.85 });
    K.box(g, 0.11, 0.035, 0.09, mt, 0, 0.035, 0);
    const h = K.halo(g, color, 0.5, 0, 0.09, 0);
    return { g, set(b) { mt.emissiveIntensity = b * 3; h.material.opacity = b * 0.85; } };
  };
  /* ชิป IC: QFN/SOIC/SOT พร้อมข้อความ */
  K.ic = (p, w, d, h, x, y, z, o = {}) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; p.add(g);
    K.rbox(g, w, h, d, Math.min(0.02, h / 3), o.mat || K.mat.chip, 0, o.lift || 0, 0, 2);
    const n = o.legs || 0;
    if (n) {
      const pitch = o.pitch || 0.127, L = (n - 1) * pitch;
      for (let i = 0; i < n; i++) [-1, 1].forEach((s) => {
        const lx = -L / 2 + i * pitch;
        K.box(g, 0.04, 0.025, 0.09, K.mat.tin, lx, (o.lift || 0) + h * 0.35, s * (d / 2 + 0.03));
        K.box(g, 0.04, 0.02, 0.07, K.mat.tin, lx, 0, s * (d / 2 + 0.08));
      });
    }
    if (o.label) K.text(g, o.label, w * 0.9, d * 0.6, 0, (o.lift || 0) + h, 0, { col: o.col || '#9b9ba0', k: 0.62, S: 900, rough: 0.6 });
    if (o.dot !== false) K.cyl(g, 0.025, 0.025, 0.004, K.M('#3a3a3e', 0.4), -w / 2 + 0.07, (o.lift || 0) + h, -d / 2 + 0.07, 12);
    return g;
  };

  /* ---------- โฟมกันไฟฟ้าสถิตสำหรับเสียบอุปกรณ์ ---------- */
  const foamTex = K.draw(256, 256, (c) => {
    c.fillStyle = '#3b3c40'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 30 + Math.random() * 45 | 0; c.fillStyle = `rgb(${v},${v},${v + 3})`; const r = Math.random() * 2.4; c.beginPath(); c.arc(Math.random() * 256, Math.random() * 256, r, 0, 7); c.fill(); }
  });
  foamTex.wrapS = foamTex.wrapT = T.RepeatWrapping; foamTex.repeat.set(2, 2);
  const foamMat = M('#ffffff', 0.97, 0, { map: foamTex, bumpMap: foamTex, bumpScale: 0.015 });
  /* K.BARE = true ใช้ตอนสร้างชิ้นส่วนสำหรับแซนด์บ็อกซ์: ไม่มีโฟมรอง ขาจะเสียบลงเบรดบอร์ดแทน */
  K.foam = (p, w, d, h = 0.45, x = 0, z = 0) => { if (K.BARE) return 0; K.rbox(p, w, h, d, 0.06, foamMat, x, 0, z, 2); return h; };

  /* ---------- แสงเรือง / คลื่น ---------- */
  K.haloTex = K.draw(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,.6)'); g.addColorStop(0.55, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  K.halo = (p, color, size = 1, x = 0, y = 0, z = 0) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    s.scale.setScalar(size); s.position.set(x, y, z); s.userData.nopick = true; s.raycast = () => {}; p.add(s); return s;
  };
  K.ripples = (p, o = {}) => {
    const n = o.n || 3, ms = [];
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(new T.RingGeometry(o.inner ?? 0.95, 1, 72, 1, o.ts || 0, o.tl || PI * 2), new T.MeshBasicMaterial({ color: o.color || '#5cb0ff', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
      m.position.set(o.x || 0, o.y || 0, o.z || 0);
      if (o.axis === 'y') m.rotation.x = -PI / 2; else if (o.axis === 'x') m.rotation.y = PI / 2;
      if (o.rot) m.rotation.z = o.rot;
      m.raycast = () => {}; m.userData.nopick = true; p.add(m); ms.push(m);
    }
    const max = o.max || 2, sp = o.speed || 0.6, mv = o.move || null;
    return {
      tick(t, on) {
        ms.forEach((m, i) => {
          const k = (t * sp + i / n) % 1;
          m.visible = on; if (!on) return;
          m.scale.setScalar((o.min ?? 0.15) + k * max);
          m.material.opacity = Math.sin(k * PI) * (o.alpha || 0.6);
          if (mv) m.position.set((o.x || 0) + mv[0] * k, (o.y || 0) + mv[1] * k, (o.z || 0) + mv[2] * k);
        });
      },
    };
  };

  /* ตั้งชิ้นงานที่สร้างแบบนอนให้ยืนขึ้น (ด้านบน PCB หันเข้าหาผู้ชม +z, ขอบ +z เดิมกลายเป็นด้านล่าง) */
  /* ขาก้างปลางอฉาก (right-angle header): ขาลอดรูแพดลงไปใต้บอร์ด งอ 90° แล้วพุ่งออกนอกขอบบอร์ด
     x,z = ตำแหน่งแพดแถวกลาง (แถวเรียงตามแกน z) · y = ผิวบนบอร์ด · ry หมุนทิศที่ขาพุ่งออก (0 = +x)
     under = ตัวพลาสติกอยู่ใต้บอร์ด (ขาโผล่ทะลุขึ้นมาด้านบนพร้อมจุดบัดกรี) */
  K.headerRA = (p, n, o = {}) => {
    const pitch = 0.254, t = o.t ?? 0.16, len = o.len ?? 0.6, tail = o.tail ?? 0.2, hc = 0.127, xs = 0.13, pw = 0.064;
    const outer = new T.Group(); outer.position.set(o.x || 0, (o.y || 0) - (o.under ? t : 0), o.z || 0); outer.rotation.y = o.ry || 0; p.add(outer);
    const g = new T.Group(); if (o.under) g.rotation.x = PI; outer.add(g);
    const pm = o.pinMat || K.mat.gold, L = n * pitch, end = xs + 0.25 + len;
    K.rbox(g, 0.25, 0.25, L, 0.012, o.body || K.mat.hdr, xs + 0.125, 0, 0, 2);
    for (let i = 0; i < n; i++) {
      const z = -L / 2 + pitch / 2 + i * pitch;
      K.box(g, pw, hc + pw / 2 + t + tail, pw, pm, 0, -t - tail, z);
      K.box(g, end - pw / 2, pw, pw, pm, (end + pw / 2) / 2, hc - pw / 2, z);
      K.cyl(g, 0.085, 0.034, 0.09, K.mat.tin, 0, -t - 0.09, z, 12);
      K.cyl(g, 0.045, 0.045, 0.012, pm, 0, 0, z, 12);
    }
    return { g: outer, tip: (i) => new T.Vector3(end, hc, -L / 2 + pitch / 2 + i * pitch) };
  };
  K.upright = (inner, bottomZ, lift = 0) => { inner.rotation.x = PI / 2; inner.position.y = bottomZ + lift; return inner; };
})();
