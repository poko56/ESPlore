/* admin.mjs : คำสั่งผู้ดูแลระบบ (รันบนเซิร์ฟเวอร์ผ่าน esp32lab-admin)
     list                         ดูรายชื่อบัญชีทั้งหมด
     reset <ชื่อผู้ใช้> [รหัสใหม่]   ตั้งรหัสผ่านใหม่ให้นักเรียนที่ลืมรหัส (ไม่ใส่รหัส ระบบจะสุ่มให้) และออกจากระบบทุกเครื่อง
     delete <ชื่อผู้ใช้>            ลบบัญชีและความก้าวหน้าทั้งหมดของบัญชีนั้น
     teacher <ชื่อผู้ใช้>           เปิดสิทธิ์ครู (สร้างห้องเรียนและดูความก้าวหน้าของนักเรียนในห้องได้)
     student <ชื่อผู้ใช้>           ถอนสิทธิ์ครู กลับเป็นบัญชีนักเรียน */
import crypto from 'node:crypto';
import { open, hash, normUser, PW_MIN } from './db.mjs';

const [cmd, who, pw] = process.argv.slice(2);
const db = open();
const find = (u) => db.prepare('SELECT * FROM users WHERE username = ?').get(normUser(u));
const day = (t) => (t ? new Date(t).toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }).slice(0, 16) : '-');   // เวลาไทย

if (cmd === 'list') {
  const rows = db.prepare(`SELECT u.username, u.name, u.room, u.no, u.role, u.created, u.last_login, p.updated
    FROM users u LEFT JOIN progress p ON p.user_id = u.id ORDER BY u.room, CAST(u.no AS INTEGER), u.username`).all();
  console.log(`บัญชีทั้งหมด ${rows.length} บัญชี`);
  for (const r of rows) console.log([r.username + (r.role === 'teacher' ? ' [ครู]' : ''), r.name, r.room || '-', r.no || '-', 'สมัคร ' + day(r.created), 'เข้าล่าสุด ' + day(r.last_login), 'บันทึกล่าสุด ' + day(r.updated)].join('  |  '));
} else if (cmd === 'reset' && who) {
  const u = find(who);
  if (!u) { console.error('ไม่พบบัญชี ' + who); process.exit(1); }
  const p = pw || crypto.randomBytes(6).toString('base64url').replace(/[-_]/g, 'x').slice(0, 8);
  if (p.length < PW_MIN) { console.error(`รหัสผ่านต้องยาว ${PW_MIN} ตัวขึ้นไป`); process.exit(1); }
  db.prepare('UPDATE users SET pass = ? WHERE id = ?').run(await hash(p), u.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id);
  console.log(`ตั้งรหัสใหม่ให้ ${u.username} (${u.name}) แล้ว: ${p}`);
  console.log('ให้นักเรียนเข้าสู่ระบบแล้วเปลี่ยนรหัสเองที่หน้าแรก > แก้ไข');
} else if (cmd === 'delete' && who) {
  const u = find(who);
  if (!u) { console.error('ไม่พบบัญชี ' + who); process.exit(1); }
  db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
  console.log(`ลบบัญชี ${u.username} (${u.name}) และความก้าวหน้าแล้ว`);
} else if ((cmd === 'teacher' || cmd === 'student') && who) {
  const u = find(who);
  if (!u) { console.error('ไม่พบบัญชี ' + who); process.exit(1); }
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(cmd === 'teacher' ? 'teacher' : '', u.id);
  console.log(cmd === 'teacher' ? `เปิดสิทธิ์ครูให้ ${u.username} (${u.name}) แล้ว รีเฟรชหน้าเว็บแล้วเปิดเมนู ห้องเรียนของฉัน` : `ถอนสิทธิ์ครูของ ${u.username} แล้ว`);
} else {
  console.log('วิธีใช้: esp32lab-admin list | reset <ชื่อผู้ใช้> [รหัสใหม่] | delete <ชื่อผู้ใช้> | teacher <ชื่อผู้ใช้> | student <ชื่อผู้ใช้>');
  process.exit(cmd ? 1 : 0);
}
db.close();
