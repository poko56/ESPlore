/* lesson4.js : บทที่ 4 สมองกลตัวแรก — ขา ESP32 โค้ด setup/loop เอาต์พุต อินพุต อนาล็อก และ PWM */
(function () {
  'use strict';
  const { H, A, P, PW, E } = PROG.at;
  /* ---------- ตู้น้ำหยอดเหรียญ (ใช้ทั้งบท) ----------
     LED ป้าย  : GPIO23 → a10 · R 220 Ω (b10–b14) · LED d14–d15 · a15 → −F16
     ปุ่มกดรับน้ำ: GPIO4 → a21 · ปุ่ม (d21) · j21 → −B22  (ใช้ INPUT_PULLUP)
     ลูกบิด    : −F29 → a29 · ขากลาง a31 → GPIO34 · a33 → +F33 (หมุนขึ้น = ค่ามากขึ้น)
     ราง −F = GND · ราง +F = 3V3 · ราง −B = GND */
  const BLINK = `// ไฟป้าย "เปิดให้บริการ" กะพริบ
#define LED 23

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  digitalWrite(LED, LOW);
  delay(500);
}
`;
  const BLINK0 = `// ไฟป้าย "เปิดให้บริการ" ที่ขา 23
#define LED 23

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  // เติม 2 บรรทัด: สั่ง LOW แล้วรอ 500

}
`;
  const HI = `// สั่งขา 23 เป็น HIGH ค้างไว้
void setup() {
  pinMode(23, OUTPUT);
  digitalWrite(23, HIGH);
}

void loop() {
}
`;
  const BTN0 = `// ปุ่ม "กดรับน้ำ" ขา 4 · ไฟ "กำลังจ่ายน้ำ" ขา 23
#define BTN 4
#define LED 23

void setup() {
  pinMode(BTN, INPUT_PULLUP);   // ไม่กด = HIGH
  pinMode(LED, OUTPUT);
}

void loop() {
  if (digitalRead(BTN) == HIGH) {
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
  delay(20);
}
`;
  const KNOB = `// ลูกบิดปรับความสว่างไฟป้าย
#define POT 34
#define LED 23

void setup() {
  Serial.begin(115200);
  ledcAttach(LED, 5000, 8);   // PWM 8 บิต (0–255)
}

void loop() {
  int raw = analogRead(POT);              // 0–4095
  int duty = map(raw, 0, 4095, 0, 255);   // 0–255
  ledcWrite(LED, duty);
  Serial.print("ADC = ");
  Serial.println(raw);
  delay(200);
}
`;
  const COUNT0 = `// นับขวดที่ขาย: กด 1 ครั้ง = 1 ขวด
#define BTN 4
int n = 0;

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  Serial.begin(115200);
}

void loop() {
  if (digitalRead(BTN) == LOW) {
    // เติม: เพิ่ม n แล้วพิมพ์ n ออก Serial

    delay(50);
    while (digitalRead(BTN) == LOW);   // รอปล่อยปุ่ม
  }
}
`;
  const kit = (code) => () => ({
    v: 1, vsel: '3V3', code,
    parts: [
      { uid: 1, id: 'resistor', at: A('b', 10), rot: 0, p: { r: 220 } },
      { uid: 2, id: 'led', at: A('d', 14), rot: 0, p: { c: 'red' } },
      { uid: 3, id: 'button', at: A('d', 21), rot: 0, p: {} },
      { uid: 4, id: 'pot', at: A('c', 29), rot: 0, p: { pos: 40 } },
    ],
    wires: [
      { a: PW('GND', 0), b: H('-F', 3), col: 'black' }, { a: PW('3V3', 0), b: H('+F', 4), col: 'red' }, { a: PW('GND', 1), b: H('-B', 3), col: 'black' },
      { a: E('23'), b: H('a', 10), col: 'yellow' }, { a: H('a', 15), b: H('-F', 16), col: 'black' },
      { a: E('4'), b: H('a', 21), col: 'green' }, { a: H('j', 21), b: H('-B', 22), col: 'black' },
      { a: H('a', 29), b: H('-F', 29), col: 'black' }, { a: H('a', 33), b: H('+F', 33), col: 'red' }, { a: E('34'), b: H('a', 31), col: 'blue' },
    ],
  });

  /* ---------- ตัวช่วย ---------- */
  const nd = (L, id) => { const t = L.term(id); return t ? L.nodeOf(t.base) : null; };
  const across = (L, a, b) => { const m = L.meterVal(); return !!m.on && m.rn != null && m.rn === nd(L, a) && m.bn === nd(L, b); };
  const cur = (L, u) => (L.parts.has(u) ? Math.abs(L.In(u) || 0) : 0);
  const lit = (L) => cur(L, 2) > 0.002;
  const run = (L) => L.isRunning();
  const pressed = (L) => { const b = L.parts.get(3); return !!(b && b.st.pressed); };
  /* จับจังหวะกะพริบ: เก็บเวลาที่ LED เปลี่ยนสถานะในช่วง 4 วินาทีล่าสุด */
  const watch = (L, c) => {
    const now = performance.now(), on = lit(L), w = c.bw || (c.bw = { on, ts: [] });
    if (!run(L)) { w.ts = []; w.on = on; return w; }
    if (on !== w.on) { w.on = on; w.ts.push(now); }
    w.ts = w.ts.filter((t) => now - t < 4000);
    return w;
  };
  const gap = (w) => (w.ts.length >= 3 ? (w.ts[w.ts.length - 1] - w.ts[w.ts.length - 3]) / 2 : Infinity);
  const since = (L) => { const s = L.serial(), i = s.lastIndexOf('--- ESP32'); return i < 0 ? s : s.slice(i); };
  const lastAdc = (L) => { const m = [...since(L).matchAll(/ADC = (\d+)/g)]; return m.length ? +m[m.length - 1][1] : -1; };
  const maxNum = (L) => since(L).split('\n').slice(1).map((l) => { const m = l.match(/(\d+)/); return m ? +m[1] : -1; }).reduce((a, b) => Math.max(a, b), -1);
  const pin = (L, lbl, y = 0.25) => { const t = L.term(E(lbl)); return t ? t.pos.clone().setY(t.pos.y + y) : new L.T.Vector3(-13.6, 1, 0); };
  const top = (L, u, y = 1.9) => { const p = L.parts.get(u); return p ? p.g.position.clone().setY(y) : new L.T.Vector3(0, y, 0); };
  const go = (L) => { if (!run(L)) L.run(); };
  const potTo = (L, v) => L.setProp(4, 'pos', v);
  const f2 = (v) => (v == null || !isFinite(v) ? '–' : (+v).toFixed(2));

  /* มุมกล้อง */
  const CAM_ESP = { frame: [[-17.6, 0.3, 3.3], [-9.6, 0.3, 3.3], [-17.6, 0.3, -3.3], [-9.6, 0.3, -3.3]], dir: [0, 1, 0.45], pad: 0.78 };
  const CAM_K = { frame: [[-17.4, 0.5, 3.1], [-17.4, 0.5, -3.1], [-1, 1.5, 2.3], [-1, 1.5, -2], [-9, 1, -2.2]] };
  const CAM_LED = { frame: [[-17.4, 0.5, 2.6], [-17.4, 0.5, -2.6], [-3.4, 1.5, 2.3], [-3.4, 1.5, -1.6]] };
  const CAM_M = { frame: [[-17.4, 0.5, 3.1], [-17.4, 0.5, -3.1], [18.5, 4, -2.8], [18.5, 0, 7.2]] };

  /* ---------- ภาพประกอบ ---------- */
  const OR = '#f47b20';
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /* โค้ดบนภาพ: ไฮไลต์บรรทัดที่กำลังพูดถึง */
  const CODE = (h, code, hl = []) => `<h4>${h}</h4><pre style="margin:0;font:11.5px/1.5 'IBM Plex Mono',monospace;white-space:pre;overflow:hidden">${code.trim().split('\n').map((l, i) => `<span style="display:block;padding:0 4px;border-radius:3px;${hl.includes(i) ? `background:${OR}22;color:${OR};font-weight:700` : ''}">${esc(l) || ' '}</span>`).join('')}</pre>`;
  const LOGIC = `<h4>HIGH / LOW</h4><svg viewBox="0 0 320 110" role="img" aria-label="HIGH เท่ากับ 3.3 โวลต์ LOW เท่ากับ 0 โวลต์">
    <path d="M20 86H70V26H150V86H200V26H280V86H300" fill="none" stroke="${OR}" stroke-width="3"/>
    <g font-size="12" fill="currentColor"><text x="92" y="18" font-weight="700">HIGH = 3.3 V</text><text x="20" y="104">LOW = 0 V</text><text x="214" y="104">ไม่ใช่ 5 V</text></g></svg>`;
  const ADC = `<h4>analogRead</h4><svg viewBox="0 0 320 90" role="img" aria-label="แรงดัน 0 ถึง 3.3 โวลต์ แปลงเป็นตัวเลข 0 ถึง 4095">
    <defs><linearGradient id="g4a" x1="0" x2="1"><stop offset="0" stop-color="${OR}" stop-opacity=".15"/><stop offset="1" stop-color="${OR}"/></linearGradient></defs>
    <rect x="20" y="20" width="280" height="22" rx="6" fill="url(#g4a)"/>
    <g font-size="12" fill="currentColor"><text x="20" y="62">0 V</text><text x="300" y="62" text-anchor="end">3.3 V</text><text x="20" y="82" font-weight="700">0</text><text x="160" y="82" text-anchor="middle" font-weight="700">≈ 2048</text><text x="300" y="82" text-anchor="end" font-weight="700" fill="${OR}">4095</text></g></svg>`;
  const PWM = `<h4>PWM</h4><svg viewBox="0 0 320 120" role="img" aria-label="PWM เปิดปิดเร็วมาก ช่วงเปิดยาวขึ้นไฟก็สว่างขึ้น">
    <g fill="none" stroke="currentColor" stroke-width="2"><path d="M20 50V24H36V50H80V24H96V50H140"/><path d="M180 50V24H230V50H240V24H290V50H300"/></g>
    <circle cx="80" cy="88" r="12" fill="${OR}" opacity=".25"/><circle cx="240" cy="88" r="12" fill="${OR}"/>
    <g font-size="12" fill="currentColor" text-anchor="middle"><text x="80" y="16">duty 64 → หรี่</text><text x="240" y="16">duty 230 → สว่าง</text></g></svg>`;
  const SUM = `<h4>สรุป</h4><p><b>digitalWrite</b> สั่งออก HIGH / LOW</p><p><b>digitalRead</b> อ่านปุ่ม</p><p><b>analogRead</b> อ่าน 0–4095</p><p><b>ledcWrite</b> หรี่ไฟ 0–255</p>`;

  PROG.def({
    id: 4, no: 'บทที่ 4', title: 'สมองกลตัวแรก: บอร์ด ESP32 อินพุตและเอาต์พุต', short: 'ขา ESP32 setup/loop digitalWrite digitalRead analogRead PWM',
    customer: 'ลุงชัย: ตู้น้ำหยอดเหรียญ', time: '3–4 ชั่วโมง', code: true,
    methods: ['เรื่องเล่าจากงานจริง', 'คลิป 3 มิติ', 'อ่าน–ลอง–แก้โค้ด (PRIMM)', 'ทาย–ทดลอง–อธิบาย', 'ภารกิจเขียนโค้ด', 'Peer Instruction', 'ภารกิจท้าทาย'],
    goals: ['บอกหน้าที่ขา 3V3 GND GPIO ขารับเข้าอย่างเดียว และขาต้องห้าม', 'อธิบายโครงสร้าง setup และ loop', 'เขียนโค้ดสั่ง LED และอ่านปุ่มด้วย INPUT_PULLUP', 'อ่านค่าอนาล็อกและหรี่ไฟด้วย PWM'],
    cast: { chai: { n: 'ลุงชัย', r: 'ตู้น้ำหยอดเหรียญ', a: 'ช', c: '#1f7a5a' } },
    circuits: { kiosk: kit(BLINK), blink0: kit(BLINK0), hi: kit(HI), btn: kit(BTN0), knob: kit(KNOB), count: kit(COUNT0) },
    pins: {
      esp: (L) => [
        { id: '3v3', at: pin(L, '3V3') }, { id: 'gnd', at: pin(L, 'GND') }, { id: '34', at: pin(L, '34') },
        { id: 'clk', at: pin(L, 'CLK') }, { id: '23', at: pin(L, '23') }, { id: '5v', at: pin(L, '5V') },
      ],
    },
    steps: [
      {
        id: 'call', type: 'story', title: 'ตู้น้ำของลุงชัย', circuit: 'kiosk', reset: true, view: CAM_K, meter: { reset: true, pos: 0 },
        lines: [
          { who: 'chai', t: 'ตู้น้ำหยอดเหรียญของลุง ไฟป้ายเสีย ปุ่มก็ไม่ทำงาน ช่วยทำใหม่ที' },
          { who: 'ton', t: 'งานนี้ใช้<b>ESP32</b> สมองกลตัวเล็ก สั่งไฟ อ่านปุ่ม อ่านลูกบิดได้หมด' },
          { who: 'me', t: 'ต้องเขียนโปรแกรมด้วยใช่ไหมพี่' },
          { who: 'ton', t: 'ใช่ ต่อวงจรไว้ให้แล้ว เราเริ่มจากรู้จักขาบอร์ดก่อน' },
        ],
        goal: { h: 'ใบสั่งงาน', items: ['ไฟป้ายกะพริบ', 'กดปุ่มแล้วไฟจ่ายน้ำติด', 'ลูกบิดหรี่ไฟป้าย'] },
      },
      {
        id: 'warm', type: 'quiz', review: true, optional: true, title: 'อุ่นเครื่อง: ทวนบทก่อน', sub: '3 ข้อ · ไม่คิดคะแนน', method: 'ทบทวนเว้นระยะ',
      },
      {
        id: 'pre', type: 'quiz', mode: 'pre', title: 'ทดสอบก่อนเรียน',
        qs: [
          { t: 'mc', q: 'ESP32 สั่ง HIGH ที่ขา GPIO ได้แรงดันประมาณเท่าไร', c: ['3.3 V', '5 V', '12 V', '1.5 V'], a: 0 },
          { t: 'mc', q: 'ในโค้ด Arduino ส่วนใดทำงาน<b>ซ้ำไม่รู้จบ</b>', c: ['loop()', 'setup()', 'pinMode()', '#define'], a: 0 },
          { t: 'mc', q: 'delay(1000) รอนานเท่าไร', c: ['1 วินาที', '1,000 วินาที', '1 มิลลิวินาที', '10 วินาที'], a: 0 },
          { t: 'mc', q: 'คำสั่งใดใช้อ่านสถานะปุ่มกด', c: ['digitalRead', 'digitalWrite', 'pinMode', 'delay'], a: 0 },
          { t: 'mc', q: 'analogRead ของ ESP32 ให้ค่าในช่วงใด', c: ['0–4095', '0–255', '0–1', '0–100'], a: 0 },
        ],
      },
      {
        id: 'board', type: 'clip', title: 'คลิป 4.1 รู้จักขา ESP32', circuit: 'kiosk', view: CAM_ESP,
        intro: 'ขาไหนจ่ายไฟ ขาไหนสั่งได้ ขาไหนห้ามใช้',
        scenes: [
          { h: 'ขาไฟเลี้ยง', cam: CAM_ESP, say: 'ขา <b>3V3</b> จ่ายไฟ 3.3 โวลต์ ขา <b>GND</b> คือขั้วลบ ขา 5V ได้ไฟจากสาย USB', marks: [{ at: (L) => pin(L, '3V3'), t: '3V3' }, { at: (L) => pin(L, 'GND'), t: 'GND' }, { at: (L) => pin(L, '5V'), t: '5V' }] },
          { h: 'ขา GPIO', say: 'ขาที่มีตัวเลขคือขา <b>GPIO</b> เขียนโปรแกรมสั่งให้จ่ายไฟออก หรืออ่านสัญญาณเข้าได้', marks: [{ at: (L) => pin(L, '23'), t: 'GPIO23 → LED' }, { at: (L) => pin(L, '4'), t: 'GPIO4 → ปุ่ม' }] },
          { h: 'รับเข้าอย่างเดียว', say: 'ขา 34 35 36 และ 39 <b>รับเข้าอย่างเดียว</b> ใช้กับลูกบิดและเซนเซอร์ สั่งจ่ายไฟไม่ได้', marks: [{ at: (L) => pin(L, '34'), t: '34 → ลูกบิด' }, { at: (L) => pin(L, '35'), t: '35' }, { at: (L) => pin(L, 'VP'), t: '36 (VP)' }, { at: (L) => pin(L, 'VN'), t: '39 (VN)' }] },
          { h: 'ขาต้องห้าม', say: 'ขา 6 ถึง 11 ต่อกับหน่วยความจำแฟลชในบอร์ด <b>ห้ามใช้</b> ใช้แล้วบอร์ดรีเซ็ตตัวเอง', marks: [{ at: (L) => pin(L, 'CLK'), t: 'CLK' }, { at: (L) => pin(L, 'D0'), t: 'D0' }, { at: (L) => pin(L, 'D2'), t: 'D2' }, { at: (L) => pin(L, 'CMD'), t: 'CMD' }] },
          { h: 'ไฟ 3.3 V', cam: CAM_K, say: 'ESP32 ใช้ไฟ <b>3.3 โวลต์</b> สั่ง HIGH จึงได้ราว 3.3 โวลต์ ขาหนึ่งจ่ายได้ราว 40 มิลลิแอมป์ พอสำหรับ LED', pip: LOGIC },
        ],
        after: [
          { t: 'mc', q: 'อยากต่อลูกบิดเพื่อ<b>อ่านค่า</b> ใช้ขา 34 ได้ไหม', c: ['ได้ ขา 34 รับเข้าได้', 'ไม่ได้ ขา 34 ห้ามใช้', 'ได้ แต่ต้องตั้ง OUTPUT', 'ไม่ได้ ต้องใช้ขา 5V'], a: 0, why: 'ขา 34–39 รับเข้าอย่างเดียว เหมาะกับการอ่านค่า' },
        ],
      },
      {
        id: 'pins', type: 'quiz', title: 'หาขาให้ถูก', circuit: 'kiosk', view: CAM_ESP, mastery: 0.8, method: 'แบบฝึกเฉลยทันที',
        sub: 'แตะหมุดบนบอร์ด · ต้องถูก 4 จาก 5',
        qs: [
          { t: 'pin', set: 'esp', q: 'ขาไหนจ่ายไฟ <b>3.3 V</b>', a: '3v3', why: 'ขา 3V3 มุมบนของแถวซ้าย' },
          { t: 'pin', set: 'esp', q: 'ขาไหนคือ <b>GND</b> ขั้วลบ', a: 'gnd', why: 'GND มีหลายขา ต่อถึงกันหมด' },
          { t: 'pin', set: 'esp', q: 'ขาไหน<b>รับเข้าอย่างเดียว</b>', a: '34', why: 'ขา 34 ใช้อ่านลูกบิด สั่งจ่ายไฟไม่ได้' },
          { t: 'pin', set: 'esp', q: 'ขาไหน<b>ห้ามใช้</b> เพราะต่อกับแฟลช', a: 'clk', why: 'CLK คือ GPIO6 ขาแฟลช' },
          { t: 'pin', set: 'esp', q: 'ขาไหนคือ <b>GPIO23</b> ที่ต่อ LED', a: '23', why: 'ดูสายสีเหลืองที่ไปตัวต้านทาน' },
        ],
      },
      {
        id: 'code', type: 'clip', title: 'คลิป 4.2 โค้ดแรก: setup และ loop', circuit: 'kiosk', reset: true, view: CAM_LED, tab: 'code',
        intro: 'โค้ดไฟกะพริบ 4 คำสั่ง',
        scenes: [
          { h: 'setup ทำครั้งเดียว', say: 'โค้ดมีสองส่วน <b>setup</b> ทำครั้งเดียวตอนเปิดเครื่อง <b>loop</b> ทำซ้ำไปเรื่อย ๆ', pip: CODE('setup / loop', BLINK, [3, 7]) },
          { h: 'pinMode', say: 'pinMode บอกบอร์ดว่าขา 23 เป็น <b>OUTPUT</b> คือขาที่จ่ายไฟออก', pip: CODE('pinMode', BLINK, [4]), marks: [{ at: (L) => pin(L, '23'), t: 'GPIO23' }] },
          { h: 'digitalWrite', do: (L) => go(L), say: 'digitalWrite สั่ง <b>HIGH</b> คือจ่ายไฟ LED ติด สั่ง <b>LOW</b> คือหยุดจ่าย LED ดับ', pip: CODE('digitalWrite', BLINK, [8, 10]) },
          { h: 'delay', do: (L) => go(L), say: 'delay คือ<b>รอ</b> หน่วยเป็นมิลลิวินาที 500 คือครึ่งวินาที ไม่มี delay จะกะพริบเร็วจนมองไม่ทัน', pip: CODE('delay', BLINK, [9, 11]) },
          { h: 'สรุป', do: (L) => go(L), say: 'ตั้งขาใน setup แล้วสั่งติด รอ ดับ รอ วนใน loop ได้ไฟกะพริบ', pip: CODE('Blink', BLINK, [4, 8, 9, 10, 11]) },
        ],
        after: [
          { t: 'mc', q: 'ถ้าเปลี่ยน delay(500) ทั้งสองบรรทัดเป็น delay(1000) จะเป็นอย่างไร', c: ['กะพริบช้าลง', 'กะพริบเร็วขึ้น', 'ติดค้าง', 'ดับค้าง'], a: 0, why: 'รอนานขึ้น ติดและดับนานขึ้น' },
        ],
      },
      {
        id: 'blink', type: 'mission', title: 'ภารกิจ: ไฟป้ายกะพริบ', circuit: 'blink0', reset: true, view: CAM_LED, tab: 'code', method: 'อ่าน–ลอง–แก้โค้ด (PRIMM)',
        intro: 'โค้ดยังไม่ครบ ลองรันก่อน แล้วเติมให้กะพริบ',
        tasks: [
          { t: 'กด <b>อัปโหลดและรัน</b>: LED ติดค้าง', hold: 1, check: (L) => run(L) && lit(L), why: 'มีแต่ HIGH ไม่มี LOW จึงติดค้าง', hints: ['ปุ่มอยู่ใต้ช่องโค้ด'] },
          { t: 'เติม <b>LOW</b> และ <b>delay</b> ให้กะพริบ', hold: 0.2, check: (L, c) => watch(L, c).ts.length >= 4, hints: ['ใต้บรรทัดคอมเมนต์ พิมพ์ digitalWrite(LED, LOW);', 'แล้วพิมพ์ delay(500); แล้วกด อัปโหลดและรัน ใหม่'] },
          { t: 'ทำให้กะพริบ<b>เร็วขึ้น 2 เท่า</b>', hold: 0.2, check: (L, c) => { const w = watch(L, c); return w.ts.length >= 4 && gap(w) < 330 && gap(w) > 150; }, done: (L, c) => { c.rec.gap = gap(c.bw); }, why: 'delay น้อยลง = เปลี่ยนสถานะถี่ขึ้น', hints: ['เปลี่ยน delay(500) ทั้งสองบรรทัด', 'เร็วขึ้น 2 เท่า = delay(250)'] },
        ],
        table: [{ k: 'gap', n: 'ติด–ดับ สลับทุก', u: 'ms', d: 0 }],
        reflect: 'ถ้าอยากให้ติดนาน 1 วินาที ดับ 0.2 วินาที ต้องแก้ตรงไหน',
      },
      {
        id: 'hi', type: 'poe', title: 'ทาย: HIGH คือกี่โวลต์', circuit: 'hi', reset: true, view: CAM_M, tab: 'code', meter: { reset: true, pos: 0 }, chip: true,
        predict: { q: 'สั่ง <b>digitalWrite(23, HIGH)</b> ขา 23 จะมีแรงดันเท่าไร', c: ['ราว 3.3 V', '5 V', '9 V', 'ราว 1 V'], a: 0 },
        observe: {
          tasks: [
            { t: 'กด <b>อัปโหลดและรัน</b>', check: run, hints: ['ปุ่มอยู่ใต้ช่องโค้ด'] },
            { t: 'หมุนมิเตอร์ไปย่าน <b>V⎓</b>', check: (L) => L.meterS.pos === 1, hints: ['V⎓ อยู่ถัดจาก OFF'] },
            { t: 'วัดรู <b>c10</b> (ขา 23) เทียบราง −', hold: 0.8, check: (L) => run(L) && L.meterS.pos === 1 && across(L, H('c', 10), H('-F', 10)) && L.meterVal().v > 1, done: (L, c) => { c.rec.vh = L.meterVal().v; }, hints: [{ t: 'สายแดงแตะ c10 สายดำแตะราง − แถวล่าง', at: H('c', 10), label: 'c10' }] },
          ],
        },
        result: (rec) => `HIGH วัดได้ <b>${f2(rec.vh)} V</b> · ไม่ใช่ 5 V`,
        explain: { t: 'mc', q: 'ทำไม HIGH ของ ESP32 ได้ราว 3.3 V', c: ['ชิป ESP32 ทำงานที่ไฟ 3.3 V', 'มิเตอร์วัดผิด', 'สาย USB จ่ายไฟไม่พอ', 'LED ดึงไฟไปหมด'], a: 0, why: 'แรงดันขาออกเท่ากับไฟเลี้ยงชิป 3.3 V (มีโหลดจะต่ำลงนิดหน่อย)' },
      },
      {
        id: 'btn', type: 'mission', title: 'ภารกิจ: ปุ่มกดรับน้ำ', circuit: 'btn', reset: true, view: CAM_K, tab: 'code', method: 'อ่าน–ลอง–แก้โค้ด (PRIMM)',
        intro: 'โค้ดนี้มีจุดผิด 1 จุด ลองรันแล้วหาให้เจอ',
        tasks: [
          { t: 'กดรัน: <b>ไม่กดปุ่ม</b> ไฟกลับติด', hold: 1, check: (L) => run(L) && !pressed(L) && lit(L), why: 'INPUT_PULLUP: ไม่กด = HIGH · กด = LOW', hints: ['กด อัปโหลดและรัน ใต้ช่องโค้ด'] },
          {
            t: 'แก้ให้ <b>กดแล้วติด</b> ปล่อยแล้วดับ', hold: 0.5,
            check: (L, c) => { if (!run(L)) { c.bp = false; return false; } if (pressed(L)) { c.bp = lit(L); return false; } return !!c.bp && !lit(L); },
            hints: ['คลิกค้างที่ปุ่มสีแดงบนเบรดบอร์ด = กด', 'เปลี่ยน == HIGH ในบรรทัด if เป็น == LOW', 'แก้แล้วกด อัปโหลดและรัน ใหม่'],
          },
        ],
        reflect: 'ทำไมใช้ INPUT_PULLUP แล้วกดปุ่มได้ LOW',
      },
      {
        id: 'adc', type: 'clip', title: 'คลิป 4.3 ลูกบิด อนาล็อก และ PWM', circuit: 'knob', reset: true, view: CAM_K, tab: 'serial',
        intro: 'อ่านลูกบิดเป็นตัวเลข แล้วหรี่ไฟ',
        scenes: [
          { h: 'analogRead', do: (L) => { go(L); potTo(L, 50); }, say: 'analogRead อ่านแรงดัน 0 ถึง 3.3 โวลต์ ออกมาเป็นตัวเลข <b>0 ถึง 4095</b>', pip: ADC, marks: [{ at: (L) => top(L, 4, 2.9), t: 'ลูกบิด → ขา 34' }] },
          { h: 'หมุนลูกบิด', do: (L) => { go(L); potTo(L, 90); }, say: 'หมุนลูกบิด แรงดันขากลางเปลี่ยน ตัวเลขในจอ Serial ก็เปลี่ยนตาม', pip: CODE('อ่านค่า', KNOB, [10, 13, 14]) },
          { h: 'PWM', do: (L) => { go(L); potTo(L, 25); }, say: 'PWM คือเปิดปิดไฟเร็วมาก ช่วงเปิดยาวไฟสว่าง ช่วงเปิดสั้นไฟหรี่ ค่า <b>0 ถึง 255</b>', pip: PWM, marks: [{ at: (L) => top(L, 2, 2.3), t: 'หรี่ลง' }] },
          { h: 'map', do: (L) => { go(L); potTo(L, 75); }, say: 'map แปลงช่วง 0 ถึง 4095 ให้เป็น 0 ถึง 255 แล้ว ledcWrite สั่งความสว่าง', pip: CODE('map + ledcWrite', KNOB, [11, 12]) },
          { h: 'สรุป', do: (L) => { go(L); potTo(L, 40); }, say: 'สรุป สี่คำสั่งหลักของบอร์ด สั่งออก อ่านปุ่ม อ่านอนาล็อก และหรี่ไฟ', pip: SUM },
        ],
        after: [
          { t: 'mc', q: 'ลูกบิดอยู่กึ่งกลาง (1.65 V) analogRead ได้ประมาณเท่าไร', c: ['2048', '4095', '128', '0'], a: 0, why: 'ครึ่งหนึ่งของ 4095 ≈ 2048' },
        ],
      },
      {
        id: 'knob', type: 'mission', title: 'ภารกิจ: ลูกบิดหรี่ไฟป้าย', circuit: 'knob', reset: true, view: CAM_K, tab: 'serial', method: 'ภารกิจเขียนโค้ด',
        intro: 'หมุนลูกบิด: ล้อเมาส์บนลูกบิด หรือแถบในแท็บ ชิ้นส่วน',
        tasks: [
          { t: 'กด <b>อัปโหลดและรัน</b>', check: run, hints: ['ปุ่มอยู่ในแท็บ โค้ด'] },
          { t: 'หมุนจนไฟ<b>ดับ</b>', hold: 0.8, check: (L) => run(L) && lastAdc(L) >= 0 && lastAdc(L) < 400 && cur(L, 2) < 0.0003, done: (L, c) => { c.rec.lo = lastAdc(L); }, hints: ['ชี้เมาส์ที่ลูกบิด แล้วเลื่อนล้อลง'] },
          { t: 'หมุนจน ADC <b>เกิน 3500</b>', hold: 0.8, check: (L) => run(L) && lastAdc(L) > 3500, done: (L, c) => { c.rec.hi = lastAdc(L); c.rec.ma = cur(L, 2); }, why: 'ADC สูง → duty สูง → ไฟสว่าง', hints: ['ดูตัวเลขในแท็บ Serial'] },
        ],
        table: [{ k: 'lo', n: 'ADC ตอนไฟดับ', u: '', d: 0 }, { k: 'hi', n: 'ADC ตอนสว่าง', u: '', d: 0 }, { k: 'ma', n: 'กระแส LED ตอนสว่าง', u: 'mA', mul: 1000, d: 1 }],
        reflect: 'ถ้าอยากให้ไฟ<b>สว่างสุดตอนหมุนซ้ายสุด</b> ต้องแก้คำสั่ง map อย่างไร',
      },
      {
        id: 'peer', type: 'peer', title: 'โหวต: ขา GPIO ขับปั๊มน้ำ', circuit: 'kiosk', reset: true, view: CAM_K, talk: 90, method: 'Peer Instruction', talkTip: 'ใช้คำว่า แรงดัน และ กระแส',
        q: 'ลุงชัยอยากต่อ<b>ปั๊มน้ำ 12 V</b> เข้าขา GPIO23 ตรง ๆ แล้วสั่ง HIGH ได้ไหม',
        c: ['ไม่ได้ ขาจ่ายแค่ 3.3 V ราว 40 mA ต้องใช้รีเลย์', 'ได้ ถ้าโค้ดถูก', 'ได้ ถ้าย้ายไปขา 5V', 'ได้ ถ้าใส่ delay'], a: 0,
        why: 'ขา GPIO เป็น<b>สัญญาณสั่งงาน</b> ไม่ใช่แหล่งจ่ายกำลัง โหลดใหญ่ใช้รีเลย์หรือทรานซิสเตอร์ (บทที่ 5)',
      },
      {
        id: 'deliver', type: 'story', title: 'ส่งงานลุงชัย', circuit: 'kiosk', reset: true, view: CAM_K, method: 'บทบาทสมมติ',
        lines: [
          { who: 'me', t: 'เสร็จแล้วครับลุง ไฟป้ายกะพริบ กดปุ่มแล้วไฟจ่ายน้ำติด หมุนลูกบิดหรี่ไฟได้' },
          { who: 'chai', t: 'แล้วปั๊มจริงล่ะ ต่อเข้าบอร์ดเลยได้ไหม' },
          { who: 'me', t: 'ไม่ได้ครับ ขาบอร์ดจ่ายไฟน้อย ต้องผ่านรีเลย์ก่อน' },
          { who: 'ton', t: 'ถูกต้อง บทหน้าเราจะใช้รีเลย์สั่งปั๊มที่สวนของลุงชาวสวน' },
        ],
        note: '<b>กิจกรรมคู่:</b> ผลัดกันอธิบายโค้ด Blink ทีละบรรทัด',
      },
      {
        id: 'tips', type: 'cards', title: 'กับดักของมือใหม่', method: 'คิด–คู่–แชร์',
        cards: [
          { i: 'warn', f: 'ใช้ขา 34 สั่ง LED', b: 'ขา 34–39 <b>รับเข้าอย่างเดียว</b>' },
          { i: 'bolt', f: 'ต่อ LED ที่ขา CLK D0 D1 D2 D3 CMD', b: 'ขาแฟลช <b>ห้ามใช้</b> บอร์ดรีเซ็ต' },
          { i: 'chip', f: 'ลืม pinMode(LED, OUTPUT)', b: 'ขาไม่จ่ายไฟ LED <b>ไม่ติด</b>' },
          { i: 'eye', f: 'ต่อปุ่มเข้าขาเฉย ๆ ไม่มี pull-up', b: 'ขาลอย อ่านค่า<b>สุ่ม</b> ใช้ INPUT_PULLUP' },
          { i: 'clock', f: 'delay(1) คือรอ 1 วินาที', b: 'คือ <b>1 มิลลิวินาที</b> · 1 วินาที = 1000' },
        ],
      },
      {
        id: 'count', type: 'mission', title: 'ท้าทาย: นับขวดที่ขาย', circuit: 'count', reset: true, view: CAM_K, tab: 'code', optional: true, challenge: true, method: 'ภารกิจท้าทาย',
        intro: 'กด 1 ครั้ง = ขาย 1 ขวด ให้ Serial แสดงจำนวน (ได้ดาวพิเศษ)',
        tasks: [
          { t: 'เติมโค้ด แล้วกดปุ่ม <b>3 ครั้ง</b>: Serial ขึ้น 3', hold: 0.3, check: (L) => run(L) && maxNum(L) >= 3 && /\+\+|\+=\s*1|=\s*n\s*\+\s*1/.test(L.code()), hints: ['ใต้คอมเมนต์ พิมพ์ n++;', 'แล้วพิมพ์ Serial.println(n);', 'รัน แล้วคลิกปุ่มบนเบรดบอร์ด 3 ครั้ง ดูแท็บ Serial'] },
        ],
        reflect: 'ถ้าไม่มีบรรทัด while รอปล่อยปุ่ม จะนับผิดอย่างไร',
      },
      { id: 'test', type: 'quiz', mode: 'test', n: 10, title: 'แบบทดสอบท้ายบท' },
      { id: 'exit', type: 'exit', title: 'ปิดบท: 3-2-1 และบัตรสรุปผล' },
    ],
    bank: [
      { tag: 'board', t: 'mc', q: 'ขา GPIO ใดใช้เป็น<b>เอาต์พุต</b>ไม่ได้', c: ['GPIO34', 'GPIO23', 'GPIO4', 'GPIO2'], a: 0 },
      { tag: 'board', t: 'mc', q: 'ทำไมห้ามใช้ขา GPIO6–11', c: ['ต่อกับหน่วยความจำแฟลช บอร์ดจะรีเซ็ต', 'เป็นขาไฟ 5 V', 'เป็นขา GND', 'จ่ายกระแสได้น้อย'], a: 0 },
      { tag: 'pins', t: 'mc', q: 'ขา GND บนบอร์ด ESP32 มีหลายขา ต่อถึงกันหรือไม่', c: ['ต่อถึงกันทั้งหมด', 'แยกกัน ห้ามใช้ปนกัน', 'ใช้ได้ขาเดียว', 'ขึ้นกับโค้ด'], a: 0 },
      { tag: 'code', t: 'mc', q: 'คำสั่ง pinMode ควรอยู่ส่วนใดของโค้ด', c: ['setup()', 'loop()', 'นอกฟังก์ชัน', 'หลัง delay'], a: 0 },
      { tag: 'code', t: 'mc', q: 'ลบ delay ออกทั้งหมดจากโค้ด Blink จะเห็นอย่างไร', c: ['ไฟดูเหมือนติดหรี่ค้าง เพราะกะพริบเร็วมาก', 'ไฟดับถาวร', 'บอร์ดพัง', 'ไฟกะพริบช้าลง'], a: 0 },
      { tag: 'blink', t: 'num', q: 'อยากให้ไฟติด 2 วินาที ต้องเขียน delay( ? )', a: 2000, u: 'ms', tol: 0.001, d: 0 },
      { tag: 'blink', t: 'mc', q: 'โค้ดมีแต่ digitalWrite(LED, HIGH) ใน loop ผลคือ', c: ['ไฟติดค้าง', 'ไฟกะพริบ', 'ไฟดับค้าง', 'คอมไพล์ไม่ผ่าน'], a: 0 },
      { tag: 'hi', t: 'mc', q: 'สั่ง digitalWrite(23, LOW) ขา 23 มีแรงดันเท่าไร', c: ['0 V', '3.3 V', '5 V', '1.65 V'], a: 0 },
      { tag: 'btn', t: 'mc', q: 'ปุ่มต่อขา 4 กับ GND ตั้ง INPUT_PULLUP เมื่อกดปุ่ม digitalRead(4) ได้ค่าอะไร', c: ['LOW', 'HIGH', '4095', 'สุ่ม'], a: 0 },
      { tag: 'btn', t: 'mc', q: 'เงื่อนไขใดถูกต้องสำหรับ "กดแล้วไฟติด" เมื่อใช้ INPUT_PULLUP', c: ['if (digitalRead(BTN) == LOW)', 'if (digitalRead(BTN) == HIGH)', 'if (BTN == 4)', 'if (analogRead(BTN) > 0)'], a: 0 },
      { tag: 'adc', t: 'mc', q: 'ledcWrite(LED, 255) ผลคือ', c: ['ไฟสว่างสุด', 'ไฟดับ', 'ไฟสว่างครึ่งหนึ่ง', 'บอร์ดรีเซ็ต'], a: 0 },
      { tag: 'adc', t: 'num', q: 'analogRead ได้ 4095 ใช้ map(raw, 0, 4095, 0, 255) ได้ค่าเท่าไร', a: 255, u: '', tol: 0.001, d: 0 },
      { tag: 'knob', t: 'mc', q: 'ต้องการกลับทิศลูกบิด (หมุนซ้ายสว่าง) แก้ map อย่างไร', c: ['map(raw, 0, 4095, 255, 0)', 'map(raw, 4095, 0, 4095, 0)', 'map(raw, 0, 255, 0, 4095)', 'ใช้ delay มากขึ้น'], a: 0 },
      { tag: 'peer', t: 'mc', q: 'ขา GPIO ของ ESP32 จ่ายกระแสได้ประมาณเท่าไรอย่างปลอดภัย', c: ['ราว 20–40 mA', 'ราว 1 A', 'ราว 5 A', 'ไม่จำกัด'], a: 0 },
      { tag: 'tips', t: 'mc', q: 'ปุ่มต่อเข้าขา GPIO โดยไม่ตั้ง pull-up จะเกิดอะไร', c: ['ขาลอย อ่านค่าสุ่ม', 'ไฟลัด', 'อ่านได้ LOW ตลอด', 'บอร์ดรีเซ็ต'], a: 0 },
      { tag: 'count', t: 'mc', q: 'n++ หมายถึงอะไร', c: ['เพิ่มค่า n ขึ้น 1', 'คูณ n ด้วย 2', 'พิมพ์ n', 'ตั้ง n เป็น 0'], a: 0 },
    ],
  });
})();
