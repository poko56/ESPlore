#!/usr/bin/env node
/* make-voice.mjs : สร้างไฟล์เสียงบรรยายภาษาไทยของทุกบทเรียนด้วย ElevenLabs แล้วเก็บไว้ในโฟลเดอร์ audio/
   ใช้ครั้งเดียวตอนเตรียมบทเรียน (หรือเมื่อแก้คำบรรยาย) หน้าเว็บจะเล่นไฟล์ที่สร้างไว้ ไม่ต้องใช้คีย์ตอนเรียน

   วิธีใช้ (คีย์อยู่ในตัวแปรแวดล้อมเท่านั้น ไม่ถูกเขียนลงไฟล์ใด ๆ):
     ELEVENLABS_API_KEY=xxxx node tools/make-voice.mjs
   ตัวเลือก (ไม่ใส่ก็ได้):
     VOICE_TON=<voice id>   เสียงพี่ต้น (ผู้บรรยายหลัก)
     VOICE_AUNT=<voice id>  เสียงป้าสมศรี / ลูกค้า
     VOICE_ME=<voice id>    เสียงเด็กฝึกงาน
     VOICE_UNCLE=<voice id> เสียงลุงชัย / ลุงบุญ (ลูกค้าผู้ชาย)
     EL_MODEL=eleven_v3     โมเดลที่รองรับภาษาไทย
     EL_LANG=th             บังคับภาษา (ใส่เมื่อโมเดลรองรับ language_code)
     EL_STABILITY=0.4       ความนิ่งของเสียง (ต่ำ = มีอารมณ์มากขึ้น ค่าเริ่มต้น 0.4)
     --dry                  แสดงรายการประโยคและจำนวนตัวอักษร โดยไม่เรียก API
     --clean                ลบไฟล์เสียงเก่าที่ไม่ได้ใช้แล้ว
     --redo                 สร้างใหม่ทุกประโยค (ใช้เมื่อเปลี่ยนเสียงหรือสไตล์ ให้ทุกบทฟังเข้ากัน)
     --no-tags              ไม่ใส่แท็กอารมณ์ ([curious] [excited] [sighs] ...)
     --yes                  ไม่ต้องเปิดเสียงตัวอย่างและถามก่อนสร้าง
   แท็กอารมณ์ (Eleven v3) ใส่ให้อัตโนมัติจากบริบท หรือกำหนดเองในบทเรียนด้วย tone: 'curious' (ใส่ tone: '' เพื่อไม่ใส่)
   แท็กไม่ถูกนับในชื่อไฟล์ หน้าเว็บจึงหาไฟล์เจอเหมือนเดิม */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import os from 'node:os';
import readline from 'node:readline/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'audio');
const has = (f) => process.argv.includes(f);
const DRY = has('--dry'), CLEAN = has('--clean'), REDO = has('--redo'), YES = has('--yes');
const KEY = process.env.ELEVENLABS_API_KEY || '';
const MODEL = process.env.EL_MODEL || 'eleven_v3';
const LANG = process.env.EL_LANG || '';
let TAGS = !has('--no-tags') && /v3|v4/.test(MODEL);
const STAB = Math.min(1, Math.max(0, +(process.env.EL_STABILITY ?? 0.4)));
/* ค่าเริ่มต้นเป็นเสียงสำเร็จรูปของ ElevenLabs ควรเปลี่ยนเป็นเสียงภาษาไทยจาก Voice Library เพื่อสำเนียงที่เป็นธรรมชาติ */
/* ใส่ได้หลายรหัสคั่นด้วยจุลภาค ถ้ารหัสแรกไม่มีในบัญชี สคริปต์จะลองรหัสถัดไป */
const ids = (env, def) => (process.env[env] || def).split(',').map((v) => v.trim()).filter(Boolean);
const VOICES = {
  ton: ids('VOICE_TON', 'pNInz6obpgDQGcFmaJgB'),
  aunt: ids('VOICE_AUNT', '21m00Tcm4TlvDq8ikWAM'),
  /* เด็กฝึกงานเป็นผู้ชาย (พูด "ครับ"): Liam, Charlie, Josh, Antoni */
  me: ids('VOICE_ME', 'TX3LPaxmHKxFdv7VOQHJ,IKne3meq5aSn9XLyUdCD,TxGEqnHWrfWFTfGW9XjX,ErXwobaYiN019PkySvjV'),
  uncle: ids('VOICE_UNCLE', 'onwK4e9ZLuTAKqWW03F9,yoZ06aMxZJJ28mfd3POQ,VR6AewLTigWG4xSOukaG,pNInz6obpgDQGcFmaJgB'),
};
/* ลูกค้าในบทที่ 2–5 ใช้เสียงที่ใกล้เคียง (ชื่อไฟล์ยังคิดจากชื่อตัวละครเดิม หน้าเว็บจึงหาไฟล์เจอ) */
const ALIAS = { nan: 'aunt', jan: 'aunt', chai: 'uncle', boon: 'uncle' };

/* โหลดไฟล์บทเรียนของหน้าเว็บในกล่องแยก เพื่อดึงคำบรรยายทั้งหมด */
const ctx = { console, localStorage: { getItem: () => null, setItem() {} } };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
const lessonFiles = fs.readdirSync(path.join(ROOT, 'js')).filter((n) => /^lesson\d+\.js$/.test(n)).sort();
for (const f of ['voice.js', 'progress.js', ...lessonFiles]) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f });
const V = ctx.VOICE, lessons = ctx.PROG.lessons;

/* แท็กอารมณ์จากบริบท (ใช้เฉพาะแท็กที่ ElevenLabs ระบุไว้ในคู่มือ v3: curious excited sighs laughs whispers)
   คำถาม → [curious] · อุทาน ! → [excited] · ลูกค้ามาเล่าปัญหาครั้งแรก → [sighs] · เด็กฝึกงาน/ลูกค้าได้ของคืน → [excited] */
const ASK = /(\?|ไหม|มั้ย|เหรอ|หรือเปล่า|ล่ะ|อะไรบ้าง|ยังไง|อย่างไร|ทำไม|กี่)(ครับ|คะ|ค่ะ|พี่|ลุง|ป้า|น้อง)?$/;
const toneOf = (who, t, first) => {
  const s = V.fix(t);
  if (/!/.test(s)) return 'excited';
  if (ASK.test(s)) return 'curious';
  if (who === 'ton') return '';
  if (who === 'me') return 'excited';
  return first ? 'sighs' : 'excited';
};
const items = new Map();
const add = (who, text, where, tone) => { const k = V.key(who, text); if (!items.has(k)) items.set(k, { k, who: VOICES[who] ? who : ALIAS[who] || 'ton', text: V.fix(text), where, tone: tone || '' }); };
for (const L of lessons) {
  let first = true;
  for (const s of L.steps) {
    if (s.type === 'clip') s.scenes.forEach((sc, i) => add(sc.who || s.who || 'ton', sc.say, `${L.no} · ${s.title} ฉาก ${i + 1}`, sc.tone));
    if (s.type === 'story') { (s.lines || []).forEach((l, i) => add(l.who || 'ton', l.t, `${L.no} · ${s.title} บรรทัด ${i + 1}`, l.tone ?? toneOf(l.who || 'ton', l.t, first))); first = false; }
  }
}
const say = (x) => (TAGS && x.tone ? `[${x.tone}] ${x.text}` : x.text);
const list = [...items.values()];
const chars = list.reduce((a, x) => a + x.text.length, 0);
fs.mkdirSync(OUT, { recursive: true });
const fileOf = (x) => path.join(OUT, x.k + '.mp3');
const todo = REDO ? list : list.filter((x) => !fs.existsSync(fileOf(x)));
console.log(`ประโยคทั้งหมด ${list.length} (${chars} ตัวอักษร) · ต้องสร้างใหม่ ${todo.length} (${todo.reduce((a, x) => a + x.text.length, 0)} ตัวอักษร) · โมเดล ${MODEL}`);

if (DRY) { todo.forEach((x) => console.log(`- [${x.who}] ${x.where}: ${say(x)}`)); process.exit(0); }
if (todo.length && !KEY) { console.error('ยังไม่ได้ตั้งค่า ELEVENLABS_API_KEY'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, fail = 0;
/* สร้างเสียง 1 ประโยค คืนค่า true เมื่อสำเร็จ */
async function speak(x, label) {
  const body = { text: say(x), model_id: MODEL, voice_settings: { stability: STAB, similarity_boost: 0.75 } };
  if (LANG) body.language_code = LANG;
  let tries = 0;
  for (;;) {
    tries++;
    let res;
    try {
      res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICES[x.who][0]}?output_format=mp3_44100_128`, {
        method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' }, body: JSON.stringify(body),
      });
    } catch (e) { res = { ok: false, status: 0, text: async () => String(e) }; }
    if (res.ok) {
      fs.writeFileSync(fileOf(x), Buffer.from(await res.arrayBuffer()));
      ok++; console.log(`${label} ${x.where}${TAGS && x.tone ? ` [${x.tone}]` : ''}`);
      await sleep(250); return true;
    }
    const msg = (await res.text()).slice(0, 300);
    if (res.status === 404 && /voice_not_found/.test(msg) && VOICES[x.who].length > 1) { console.log(`  ไม่มีเสียง ${VOICES[x.who][0]} ในบัญชี ลองเสียงถัดไป`); VOICES[x.who].shift(); tries = 0; continue; }
    /* บางโมเดลรับค่าความนิ่งได้เฉพาะบางค่า: ตัดการตั้งค่าเสียงออกแล้วลองอีกครั้ง */
    if (res.status === 400 && /stabil|voice_settings/i.test(msg) && body.voice_settings) { console.log('  โมเดลไม่รับค่าความนิ่งนี้ ใช้ค่าเริ่มต้นแทน'); delete body.voice_settings; tries = 0; continue; }
    if ((res.status === 429 || res.status >= 500 || res.status === 0) && tries < 5) { console.log(`  รอแล้วลองใหม่ (${res.status})`); await sleep(2000 * tries); continue; }
    fail++; console.error(`${label} ไม่สำเร็จ ${res.status}: ${msg}`);
    if (res.status === 401 || res.status === 403) { console.error('คีย์ไม่ถูกต้องหรือไม่มีสิทธิ์ ใช้คีย์ใหม่แล้วลองอีกครั้ง'); process.exit(1); }
    return false;
  }
}

/* ลองฟังก่อน: สร้าง 3 ประโยคที่มีอารมณ์ต่างกัน เปิดให้ฟัง แล้วถามว่าจะสร้างทั้งหมดไหม (ประหยัดเครดิตถ้าเสียงยังไม่ถูกใจ) */
const done = new Set();
if (todo.length && !YES && process.stdin.isTTY) {
  const pick = [];
  for (const t of ['sighs', 'curious', 'excited', '']) { const x = todo.find((q) => q.tone === t && !pick.includes(q)); if (x) pick.push(x); if (pick.length === 3) break; }
  console.log(`\nสร้างเสียงตัวอย่าง ${pick.length} ประโยคให้ฟังก่อน...`);
  for (const [i, x] of pick.entries()) if (await speak(x, `[ตัวอย่าง ${i + 1}/${pick.length}]`)) {
    done.add(x.k);
    console.log(`  ข้อความ: ${say(x)}`);
    if (process.platform === 'darwin') try { execFileSync('afplay', [fileOf(x)]); } catch (e) { /* เปิดเสียงไม่ได้ ฟังจากไฟล์แทน */ }
    else console.log(`  ฟังได้ที่ ${fileOf(x)}`);
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const chars = todo.filter((x) => !done.has(x.k)).reduce((a, x) => a + say(x).length, 0);
  const ans = (await rl.question(`\nสร้างที่เหลือ ${todo.length - done.size} ประโยค (~${chars} ตัวอักษร)?\n  y = สร้างแบบมีอารมณ์  ·  p = สร้างแบบไม่มีแท็กอารมณ์ (ถ้าได้ยินคำในวงเล็บถูกอ่านออกเสียง)  ·  n = ยกเลิก\n> `)).trim().toLowerCase();
  rl.close();
  if (ans === 'p') { TAGS = false; done.clear(); }
  else if (ans !== 'y') { console.log('ยกเลิกแล้ว ไฟล์ตัวอย่างยังอยู่ในโฟลเดอร์ audio'); }
  if (ans !== 'y' && ans !== 'p') todo.length = 0;
}
for (const [n, x] of todo.entries()) if (!done.has(x.k)) await speak(x, `[${n + 1}/${todo.length}]`);

/* รายชื่อไฟล์ให้หน้าเว็บอ่าน: เฉพาะประโยคที่มีไฟล์อยู่จริง */
const files = {};
for (const x of list) if (fs.existsSync(fileOf(x))) files[x.k] = `audio/${x.k}.mp3`;
fs.writeFileSync(path.join(OUT, 'voice.json'), JSON.stringify({ model: MODEL, made: new Date().toISOString().slice(0, 10), files }, null, 1));
if (CLEAN) {
  const keep = new Set(Object.keys(files).map((k) => k + '.mp3'));
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.mp3') && !keep.has(f)) { fs.unlinkSync(path.join(OUT, f)); console.log('ลบไฟล์เก่า', f); }
}
console.log(`เสร็จแล้ว: สร้างใหม่ ${ok} · ไม่สำเร็จ ${fail} · พร้อมใช้ ${Object.keys(files).length}/${list.length} ประโยค (audio/voice.json)`);
