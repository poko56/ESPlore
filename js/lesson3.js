/* lesson3.js : บทที่ 3 กล่องอะไหล่ของร้าน — อุปกรณ์อิเล็กทรอนิกส์ แถบสี ขั้วอุปกรณ์ และไฟติดเองตอนค่ำ */
(function () {
  'use strict';
  const { H, A, P } = PROG.at;
  /* ---------- วงจรในบทนี้ ----------
     tray : อะไหล่ 9 ชิ้นวางเรียงบนเบรดบอร์ด (ไม่ต่อไฟ) ไว้สำรวจและฝึกอ่านค่า
     rev  : ถ่าน 3V → R 100 Ω (b22–b26) → LED ใส่กลับขั้ว (d27 ขายาว, d26 ขาสั้น) → ราง −
     night: ไฟติดเองตอนมืด  ราง + → R 100 Ω (+F22–c22) → LED d22–d23 → สาย a23→a29 → C ของ BC547 (d29 d30 d31 = C B E)
            ขา B (คอลัมน์ 30) ← R 100 kΩ จากราง + (+F30–c30) · LDR คร่อม B กับ E (b30–b31) · E → ราง − (a31→−F31)
     รางไฟไม่มีรูที่คอลัมน์ 8 14 20 26 32 38 44 50 56 */
  const DAY = { light: 80 };
  const BAT = [{ uid: 1, id: 'aa', at: [-9, 7], rot: 0, p: { cond: 'new' } }];
  const BATW = [{ a: P(1, 0), b: H('+F', 16), col: 'red' }, { a: P(1, 1), b: H('-F', 15), col: 'black' }];
  const tray = () => ({
    v: 1, vsel: '3V3', code: '', env: DAY,
    parts: [
      { uid: 11, id: 'resistor', at: A('c', 5), rot: 0, p: { r: 220 } },
      { uid: 12, id: 'resistor', at: A('h', 5), rot: 0, p: { r: 10000 } },
      { uid: 13, id: 'led', at: A('d', 13), rot: 0, p: { c: 'red' } },
      { uid: 14, id: 'diode', at: A('c', 18), rot: 0, p: {} },
      { uid: 15, id: 'button', at: A('e', 27), rot: 0, p: {} },
      { uid: 16, id: 'pot', at: A('c', 35), rot: 0, p: { pos: 50 } },
      { uid: 17, id: 'ldr', at: A('c', 43), rot: 0, p: {} },
      { uid: 18, id: 'bc547', at: A('c', 48), rot: 0, p: {} },
      { uid: 19, id: 'buzzer', at: A('c', 54), rot: 0, p: {} },
    ],
    wires: [],
  });
  const rev = () => ({
    v: 1, vsel: '3V3', code: '', env: DAY,
    parts: [...BAT, { uid: 2, id: 'resistor', at: A('b', 22), rot: 0, p: { r: 100 } }, { uid: 3, id: 'led', at: A('d', 27), rot: 2, p: { c: 'red' } }],
    wires: [...BATW, { a: H('+F', 21), b: H('a', 22), col: 'red' }, { a: H('a', 27), b: H('-F', 28), col: 'black' }],
  });
  const night = (full) => () => ({
    v: 1, vsel: '3V3', code: '', env: DAY,
    parts: [
      ...BAT,
      { uid: 2, id: 'resistor', at: A('+F', 22), rot: 1, p: { r: 100 } },
      { uid: 3, id: 'led', at: A('d', 22), rot: 0, p: { c: 'yellow' } },
      { uid: 4, id: 'bc547', at: A('d', 29), rot: 0, p: {} },
      ...(full ? [{ uid: 5, id: 'resistor', at: A('+F', 30), rot: 1, p: { r: 100000 } }, { uid: 6, id: 'ldr', at: A('b', 30), rot: 0, p: {} }] : []),
    ],
    wires: [...BATW, { a: H('a', 23), b: H('a', 29), col: 'green' }, { a: H('a', 31), b: H('-F', 31), col: 'black' }],
  });

  /* ---------- ตัวช่วย ---------- */
  const nd = (L, id) => { const t = L.term(id); return t ? L.nodeOf(t.base) : null; };
  const across = (L, a, b) => { const m = L.meterVal(); return !!m.on && m.rn != null && m.rn === nd(L, a) && m.bn === nd(L, b); };
  const either = (L, a, b) => across(L, a, b) || across(L, b, a);
  const cur = (L, u) => (L.parts.has(u) ? Math.abs(L.In(u) || 0) : 0);
  const all = (L, id) => [...L.parts.values()].filter((p) => p.id === id);
  const litAny = (L, ex = []) => all(L, 'led').filter((p) => !ex.includes(p.uid)).map((p) => cur(L, p.uid)).reduce((a, b) => Math.max(a, b), 0);
  const pressed = (L) => all(L, 'button').some((p) => p.st.pressed);
  const lightEl = () => document.querySelector('[data-env="light"]');
  const setLight = (v) => { const el = lightEl(); if (el) { el.value = v; el.dispatchEvent(new Event('input')); } };
  const light = () => { const el = lightEl(); return el ? +el.value : 60; };
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const pins = (L, p) => p.def.pins.map((_, i) => nd(L, P(p.uid, i)));
  const BASE = (L) => nd(L, H('c', 30)), EMIT = (L) => nd(L, H('c', 31)), VP = (L) => nd(L, H('+F', 40));
  const ldrOk = (L) => all(L, 'ldr').some((p) => same(pins(L, p), [BASE(L), EMIT(L)]));
  const rpOk = (L) => all(L, 'resistor').some((p) => p.p.r === 100000 && same(pins(L, p), [VP(L), BASE(L)]));
  const top = (L, u, y = 1.9) => { const p = L.parts.get(u); return p ? p.g.position.clone().setY(y) : new L.T.Vector3(0, y, 0); };
  const leg = (L, u, i, y = 0.9) => L.term(P(u, i)).pos.clone().setY(y);
  const near = (u, w = 1.7) => (L) => { const p = L.parts.get(u).g.position; return [[p.x - w, 0.9, p.z + 1.2], [p.x + w, 0.9, p.z + 1.2], [p.x - w, 1.8, p.z - 1.2], [p.x + w, 1.8, p.z - 1.2]]; };
  const f1 = (v) => (v == null || !isFinite(v) ? '–' : (+v).toFixed(1));

  /* มุมกล้อง */
  const CAM_T = { frame: [[-7.6, 0.9, 1.8], [7.4, 0.9, 1.8], [-7.6, 1.6, -1.8], [7.4, 1.6, -1.8]] };
  const CAM_N = { frame: [[-11.5, 0, 8.6], [-11.5, 0, 5.4], [0.2, 1.5, 2.4], [0.2, 1.5, -0.6], [-4.5, 1, -0.6]] };
  const CAM_NC = { frame: [[-3.8, 0.9, 3.2], [1.0, 0.9, 3.2], [-3.8, 2.2, -0.6], [1.0, 2.2, -0.6]] };
  const CAM_R = { frame: [[-11.5, 0, 8.6], [-11.5, 0, 5.4], [-1.4, 1.5, 2.4], [-1.4, 1.5, -0.4]] };
  const CAM_MR = { frame: [[-7.6, 0.9, 1.8], [-4.5, 0.9, -1.8], [18.5, 4, -2.8], [18.5, 0, 7.2]] };
  const CAM_W = { frame: [[-11.5, 0, 8.6], [-11.5, 0, 5.4], [8, 1.5, 2.4], [8, 1.5, -1.6], [-4.5, 1, -1.6]] };

  /* ---------- ภาพประกอบ ---------- */
  const OR = '#f47b20';
  const RC = { black: '#1b1b1b', brown: '#7a4a21', red: '#d42a1e', orange: '#f08a1c', yellow: '#f2cf1f', green: '#2f9e44', blue: '#2563eb', violet: '#7c3aed', grey: '#8a8a8a', white: '#f4f4f4', gold: '#c9a227' };
  const TH = { black: 'ดำ', brown: 'น้ำตาล', red: 'แดง', orange: 'ส้ม', yellow: 'เหลือง', green: 'เขียว', blue: 'น้ำเงิน', violet: 'ม่วง', grey: 'เทา', white: 'ขาว' };
  const ORDER = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
  const rsv = (b) => `<svg viewBox="0 0 200 50" width="200" height="50" role="img" aria-label="ตัวต้านทานแถบ ${b.map((c) => TH[c]).join(' ')} ทอง"><path d="M4 25H40M160 25H196" stroke="#9aa0a6" stroke-width="4"/><rect x="40" y="10" width="120" height="30" rx="12" fill="#e9d3a8"/>${b.map((c, i) => `<rect x="${58 + i * 18}" y="10" width="9" height="30" fill="${RC[c]}"/>`).join('')}<rect x="136" y="10" width="9" height="30" fill="${RC.gold}"/></svg>`;
  const COLOR = `<h4>รหัสสี 0–9</h4><svg viewBox="0 0 320 84" role="img" aria-label="ดำ 0 น้ำตาล 1 แดง 2 ส้ม 3 เหลือง 4 เขียว 5 น้ำเงิน 6 ม่วง 7 เทา 8 ขาว 9">${ORDER.map((c, i) => `<rect x="${6 + i * 31}" y="8" width="26" height="26" rx="4" fill="${RC[c]}" stroke="currentColor" stroke-opacity=".3"/><text x="${19 + i * 31}" y="52" font-size="14" text-anchor="middle" fill="currentColor" font-weight="700">${i}</text><text x="${19 + i * 31}" y="70" font-size="9" text-anchor="middle" fill="currentColor">${TH[c]}</text>`).join('')}</svg>`;
  const EX = (b, eq) => `<h4>อ่านแถบสี</h4>${rsv(b)}<p style="font:700 15px 'IBM Plex Mono',monospace;color:${OR}">${eq}</p>`;
  const LEDR = `<h4>หาค่า R ของ LED</h4><p style="font:700 17px 'IBM Plex Mono',monospace">R = (V<sub>จ่าย</sub> − V<sub>LED</sub>) ÷ I</p><p>ถ่าน 3 V · LED แดง 2 V · ต้องการ 10 mA</p><p style="font:700 15px 'IBM Plex Mono',monospace;color:${OR}">(3 − 2) ÷ 0.01 = 100 Ω</p>`;
  const POLAR = `<h4>ชิ้นไหนมีขั้ว</h4><p><b>มีขั้ว</b> LED · ไดโอด · บัซเซอร์ · ทรานซิสเตอร์</p><p><b>ไม่มีขั้ว</b> ตัวต้านทาน · LDR · ปุ่มกด</p>`;
  const DIV = `<h4>แสงคุมขา B</h4><svg viewBox="0 0 320 150" role="img" aria-label="ตัวต้านทาน 100 กิโลโอห์มกับ LDR แบ่งแรงดันให้ขา B">
    <g fill="none" stroke="currentColor" stroke-width="2"><path d="M60 14V34M60 64V86M60 116V136M30 14H90M40 136H80"/><rect x="50" y="34" width="20" height="30" rx="3"/><rect x="50" y="86" width="20" height="30" rx="3"/><path d="M60 75H120"/><circle cx="60" cy="75" r="3" fill="currentColor"/></g>
    <path d="M24 92l18 6M24 104l18 6" stroke="${OR}" stroke-width="2"/>
    <g font-size="11" fill="currentColor"><text x="76" y="53">100 kΩ</text><text x="76" y="105">LDR</text><text x="124" y="79" fill="${OR}" font-weight="700">ขา B</text><text x="96" y="12">+3 V</text>
    <text x="180" y="50">มืด → LDR สูง</text><text x="180" y="66">→ B สูง → <tspan fill="${OR}" font-weight="700">ไฟติด</tspan></text><text x="180" y="100">สว่าง → LDR ต่ำ</text><text x="180" y="116">→ B ต่ำ → ไฟดับ</text></g></svg>`;
  const SW = `<h4>ทรานซิสเตอร์ = สวิตช์</h4><svg viewBox="0 0 320 120" role="img" aria-label="กระแสเล็กที่ขา B เปิดทางให้กระแสใหญ่จาก C ไป E">
    <g fill="none" stroke="currentColor" stroke-width="2"><circle cx="160" cy="60" r="34"/><path d="M146 40V80M90 60H146M146 50L176 30V8M146 70L176 90V112"/></g><path d="M170 86l6 4-7 1" fill="none" stroke="currentColor" stroke-width="2"/>
    <g font-size="12" fill="currentColor"><text x="76" y="56">B</text><text x="182" y="20">C</text><text x="182" y="110">E</text><text x="40" y="82" fill="${OR}">กระแสเล็ก</text><text x="200" y="64" fill="${OR}" font-weight="700">กระแสใหญ่ C → E</text></g></svg>`;
  const SCH = `<svg viewBox="0 0 320 130" role="img" aria-label="ผังวงจร: ราง + ไปปุ่มกด ไปตัวต้านทาน 100 โอห์ม ไป LED ไปราง −">
    <g fill="none" stroke="currentColor" stroke-width="2"><path d="M20 30H70M100 30H140M180 30H220M250 30H300V100H20V30"/><path d="M70 30L96 20" /><circle cx="70" cy="30" r="3"/><circle cx="100" cy="30" r="3"/><rect x="140" y="22" width="40" height="16" rx="3"/><path d="M220 18V42L246 30Z"/><path d="M248 18V42"/><path d="M236 12l8-6M242 14l8-6" stroke="${OR}"/></g>
    <g font-size="11" fill="currentColor" text-anchor="middle"><text x="85" y="54">ปุ่มกด</text><text x="160" y="54">100 Ω</text><text x="234" y="56">LED</text><text x="20" y="20">+</text><text x="20" y="120">−</text></g></svg>`;
  const SUM = `<h4>สรุป</h4><p>ทรานซิสเตอร์ = <b>สวิตช์</b> คุมด้วยขา B</p><p>LDR + 100 kΩ = <b>แบ่งแรงดัน</b> ตามแสง</p><p>มืด → ไฟติด · สว่าง → ไฟดับ</p>`;

  PROG.def({
    id: 3, no: 'บทที่ 3', title: 'กล่องอะไหล่ของร้าน: อุปกรณ์อิเล็กทรอนิกส์และไฟติดเองตอนค่ำ', short: 'อุปกรณ์พื้นฐาน แถบสี ขั้วอุปกรณ์ ทรานซิสเตอร์ LDR',
    customer: 'ป้าจันทร์: ไฟหน้าร้านที่ติดเองตอนค่ำ', time: '2–3 ชั่วโมง',
    methods: ['เรื่องเล่าจากงานจริง', 'สำรวจด้วยตนเอง', 'คลิป 3 มิติ', 'ทาย–ทดลอง–อธิบาย', 'ภารกิจประกอบจริง', 'Peer Instruction', 'ภารกิจท้าทาย'],
    goals: ['บอกชื่อ หน้าที่ และขั้วของอุปกรณ์อิเล็กทรอนิกส์พื้นฐาน 9 ชนิด', 'อ่านค่าตัวต้านทานจากแถบสีและวัดยืนยัน', 'คำนวณตัวต้านทานจำกัดกระแสของ LED', 'ประกอบวงจรไฟติดเองตอนมืดด้วย LDR และทรานซิสเตอร์'],
    cast: { jan: { n: 'ป้าจันทร์', r: 'ร้านขายของชำ', a: 'จ', c: '#2b6b8a' } },
    circuits: { tray, rev, night: night(true), night0: night(false) },
    pins: {
      tray: (L) => [
        { id: 'r', at: top(L, 11, 1.2) }, { id: 'led', at: top(L, 13, 2.3) }, { id: 'd', at: top(L, 14, 1.2) }, { id: 'sw', at: top(L, 15, 1.7) },
        { id: 'pot', at: top(L, 16, 2.9).add(new L.T.Vector3(0, 0, -1.16)) }, { id: 'ldr', at: top(L, 17, 1.6) }, { id: 'q', at: top(L, 18, 1.6) }, { id: 'bz', at: top(L, 19, 2.0) },
      ],
    },
    steps: [
      {
        id: 'call', type: 'story', title: 'ไฟหน้าร้านที่ติดเอง', circuit: 'tray', reset: true, view: CAM_T, meter: { reset: true, pos: 0 },
        lines: [
          { who: 'jan', t: 'น้องช่าง ป้าอยากได้ไฟหน้าร้านที่<b>ติดเองตอนค่ำ</b> ป้าชอบลืมเปิด' },
          { who: 'ton', t: 'งานนี้ไม่ต้องใช้บอร์ดสมองกลครับ อะไหล่ในกล่องก็ทำได้' },
          { who: 'me', t: 'ในกล่องมีอะไรบ้างพี่' },
          { who: 'ton', t: 'วางเรียงไว้บนเบรดบอร์ดแล้ว รู้จักทีละชิ้นก่อน แล้วค่อยประกอบ' },
        ],
        goal: { h: 'ใบสั่งงาน', items: ['รู้จักอะไหล่ 9 ชิ้น', 'อ่านแถบสีตัวต้านทาน', 'ประกอบไฟติดเองตอนมืด'] },
      },
      {
        id: 'warm', type: 'quiz', review: true, optional: true, title: 'อุ่นเครื่อง: ทวนบทก่อน', sub: '3 ข้อ · ไม่คิดคะแนน', method: 'ทบทวนเว้นระยะ',
      },
      {
        id: 'pre', type: 'quiz', mode: 'pre', title: 'ทดสอบก่อนเรียน',
        qs: [
          { t: 'mc', q: 'ขาไหนของ LED เป็นขั้วบวก', c: ['ขายาว', 'ขาสั้น', 'ขาไหนก็ได้', 'ขาที่งอ'], a: 0 },
          { t: 'mc', q: 'ตัวต้านทานแถบ น้ำตาล–ดำ–แดง มีค่าเท่าไร', c: ['1 kΩ', '102 Ω', '10 Ω', '100 kΩ'], a: 0 },
          { t: 'mc', q: 'LDR คืออะไร', c: ['ตัวต้านทานที่ค่าเปลี่ยนตามแสง', 'หลอดไฟชนิดหนึ่ง', 'แบตเตอรี่', 'สวิตช์กด'], a: 0 },
          { t: 'mc', q: 'ทรานซิสเตอร์ใช้ทำอะไรได้', c: ['เป็นสวิตช์ไฟฟ้า', 'เก็บไฟ', 'ให้แสง', 'วัดแรงดัน'], a: 0 },
          { t: 'mc', q: 'ไดโอดมีหน้าที่อะไร', c: ['ให้กระแสไหลทางเดียว', 'เพิ่มแรงดัน', 'ให้เสียง', 'วัดแสง'], a: 0 },
        ],
      },
      {
        id: 'box', type: 'explore', title: 'รู้จักอะไหล่ในกล่อง', circuit: 'tray', view: CAM_T, dist: 5,
        hots: (L) => [
          { n: 'ตัวต้านทาน', at: top(L, 11, 1.2), d: 'จำกัดกระแส <b>ไม่มีขั้ว</b> ค่าอ่านจากแถบสี' },
          { n: 'LED', at: top(L, 13, 2.3), d: 'ให้แสง <b>มีขั้ว</b> ขายาว = + ต้องมีตัวต้านทานเสมอ' },
          { n: 'ไดโอด', at: top(L, 14, 1.2), d: 'ให้กระแสไหล<b>ทางเดียว</b> ฝั่งขีดเทา = −' },
          { n: 'ปุ่มกด', at: top(L, 15, 1.7), d: 'กด = ต่อ · ปล่อย = ขาด · วางคร่อมร่องกลาง' },
          { n: 'โพเทนชิโอมิเตอร์', at: top(L, 16, 2.9).add(new L.T.Vector3(0, 0, -1.16)), d: 'ตัวต้านทาน<b>ปรับค่าได้</b> หมุนแล้วแรงดันขากลางเปลี่ยน' },
          { n: 'LDR', at: top(L, 17, 1.6), d: 'ตัวต้านทานไวแสง <b>ยิ่งสว่าง ค่ายิ่งต่ำ</b>' },
          { n: 'ทรานซิสเตอร์', at: top(L, 18, 1.6), d: '<b>สวิตช์ไฟฟ้า</b> กระแสเล็กที่ขา B คุมกระแสใหญ่ C → E', tip: 'มองด้านแบน ขาเรียง C B E' },
          { n: 'บัซเซอร์', at: top(L, 19, 2.0), d: 'ให้เสียง <b>มีขั้ว</b> ขายาว = +' },
          { n: 'ตัวต้านทาน 10 kΩ', at: top(L, 12, 1.2), d: 'หน้าตาเหมือนกัน ต่างกันที่<b>แถบสี</b>' },
        ],
      },
      {
        id: 'find', type: 'quiz', title: 'หาอะไหล่ให้เจอ', circuit: 'tray', view: CAM_T, mastery: 0.8, method: 'แบบฝึกเฉลยทันที',
        sub: 'แตะหมุดบนภาพ · ต้องถูก 4 จาก 5',
        qs: [
          { t: 'pin', set: 'tray', q: 'ชิ้นไหนคือ <b>LDR</b> ตัวต้านทานไวแสง', a: 'ldr', why: 'LDR มีลายเส้นหยัก ๆ บนหน้ากลม' },
          { t: 'pin', set: 'tray', q: 'ชิ้นไหนให้กระแสไหล<b>ทางเดียว</b>', a: 'd', why: 'ไดโอด ตัวดำมีขีดเทาบอกขั้วลบ' },
          { t: 'pin', set: 'tray', q: 'ชิ้นไหนทำหน้าที่เป็น<b>สวิตช์ไฟฟ้า</b> มี 3 ขา', a: 'q', why: 'ทรานซิสเตอร์ BC547 ขา C B E' },
          { t: 'pin', set: 'tray', q: 'ชิ้นไหน<b>ปรับค่าความต้านทาน</b>ได้ด้วยการหมุน', a: 'pot', why: 'โพเทนชิโอมิเตอร์ มีแกนหมุน' },
          { t: 'pin', set: 'tray', q: 'ชิ้นไหน<b>ให้เสียง</b>', a: 'bz', why: 'บัซเซอร์ ตัวกลมสีดำ มี + บนหน้า' },
        ],
      },
      {
        id: 'bands', type: 'clip', title: 'คลิป 3.1 อ่านแถบสีตัวต้านทาน', circuit: 'tray', view: CAM_T,
        intro: 'สีแทนตัวเลข 0–9',
        scenes: [
          { h: 'สีแทนตัวเลข', cam: { frame: near(11) }, say: 'ตัวต้านทานบอกค่าด้วย<b>แถบสี</b> แต่ละสีแทนตัวเลข 0 ถึง 9', pip: COLOR },
          { h: 'วิธีอ่าน', say: 'อ่านจากฝั่งที่แถบชิดขอบ แถบ 1 และ 2 คือ<b>ตัวเลข</b> แถบ 3 คือ<b>จำนวนศูนย์</b>ที่ต่อท้าย', pip: EX(['red', 'red', 'brown'], 'แดง 2 · แดง 2 · น้ำตาล 0 ×1') },
          { h: '220 Ω', say: 'แดง แดง น้ำตาล คือ 2 2 แล้วเติมศูนย์ 1 ตัว ได้ <b>220 โอห์ม</b>', marks: [{ at: (L) => top(L, 11, 1.1), t: '220 Ω' }], pip: EX(['red', 'red', 'brown'], '22 + 0 = 220 Ω') },
          { h: '10 kΩ', cam: { frame: near(12) }, say: 'น้ำตาล ดำ ส้ม คือ 1 0 แล้วเติมศูนย์ 3 ตัว ได้ 10,000 โอห์ม หรือ <b>10 กิโลโอห์ม</b>', marks: [{ at: (L) => top(L, 12, 1.1), t: '10 kΩ' }], pip: EX(['brown', 'black', 'orange'], '10 + 000 = 10 kΩ') },
          { h: 'แถบทอง', say: 'แถบสุดท้ายสีทอง บอกว่าค่าจริงคลาดได้ <b>±5%</b> วัดแล้วต่างเล็กน้อยถือว่าปกติ', pip: COLOR },
        ],
        after: [
          { t: 'mc', q: `${rsv(['yellow', 'violet', 'red'])}<br>ตัวต้านทานนี้มีค่าเท่าไร`, c: ['4.7 kΩ', '472 Ω', '47 Ω', '470 kΩ'], a: 0, why: 'เหลือง 4 ม่วง 7 แดง = ศูนย์ 2 ตัว → 4,700 Ω' },
        ],
      },
      {
        id: 'color', type: 'quiz', title: 'ฝึกอ่านแถบสี', mastery: 0.8, method: 'แบบฝึกเฉลยทันที',
        sub: 'ต้องถูก 4 จาก 5',
        qs: [
          { t: 'mc', q: `${rsv(['yellow', 'violet', 'brown'])}<br>ค่าเท่าไร`, c: ['470 Ω', '47 Ω', '4.7 kΩ', '471 Ω'], a: 0, why: '4 7 + ศูนย์ 1 ตัว = 470 Ω' },
          { t: 'mc', q: `${rsv(['brown', 'black', 'red'])}<br>ค่าเท่าไร`, c: ['1 kΩ', '102 Ω', '100 Ω', '10 kΩ'], a: 0, why: '1 0 + ศูนย์ 2 ตัว = 1,000 Ω' },
          { t: 'mc', q: `${rsv(['brown', 'black', 'yellow'])}<br>ค่าเท่าไร`, c: ['100 kΩ', '10 kΩ', '104 Ω', '1 MΩ'], a: 0, why: '1 0 + ศูนย์ 4 ตัว = 100,000 Ω' },
          { t: 'mc', q: `${rsv(['orange', 'orange', 'brown'])}<br>ค่าเท่าไร`, c: ['330 Ω', '33 Ω', '3.3 kΩ', '331 Ω'], a: 0, why: '3 3 + ศูนย์ 1 ตัว = 330 Ω' },
          { t: 'mc', q: 'ต้องการตัวต้านทาน <b>4.7 kΩ</b> แถบ 3 สีแรกคืออะไร', c: ['เหลือง ม่วง แดง', 'เหลือง ม่วง ส้ม', 'ม่วง เหลือง แดง', 'เหลือง ม่วง น้ำตาล'], a: 0, why: '4,700 = 4 7 + ศูนย์ 2 ตัว (แดง)' },
        ],
      },
      {
        id: 'meas', type: 'mission', title: 'ภารกิจ: วัดยืนยันค่า', circuit: 'tray', view: CAM_MR, meter: { reset: true, pos: 0 }, chip: true, tab: 'meter', method: 'ภารกิจวัดจริง',
        intro: 'อ่านจากแถบสีแล้ว วัดด้วยย่าน <b>Ω</b> ยืนยัน',
        tasks: [
          { t: 'หมุนมิเตอร์ไปที่ย่าน <b>Ω</b>', check: (L) => L.meterS.pos === 3, hints: ['Ω อยู่ถัดจาก V~ ตามเข็มนาฬิกา'] },
          { t: 'วัดตัวต้านทาน <b>แดง แดง น้ำตาล</b> (แถว c)', check: (L) => L.meterS.pos === 3 && either(L, H('b', 5), H('b', 9)) && L.meterVal().v > 10, done: (L, c) => { c.rec.r1 = L.meterVal().v; }, hints: [{ t: 'ขาอยู่ c5 กับ c9 แตะรูว่างคอลัมน์เดียวกัน เช่น b5 กับ b9', at: H('b', 5), label: 'b5' }] },
          { t: 'วัดตัวต้านทาน <b>น้ำตาล ดำ ส้ม</b> (แถว h)', check: (L) => L.meterS.pos === 3 && either(L, H('i', 5), H('i', 9)) && L.meterVal().v > 10, done: (L, c) => { c.rec.r2 = L.meterVal().v; }, why: 'ไม่มีขั้ว สลับสายได้ · คลาดได้ ±5%', hints: [{ t: 'ขาอยู่ h5 กับ h9 แตะ i5 กับ i9', at: H('i', 5), label: 'i5' }] },
        ],
        table: [{ k: 'r1', n: 'แดง แดง น้ำตาล (220 Ω)', u: 'Ω', d: 0 }, { k: 'r2', n: 'น้ำตาล ดำ ส้ม (10 kΩ)', u: 'Ω', d: 0 }],
        reflect: 'ค่าที่วัดได้อยู่ในช่วง ±5% ของค่าจากแถบสีหรือไม่',
      },
      {
        id: 'polar', type: 'clip', title: 'คลิป 3.2 ขั้วของอุปกรณ์ และ R ของ LED', circuit: 'tray', view: CAM_T, meter: { reset: true, pos: 0 },
        intro: 'ใส่กลับขั้ว = ไม่ทำงาน',
        scenes: [
          { h: 'LED: ขายาว = +', cam: { frame: near(13, 1.2) }, say: 'LED <b>มีขั้ว</b> ขายาวคือขั้วบวก ขาสั้นคือขั้วลบ ด้านที่ตัวถังแบนก็คือขั้วลบ', marks: [{ at: (L) => leg(L, 13, 0, 1.0), t: 'ขายาว +' }, { at: (L) => leg(L, 13, 1, 0.7), t: 'ขาสั้น −' }] },
          { h: 'ไดโอด: ขีดเทา = −', cam: { frame: near(14, 1.4) }, say: 'ไดโอดให้กระแสไหลทางเดียว จากขั้วบวกไปขั้วลบ ฝั่งที่มี<b>ขีดเทา</b>คือขั้วลบ', marks: [{ at: (L) => leg(L, 14, 1, 0.9), t: 'ขีดเทา −' }] },
          { h: 'ทรานซิสเตอร์: C B E', cam: { frame: near(18, 1.2) }, say: 'ทรานซิสเตอร์ BC547 มองด้านแบน ขาเรียงจากซ้าย <b>C B E</b> ใส่ผิดขา วงจรไม่ทำงาน', marks: [{ at: (L) => leg(L, 18, 0, 0.6), t: 'C' }, { at: (L) => leg(L, 18, 1, 0.6), t: 'B' }, { at: (L) => leg(L, 18, 2, 0.6), t: 'E' }] },
          { h: 'สรุปชิ้นที่มีขั้ว', cam: CAM_T, say: 'ชิ้นที่มีขั้วคือ LED ไดโอด บัซเซอร์ ทรานซิสเตอร์ ส่วนตัวต้านทาน LDR และปุ่มกด <b>กลับด้านได้</b>', pip: POLAR },
          { h: 'LED ต้องมี R', cam: { frame: near(13, 1.6) }, say: 'LED ต้องมีตัวต้านทานจำกัดกระแสเสมอ หาค่าได้จาก <b>แรงดันที่เหลือ หารด้วยกระแส</b>', pip: LEDR },
        ],
        after: [
          { t: 'mc', q: 'ถ่าน 3 V ต่อ LED แดง (2 V) ต้องการกระแส 10 mA ต้องใช้ตัวต้านทานกี่ Ω', c: ['100 Ω', '300 Ω', '10 Ω', '1 kΩ'], a: 0, why: '(3 − 2) ÷ 0.01 = 100 Ω' },
        ],
      },
      {
        id: 'rev', type: 'poe', title: 'ทาย: LED กลับขั้ว', circuit: 'rev', reset: true, view: CAM_R, shelf: true, tab: 'part', meter: { reset: true, pos: 0 },
        predict: { q: 'LED ในวงจรนี้ใส่<b>กลับขั้ว</b> (ขายาวลงฝั่ง −) จะเป็นอย่างไร', c: ['ไม่ติด แต่ไม่เสีย', 'ไหม้ทันที', 'ติดหรี่ ๆ', 'ติดปกติ'], a: 0 },
        observe: {
          tasks: [
            { t: 'ใช้<b>ลบ</b> ถอด LED ที่กลับขั้วออก', check: (L) => !L.parts.has(3), hints: ['กดปุ่ม ลบ ด้านบน แล้วคลิก LED'] },
            { t: 'วาง LED ใหม่ <b>ขายาว</b>ไปทางตัวต้านทาน', hold: 0.8, check: (L) => litAny(L) > 0.003, done: (L, c) => { c.rec.irev = litAny(L); }, hints: ['เลือก ต่อสาย/ย้าย ก่อน แล้วคลิก LED บนชั้นวาง', { t: 'วางที่ d26: ขายาวลง d26 ขาสั้นลง d27', at: H('d', 26), label: 'd26' }] },
          ],
        },
        result: (rec) => `ใส่ถูกขั้วแล้ว กระแส <b>${f1((rec.irev || 0) * 1000)} mA</b> · ตอนกลับขั้ว <b>0 mA</b>`,
        explain: { t: 'mc', q: 'ทำไม LED กลับขั้วแล้วไม่ติด', c: ['LED ให้กระแสไหลทางเดียว จากขายาวไปขาสั้น', 'LED เสียไปแล้ว', 'ถ่านหมด', 'ตัวต้านทานกันไว้'], a: 0, why: 'LED เป็นไดโอดชนิดหนึ่ง กลับขั้วแล้วกระแสไม่ไหล แต่ไม่เสีย' },
      },
      {
        id: 'how', type: 'clip', title: 'คลิป 3.3 ไฟติดเองทำงานอย่างไร', circuit: 'night', reset: true, view: CAM_NC, meter: { reset: true, pos: 0 },
        intro: 'LDR + ทรานซิสเตอร์ = ไฟติดเองตอนมืด',
        scenes: [
          { h: 'ส่วนประกอบ', cam: CAM_NC, do: () => setLight(80), say: 'ไฟติดเองมี LED ทรานซิสเตอร์ LDR และตัวต้านทาน 100 กิโลโอห์ม ใช้ถ่าน 3 V', marks: [{ at: (L) => top(L, 3, 2.3), t: 'LED' }, { at: (L) => top(L, 4, 1.6), t: 'ทรานซิสเตอร์' }, { at: (L) => top(L, 6, 1.5), t: 'LDR' }, { at: (L) => top(L, 5, 1.0), t: '100 kΩ' }], flow: null },
          { h: 'ทรานซิสเตอร์ = สวิตช์', say: 'ทรานซิสเตอร์เป็น<b>สวิตช์ไฟฟ้า</b> กระแสเล็ก ๆ เข้าขา B สั่งให้กระแสใหญ่ไหลจาก C ไป E', pip: SW, marks: [{ at: (L) => leg(L, 4, 0, 0.6), t: 'C' }, { at: (L) => leg(L, 4, 1, 0.6), t: 'B' }, { at: (L) => leg(L, 4, 2, 0.6), t: 'E' }] },
          { h: 'กลางวัน', do: () => setLight(85), say: 'กลางวันแสงมาก LDR ค่าต่ำ ดึงแรงดันขา B ลง ทรานซิสเตอร์<b>ปิด</b> LED ดับ', pip: DIV, flow: null },
          { h: 'กลางคืน', do: () => setLight(10), say: 'กลางคืน LDR ค่าสูงมาก ขา B ได้แรงดันผ่าน 100 กิโลโอห์ม ทรานซิสเตอร์<b>เปิด</b> LED ติด', flow: [P(1, 0), H('+F', 16), P(2, 0), P(2, 1), P(3, 0), P(3, 1), H('a', 23), H('a', 29), P(4, 0), P(4, 2), H('a', 31), H('-F', 31), H('-F', 15), P(1, 1), P(1, 0)], flowOpt: { speed: 2 } },
          { h: 'สรุป', do: () => setLight(80), say: 'สรุป LDR กับตัวต้านทานแบ่งแรงดันตามแสง ขา B จึงสั่งทรานซิสเตอร์ มืดแล้วติด สว่างแล้วดับ', pip: SUM, flow: null },
        ],
        after: [
          { t: 'mc', q: 'ตอนกลางวัน ทำไม LED ในวงจรนี้ดับ', c: ['LDR ค่าต่ำ ขา B แรงดันต่ำ ทรานซิสเตอร์ปิด', 'ถ่านหมดตอนกลางวัน', 'LED ไม่ชอบแสง', 'ตัวต้านทานร้อน'], a: 0, why: 'แสงมาก LDR ค่าต่ำ ดึงขา B ลง' },
        ],
      },
      {
        id: 'night', type: 'mission', title: 'ภารกิจ: ประกอบไฟติดเอง', circuit: 'night0', reset: true, view: CAM_NC, shelf: true, tab: 'part', meter: { reset: true, pos: 0 }, method: 'ภารกิจประกอบจริง',
        intro: 'LED กับทรานซิสเตอร์ต่อไว้แล้ว เติม<b>ส่วนรับแสง</b>ให้ครบ',
        enter: () => setLight(80),
        tasks: [
          { t: 'วาง <b>LDR</b> คร่อมขา B กับ E (คอลัมน์ 30–31)', check: ldrOk, hints: ['LDR อยู่ชั้นวาง หมวดอุปกรณ์พื้นฐาน', { t: 'คลิก LDR แล้วคลิกรู b30 ขาจะลง b30 กับ b31', at: H('b', 30), label: 'b30' }] },
          { t: 'วางตัวต้านทาน <b>100 kΩ</b> จากราง + ไปคอลัมน์ 30', check: rpOk, why: 'ตัวต้านทานส่งกระแสเล็ก ๆ ให้ขา B', hints: ['วางตัวต้านทาน แล้วเปลี่ยนค่าเป็น 100 kΩ ในแท็บ ชิ้นส่วน', { t: 'กด R หมุนให้ตั้งฉาก ขาหนึ่งลงราง + อีกขาลง c30', at: H('+F', 30), label: '+F30' }] },
          { t: 'กด <b>กลางคืน</b>: LED ต้องติด', hold: 0.8, check: (L) => light() <= 30 && cur(L, 3) > 0.002, done: (L, c) => { c.rec.inight = cur(L, 3); }, hints: ['ปุ่มอยู่ใต้รายการภารกิจ', 'ถ้าไม่ติด ตรวจว่าตัวต้านทานเป็น 100 kΩ และ LDR คร่อมคอลัมน์ 30–31'] },
          { t: 'กด <b>กลางวัน</b>: LED ต้องดับ', hold: 0.8, check: (L) => light() >= 70 && cur(L, 3) < 0.0005, why: 'สว่าง → LDR ต่ำ → ขา B ต่ำ → ทรานซิสเตอร์ปิด', hints: ['ปุ่มอยู่ใต้รายการภารกิจ'] },
        ],
        actions: [
          { label: 'กลางคืน', icon: 'clock', pri: true, show: () => light() > 30, run: () => setLight(10) },
          { label: 'กลางวัน', icon: 'bulb', show: () => light() <= 30, run: () => setLight(80) },
        ],
        table: [{ k: 'inight', n: 'กระแส LED ตอนกลางคืน', u: 'mA', mul: 1000, d: 1 }],
        reflect: 'ทำไมมืดแล้ว LED ติด (ใช้คำว่า LDR ขา B ทรานซิสเตอร์)',
        leave: () => setLight(70),
      },
      {
        id: 'peer', type: 'peer', title: 'โหวต: กลับขาตัวต้านทาน', circuit: 'night', reset: true, view: CAM_NC, talk: 90, method: 'Peer Instruction', talkTip: 'ใช้คำว่า มีขั้ว และ ไม่มีขั้ว',
        q: 'ถ้ากลับขา<b>ตัวต้านทาน 100 Ω</b> ของ LED ในไฟติดเอง จะเกิดอะไรตอนกลางคืน',
        c: ['ทำงานเหมือนเดิม', 'LED ไม่ติด', 'ตัวต้านทานไหม้', 'กระแสไหลกลับทาง'], a: 0,
        why: 'ตัวต้านทานไม่มีขั้ว กลับได้ · แต่ LED มีขั้ว ลองกดเทียบดู',
        demo: [
          { label: 'กลางคืน + กลับขาตัวต้านทาน', run: (L) => { setLight(10); if (L.parts.get(2) && L.parts.get(2).rot === 1) { L.removePart(L.parts.get(2)); L.createPart('resistor', A('c', 22), 3, { r: 100 }, 2); } L.toast('กลับขาตัวต้านทานแล้ว LED ยังติด'); } },
          { label: 'กลางคืน + กลับขา LED', run: (L) => { setLight(10); if (L.parts.get(3) && L.parts.get(3).rot === 0) { L.removePart(L.parts.get(3)); L.createPart('led', A('d', 23), 2, { c: 'yellow' }, 3); } L.toast('กลับขา LED แล้ว LED ดับ'); } },
        ],
      },
      {
        id: 'deliver', type: 'story', title: 'ส่งงานป้าจันทร์', circuit: 'night', reset: true, view: CAM_N, method: 'บทบาทสมมติ',
        lines: [
          { who: 'me', t: 'เสร็จแล้วครับป้า มืดเมื่อไรไฟติดเอง สว่างก็ดับเอง ใช้ LDR วัดแสงครับ' },
          { who: 'jan', t: 'แล้วถ้าไฟร้านส่องไปโดนตัววัดแสงล่ะ' },
          { who: 'me', t: 'ไฟจะดับเองครับ ต้องติด LDR หันขึ้นฟ้า ไม่ให้โดนแสงจากหลอดของเราเอง' },
          { who: 'ton', t: 'ดีมาก! ช่างที่ดีคิดถึงการติดตั้งจริงด้วย' },
        ],
        note: '<b>กิจกรรมคู่:</b> ผลัดกันอธิบายว่าไฟติดเองทำงานอย่างไร คนละ 1 นาที',
      },
      {
        id: 'tips', type: 'cards', title: 'เคล็ดลับอะไหล่', method: 'คิด–คู่–แชร์',
        cards: [
          { i: 'warn', f: 'ต่อ LED ตรงกับแบต 9V โดยไม่มีตัวต้านทาน', b: 'กระแสเกิน <b>LED ไหม้</b>' },
          { i: 'eye', f: 'ขา LED ถูกตัดสั้นเท่ากัน จะรู้ขั้วได้อย่างไร', b: 'ฝั่งที่<b>ตัวถังแบน</b> = ขาลบ' },
          { i: 'bolt', f: 'BC547 ขับมอเตอร์ได้ไหม', b: 'ไม่ควร รับได้ราว <b>100 mA</b> โหลดใหญ่ใช้มอสเฟตหรือรีเลย์' },
          { i: 'board', f: 'วางสองขาของชิ้นเดียวลงคอลัมน์เดียวกัน', b: '<b>ลัดวงจร</b>ตัวเอง กระแสไม่ผ่านชิ้นนั้น' },
          { i: 'chip', f: 'แถบสี น้ำตาล ดำ ดำ มีค่าเท่าไร', b: 'ดำ = ศูนย์ 0 ตัว → <b>10 Ω</b>' },
        ],
      },
      {
        id: 'sign', type: 'mission', title: 'ท้าทาย: ไฟส่องป้ายแบบกด', circuit: 'night', reset: true, view: CAM_W, shelf: true, tab: 'part', meter: { reset: true, pos: 0 }, optional: true, challenge: true, method: 'ภารกิจท้าทาย',
        intro: `ต่อตามผังที่คอลัมน์ 40 ขึ้นไป (ได้ดาวพิเศษ)${SCH}`,
        enter: () => setLight(80),
        tasks: [
          { t: '<b>กดปุ่มค้าง</b>: LED ใหม่ติด 5–20 mA', hold: 0.4, check: (L) => pressed(L) && litAny(L, [3]) >= 0.005 && litAny(L, [3]) <= 0.02, hints: ['ปุ่มกดวางคร่อมร่องกลาง ใช้ขาคนละฝั่งร่อง', 'ราง + → ขาปุ่ม · ขาปุ่มอีกฝั่ง → ตัวต้านทาน 100 Ω → LED → ราง −', 'คลิกค้างที่ปุ่มเพื่อกด'] },
          { t: '<b>ปล่อยปุ่ม</b>: LED ใหม่ดับ', hold: 0.6, check: (L) => !pressed(L) && all(L, 'led').some((p) => p.uid !== 3) && litAny(L, [3]) < 0.0005, why: 'ปุ่มคือสวิตช์ ต่ออนุกรมในทางเดินกระแส' },
        ],
        reflect: 'ถ้าใช้ตัวต้านทาน 220 Ω แทน 100 Ω LED จะเป็นอย่างไร',
      },
      { id: 'test', type: 'quiz', mode: 'test', n: 10, title: 'แบบทดสอบท้ายบท' },
      { id: 'exit', type: 'exit', title: 'ปิดบท: 3-2-1 และบัตรสรุปผล' },
    ],
    bank: [
      { tag: 'box', t: 'mc', q: 'ชิ้นใดต่อกลับด้านได้ เพราะไม่มีขั้ว', c: ['ตัวต้านทาน', 'LED', 'ไดโอด', 'บัซเซอร์'], a: 0 },
      { tag: 'box', t: 'mc', q: 'โพเทนชิโอมิเตอร์คืออะไร', c: ['ตัวต้านทานปรับค่าได้', 'ตัวเก็บประจุ', 'หลอดไฟ', 'เซนเซอร์แสง'], a: 0 },
      { tag: 'box', t: 'mc', q: 'LDR เมื่อแสงมากขึ้น ความต้านทานเป็นอย่างไร', c: ['ลดลง', 'เพิ่มขึ้น', 'เท่าเดิม', 'เป็นศูนย์ทันที'], a: 0 },
      { tag: 'find', t: 'mc', q: 'ชิ้นใดมี 3 ขา และทำหน้าที่เป็นสวิตช์ไฟฟ้า', c: ['ทรานซิสเตอร์', 'ไดโอด', 'LDR', 'บัซเซอร์'], a: 0 },
      { tag: 'find', t: 'mc', q: 'ชิ้นที่ตัวดำ มีขีดเทาที่ปลายด้านหนึ่ง คืออะไร', c: ['ไดโอด', 'ตัวต้านทาน', 'LED', 'ปุ่มกด'], a: 0 },
      { tag: 'bands', t: 'mc', q: `${rsv(['red', 'red', 'red'])}<br>ค่าเท่าไร`, c: ['2.2 kΩ', '222 Ω', '220 Ω', '22 kΩ'], a: 0 },
      { tag: 'color', t: 'mc', q: `${rsv(['brown', 'black', 'orange'])}<br>ค่าเท่าไร`, c: ['10 kΩ', '103 Ω', '1 kΩ', '100 kΩ'], a: 0 },
      { tag: 'color', t: 'mc', q: 'แถบสีทองท้ายตัวต้านทานบอกอะไร', c: ['คลาดเคลื่อนได้ ±5%', 'ค่าคูณ 1,000', 'ทนไฟ 5 W', 'ขั้วบวก'], a: 0 },
      { tag: 'meas', t: 'mc', q: 'ตัวต้านทาน 220 Ω ±5% วัดได้ 216 Ω ถือว่าอย่างไร', c: ['ปกติ อยู่ในช่วงที่ยอมรับ', 'เสียแล้ว', 'มิเตอร์เสีย', 'อ่านแถบผิด'], a: 0 },
      { tag: 'polar', t: 'mc', q: 'ทรานซิสเตอร์ BC547 มองด้านแบน ขาเรียงอย่างไร', c: ['C B E', 'E B C', 'B C E', 'C E B'], a: 0 },
      { tag: 'polar', t: 'num', q: 'แหล่งจ่าย 5 V ต่อ LED แดง (2 V) ต้องการกระแส 15 mA ต้องใช้ตัวต้านทานกี่ Ω', a: 200, u: 'Ω', tol: 0.05, d: 0 },
      { tag: 'rev', t: 'mc', q: 'ใส่ LED กลับขั้วในวงจรที่มีตัวต้านทาน จะเป็นอย่างไร', c: ['ไม่ติด แต่ไม่เสีย', 'ไหม้', 'ติดสว่างขึ้น', 'ติดกะพริบ'], a: 0 },
      { tag: 'how', t: 'mc', q: 'ในไฟติดเอง ทรานซิสเตอร์ทำหน้าที่อะไร', c: ['สวิตช์เปิดปิด LED', 'วัดแสง', 'จำกัดกระแส LED', 'เก็บไฟไว้ใช้ตอนกลางคืน'], a: 0 },
      { tag: 'how', t: 'mc', q: 'LDR กับตัวต้านทาน 100 kΩ ในไฟติดเอง ทำหน้าที่ร่วมกันเป็นอะไร', c: ['วงจรแบ่งแรงดันตามแสง', 'แหล่งจ่ายไฟ', 'ตัวจำกัดกระแส LED', 'สวิตช์กด'], a: 0 },
      { tag: 'night', t: 'mc', q: 'ใช้ตัวต้านทาน 220 Ω แทน 100 kΩ ที่ขา B จะเกิดอะไร', c: ['กระแสเบสสูงเกิน ไฟติดตลอดแม้กลางวัน', 'ไฟไม่ติดเลย', 'ทำงานเหมือนเดิม', 'LDR ไหม้'], a: 0 },
      { tag: 'peer', t: 'mc', q: 'ข้อใดกลับขาแล้ว<b>ยังทำงานเหมือนเดิม</b>', c: ['ตัวต้านทาน', 'LED', 'ไดโอด', 'ทรานซิสเตอร์'], a: 0 },
      { tag: 'tips', t: 'mc', q: 'ด้านที่ตัวถัง LED แบน คือขาอะไร', c: ['ขาลบ (แคโทด)', 'ขาบวก (แอโนด)', 'ขากลาง', 'ไม่มีความหมาย'], a: 0 },
    ],
  });
})();
