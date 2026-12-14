/* db.mjs : ฐานข้อมูลบัญชีผู้ใช้ ห้องเรียน (SQLite ในตัวของ Node) และการเข้ารหัสรหัสผ่าน ใช้ร่วมกันทั้ง server.mjs และ admin.mjs */
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const scrypt = promisify(crypto.scrypt);
const KDF = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export const dbFile = () => process.env.DB || path.join(process.env.STATE_DIRECTORY || path.join(path.dirname(fileURLToPath(import.meta.url)), 'data'), 'esp32lab.db');

export function open(file = dbFile()) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, pass TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '', room TEXT NOT NULL DEFAULT '', no TEXT NOT NULL DEFAULT '',
      created INTEGER NOT NULL, last_login INTEGER);
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created INTEGER NOT NULL, expires INTEGER NOT NULL, ttl INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS progress (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      data TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
      teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS classes_teacher ON classes(teacher_id);
    CREATE TABLE IF NOT EXISTS members (
      class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined INTEGER NOT NULL, PRIMARY KEY (class_id, user_id));
    CREATE INDEX IF NOT EXISTS members_user ON members(user_id);
    CREATE TABLE IF NOT EXISTS asks (
      id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lesson INTEGER, step TEXT NOT NULL DEFAULT '', msg TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, done INTEGER);
    CREATE INDEX IF NOT EXISTS asks_class ON asks(class_id, done);
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, text TEXT NOT NULL, created INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS notes_class ON notes(class_id, user_id);`);
  /* บัญชีครู (role = 'teacher') เพิ่มทีหลัง: ฐานข้อมูลเดิมยังไม่มีคอลัมน์นี้ */
  if (!db.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'role')) db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT ''");
  return db;
}

/* รหัสผ่านเก็บเป็น scrypt + salt สุ่ม ไม่เก็บตัวรหัสจริง */
export async function hash(pw) {
  const salt = crypto.randomBytes(16);
  const k = await scrypt(String(pw).normalize('NFKC'), salt, 32, KDF);
  return `s1$${salt.toString('base64')}$${k.toString('base64')}`;
}
export async function verify(pw, stored) {
  const [v, s, h] = String(stored || '').split('$');
  if (v !== 's1' || !s || !h) return false;
  const k = await scrypt(String(pw).normalize('NFKC'), Buffer.from(s, 'base64'), 32, KDF);
  const H = Buffer.from(h, 'base64');
  return H.length === k.length && crypto.timingSafeEqual(H, k);
}

export const USER_RE = /^[a-z0-9._-]{3,32}$/;
export const normUser = (u) => String(u == null ? '' : u).trim().toLowerCase();
export const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
export const PW_MIN = 6, PW_MAX = 128;
