/* guide.js : คู่มือการใช้สื่อ ESPlore
   ส่วนที่ต้องตรงกับบทเรียนจริง (สตอรีบอร์ด เวลา คลังข้อสอบ) ดึงจาก lesson0–5.js ตอนเปิดหน้า
   แก้บทเรียนเมื่อไร คู่มือก็ตรงเองโดยไม่ต้องพิมพ์ซ้ำ */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const plain = (s) => String(s || '').replace(/<svg[\s\S]*?<\/svg>/g, '[ภาพประกอบ] ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const LS = () => (window.PROG ? PROG.lessons.slice().sort((a, b) => a.id - b.id) : []);

  /* ===================== หลักสูตร ปวช. 2567 ===================== */
  const COURSES = {
    '20100-1005': { name: 'งานไฟฟ้าและอิเล็กทรอนิกส์เบื้องต้น', tpn: '1-3-2', note: 'รายวิชาพื้นฐานวิชาชีพ เรียนร่วมหลายสาขาในประเภทวิชาอุตสาหกรรม',
      comp: ['แสดงความรู้เกี่ยวกับหลักการวัด ทดสอบ ประกอบวงจรไฟฟ้าและอิเล็กทรอนิกส์เบื้องต้น และความปลอดภัย', 'ประกอบและตรวจสอบวงจรไฟฟ้าเบื้องต้น', 'ต่อวงจรและตรวจสอบอุปกรณ์อิเล็กทรอนิกส์เบื้องต้น', 'ใช้เครื่องมือวัดทดสอบวงจรไฟฟ้าและวงจรอิเล็กทรอนิกส์'] },
    '20105-2005': { name: 'ไมโครคอนโทรลเลอร์', tpn: '1-4-3', note: 'สาขาวิชาอิเล็กทรอนิกส์',
      comp: ['แสดงความรู้เกี่ยวกับการใช้งานไมโครคอนโทรลเลอร์', 'เขียนโปรแกรมควบคุมไมโครคอนโทรลเลอร์', 'ประกอบและทดสอบวงจรที่ควบคุมด้วยไมโครคอนโทรลเลอร์', 'ประยุกต์ใช้งานไมโครคอนโทรลเลอร์'] },
    '20105-2022': { name: 'พื้นฐานเซนเซอร์ในงานอุตสาหกรรม', tpn: '1-4-3', note: 'สาขาวิชาอิเล็กทรอนิกส์',
      comp: ['แสดงความรู้เกี่ยวกับหลักการทำงานและลักษณะสมบัติของเซนเซอร์ในงานอุตสาหกรรม', 'เลือกใช้งาน ต่อเซนเซอร์ในงานอุตสาหกรรม', 'ปรับตั้ง วัด ทดสอบและบำรุงรักษาเซนเซอร์ในงานอุตสาหกรรม'] },
    '20105-2023': { name: 'เครื่องมือวัดไฟฟ้าและอิเล็กทรอนิกส์', tpn: '1-3-2', note: 'สาขาวิชาอิเล็กทรอนิกส์',
      comp: ['แสดงความรู้เกี่ยวกับคำศัพท์พื้นฐานมาตรวิทยา ระบบหน่วยวัดสากล โครงสร้าง หลักการทำงาน และการขยายย่านการวัดของเครื่องมือวัดไฟฟ้าและอิเล็กทรอนิกส์', 'มีทักษะการวัดและทดสอบคุณสมบัติของอุปกรณ์ วงจรไฟฟ้าและอิเล็กทรอนิกส์ บำรุงรักษาเครื่องมือวัดไฟฟ้าและอิเล็กทรอนิกส์', 'วัดและทดสอบค่าความต้านทานอิมพีแดนซ์ภายใน บันทึกและคำนวณผลการทดสอบของเครื่องมือวัดไฟฟ้าและอิเล็กทรอนิกส์', 'ปฏิบัติตามข้อกำหนดพื้นฐานการปฏิบัติงานในห้องปฏิบัติการ และปฏิบัติตามข้อกำหนดด้านความปลอดภัย'] },
  };
  /* บท → [รหัสวิชา, ข้อสมรรถนะ] */
  const MAP = {
    0: [['20100-1005', [1, 4]], ['20105-2023', [4]]],
    1: [['20100-1005', [1, 2, 4]], ['20105-2023', [1, 2, 3]]],
    2: [['20100-1005', [2, 4]], ['20105-2023', [2]]],
    3: [['20100-1005', [1, 3, 4]], ['20105-2022', [1, 2]]],
    4: [['20105-2005', [1, 2, 3]]],
    5: [['20105-2005', [2, 3, 4]], ['20105-2022', [1, 2, 3]]],
  };
  /* ผลลัพธ์การเรียนรู้ 4 ด้านตามหลักสูตร ปวช. 2567 */
  const OBJ = {
    0: { a: ['ปฏิบัติตามกฎความปลอดภัยในงานไฟฟ้า', 'ใช้และเก็บเครื่องมืออย่างเป็นระเบียบ'], k: ['บอกชื่อและหน้าที่ส่วนต่าง ๆ ของเบรดบอร์ด มัลติมิเตอร์ และบอร์ด ESP32', 'บอกกฎความปลอดภัยในงานไฟฟ้า'], s: ['บังคับมุมมองโต๊ะ 3 มิติได้คล่อง', 'ต่อสาย วางอุปกรณ์ และตั้งย่านมิเตอร์ได้'], p: ['หยิบอุปกรณ์ให้ตรงกับงานที่ได้รับมอบหมาย'] },
    1: { a: ['วัดก่อนสรุป บันทึกค่าตามที่วัดได้จริง', 'ตั้งย่านและเสียบสายให้ถูกก่อนวัดทุกครั้ง'], k: ['อธิบายแรงดัน กระแส ความต้านทาน ด้วยการเปรียบเทียบกับระบบน้ำ', 'ใช้กฎของโอห์มคำนวณค่าที่ไม่รู้'], s: ['ใช้มัลติมิเตอร์วัดแรงดัน (คร่อม) กระแส (อนุกรม) และความต้านทาน (ตอนไม่มีไฟ) ได้ถูกวิธี'], p: ['วิเคราะห์หาสาเหตุไฟฉายหรี่จากผลการวัด และอธิบายผลให้ลูกค้าเข้าใจ'] },
    2: { a: ['ตัดไฟก่อนตรวจความต่อเนื่อง', 'หาจุดเสียอย่างเป็นขั้นตอน ไม่เปลี่ยนชิ้นส่วนโดยเดา'], k: ['แยกวงจรอนุกรมกับขนาน และบอกผลเมื่ออุปกรณ์ตัวหนึ่งเสีย', 'อธิบายการแบ่งแรงดันและการแยกกระแส', 'คำนวณความต้านทานรวมแบบอนุกรมและขนาน'], s: ['วัดกระแสในวงจรสองแบบ', 'หาจุดเสียด้วยขั้นตอน ดู → เช็กปี๊บ → แบ่งครึ่ง'], p: ['ซ่อมไฟประดับให้ลูกค้า และแนะนำวิธีต่อที่เหมาะกับงาน'] },
    3: { a: ['ตรวจขั้วอุปกรณ์ซ้ำก่อนจ่ายไฟ', 'ดูแลอะไหล่ให้เป็นระเบียบ'], k: ['บอกชื่อ หน้าที่ และขั้วของอุปกรณ์อิเล็กทรอนิกส์พื้นฐาน 9 ชนิด', 'อธิบายการทำงานของวงจรไฟติดเองด้วย LDR และทรานซิสเตอร์'], s: ['อ่านค่าตัวต้านทานจากแถบสีและวัดยืนยัน', 'คำนวณตัวต้านทานจำกัดกระแสของ LED', 'ประกอบวงจรไฟติดเองตอนมืด'], p: ['ทำไฟหน้าร้านที่ติดเองตอนค่ำตามความต้องการของลูกค้า'] },
    4: { a: ['ไม่ใช้ขาต้องห้ามของบอร์ด', 'ทำงานเป็นคู่ ผลัดกันพิมพ์และบอก'], k: ['บอกหน้าที่ขา 3V3 GND GPIO ขารับเข้าอย่างเดียว และขาต้องห้าม', 'อธิบายโครงสร้าง setup และ loop'], s: ['เขียนโค้ดสั่ง LED และอ่านปุ่มด้วย INPUT_PULLUP', 'อ่านค่าอนาล็อกและหรี่ไฟด้วย PWM'], p: ['ทำปุ่มกดรับน้ำและไฟป้ายของตู้น้ำหยอดเหรียญ'] },
    5: { a: ['คำนึงถึงความปลอดภัยของระบบและข้อมูล เช่น ไม่แชร์รหัส Wi-Fi ในโค้ด', 'ใช้น้ำและไฟอย่างคุ้มค่า'], k: ['เลือกเซนเซอร์ให้ตรงกับงาน', 'อธิบายแนวคิด IoT และความปลอดภัยของระบบ'], s: ['อ่านและสอบเทียบค่าเซนเซอร์ความชื้นดิน', 'ใช้รีเลย์สั่งปั๊มและเขียนเงื่อนไขควบคุมอัตโนมัติ'], p: ['ออกแบบระบบรดน้ำอัตโนมัติที่ปลอดภัยแม้เซนเซอร์เสีย'] },
  };
  const DOM = [['a', 'คุณธรรม จริยธรรม และคุณลักษณะ'], ['k', 'ความรู้'], ['s', 'ทักษะ'], ['p', 'ความสามารถในการประยุกต์ใช้และความรับผิดชอบ']];

  /* ข้อสอบแต่ละข้อวัดเป้าหมายข้อใดของบท (ตามลำดับใน goals) */
  const TAG = {
    1: { water: 1, howto: 2, ohm: 2, amp: 2, safe: 2, kvl: 3, calc: 3, vled: 3, peer: 3, batt: 4 },
    2: { sp: 1, cut: 1, tips: 1, amps: 2, peer: 2, rt: 3, hunt: 4, fix: 4 },
    3: { box: 1, find: 1, polar: 1, rev: 1, peer: 1, tips: 1, bands: 2, color: 2, meas: 2, how: 4, night: 4 },
    4: { board: 1, pins: 1, hi: 1, peer: 1, code: 2, blink: 3, btn: 3, tips: 3, count: 3, adc: 4, knob: 4 },
    5: { pick: 1, read: 2, keep: 2, sense: 3, auto: 3, peer: 3, tips: 3, iot: 4 },
  };
  const goalOf = (L, b) => (/ตัวต้านทานกี/.test(b.q) && L.id === 3 ? 3 : (TAG[L.id] || {})[b.tag] || '');

  /* ===================== เวลาโดยประมาณของแต่ละขั้น (นาที) ===================== */
  const KIND = {
    story: ['เรื่องเล่า', 'อ่าน/ฟังบทสนทนากับลูกค้าทีละประโยค', 'ตัวละคร เสียงพากย์ ฉาก 3 มิติ'],
    clip: ['คลิป 3 มิติ', 'ดูคลิปที่กล้องพาไปจุดสำคัญ หยุด ย้อน เล่นซ้ำได้', 'แอนิเมชัน 3 มิติ เสียงบรรยาย ซับไทย'],
    mission: ['ภารกิจ', 'ต่อวงจร วัดค่า หรือแก้โค้ดบนโต๊ะ 3 มิติ ระบบตรวจเองทีละข้อ มีคำใบ้', 'โต๊ะ 3 มิติ มัลติมิเตอร์ ตัวจำลองวงจร'],
    explore: ['สำรวจ', 'แตะชิ้นส่วนบนโมเดล 3 มิติเพื่อดูชื่อและหน้าที่', 'โมเดล 3 มิติ ป้ายกำกับ'],
    quiz: ['แบบฝึก', 'ตอบคำถาม เฉลยพร้อมเหตุผลทันที', 'ข้อความ ภาพ'],
    poe: ['ทาย–ลอง–อธิบาย', 'ทายผลก่อน ลองบนโต๊ะ แล้วเลือกคำอธิบาย', 'โต๊ะ 3 มิติ มัลติมิเตอร์'],
    peer: ['โหวต–คุย–โหวตใหม่', 'ตอบเอง คุยกับเพื่อนข้าง ๆ แล้วตอบใหม่', 'คำถามแนวคิด'],
    cards: ['การ์ดสรุป', 'อ่านการ์ด คิด–คู่–แชร์', 'การ์ดข้อความสั้น ไอคอน'],
    exit: ['ปิดบท', 'เขียน 3-2-1 รับบัตรสรุปผล', 'บัตรสรุปผลพร้อมรหัสยืนยัน'],
  };
  function kind(s) {
    if (s.type === 'quiz' && s.mode === 'pre') return ['ทดสอบก่อนเรียน', `ตอบ ${(s.qs || []).length || 5} ข้อตามที่รู้ ไม่เฉลย`, 'ข้อสอบปรนัย'];
    if (s.type === 'quiz' && s.mode === 'test') return ['สอบท้ายบท', `${s.n || 10} ข้อ สุ่มจากคลัง ผ่านที่ 80% สอบใหม่ได้ด้วยข้อชุดใหม่`, 'ข้อสอบปรนัย'];
    if (s.type === 'quiz' && s.optional) return ['อุ่นเครื่อง', 'ตอบ 3 ข้อจากบทก่อน ไม่คิดคะแนน', 'ข้อสอบปรนัย'];
    if (s.challenge || (s.type === 'mission' && s.optional)) return ['ภารกิจท้าทาย', 'งานปลายเปิด ไม่มีคำใบ้ (เลือกทำ)', 'โต๊ะ 3 มิติ'];
    return KIND[s.type] || [s.type, '', ''];
  }
  function mins(s) {
    if (s.type === 'clip') return Math.max(2, Math.round((s.scenes || []).reduce((a, x) => a + 1.8 + plain(x.say).length / 11, 0) / 60) + 1);
    if (s.type === 'quiz') return s.mode === 'pre' ? 6 : s.mode === 'test' ? 15 : s.optional ? 4 : 6;
    if (s.type === 'mission') return s.optional || s.challenge ? 15 : 10 + Math.max(0, ((s.tasks || []).length - 3) * 2);
    return { story: 3, explore: 6, poe: 6, peer: 8, cards: 5, exit: 8 }[s.type] || 5;
  }
  const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)} ชม. ${m % 60 ? (m % 60) + ' นาที' : ''}` : `${m} นาที`).trim();

  /* ===================== ส่วนที่สร้างจากข้อมูลบทเรียน ===================== */
  function renderObjectives(el) {
    el.innerHTML = LS().map((L) => {
      const o = OBJ[L.id] || {};
      return `<div class="keep"><h4>${esc(L.no)} ${esc(L.title)} <span class="pill">${esc(L.time || '')}</span></h4>
        <table class="grid"><tbody>${DOM.map(([k, n]) => `<tr><th style="width:30%">${n}</th><td><ul>${(o[k] || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></td></tr>`).join('')}</tbody></table></div>`;
    }).join('');
  }
  function renderCourses(el) {
    el.innerHTML = `<table class="grid"><thead><tr><th>รหัสวิชา</th><th>ชื่อวิชา</th><th class="c">ท-ป-น</th><th>สมรรถนะรายวิชา</th></tr></thead><tbody>${Object.entries(COURSES).map(([c, v]) => `<tr><td>${c}</td><td>${v.name}<br><small class="note">${v.note}</small></td><td class="c">${v.tpn}</td><td><ol>${v.comp.map((x) => `<li>${x}</li>`).join('')}</ol></td></tr>`).join('')}</tbody></table>`;
  }
  function renderMap(el) {
    const codes = Object.keys(COURSES);
    el.innerHTML = `<table class="grid"><thead><tr><th>บทเรียน</th>${codes.map((c) => `<th class="c">${c}<br><small>${COURSES[c].name}</small></th>`).join('')}</tr></thead><tbody>${LS().map((L) => {
      const m = Object.fromEntries(MAP[L.id] || []);
      return `<tr><td><b>${esc(L.no)}</b><br><small>${esc(L.title)}</small></td>${codes.map((c) => `<td class="c">${m[c] ? m[c].map((i) => `<span class="pill">ส.${i}</span>`).join(' ') : '–'}</td>`).join('')}</tr>`;
    }).join('')}</tbody></table><p class="note">ส.1, ส.2 … คือสมรรถนะรายวิชาข้อที่ 1, 2 … ของวิชานั้นตามตารางด้านบน</p>`;
  }
  function renderTimes(el) {
    let all = 0;
    const rows = LS().map((L) => {
      const req = L.steps.filter((s) => !s.optional).reduce((a, s) => a + mins(s), 0), opt = L.steps.filter((s) => s.optional).reduce((a, s) => a + mins(s), 0);
      all += req;
      return `<tr><td>${esc(L.no)}</td><td>${esc(L.title)}</td><td class="c">${L.steps.length}</td><td class="c">${fmtMin(req)}</td><td class="c">${opt ? '+' + fmtMin(opt) : '–'}</td><td class="c">${esc(L.time || '')}</td><td class="c">${(L.bank || []).length || '–'}</td></tr>`;
    }).join('');
    el.innerHTML = `<table class="grid"><thead><tr><th>บท</th><th>ชื่อบท</th><th class="c">จำนวนขั้น</th><th class="c">เวลาขั้นบังคับ</th><th class="c">ขั้นเลือกทำ</th><th class="c">เวลาที่แนะนำ (รวมคุยและสรุป)</th><th class="c">คลังข้อสอบ</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><th colspan="3">รวมขั้นบังคับทุกบท</th><th class="c">${fmtMin(all)}</th><th colspan="3"></th></tr></tfoot></table>`;
  }
  function renderStoryboards(el) {
    el.innerHTML = LS().map((L) => {
      let t = 0;
      return `<div class="sbx"><h3>${esc(L.no)} ${esc(L.title)}</h3><p class="note">งานจากลูกค้า: ${esc(L.customer || '–')} · เวลาที่แนะนำ ${esc(L.time || '')}</p>
      <div class="tw"><table class="grid sb"><thead><tr><th class="c">ขั้น</th><th>หน้าจอ</th><th>ชื่อขั้น</th><th>ผู้เรียนทำอะไร</th><th>สื่อ</th><th>หลักการสอน</th><th class="c">นาที</th></tr></thead><tbody>${L.steps.map((s, i) => {
        const [k, act, media] = kind(s), m = mins(s); t += s.optional ? 0 : m;
        return `<tr${s.optional ? ' class="opt"' : ''}><td class="c">${i + 1}</td><td>${k}${s.optional ? '<br><small>(เลือกทำ)</small>' : ''}</td><td>${esc(s.title)}</td><td>${act}</td><td>${media}</td><td>${esc(s.method || '')}</td><td class="c">${m}</td></tr>`;
      }).join('')}</tbody><tfoot><tr><th colspan="6">รวมเวลาขั้นบังคับ</th><th class="c">${t}</th></tr></tfoot></table></div></div>`;
    }).join('');
  }
  function renderIOC(el) {
    el.innerHTML = LS().filter((L) => (L.bank || []).length).map((L) => `<div class="sbx"><h3>${esc(L.no)} ${esc(L.title)}</h3>
      <p class="note">จุดประสงค์: ${L.goals.map((g, i) => `(${i + 1}) ${esc(g)}`).join(' · ')}</p>
      <div class="tw"><table class="grid ioc"><thead><tr><th class="c">ข้อ</th><th>ข้อคำถาม</th><th class="c">วัดจุดประสงค์ข้อ</th><th class="c">+1</th><th class="c">0</th><th class="c">−1</th><th>ข้อเสนอแนะ</th></tr></thead><tbody>${L.bank.map((b, i) => `<tr><td class="c">${i + 1}</td><td>${esc(plain(b.q))}</td><td class="c">${goalOf(L, b)}</td><td></td><td></td><td></td><td></td></tr>`).join('')}</tbody></table></div></div>`).join('');
  }

  /* ===================== ผังงาน (สัญลักษณ์มาตรฐาน) ===================== */
  const C = { ink: '#3b2f27', line: '#5b4a3f', acc: '#cc4a0a', soft: '#fff0e4', panel: '#fff7f1' };
  function shape(n) {
    const [x, y, w, h, t] = n, L = x - w / 2, T = y - h / 2;
    const st = `stroke="${t === 'term' ? C.acc : C.line}" stroke-width="1.5"`;
    if (t === 'term') return `<rect x="${L}" y="${T}" width="${w}" height="${h}" rx="${h / 2}" fill="${C.soft}" ${st}/>`;
    if (t === 'proc') return `<rect x="${L}" y="${T}" width="${w}" height="${h}" rx="3" fill="#fff" ${st}/>`;
    if (t === 'sub') return `<rect x="${L}" y="${T}" width="${w}" height="${h}" rx="3" fill="#fff" ${st}/><path d="M${L + 10} ${T}V${T + h}M${L + w - 10} ${T}V${T + h}" ${st} fill="none"/>`;
    if (t === 'dec') return `<path d="M${x} ${T}L${L + w} ${y}L${x} ${T + h}L${L} ${y}Z" fill="${C.panel}" ${st}/>`;
    if (t === 'io') return `<path d="M${L + 14} ${T}H${L + w}L${L + w - 14} ${T + h}H${L}Z" fill="#fff" ${st}/>`;
    if (t === 'db') return `<path d="M${L} ${T + 8}C${L} ${T - 3} ${L + w} ${T - 3} ${L + w} ${T + 8}V${T + h - 8}C${L + w} ${T + h + 3} ${L} ${T + h + 3} ${L} ${T + h - 8}Z" fill="${C.panel}" ${st}/><path d="M${L} ${T + 8}C${L} ${T + 19} ${L + w} ${T + 19} ${L + w} ${T + 8}" fill="none" ${st}/>`;
    if (t === 'doc') return `<path d="M${L} ${T}H${L + w}V${T + h - 8}C${L + w * 0.75} ${T + h - 18} ${L + w * 0.25} ${T + h + 4} ${L} ${T + h - 6}Z" fill="#fff" ${st}/>`;
    if (t === 'lane') return `<rect x="${L}" y="${T}" width="${w}" height="${h}" rx="10" fill="${C.panel}" stroke="none"/>`;
    return '';
  }
  function label(n) {
    const [x, y, , , t, s] = n, lines = String(s).split('\n'), lh = 16, y0 = y - ((lines.length - 1) * lh) / 2 + (t === 'doc' ? -3 : t === 'db' ? 6 : 0);
    return `<text x="${x}" y="${y0}" text-anchor="middle" dominant-baseline="central" font-size="13" fill="${C.ink}" ${t === 'term' ? 'font-weight="600"' : ''}>${lines.map((l, i) => `<tspan x="${x}" y="${y0 + i * lh}">${esc(l)}</tspan>`).join('')}</text>`;
  }
  function port(n, side) {
    const [x, y, w, h] = n;
    return side === 'b' ? [x, y + h / 2] : side === 't' ? [x, y - h / 2] : side === 'l' ? [x - w / 2, y] : [x + w / 2, y];
  }
  function edge(N, [a, b, lab, o = {}]) {
    const f = o.f || 'b', t = o.t || 't', p0 = port(N[a], f), p1 = port(N[b], t), pts = [p0, ...(o.via || [])];
    const last = pts[pts.length - 1], V = (s) => s === 't' || s === 'b';
    if (!o.via) {
      if (last[0] !== p1[0] && last[1] !== p1[1]) {
        if (V(f) && V(t)) { const my = (last[1] + p1[1]) / 2; pts.push([last[0], my], [p1[0], my]); }
        else if (!V(f) && V(t)) pts.push([p1[0], last[1]]);
        else if (V(f) && !V(t)) pts.push([last[0], p1[1]]);
        else { const mx = o.mx != null ? o.mx : (last[0] + p1[0]) / 2; pts.push([mx, last[1]], [mx, p1[1]]); }
      }
    }
    pts.push(p1);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('');
    let lt = '';
    if (lab) {
      const [lx, ly, an] = o.lp || (f === 'b' ? [p0[0] + 7, p0[1] + 13, 'start'] : f === 'r' ? [p0[0] + 6, p0[1] - 7, 'start'] : f === 'l' ? [p0[0] - 6, p0[1] - 7, 'end'] : [p0[0] + 7, p0[1] - 8, 'start']);
      lt = `<text x="${lx}" y="${ly}" font-size="12" fill="${C.acc}" font-weight="600" text-anchor="${an}">${esc(lab)}</text>`;
    }
    return `<path d="${d}" fill="none" stroke="${C.line}" stroke-width="1.4" marker-end="url(#ah)"${o.dash ? ' stroke-dasharray="5 4"' : ''}/>${lt}`;
  }
  function FC(w, h, N, E, extra = '') {
    const defs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.line}"/></marker></defs>`;
    const lanes = Object.values(N).filter((n) => n[4] === 'lane'), rest = Object.values(N).filter((n) => n[4] !== 'lane');
    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans Thai, sans-serif" role="img">${defs}${lanes.map(shape).join('')}${extra}${E.map((e) => edge(N, e)).join('')}${rest.map((n) => shape(n) + label(n)).join('')}</svg>`;
  }

  const FLOW = {
    legend() {
      const items = [['term', 'จุดเริ่มต้น / จุดสิ้นสุด'], ['proc', 'การทำงาน'], ['dec', 'การตัดสินใจ'], ['io', 'รับข้อมูล / แสดงผล'], ['sub', 'กระบวนการย่อยที่มีผังงานแยก'], ['db', 'การบันทึกข้อมูล'], ['doc', 'เอกสาร / รายงาน']];
      const N = {}; items.forEach(([t, s], i) => { const col = i % 4, row = Math.floor(i / 4); N['n' + i] = [70 + col * 190, 34 + row * 70, 90, 40, t, '']; });
      const txt = items.map(([, s], i) => { const n = N['n' + i]; return `<text x="${n[0]}" y="${n[1] + 34}" text-anchor="middle" font-size="12" fill="${C.ink}">${s}</text>`; }).join('');
      return FC(760, 150, N, [], txt);
    },
    system() {
      const N = {
        s: [380, 30, 230, 40, 'term', 'เปิด ESPlore บนเบราว์เซอร์'],
        d1: [380, 112, 220, 70, 'dec', 'เข้าสู่ระบบแล้ว?'],
        i1: [630, 112, 200, 50, 'io', 'สมัครสมาชิก\nหรือเข้าสู่ระบบ'],
        h: [380, 205, 280, 52, 'proc', 'หน้าแรก: บทเรียน เครื่องมือ\nและห้องเรียน (ใส่รหัสห้อง)'],
        d2: [380, 296, 220, 70, 'dec', 'บัญชีครู?'],
        t1: [630, 296, 210, 56, 'sub', 'หน้าห้องเรียนของครู\n(ผังงาน ง)'],
        d3: [380, 392, 220, 70, 'dec', 'เลือกเมนู'],
        a: [130, 492, 200, 56, 'sub', 'เรียนบทเรียน 0–5\n(ผังงาน ข และ ค)'],
        b: [380, 492, 200, 56, 'sub', 'แซนด์บ็อกซ์\nต่อวงจรและเขียนโค้ด'],
        c: [630, 492, 200, 56, 'sub', 'คลังโมเดล 3 มิติ\n67 ชิ้น'],
        db: [380, 590, 250, 58, 'db', 'บันทึกความก้าวหน้า\nในบัญชีและในเครื่อง'],
        e: [380, 672, 200, 40, 'term', 'ปิดหรือออกจากระบบ'],
      };
      const E = [['s', 'd1'], ['d1', 'i1', 'ไม่', { f: 'r', t: 'l' }], ['i1', 'h', '', { f: 'b', t: 'r' }], ['d1', 'h', 'ใช่'], ['h', 'd2'], ['d2', 't1', 'ใช่', { f: 'r', t: 'l' }], ['d2', 'd3', 'ไม่'],
        ['d3', 'a', '', { f: 'l', t: 't' }], ['d3', 'b'], ['d3', 'c', '', { f: 'r', t: 't' }], ['a', 'db', '', { f: 'b', t: 'l' }], ['b', 'db'], ['c', 'db', '', { f: 'b', t: 'r' }], ['db', 'e']];
      return FC(760, 700, N, E);
    },
    lesson() {
      const X = 380, y = (i) => 32 + i * 66;
      const N = {
        s: [X, y(0), 260, 40, 'term', 'เริ่มบท: ลูกค้านำงานมา'],
        g: [X, y(1), 280, 44, 'io', 'แสดงเป้าหมายและเวลาของบท'],
        w: [X, y(2), 280, 44, 'proc', 'อุ่นเครื่อง 3 ข้อจากบทก่อน (เลือกทำ)'],
        p: [X, y(3), 280, 44, 'io', 'ทดสอบก่อนเรียน 5 ข้อ (ไม่เฉลย)'],
        c: [X, y(4), 280, 44, 'proc', 'คลิป 3 มิติ เสียงบรรยาย ซับไทย'],
        o: [X, y(5), 280, 44, 'proc', 'ทาย–ลอง–อธิบาย (POE)'],
        m: [X, y(6), 280, 44, 'sub', 'ภารกิจลงมือบนโต๊ะ 3 มิติ (ผังงาน ค)'],
        q: [X, y(7), 280, 44, 'proc', 'แบบฝึกเฉลยทันที · โหวต–คุย–โหวตใหม่'],
        r: [X, y(8), 280, 44, 'proc', 'ส่งงานลูกค้า · การ์ดสรุป คิด–คู่–แชร์'],
        d1: [X, y(9) + 6, 220, 62, 'dec', 'ทำภารกิจท้าทาย?'],
        ch: [640, y(9) + 6, 200, 50, 'sub', 'ภารกิจท้าทาย\n(ไม่มีคำใบ้)'],
        t: [X, y(10) + 18, 280, 44, 'io', 'สอบท้ายบท 10 ข้อ สุ่มจากคลัง'],
        d2: [X, y(11) + 26, 200, 62, 'dec', 'ได้ ≥ 80%?'],
        rv: [120, y(11) + 26, 200, 54, 'proc', 'บอกขั้นที่ควรทวน\nสุ่มข้อชุดใหม่'],
        x: [X, y(12) + 36, 280, 44, 'io', 'ปิดบท 3-2-1 · บัตรสรุปผล'],
        db: [X, y(13) + 42, 300, 52, 'db', 'บันทึกคะแนนก่อน–หลัง ดาว\nเวลา และจำนวนคำใบ้'],
        e: [X, y(14) + 46, 160, 40, 'term', 'จบบท'],
      };
      const E = [['s', 'g'], ['g', 'w'], ['w', 'p'], ['p', 'c'], ['c', 'o'], ['o', 'm'], ['m', 'q'], ['q', 'r'], ['r', 'd1'],
        ['d1', 'ch', 'ใช่', { f: 'r', t: 'l' }], ['ch', 't', '', { f: 'b', t: 'r' }], ['d1', 't', 'ไม่'], ['t', 'd2'],
        ['d2', 'rv', 'ไม่', { f: 'l', t: 'r' }], ['rv', 't', '', { f: 't', t: 'l' }], ['d2', 'x', 'ใช่'], ['x', 'db'], ['db', 'e']];
      return FC(760, y(14) + 76, N, E);
    },
    mission() {
      const X = 360;
      const N = {
        s: [X, 30, 220, 40, 'term', 'เริ่มภารกิจ ข้อที่ 1'],
        a: [X, 104, 290, 46, 'io', 'แสดงโจทย์ข้อนี้สั้น ๆ 1 บรรทัด'],
        b: [X, 184, 310, 54, 'io', 'ผู้เรียนลงมือ: ต่อสาย วางชิ้นส่วน\nตั้งมิเตอร์ หรือแก้โค้ดแล้วรัน'],
        c: [X, 268, 310, 54, 'proc', 'ตัวจำลองแก้สมการวงจร (MNA)\nอัปเดตค่าบนมิเตอร์และอุปกรณ์ทุกเฟรม'],
        d: [X, 360, 230, 74, 'dec', 'ตรงเงื่อนไข\nข้อนี้?'],
        h: [630, 360, 220, 66, 'proc', 'รอผู้เรียนลองใหม่\nกดคำใบ้ได้ทีละขั้น\n(นับจำนวนคำใบ้)'],
        k: [X, 458, 310, 54, 'proc', 'บันทึกค่าที่วัด · บอกเหตุผลสั้น ๆ\nเสียงและข้อความ "สำเร็จ"'],
        e: [X, 548, 220, 70, 'dec', 'ครบทุกข้อ?'],
        n: [110, 548, 170, 44, 'proc', 'ไปข้อถัดไป'],
        f: [X, 636, 280, 42, 'term', 'ภารกิจผ่าน · ปลดล็อกขั้นต่อไป'],
      };
      const E = [['s', 'a'], ['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'h', 'ไม่', { f: 'r', t: 'l' }], ['h', 'b', '', { f: 't', t: 'r' }], ['d', 'k', 'ใช่'], ['k', 'e'],
        ['e', 'n', 'ไม่', { f: 'l', t: 'r' }], ['n', 'a', '', { f: 't', t: 'l' }], ['e', 'f', 'ใช่']];
      return FC(760, 668, N, E);
    },
    classroom() {
      const T = 130, S = 380, P = 630, y = (i) => 92 + i * 78, W = 210, H = 54;
      const N = {
        LT: [T, 360, 240, 690, 'lane', ''], LS: [S, 360, 240, 690, 'lane', ''], LP: [P, 360, 240, 690, 'lane', ''],
        t1: [T, y(0), W, H, 'proc', 'สร้างห้องเรียน'], s1: [S, y(0), W, H, 'db', 'สร้างรหัสห้อง 6 ตัว'],
        t2: [T, y(1), W, H, 'io', 'ฉายรหัสขึ้นจอทีวี'],
        p3: [P, y(2), W, H, 'io', 'ใส่รหัสห้องที่หน้าแรก'], s3: [S, y(2), W, H, 'proc', 'ตรวจรหัส · เพิ่มเข้าห้อง'],
        p4: [P, y(3), W, H, 'proc', 'เรียนบทเรียน\nต่อวงจรในแซนด์บ็อกซ์'], s4: [S, y(3), W, H, 'db', 'บันทึกความก้าวหน้า'], t4: [T, y(3), W, H, 'io', 'ตารางความก้าวหน้า\n(รีเฟรชทุก 10 วินาที)'],
        p5: [P, y(4), W, H, 'io', 'กด "ยกมือ" ระบบแนบ\nบทและขั้นที่อยู่ให้เอง'], s5: [S, y(4), W, H, 'db', 'รายการยกมือ'], t5: [T, y(4), W, H, 'io', 'การ์ดยกมือ\nเรียงตามเวลา'],
        t6: [T, y(5), W, H, 'proc', 'ตอบข้อความ\nหรือเดินไปช่วยที่โต๊ะ'], s6: [S, y(5), W, H, 'proc', 'ปิดคำขอ · เก็บข้อความ'], p6: [P, y(5), W, H, 'io', 'แจ้งเตือน "ครูรับเรื่องแล้ว"\nพร้อมข้อความครู'],
        p7: [P, y(6), W, H, 'io', 'เขียน 3-2-1 ท้ายบท'], s7: [S, y(6), W, H, 'db', 'คำถามท้ายบท'], t7: [T, y(6), W, H, 'io', 'แท็บคำถามท้ายบท\nตอบรายคนหรือทั้งห้อง'],
        t8: [T, y(7), W, H + 4, 'doc', 'ส่งออก CSV · พิมพ์รายงาน\nเฉลี่ย ร้อยละผ่าน ค่า g'],
      };
      const r = { f: 'r', t: 'l' }, l = { f: 'l', t: 'r' };
      const E = [['t1', 's1', '', r], ['s1', 't2', '', { f: 'b', t: 'r' }], ['p3', 's3', '', l], ['p4', 's4', '', l], ['s4', 't4', '', l], ['p5', 's5', '', l], ['s5', 't5', '', l],
        ['t5', 't6'], ['t6', 's6', '', r], ['s6', 'p6', '', r], ['p7', 's7', '', l], ['s7', 't7', '', l], ['t7', 't8']];
      const head = [[T, 'ครู · หน้าห้องเรียนของฉัน'], [S, 'ระบบ · เซิร์ฟเวอร์ของสถานศึกษา'], [P, 'นักเรียน · บทเรียนและแซนด์บ็อกซ์']].map(([x, s]) => `<text x="${x}" y="36" text-anchor="middle" font-size="13.5" font-weight="600" fill="${C.acc}">${s}</text>`).join('');
      return FC(760, 712, N, E, head);
    },
    arch() {
      const box = (x, y, w, h, t, sub, fill = '#fff') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${C.line}" stroke-width="1.3"/><text x="${x + w / 2}" y="${y + (sub ? h / 2 - 8 : h / 2)}" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="600" fill="${C.ink}">${esc(t)}</text>${sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 11}" text-anchor="middle" dominant-baseline="central" font-size="11.5" fill="#6e625a">${esc(sub)}</text>` : ''}`;
      const grp = (x, y, w, h, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${C.panel}" stroke="${C.acc}" stroke-width="1.4" stroke-dasharray="6 4"/><text x="${x + 16}" y="${y + 24}" font-size="14" font-weight="600" fill="${C.acc}">${esc(t)}</text>`;
      const ar = (x1, y1, x2, y2, both) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${C.line}" stroke-width="1.5" marker-end="url(#ah)"${both ? ' marker-start="url(#ah)"' : ''}/>`;
      const defs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.line}"/></marker></defs>`;
      return `<svg viewBox="0 0 760 400" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans Thai, sans-serif" role="img">${defs}
        ${grp(10, 10, 330, 380, 'เบราว์เซอร์ของนักเรียนและครู')}
        ${box(30, 50, 290, 50, 'หน้าเว็บ HTML · CSS · JavaScript', 'ไม่ต้องติดตั้งโปรแกรม')}
        ${box(30, 112, 290, 50, 'three.js (WebGL)', 'โต๊ะช่างและชิ้นส่วน 3 มิติ')}
        ${box(30, 174, 290, 50, 'ตัวจำลองวงจร MNA + ตัวรันโค้ด Arduino', 'คำนวณค่าจริงทุกเฟรม ตรวจภารกิจ')}
        ${box(30, 236, 290, 50, 'Service Worker', 'เก็บสำเนาให้เปิดได้เมื่อเน็ตหลุด')}
        ${box(30, 298, 290, 50, 'localStorage', 'สำรองความก้าวหน้าในเครื่อง')}
        ${box(375, 170, 110, 60, 'HTTPS', 'Caddy', C.soft)}
        ${grp(520, 10, 230, 380, 'เซิร์ฟเวอร์')}
        ${box(540, 60, 190, 56, 'ไฟล์หน้าเว็บ', 'static files')}
        ${box(540, 172, 190, 56, 'API บัญชีและห้องเรียน', 'Node.js (ไม่มีแพ็กเกจเสริม)')}
        ${box(540, 284, 190, 56, 'ฐานข้อมูล SQLite', 'บัญชี ความก้าวหน้า ห้องเรียน')}
        ${ar(342, 200, 373, 200, true)}${ar(487, 200, 538, 200, true)}${ar(512, 200, 538, 88)}${ar(635, 230, 635, 282, true)}
      </svg>`;
    },
  };

  /* ===================== วายร์เฟรม (ร่างหน้าจอ) ===================== */
  const WF = {
    box: (x, y, w, h, t = '', o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 6}" fill="${o.fill || '#fff'}" stroke="${o.stroke || '#9c8f86'}" stroke-width="1.2"${o.dash ? ' stroke-dasharray="5 4"' : ''}/>${t ? `<text text-anchor="middle" dominant-baseline="central" font-size="${o.fs || 12}" fill="#5b4a3f">${String(t).split('\n').map((l, i, a) => `<tspan x="${x + w / 2}" y="${y + h / 2 + (i - (a.length - 1) / 2) * 16}">${esc(l)}</tspan>`).join('')}</text>` : ''}`,
    lines: (x, y, w, n, gap = 12) => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * gap}" width="${i === n - 1 ? w * 0.6 : w}" height="5" rx="2.5" fill="#e3d9d1"/>`).join(''),
    num: (x, y, k) => `<circle cx="${x}" cy="${y}" r="11" fill="${C.acc}"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="700" fill="#fff">${k}</text>`,
    lesson() {
      const b = WF.box, n = WF.num;
      return `<svg viewBox="0 0 760 470" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans Thai, sans-serif" role="img">
        ${b(0, 0, 760, 470, '', { fill: '#fafafa', r: 10 })}
        ${b(10, 10, 740, 40, '', { fill: '#fff' })}${b(20, 18, 90, 24, 'โลโก้')}${b(120, 18, 230, 24, 'เครื่องมือ: ต่อสาย · มิเตอร์ · ลบ · สีสาย · ย้อน')}${b(560, 18, 90, 24, 'ยกมือ', { fill: '#fff0e4' })}${b(660, 18, 32, 24, '')}
        ${b(10, 58, 200, 402, '', { fill: '#fff' })}${b(20, 66, 180, 20, 'ชื่อบท · ขั้น 3/17')}${b(20, 92, 180, 10, '', { r: 5, fill: '#f3e7de' })}
        ${b(20, 112, 180, 24, 'หัวข้อขั้น')}${WF.lines(24, 146, 170, 4)}${b(20, 200, 180, 110, 'เนื้อหาขั้น: เรื่องเล่า คลิป\nภารกิจ คำถาม', { fill: '#fff7f1' })}
        ${b(20, 420, 70, 30, 'ย้อน')}${b(130, 420, 70, 30, 'ต่อไป', { fill: '#ffe2cc' })}
        ${b(218, 58, 320, 402, 'โต๊ะช่าง 3 มิติ', { fill: '#eef0ef', fs: 14 })}${b(300, 66, 230, 22, 'มุมกล้อง: รวม · เบรดบอร์ด · ESP32 · บน')}${b(240, 410, 280, 34, 'แถบข้อความ / ตัวควบคุมคลิป')}
        ${b(546, 58, 204, 402, '', { fill: '#fff' })}${b(554, 66, 188, 24, 'แท็บ: ชิ้นส่วน · มิเตอร์ · ตรวจวงจร')}${b(554, 100, 188, 46, 'จอมิเตอร์', { fill: '#e9f0dc' })}${WF.lines(558, 160, 180, 6)}
        ${n(20, 18, 1)}${n(120, 18, 2)}${n(560, 18, 3)}${n(20, 112, 4)}${n(130, 420, 5)}${n(232, 110, 6)}${n(546, 58, 7)}${n(240, 410, 8)}
      </svg>`;
    },
    teacher() {
      const b = WF.box, n = WF.num;
      return `<svg viewBox="0 0 760 430" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans Thai, sans-serif" role="img">
        ${b(0, 0, 760, 430, '', { fill: '#fafafa', r: 10 })}
        ${b(10, 10, 740, 40, '', { fill: '#fff' })}${b(20, 18, 120, 24, 'โลโก้ · สำหรับครู')}${b(560, 18, 90, 24, 'คู่มือครู')}${b(656, 18, 84, 24, 'หน้าแรก')}
        ${b(10, 60, 170, 360, '', { fill: '#fff' })}${b(20, 70, 150, 46, 'ห้อง ชอ.1/1 · 32 คน', { fill: '#fff0e4' })}${b(20, 124, 150, 46, 'ห้อง ชอ.1/2 · 30 คน')}${b(20, 186, 150, 70, 'สร้างห้องใหม่', { dash: true })}
        ${b(190, 60, 360, 40, 'ชื่อห้อง · วันที่สร้าง')}${b(560, 60, 190, 40, 'รหัส RXXWLZ · ฉายขึ้นจอ', { fill: '#fff0e4' })}
        ${[0, 1, 2, 3].map((i) => b(190 + i * 142, 110, 132, 56, ['นักเรียน', 'เข้าวันนี้', 'กำลังยกมือ', 'เฉลี่ยสอบ'][i], { fill: i === 2 ? '#fff0e4' : '#fff' })).join('')}
        ${b(190, 176, 560, 30, 'แท็บ: ยกมือ · ความก้าวหน้า · คำถามท้ายบท · ข้อความถึงห้อง')}
        ${b(190, 214, 560, 26, 'เลือกบท: ทุกบท · บท 0 … 5   |   ส่งออก CSV · พิมพ์')}
        ${b(190, 248, 560, 172, '', { fill: '#fff' })}${Array.from({ length: 6 }, (_, i) => `<rect x="200" y="${258 + i * 26}" width="540" height="18" rx="3" fill="${i ? '#f6f1ed' : '#efe4da'}"/>`).join('')}
        <text x="470" y="267" text-anchor="middle" dominant-baseline="central" font-size="11" fill="#5b4a3f">เลขที่ · ชื่อ · ความคืบหน้า · อยู่ที่ขั้น · ก่อน · หลัง · ดาว · นาที · คำใบ้</text>
        ${n(20, 70, 1)}${n(190, 60, 2)}${n(560, 60, 3)}${n(190, 110, 4)}${n(190, 176, 5)}${n(190, 214, 6)}${n(190, 248, 7)}
      </svg>`;
    },
    home() {
      const b = WF.box, n = WF.num;
      return `<svg viewBox="0 0 760 400" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans Thai, sans-serif" role="img">
        ${b(0, 0, 760, 400, '', { fill: '#fafafa', r: 10 })}
        ${b(10, 10, 740, 40, '', { fill: '#fff' })}${b(20, 18, 140, 24, 'โลโก้ ESPlore')}${b(560, 18, 140, 24, 'ตราสถาบัน')}${b(708, 18, 32, 24, '')}
        ${b(30, 64, 380, 28, 'หัวเรื่อง: สำรวจไฟฟ้าและ ESP32 ด้วยมือคุณเอง', { fs: 12.5 })}${b(30, 100, 130, 30, 'เรียนต่อ', { fill: '#ffe2cc' })}
        ${[0, 1, 2, 3].map((i) => b(30, 146 + i * 62, 480, 54, `การ์ดบทเรียน ${i}: ชื่อบท · ลูกค้า · เวลา · แถบความคืบหน้า · ดาว`)).join('')}
        ${b(530, 64, 210, 80, 'บัตรผู้เรียน: ชื่อ ห้อง เลขที่\nบทที่จบ ดาว นาที', { fill: '#fff7f1' })}
        ${b(530, 154, 210, 100, 'ห้องเรียน: ใส่รหัสห้อง\nหรือ ข้อความจากครู', { fill: '#fff' })}
        ${b(530, 264, 210, 56, 'เครื่องมือ: แซนด์บ็อกซ์ · คลังโมเดล')}${b(530, 330, 210, 56, 'สำหรับครู: ห้องเรียน · คู่มือ')}
        ${n(20, 18, 1)}${n(30, 100, 2)}${n(30, 146, 3)}${n(530, 64, 4)}${n(530, 154, 5)}${n(530, 264, 6)}
      </svg>`;
    },
  };

  /* ===================== ประกอบหน้า ===================== */
  function toc() {
    const out = [];
    document.querySelectorAll('main h2[id], main section.chapter > h2').forEach((h) => {
      const sec = h.closest('section'); if (!sec.id) return;
      out.push(`<li class="t2"><a href="#${sec.id}">${esc(h.textContent.trim())}</a></li>`);
      sec.querySelectorAll(':scope > h3[id]').forEach((h3) => out.push(`<li class="t3"><a href="#${h3.id}">${esc(h3.textContent.trim())}</a></li>`));
    });
    $('#toc').innerHTML = out.join('');
  }
  function run() {
    const put = (id, fn) => { const el = document.getElementById(id); if (el) el.innerHTML = typeof fn === 'function' ? fn() : fn; };
    renderCourses($('#courses')); renderMap($('#cmap')); renderObjectives($('#objs')); renderTimes($('#times')); renderStoryboards($('#sb-all')); renderIOC($('#ioc'));
    put('fc-legend', FLOW.legend); put('fc-system', FLOW.system); put('fc-lesson', FLOW.lesson); put('fc-mission', FLOW.mission); put('fc-class', FLOW.classroom); put('fc-arch', FLOW.arch);
    put('wf-home', WF.home); put('wf-lesson', WF.lesson); put('wf-teacher', WF.teacher);
    document.querySelectorAll('[data-count]').forEach((el) => {
      const k = el.dataset.count, L = LS();
      el.textContent = k === 'lessons' ? L.length : k === 'steps' ? L.reduce((a, x) => a + x.steps.length, 0) : k === 'bank' ? L.reduce((a, x) => a + (x.bank || []).length, 0) : k === 'missions' ? L.reduce((a, x) => a + x.steps.filter((s) => s.type === 'mission').length, 0) : k === 'clips' ? L.reduce((a, x) => a + x.steps.filter((s) => s.type === 'clip').length, 0) : '';
    });
    toc();
    document.documentElement.classList.add('ready');
  }
  window.GUIDE = { FLOW, WF, COURSES, MAP, OBJ, LS, mins };
  if (!document.getElementById('toc')) return;   // หน้าสไลด์ใช้แค่แผนภาพ
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
