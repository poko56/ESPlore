/* sim.js : แก้วงจรไฟฟ้าแบบวิเคราะห์แรงดันโหนด (MNA) + ตัวแปลและรันโค้ด Arduino (ภาษา C แบบย่อ) สำหรับ ESP32 */
(function () {
  'use strict';
  const S = (window.SIM = {});

  /* ---------------- ขาของบอร์ด ESP32 DevKit 38 ขา ---------------- */
  S.J2 = ['3V3', 'EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', 'GND', '13', 'D2', 'D3', 'CMD', '5V'];
  S.J3 = ['GND', '23', '22', 'TX', 'RX', '21', 'GND', '19', '18', '5', '17', '16', '4', '0', '2', '15', 'D1', 'D0', 'CLK'];
  const L2G = { VP: 36, VN: 39, TX: 1, RX: 3, D0: 7, D1: 8, D2: 9, D3: 10, CMD: 11, CLK: 6 };
  S.labelGpio = (lb) => (L2G[lb] ?? (/^\d+$/.test(lb) ? +lb : null));
  S.labelNode = (lb) => (['3V3', '5V', 'GND', 'EN'].includes(lb) ? lb : 'G' + S.labelGpio(lb));
  S.GPIOS = new Set([...S.J2, ...S.J3].map(S.labelGpio).filter((n) => n !== null));
  S.ADC = new Set([36, 39, 34, 35, 32, 33, 25, 26, 27, 14, 12, 13, 4, 0, 2, 15]);
  S.INONLY = new Set([34, 35, 36, 39]);
  S.FLASH = new Set([6, 7, 8, 9, 10, 11]);

  /* ---------------- รวมจุดที่ต่อถึงกันเป็น "โหนด" ---------------- */
  const prio = (x) => (x === 'GND' ? 4 : x === '3V3' || x === '5V' ? 3 : /^G\d+$/.test(x) ? 2 : /^RAIL/.test(x) ? 1 : 0);
  S.UF = class {
    constructor() { this.p = new Map(); }
    find(a) { let r = a; for (;;) { const q = this.p.get(r); if (q === undefined) { this.p.set(r, r); break; } if (q === r) break; r = q; } let c = a; while (c !== r) { const q = this.p.get(c); this.p.set(c, r); c = q; } return r; }
    union(a, b) { const ra = this.find(a), rb = this.find(b); if (ra === rb) return; if (prio(rb) > prio(ra)) this.p.set(ra, rb); else this.p.set(rb, ra); }
  };

  /* ---------------- แก้สมการวงจร ----------------
     องค์ประกอบ: R {a,b,r} · V {a(+),b(−),v,r} · D {a(แอโนด),k,vf,rs,id} · SW {a,b,on}
     โหนดชื่อ GND คือ 0 V · ไดโอดหาสถานะเปิด/ปิดด้วยการวนซ้ำ */
  function mna(elems, dst) {
    const idx = new Map(), nodes = [];
    const id = (n) => { if (n === 'GND' || n == null) return -1; let i = idx.get(n); if (i === undefined) { i = nodes.length; idx.set(n, i); nodes.push(n); } return i; };
    for (const e of elems) { e._a = id(e.a); e._b = id(e.t === 'D' ? e.k : e.b); }
    const N = nodes.length, A = new Float64Array(N * N), B = new Float64Array(N);
    const g2 = (a, b, g) => { if (a >= 0) A[a * N + a] += g; if (b >= 0) A[b * N + b] += g; if (a >= 0 && b >= 0) { A[a * N + b] -= g; A[b * N + a] -= g; } };
    const i2 = (a, b, i) => { if (a >= 0) B[a] += i; if (b >= 0) B[b] -= i; };
    for (let i = 0; i < N; i++) A[i * N + i] += 1e-9;
    for (const e of elems) {
      if (e.t === 'R') g2(e._a, e._b, 1 / Math.max(e.r, 1e-4));
      else if (e.t === 'V') { const g = 1 / e.r; g2(e._a, e._b, g); i2(e._a, e._b, e.v * g); }
      else if (e.t === 'D') { if (dst[e.id]) { const g = 1 / e.rs; g2(e._a, e._b, g); i2(e._a, e._b, e.vf * g); } else g2(e._a, e._b, 1e-9); }
      else if (e.t === 'SW') g2(e._a, e._b, e.on ? 20 : 1e-9);
    }
    for (let c = 0; c < N; c++) {
      let p = c, mx = Math.abs(A[c * N + c]);
      for (let r = c + 1; r < N; r++) { const v = Math.abs(A[r * N + c]); if (v > mx) { mx = v; p = r; } }
      if (mx < 1e-15) continue;
      if (p !== c) { for (let k = 0; k < N; k++) { const t = A[c * N + k]; A[c * N + k] = A[p * N + k]; A[p * N + k] = t; } const t = B[c]; B[c] = B[p]; B[p] = t; }
      const d = A[c * N + c];
      for (let r = c + 1; r < N; r++) { const f = A[r * N + c] / d; if (!f) continue; for (let k = c; k < N; k++) A[r * N + k] -= f * A[c * N + k]; B[r] -= f * B[c]; }
    }
    const X = new Float64Array(N);
    for (let r = N - 1; r >= 0; r--) { let s = B[r]; for (let k = r + 1; k < N; k++) s -= A[r * N + k] * X[k]; const d = A[r * N + r]; X[r] = Math.abs(d) > 1e-15 ? s / d : 0; }
    return { v: (n) => (n === 'GND' || n == null ? 0 : idx.has(n) ? X[idx.get(n)] : 0), nodes };
  }
  const cur = (e, v) => {
    const vab = v(e.a) - v(e.t === 'D' ? e.k : e.b);
    if (e.t === 'R') return vab / Math.max(e.r, 1e-4);
    if (e.t === 'V') return (e.v - vab) / e.r;
    if (e.t === 'D') return e.on ? Math.max(0, (vab - e.vf) / e.rs) : 0;
    if (e.t === 'SW') return e.on ? vab * 20 : 0;
    return 0;
  };
  /* builder(V, mem, it) คืนรายการองค์ประกอบ โดยดูแรงดันรอบก่อน V(node) สำหรับอุปกรณ์ควบคุม (ทรานซิสเตอร์ รีเลย์) */
  S.solve = function (builder, mem = {}) {
    let V = () => 0, res, elems;
    for (let it = 0; it < 40; it++) {
      elems = builder(V, mem, it);
      res = mna(elems, mem);
      let changed = false, worst = null, wv = 0;
      for (const e of elems) if (e.t === 'D') {
        const vd = res.v(e.a) - res.v(e.k), on = !!mem[e.id];
        if (on && (vd - e.vf) / e.rs < -1e-7) { mem[e.id] = false; changed = true; }
        else if (!on && vd > e.vf + 1e-4 && vd - e.vf > wv) { wv = vd - e.vf; worst = e; }
      }
      if (worst) { mem[worst.id] = true; changed = true; }
      let dmax = 0; for (const n of res.nodes) dmax = Math.max(dmax, Math.abs(res.v(n) - V(n)));
      const prev = res; V = (n) => prev.v(n);
      if (!changed && it > 0 && dmax < 2e-4) break;
    }
    for (const e of elems) { if (e.t === 'D') e.on = !!mem[e.id]; e.i = cur(e, res.v); }
    res.elems = elems; res.mem = mem;
    return res;
  };
  /* โหนดที่มีทางนำไฟฟ้าถึงแหล่งจ่ายหรือ GND (ใช้ตรวจ "ขาลอย") */
  S.driven = function (res) {
    const adj = new Map(), add = (a, b) => { if (a == null || b == null) return; (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
    const q = ['GND'], seen = new Set(q);
    for (const e of res.elems) {
      const g = e.t === 'R' ? 1 / e.r : e.t === 'V' ? 1 / e.r : e.t === 'D' ? (e.on ? 1 : 0) : e.t === 'SW' ? (e.on ? 1 : 0) : 0;
      if (g > 2e-7) add(e.a, e.t === 'D' ? e.k : e.b);
      if (e.t === 'V' && !seen.has(e.a)) { seen.add(e.a); q.push(e.a); }
    }
    while (q.length) { const n = q.pop(); for (const m of adj.get(n) || []) if (!seen.has(m)) { seen.add(m); q.push(m); } }
    return seen;
  };

  /* ================= ตัวแปลโค้ด Arduino → JavaScript ================= */
  const TYPES = '(?:unsigned\\s+long\\s+long|unsigned\\s+long|unsigned\\s+int|unsigned\\s+char|unsigned\\s+short|unsigned|signed\\s+char|long\\s+long|long\\s+int|short\\s+int|long|int|short|float|double|bool|boolean|byte|char|String|uint8_t|uint16_t|uint32_t|uint64_t|int8_t|int16_t|int32_t|int64_t|size_t|word|auto)';
  const INT_T = /^(unsigned|signed|long|int|short|byte|uint|size_t|word)/;
  S.CLASSES = ['DHT', 'Servo', 'LiquidCrystal_I2C', 'Adafruit_SSD1306', 'Adafruit_NeoPixel'];
  /* หัวฟังก์ชัน: m[1]=ย่อหน้า m[2]=ชนิด m[3]=ชื่อ m[4]=พารามิเตอร์ m[5]='{' | ';' | '' */
  const FN = new RegExp('^(\\s*)(?:static\\s+|inline\\s+)*(void|' + TYPES + ')\\s*[*&]?\\s+([A-Za-z_]\\w*)\\s*\\(([^()]*)\\)\\s*(\\{|;|$)');
  const DECL = new RegExp('(^\\s*|[;({]\\s*)((?:static\\s+)?(?:const\\s+)?(?:volatile\\s+)?)(' + TYPES + ')\\s*[*&]?\\s*(?=[A-Za-z_])', 'g');

  function stripComments(src) {
    let out = '', i = 0, q = null;
    const n = src.length;
    while (i < n) {
      const c = src[i], d = src[i + 1];
      if (q) { out += c; if (c === '\\' && i + 1 < n) { out += d; i += 2; continue; } if (c === q || c === '\n') q = null; i++; continue; }
      if (c === '"' || c === "'") { q = c; out += c; i++; continue; }
      if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && d === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') out += '\n'; i++; } i += 2; continue; }
      out += c; i++;
    }
    return out;
  }
  const splitTop = (s, sep) => { const out = []; let d = 0, cur = ''; for (const c of s) { if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; if (c === sep && d === 0) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };

  function lint(lines) {
    let depth = 0;
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i].trim();
      if (!L) continue;
      let par = 0;
      for (const ch of L) { if (ch === '{') depth++; else if (ch === '}') depth--; else if (ch === '(') par++; else if (ch === ')') par--; }
      if (depth < 0) return { line: i + 1, msg: 'มีวงเล็บปีกกาปิด } เกินมา' };
      if (L[0] === '#') continue;
      if (/;$/.test(L) && par !== 0 && !/^for\b/.test(L)) return { line: i + 1, msg: par > 0 ? 'วงเล็บ ( ยังไม่ได้ปิด' : 'มีวงเล็บปิด ) เกินมา' };
      if (/[;{},:]$/.test(L) || /^[})\]]/.test(L)) continue;
      if (/^(if|else|for|while|switch|do|case|default)\b/.test(L)) continue;
      if (/(&&|\|\||[+\-*/%<>=,(?])$/.test(L)) continue;
      if (FN.test(L)) continue;
      if (/^(public|private|protected)\s*:/.test(L)) continue;
      return { line: i + 1, msg: 'ลืมใส่เครื่องหมาย ; ปิดท้ายคำสั่ง' };
    }
    if (depth > 0) return { line: lines.length, msg: 'วงเล็บปีกกา { ยังปิดไม่ครบ (ขาด } อีก ' + depth + ' ตัว)' };
    return null;
  }

  S.translate = function (src) {
    const strs = [];
    const code = stripComments(src.replace(/\r/g, '')).replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, (m) => { strs.push(m); return '\u0001' + (strs.length - 1) + '\u0001'; });
    const lines = code.split('\n');
    const le = lint(lines);
    if (le) return { err: le };
    const funcs = new Set(), intVars = new Set();
    lines.forEach((l) => { const m = l.match(FN); if (m && m[5] !== ';' && !/^(if|while|for|switch|return|else)$/.test(m[3])) funcs.add(m[3]); });
    if (!funcs.has('setup') || !funcs.has('loop')) return { err: { line: 1, msg: 'โปรแกรม Arduino ต้องมีทั้ง void setup() และ void loop()' } };
    const declLine = (line) => {
      let out = '', last = 0, m;
      DECL.lastIndex = 0;
      while ((m = DECL.exec(line))) {
        const start = m.index + m[1].length;
        let j = DECL.lastIndex, d = 0;
        for (; j < line.length; j++) { const c = line[j]; if (c === '(' || c === '{' || c === '[') d++; else if (c === ')' || c === '}' || c === ']') { if (d === 0) break; d--; } else if (c === ';' && d === 0) break; }
        const body = line.slice(DECL.lastIndex, j);
        if (/^[A-Za-z_]\w*\s*\(/.test(body)) continue;
        const T = m[3], isInt = INT_T.test(T), isConst = /const/.test(m[2]);
        const parts = splitTop(body, ',').map((dcl) => {
          const mm = dcl.match(/^\s*([A-Za-z_]\w*)\s*((?:\[[^\]]*\])*)\s*(?:=\s*([\s\S]*?))?\s*$/);
          if (!mm) return dcl;
          const [, name, arr, init] = mm;
          if (arr) {
            if (init !== undefined) return `${name} = ${init.replace(/\{/g, '[').replace(/\}/g, ']')}`;
            const dims = [...arr.matchAll(/\[([^\]]*)\]/g)].map((x) => x[1] || '0');
            return `${name} = __arr(${dims.join(',')})`;
          }
          if (isInt) intVars.add(name);
          if (init === undefined) return `${name} = ${T === 'String' ? '""' : /bool/.test(T) ? 'false' : '0'}`;
          return `${name} = ${isInt && !/^-?\d+$/.test(init.trim()) ? '__int(' + init.trim() + ')' : init.trim()}`;
        });
        out += line.slice(last, start) + (isConst ? 'const ' : 'let ') + parts.join(', ');
        last = j; DECL.lastIndex = j;
      }
      return out + line.slice(last);
    };
    const callRe = new RegExp('(?<![\\w.$])(?<!function\\s+)(' + ['delay', 'delayMicroseconds', 'pulseIn', ...[...funcs].filter((f) => f !== 'setup' && f !== 'loop')].join('|') + ')\\s*\\(', 'g');
    /* ใส่จุดพักใน while/for ทุกตัว เพื่อไม่ให้หน้าเว็บค้างเมื่อวนซ้ำไม่รู้จบ */
    const loopYield = (l) => {
      let out = '', i = 0, pend = false;
      const re = /(?<![\w.$])(while|for)\s*\(|(?<![\w.$])do\s*\{/g; let m;
      while ((m = re.exec(l))) {
        if (m[0].startsWith('do')) { out += l.slice(i, m.index + m[0].length) + ' await __y();'; i = re.lastIndex; continue; }
        let d = 1, j = re.lastIndex;
        for (; j < l.length && d; j++) { if (l[j] === '(') d++; else if (l[j] === ')') d--; }
        let k = j; while (k < l.length && /\s/.test(l[k])) k++;
        if (l[k] === '{') { out += l.slice(i, k + 1) + ' await __y();'; i = k + 1; }
        else if (l[k] === ';' && m[1] === 'while' && !/\}\s*$/.test(l.slice(0, m.index))) { out += l.slice(i, k) + ' { await __yw(); }'; i = k + 1; }
        else if (k >= l.length) pend = true;
        re.lastIndex = Math.max(j, re.lastIndex);
      }
      return [out + l.slice(i), pend];
    };
    let pendingLoop = false;
    const out = lines.map((raw) => {
      let l = raw;
      const t = l.trim();
      if (t.startsWith('#')) {
        const d = t.match(/^#define\s+([A-Za-z_]\w*)\s*(.*)$/);
        return d ? `const ${d[1]} = ${d[2].trim() || 'true'};` : '';
      }
      l = l.replace(/&\s*Wire\b/g, 'Wire');
      const fm = l.match(FN);
      if (fm && fm[5] === ';' && /^\s*$/.test(l.slice(fm[0].length))) return '';
      if (fm && funcs.has(fm[3])) {
        const ps = fm[4].trim() === 'void' ? '' : splitTop(fm[4], ',').map((p) => { const q = p.trim().match(/([A-Za-z_]\w*)\s*(\[\s*\])?\s*(=.*)?$/); return q ? q[1] + (q[3] ? ' ' + q[3] : '') : ''; }).filter(Boolean).join(', ');
        l = fm[1] + `async function ${fm[3]}(${ps}) ` + l.slice(fm[0].length - fm[5].length);
      }
      const cm = l.match(new RegExp('^(\\s*)(' + S.CLASSES.join('|') + ')\\s+([A-Za-z_]\\w*(?:\\s*,\\s*[A-Za-z_]\\w*)*)\\s*(\\((.*)\\))?\\s*;\\s*$'));
      if (cm) return cm[1] + 'let ' + cm[3].split(',').map((n) => `${n.trim()} = new ${cm[2]}(${cm[5] || ''})`).join(', ') + ';';
      l = l.replace(/\b(\d+\.\d*|\.\d+|\d+)[fF]\b/g, '$1').replace(/\b(\d+)(?:UL|ul|LL|ll|L|l|U|u)\b/g, '$1');
      l = l.replace(/\(\s*(?:unsigned\s+)?(?:int|long|byte|uint8_t|uint16_t|uint32_t|int16_t|int32_t)\s*\)\s*\(/g, '__int(')
        .replace(/\(\s*(?:unsigned\s+)?(?:int|long|byte|uint8_t|uint16_t|uint32_t|int16_t|int32_t)\s*\)\s*([A-Za-z_][\w.]*(?:\([^()]*\))?)/g, '__int($1)')
        .replace(/\(\s*(?:float|double)\s*\)\s*/g, '');
      l = declLine(l);
      l = l.replace(/(?<![\w.$])int\s*\(/g, '__int(').replace(/(?<![\w.$])(?:float|double)\s*\(/g, '(');
      l = l.replace(/->/g, '.').replace(/::/g, '.').replace(/\.length\s*\(\s*\)/g, '.length').replace(/&\s*Wire\b/g, 'Wire').replace(/\bNULL\b/g, 'null')
        .replace(/(?<![\w.$])F\s*\(\s*(\u0001\d+\u0001)\s*\)/g, '$1')
        .replace(/sizeof\s*\(\s*(\w+)\s*\)\s*\/\s*sizeof\s*\(\s*\1\s*\[\s*0\s*\]\s*\)/g, '$1.length');
      if (intVars.size) {
        const iv = [...intVars].join('|');
        l = l.replace(new RegExp('(?<=^\\s*|[;{]\\s*)(' + iv + ')\\s*([+\\-*/%]?)=(?!=)\\s*([^;]+);', 'g'), (m0, n, op, ex) => `${n} = __int(${op ? n + ' ' + op + ' (' + ex + ')' : ex});`);
      }
      l = l.replace(callRe, 'await $1(');
      if (pendingLoop && /^\s*\{/.test(l)) l = l.replace('{', '{ await __y();');
      const [l2, pend] = loopYield(l);
      pendingLoop = pend;
      return l2;
    });
    const body = '{' + out.join('\n').replace(/\u0001(\d+)\u0001/g, (m, i) => strs[+i]) + '\n;return { setup, loop };\n}';
    return { body, funcs };
  };

  /* ================= ตัวรันโปรแกรม ================= */
  const STOP = { stop: true };
  S.STOP = STOP;
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  S.API_NAMES = ['pinMode', 'digitalWrite', 'digitalRead', 'analogRead', 'analogWrite', 'analogReadResolution', 'ledcSetup', 'ledcAttachPin', 'ledcAttach', 'ledcWrite', 'tone', 'noTone', 'delay', 'delayMicroseconds', 'millis', 'micros', 'pulseIn', 'map', 'constrain', 'min', 'max', 'abs', 'sq', 'sqrt', 'pow', 'sin', 'cos', 'tan', 'floor', 'ceil', 'round', 'random', 'randomSeed', 'isnan', 'isinf', 'String', 'Serial', 'Wire', 'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP', 'INPUT_PULLDOWN', 'LED_BUILTIN', 'DEC', 'HEX', 'BIN', 'OCT', 'PI', 'DHT11', 'DHT22', 'NEO_GRB', 'NEO_RGB', 'NEO_KHZ800', 'SSD1306_SWITCHCAPVCC', 'SSD1306_WHITE', 'SSD1306_BLACK', 'WHITE', 'BLACK', 'INVERSE', 'A0', 'A3', 'A4', 'A5', 'A6', 'A7', 'A10', 'A11', 'A12', 'A13', 'A14', 'A15', 'A16', 'A17', 'A18', 'A19', ...S.CLASSES];

  S.Runtime = class {
    /* world: { solve(), V(key), net(key), parts, serial(s), warn(key,msg), onChange() } */
    constructor(world) { this.w = world; this.running = false; this.reset(); }
    reset() {
      this.gpio = new Map(); this.ledc = new Map(); this.ledcPin = new Map(); this.servos = []; this.lcds = []; this.oleds = []; this.pixels = []; this.dhts = []; this.tones = new Map();
      this.sda = 21; this.scl = 22; this.serialOn = false; this.waits = new Set(); this.yc = 0;
    }
    g(p) { let s = this.gpio.get(p); if (!s) { s = { mode: 'IN', out: 0, pwm: null }; this.gpio.set(p, s); } return s; }
    millis() { return Math.floor(performance.now() - this.t0); }
    sleep(ms) {
      return new Promise((res, rej) => {
        if (!this.running) return rej(STOP);
        const w = { rej }; this.waits.add(w);
        w.t = setTimeout(() => { this.waits.delete(w); this.running ? res() : rej(STOP); }, Math.max(0, ms));
      });
    }
    stop() { this.running = false; this.waits.forEach((w) => { clearTimeout(w.t); w.rej(STOP); }); this.waits.clear(); }
    checkPin(p, what) {
      if (typeof p !== 'number' || !Number.isFinite(p)) throw new Error(`${what}: หมายเลขขาต้องเป็นตัวเลข แต่ได้ "${p}"`);
      if (S.FLASH.has(p)) { const e = new Error(`ESP32 รีเซ็ตตัวเอง: ขา GPIO${p} ต่อกับหน่วยความจำแฟลชภายใน ห้ามนำมาใช้`); e.boot = true; throw e; }
      if (!S.GPIOS.has(p)) throw new Error(`${what}: บอร์ดนี้ไม่มีขา GPIO${p}`);
    }
    compile(src) {
      const tr = S.translate(src);
      if (tr.err) return tr;
      try {
        this.env = this.makeEnv();
        const names = Object.keys(this.env);
        this.fn = new AsyncFunction(...names, tr.body);
        return { ok: true };
      } catch (e) {
        return { err: { line: 0, msg: 'รูปแบบโค้ดไม่ถูกต้อง: ' + S.thaiError(e) } };
      }
    }
    async run(onEnd) {
      this.reset(); this.env = this.makeEnv(); this.running = true; this.t0 = performance.now();
      const names = Object.keys(this.env);
      try {
        const prog = await this.fn(...names.map((n) => this.env[n]));
        await prog.setup();
        while (this.running) { await prog.loop(); await this.yieldNow(); }
      } catch (e) {
        if (e !== STOP) { this.running = false; onEnd && onEnd(e); return; }
      }
      onEnd && onEnd(null);
    }
    async yieldNow() { if (!this.running) throw STOP; await new Promise((r) => setTimeout(r, 0)); if (!this.running) throw STOP; }
    makeEnv() {
      const rt = this, W = this.w;
      const num = (v) => (typeof v === 'boolean' ? +v : v);
      const fmt = (v, f) => {
        v = num(v);
        if (typeof v === 'number') {
          if (f === 16) return (Math.trunc(v) >>> 0).toString(16).toUpperCase();
          if (f === 2) return (Math.trunc(v) >>> 0).toString(2);
          if (f === 8) return (Math.trunc(v) >>> 0).toString(8);
          if (f === 10) return String(Math.trunc(v));
          if (Number.isNaN(v)) return 'nan';
          if (!Number.isInteger(v)) return v.toFixed(f ?? 2);
          return String(v);
        }
        return v == null ? '' : String(v);
      };
      const out = (s) => { if (!rt.serialOn) { W.warn('serial', 'ไม่เห็นข้อความใน Serial: ต้องเรียก Serial.begin(115200) ใน setup() ก่อน'); return; } W.serial(s); };
      const sprintf = (f, ...a) => { let i = 0; return String(f).replace(/%(-?\d*)(?:\.(\d+))?([dfsicuxXl%])/g, (m, w, p, c) => { if (c === '%') return '%'; const v = a[i++]; let s = c === 'f' ? Number(v).toFixed(p ?? 6) : c === 'x' ? (v >>> 0).toString(16) : c === 'X' ? (v >>> 0).toString(16).toUpperCase() : c === 'c' ? String.fromCharCode(v) : c === 'd' || c === 'i' || c === 'u' || c === 'l' ? String(Math.trunc(v)) : String(v); if (w) s = +w < 0 ? s.padEnd(-w) : s.padStart(+w); return s; }); };
      const vpin = (p) => W.V('G' + p);
      const gpioKey = (p) => 'G' + p;
      const setPwm = (p, d) => { const s = rt.g(p); if (S.INONLY.has(p)) { W.warn('inonly' + p, `ขา GPIO${p} รับสัญญาณเข้าได้อย่างเดียว สั่งให้จ่ายไฟออกไม่ได้`); return; } s.mode = 'OUT'; s.pwm = Math.max(0, Math.min(1, d)); W.onChange(); };
      const ledcBits = new Map();
      const env = {
        HIGH: 1, LOW: 0, INPUT: 'IN', OUTPUT: 'OUT', INPUT_PULLUP: 'PU', INPUT_PULLDOWN: 'PD', LED_BUILTIN: 2, DEC: 10, HEX: 16, BIN: 2, OCT: 8, PI: Math.PI,
        DHT11: 11, DHT22: 22, NEO_GRB: 0, NEO_RGB: 0, NEO_KHZ800: 0, SSD1306_SWITCHCAPVCC: 2, SSD1306_WHITE: 1, SSD1306_BLACK: 0, WHITE: 1, BLACK: 0, INVERSE: 2,
        A0: 36, A3: 39, A4: 32, A5: 33, A6: 34, A7: 35, A10: 4, A11: 0, A12: 2, A13: 15, A14: 13, A15: 12, A16: 14, A17: 27, A18: 25, A19: 26,
        __int: (x) => Math.trunc(num(x)) || 0,
        __arr: (...d) => { const mk = (k) => (k >= d.length ? 0 : Array.from({ length: d[k] }, () => mk(k + 1))); return mk(0); },
        __y: async () => { if (++rt.yc % 4000 === 0) await rt.yieldNow(); else if (!rt.running) throw STOP; },
        __yw: () => rt.sleep(4),
        pinMode(p, m) {
          rt.checkPin(p, 'pinMode');
          const s = rt.g(p);
          if (m === 'OUT' && S.INONLY.has(p)) { W.warn('inonly' + p, `ขา GPIO${p} (34–39) เป็นขารับสัญญาณเข้าอย่างเดียว ตั้งเป็น OUTPUT ไม่ได้`); s.mode = 'IN'; }
          else if (m === 'PU' && S.INONLY.has(p)) { W.warn('pu' + p, `ขา GPIO${p} ไม่มีตัวต้านทาน pull-up ภายใน ต้องต่อตัวต้านทานภายนอกเอง`); s.mode = 'IN'; }
          else s.mode = m || 'IN';
          s.pwm = null; s.set = true; W.onChange();
        },
        digitalWrite(p, v) {
          rt.checkPin(p, 'digitalWrite');
          const s = rt.g(p); s.out = num(v) ? 1 : 0; s.pwm = null;
          if (s.mode !== 'OUT') W.warn('nomode' + p, `สั่ง digitalWrite(${p}, …) แต่ยังไม่ได้ตั้ง pinMode(${p}, OUTPUT) ขาจึงไม่จ่ายไฟออก`);
          W.onChange(true);
        },
        digitalRead(p) {
          rt.checkPin(p, 'digitalRead');
          const s = rt.g(p);
          if (s.mode === 'OUT') return s.out;
          const r = W.solve();
          if (!W.isDriven('G' + p)) { W.warn('float' + p, `ขา GPIO${p} ลอย (ไม่ได้ต่อกับ 3V3 หรือ GND ผ่านอะไรเลย) ค่าที่อ่านได้จะสุ่ม ลองใช้ INPUT_PULLUP`); return Math.random() < 0.5 ? 1 : 0; }
          return r.v(W.net(gpioKey(p))) > 1.65 ? 1 : 0;
        },
        analogRead(p) {
          rt.checkPin(p, 'analogRead');
          if (!S.ADC.has(p)) { W.warn('adc' + p, `ขา GPIO${p} อ่านค่าแอนะล็อกไม่ได้ ใช้ขา 32–39 (ADC1) จะดีที่สุด`); return 0; }
          const r = W.solve();
          if (!W.isDriven('G' + p)) { W.warn('float' + p, `ขา GPIO${p} ลอย ค่าแอนะล็อกจึงแกว่งไปมา ตรวจการต่อสาย`); return Math.floor(1200 + Math.random() * 1600); }
          const v = r.v(W.net(gpioKey(p)));
          if (v > 3.6) W.warn('ov' + p, `แรงดัน ${v.toFixed(2)} V เข้าขา GPIO${p} เกิน 3.3 V อาจทำให้ ESP32 เสีย ควรใช้วงจรแบ่งแรงดัน`);
          return Math.max(0, Math.min(4095, Math.round((v / 3.3) * 4095 + (Math.random() - 0.5) * 12)));
        },
        analogReadResolution() {},
        analogWrite(p, v) { rt.checkPin(p, 'analogWrite'); setPwm(p, num(v) / 255); },
        ledcSetup(ch, f, bits) { ledcBits.set('c' + ch, bits || 8); return f; },
        ledcAttachPin(p, ch) { rt.checkPin(p, 'ledcAttachPin'); rt.ledc.set(ch, p); rt.g(p).mode = 'OUT'; },
        ledcAttach(p, f, bits) { rt.checkPin(p, 'ledcAttach'); ledcBits.set('p' + p, bits || 8); rt.ledcPin.set(p, true); rt.g(p).mode = 'OUT'; return true; },
        ledcWrite(c, duty) {
          if (rt.ledc.has(c)) { const p = rt.ledc.get(c); setPwm(p, duty / (2 ** (ledcBits.get('c' + c) || 8) - 1)); }
          else if (rt.ledcPin.has(c)) setPwm(c, duty / (2 ** (ledcBits.get('p' + c) || 8) - 1));
          else W.warn('ledc' + c, `ledcWrite(${c}, …) ยังไม่ได้ผูกขาก่อน ใช้ ledcAttach(ขา, ความถี่, ความละเอียด) ใน setup()`);
        },
        tone(p, f, d) { rt.checkPin(p, 'tone'); const s = rt.g(p); s.mode = 'OUT'; s.out = 1; s.pwm = null; rt.tones.set(p, f); W.onChange(true); if (d) setTimeout(() => { if (rt.tones.get(p) === f) env.noTone(p); }, d); },
        noTone(p) { rt.tones.delete(p); const s = rt.g(p); s.out = 0; W.onChange(true); },
        delay: (ms) => rt.sleep(num(ms)),
        delayMicroseconds: async (us) => { if (us > 2000) return rt.sleep(us / 1000); if (!rt.running) throw STOP; },
        millis: () => rt.millis(),
        micros: () => Math.floor((performance.now() - rt.t0) * 1000),
        async pulseIn(p, lvl = 1, timeout = 1000000) {
          rt.checkPin(p, 'pulseIn');
          const us = W.pulse(p, lvl);
          if (us > 0) { await rt.sleep(Math.max(1, us / 1000)); return Math.round(us); }
          await rt.sleep(Math.min(1000, timeout / 1000)); return 0;
        },
        map: (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a) + c),
        constrain: (x, a, b) => Math.min(b, Math.max(a, x)),
        min: Math.min, max: Math.max, abs: Math.abs, sq: (x) => x * x, sqrt: Math.sqrt, pow: Math.pow, sin: Math.sin, cos: Math.cos, tan: Math.tan, floor: Math.floor, ceil: Math.ceil, round: Math.round,
        random: (a, b) => (b === undefined ? Math.floor(Math.random() * a) : a + Math.floor(Math.random() * (b - a))),
        randomSeed() {},
        isnan: (x) => Number.isNaN(x), isinf: (x) => !Number.isFinite(x) && !Number.isNaN(x),
        String: (v, d) => (typeof v === 'number' && d !== undefined && [2, 8, 16].includes(d) && Number.isInteger(v) ? fmt(v, d) : typeof v === 'number' && (d !== undefined || !Number.isInteger(v)) ? v.toFixed(d ?? 2) : globalThis.String(v ?? '')),
        Serial: {
          begin() { rt.serialOn = true; }, print: (v, f) => out(fmt(v, f)), println: (v = '', f) => out(fmt(v, f) + '\n'), printf: (f, ...a) => out(sprintf(f, ...a)),
          available: () => 0, read: () => -1, flush() {}, setTimeout() {},
        },
        Wire: { begin(sda, scl) { if (sda !== undefined) { rt.sda = sda; rt.scl = scl; } }, setClock() {} },
      };
      class DHT {
        constructor(pin, type) { this.pin = pin; this.type = type; rt.dhts.push(this); }
        begin() { rt.checkPin(this.pin, 'DHT'); rt.g(this.pin).mode = 'IN'; }
        _p() { const p = W.findModule('dht11', 'S', this.pin); if (!p) { W.warn('dht' + this.pin, `อ่าน DHT11 ไม่ได้ (ได้ค่า nan): ไม่พบขา S ของ DHT11 ต่ออยู่กับ GPIO${this.pin} หรือเซนเซอร์ยังไม่มีไฟเลี้ยง`); return null; } return p; }
        readTemperature(f) { const p = this._p(); if (!p) return NaN; const t = Math.round((W.env.temp + (Math.random() - 0.5) * 0.4) * 10) / 10; return f ? Math.round(((t * 9) / 5 + 32) * 10) / 10 : t; }
        readHumidity() { const p = this._p(); if (!p) return NaN; return Math.round(W.env.hum); }
      }
      class Servo {
        constructor() { this.pin = -1; this.a = 90; }
        attach(p) { rt.checkPin(p, 'Servo.attach'); this.pin = p; rt.g(p).mode = 'SERVO'; if (!rt.servos.includes(this)) rt.servos.push(this); W.onChange(); return 1; }
        write(a) { this.a = Math.max(0, Math.min(180, num(a))); W.onChange(); }
        writeMicroseconds(us) { this.write(((us - 544) / (2400 - 544)) * 180); }
        read() { return Math.round(this.a); }
        attached() { return this.pin >= 0; }
        detach() { const i = rt.servos.indexOf(this); if (i >= 0) rt.servos.splice(i, 1); this.pin = -1; }
        setPeriodHertz() {}
      }
      class LiquidCrystal_I2C {
        constructor(addr, cols = 16, rows = 2) { this.addr = addr; this.cols = cols; this.rows = rows; this.buf = ['', ''].map(() => ' '.repeat(16)); this.cx = 0; this.cy = 0; this.bl = false; this.ready = false; rt.lcds.push(this); }
        init() { this.ready = true; this.clear(); } begin() { this.init(); }
        backlight() { this.bl = true; } noBacklight() { this.bl = false; }
        clear() { this.buf = ['', ''].map(() => ' '.repeat(16)); this.cx = this.cy = 0; } home() { this.cx = this.cy = 0; }
        setCursor(c, r) { this.cx = Math.trunc(c); this.cy = Math.trunc(r); }
        print(v, f) { const s = fmt(v, f); for (const ch of s) { if (this.cy >= 0 && this.cy < 2 && this.cx >= 0 && this.cx < 16) { const row = this.buf[this.cy]; this.buf[this.cy] = row.slice(0, this.cx) + ch + row.slice(this.cx + 1); } this.cx++; } return s.length; }
        write(c) { return this.print(typeof c === 'number' ? String.fromCharCode(c) : c); }
        display() {} noDisplay() {} cursor() {} noCursor() {} blink() {} noBlink() {}
      }
      class Adafruit_SSD1306 {
        constructor(w = 128, h = 64) { this.w = w; this.h = h; this.cv = document.createElement('canvas'); this.cv.width = 128; this.cv.height = 64; this.c = this.cv.getContext('2d'); this.out = document.createElement('canvas'); this.out.width = 128; this.out.height = 64; this.ts = 1; this.col = 1; this.x = 0; this.y = 0; this.ok = false; this.shown = false; this.clearDisplay(); rt.oleds.push(this); }
        begin() { this.ok = !!W.findI2C('oled'); if (!this.ok) W.warn('oled', 'display.begin() ไม่สำเร็จ: ไม่พบจอ OLED ที่ขา SDA = GPIO' + rt.sda + ' และ SCL = GPIO' + rt.scl + ' หรือจอยังไม่มีไฟเลี้ยง'); return this.ok; }
        _c(c) { return (c ?? this.col) ? '#fff' : '#000'; }
        clearDisplay() { this.c.fillStyle = '#000'; this.c.fillRect(0, 0, 128, 64); }
        setTextSize(s) { this.ts = Math.max(1, Math.trunc(s)); } setTextColor(c) { this.col = c; } setCursor(x, y) { this.x = x; this.y = y; } setTextWrap() {} setRotation() {} cp437() {} setFont() {} dim() {} invertDisplay() {}
        width() { return 128; } height() { return 64; }
        print(v, f) {
          const s = fmt(v, f), cw = 6 * this.ts, chh = 8 * this.ts;
          this.c.fillStyle = this._c(); this.c.textBaseline = 'top'; this.c.font = `700 ${Math.round(7.6 * this.ts)}px "IBM Plex Mono",monospace`;
          for (const ch of s) {
            if (ch === '\n') { this.x = 0; this.y += chh; continue; }
            if (this.x + cw > 128) { this.x = 0; this.y += chh; }
            if (ch.charCodeAt(0) > 126) this.c.fillRect(this.x, this.y + this.ts, 5 * this.ts, 7 * this.ts);
            else this.c.fillText(ch, this.x, this.y);
            this.x += cw;
          }
        }
        println(v = '', f) { this.print(v, f); this.x = 0; this.y += 8 * this.ts; }
        write(c) { this.print(typeof c === 'number' ? String.fromCharCode(c) : c); }
        drawPixel(x, y, c) { this.c.fillStyle = this._c(c); this.c.fillRect(Math.round(x), Math.round(y), 1, 1); }
        drawLine(x0, y0, x1, y1, c) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; this.c.fillStyle = this._c(c); for (let k = 0; k < 400; k++) { this.c.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
        drawFastHLine(x, y, w, c) { this.fillRect(x, y, w, 1, c); } drawFastVLine(x, y, h, c) { this.fillRect(x, y, 1, h, c); }
        drawRect(x, y, w, h, c) { this.fillRect(x, y, w, 1, c); this.fillRect(x, y + h - 1, w, 1, c); this.fillRect(x, y, 1, h, c); this.fillRect(x + w - 1, y, 1, h, c); }
        fillRect(x, y, w, h, c) { this.c.fillStyle = this._c(c); this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
        drawRoundRect(x, y, w, h, r, c) { this.drawRect(x, y, w, h, c); } fillRoundRect(x, y, w, h, r, c) { this.fillRect(x, y, w, h, c); }
        drawCircle(x0, y0, r, c, fill) { this.c.fillStyle = this._c(c); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = x * x + y * y; if (fill ? d <= r * r + r : d <= r * r + r && d >= r * r - r) this.c.fillRect(x0 + x, y0 + y, 1, 1); } }
        fillCircle(x, y, r, c) { this.drawCircle(x, y, r, c, true); }
        display() {
          const id = this.c.getImageData(0, 0, 128, 64), d = id.data;
          for (let i = 0; i < d.length; i += 4) { const on = d[i] > 110 ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = on; d[i + 3] = 255; }
          this.out.getContext('2d').putImageData(id, 0, 0); this.shown = true; this.ver = (this.ver || 0) + 1;
        }
      }
      class Adafruit_NeoPixel {
        constructor(n, pin) { this.n = n; this.pin = pin; this.px = new Array(n).fill(0); this.shown = new Array(n).fill(0); this.br = 255; rt.pixels.push(this); }
        begin() { rt.checkPin(this.pin, 'NeoPixel'); rt.g(this.pin).mode = 'OUT'; }
        show() { this.shown = this.px.map((c) => { const k = this.br / 255; return (((((c >> 16) & 255) * k) | 0) << 16) | (((((c >> 8) & 255) * k) | 0) << 8) | (((c & 255) * k) | 0); }); this.ver = (this.ver || 0) + 1; W.onChange(); }
        clear() { this.px.fill(0); } fill(c = 0, a = 0, k) { for (let i = a; i < (k ? a + k : this.n); i++) this.px[i] = c; }
        setPixelColor(i, r, g, b) { if (i < 0 || i >= this.n) return; this.px[i] = g === undefined ? r >>> 0 : ((r & 255) << 16) | ((g & 255) << 8) | (b & 255); }
        getPixelColor(i) { return this.px[i] || 0; }
        setBrightness(b) { this.br = Math.max(0, Math.min(255, b)); } numPixels() { return this.n; }
        Color(r, g, b) { return ((r & 255) << 16) | ((g & 255) << 8) | (b & 255); }
        ColorHSV(h = 0, s = 255, v = 255) { h = (h % 65536) / 65536; s /= 255; v /= 255; const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s); const [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6]; return this.Color(r * 255, g * 255, b * 255); }
        gamma32(c) { return c; }
        static Color(r, g, b) { return ((r & 255) << 16) | ((g & 255) << 8) | (b & 255); }
      }
      Object.assign(env, { DHT, Servo, LiquidCrystal_I2C, Adafruit_SSD1306, Adafruit_NeoPixel });
      return env;
    }
  };

  /* ข้อความผิดพลาดเป็นภาษาไทย พร้อมเดาชื่อที่น่าจะพิมพ์ผิด */
  S.thaiError = function (e) {
    const m = String(e && e.message || e);
    let r;
    if ((r = m.match(/^(\w+) is not defined/))) {
      const n = r[1], low = n.toLowerCase();
      const g = S.API_NAMES.find((a) => a.toLowerCase() === low) || S.API_NAMES.find((a) => lev(a.toLowerCase(), low) <= 2);
      return `ไม่รู้จักคำว่า "${n}"` + (g ? ` หมายถึง "${g}" หรือเปล่า? (ตัวพิมพ์เล็ก–ใหญ่ต้องตรงกัน)` : ' ตรวจการสะกด หรือประกาศตัวแปรก่อนใช้');
    }
    if ((r = m.match(/(\S+) is not a function/))) return `เรียกใช้ ${r[1]} เป็นคำสั่งไม่ได้ ตรวจชื่อคำสั่งหรือไลบรารี`;
    if ((r = m.match(/Cannot read propert(?:y|ies) of (undefined|null)/))) return 'ใช้ตัวแปรที่ยังไม่มีค่า (undefined) ตรวจว่าประกาศวัตถุ เช่น DHT dht(4, DHT11); แล้วหรือยัง';
    if (/Unexpected token|Unexpected identifier|missing \) after|Unexpected end of input|Invalid or unexpected token/.test(m)) return 'เขียนคำสั่งผิดรูปแบบ ตรวจวงเล็บ เครื่องหมาย ; และเครื่องหมายคำพูด';
    if (/has already been declared/.test(m)) return 'ประกาศตัวแปรชื่อเดิมซ้ำ: ' + m.split("'")[1];
    if (/Assignment to constant/.test(m)) return 'เปลี่ยนค่าตัวแปรที่ประกาศเป็น const ไม่ได้';
    return m;
  };
  function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
  S.errLine = function (e) { const m = String(e && e.stack || '').match(/<anonymous>:(\d+):\d+/) || String(e && e.stack || '').match(/Function:(\d+):\d+/); return m ? Math.max(1, +m[1] - 2) : 0; };
})();
