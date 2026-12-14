# ESPlore

ห้องแล็บไฟฟ้าและ ESP32 สามมิติบนเว็บ ภาษาไทย สำหรับนักเรียน ปวช.
เว็บจริง: https://esp32lab.185-84-160-168.sslip.io

## โครงสร้าง
- หน้าเว็บ: `index.html` หน้าแรก · `sandbox.html` แล็บและบทเรียน · `models.html` คลังโมเดล · `class.html` ห้องเรียนของครู · `principles.html` หลักการสอน · `about.html` เกี่ยวกับและเครดิต
- เอกสารการแข่งขัน: `guide.html` คู่มือประกอบสื่อ · `slides.html` สไลด์ · `docs/` ไฟล์ PDF (บทพูดนำเสนอเก็บไว้ในเครื่องของทีม ไม่อยู่ใน repo)
- ไฟล์ประกอบ: `js/` `css/` `img/` `audio/` `fonts/` `vendor/three/`
- `api/` ระบบบัญชีและห้องเรียน (Node 22 ขึ้นไป ใช้ `node:sqlite`)
- `tools/make-sw.mjs` สร้าง `sw.js` สำหรับใช้ออฟไลน์ · `tools/make-voice.mjs` สร้างเสียงบรรยาย (อ่านคีย์จากตัวแปร `ELEVENLABS_API_KEY` เท่านั้น ห้ามใส่คีย์ในไฟล์)

## รันในเครื่อง
```bash
PORT=8767 COOKIE_SECURE=0 STATIC=. DB=./dev.db node api/server.mjs
```
แล้วเปิด http://localhost:8767

## อัปขึ้นเซิร์ฟเวอร์
1. `node tools/make-sw.mjs` ทุกครั้งที่แก้ไฟล์
2. อัปเฉพาะไฟล์หน้าเว็บ (ไม่อัป `api/` `tools/` `docs/` `lesson-plan.md` `presentation-notes.md`)
```bash
rsync -az --delete --chmod=Du=rwx,Dgo=rx,Fu=rw,Fgo=r index.html models.html sandbox.html principles.html about.html guide.html class.html slides.html manifest.webmanifest sw.js css js img audio fonts vendor <ผู้ใช้>@<เซิร์ฟเวอร์>:/var/www/esp32lab/
```
3. ระบบบัญชีอยู่ที่ `/opt/esp32lab-api` บนเซิร์ฟเวอร์ (บริการ `esp32lab-api`) เปิดสิทธิ์ครูด้วย `sudo esp32lab-admin teacher <ชื่อผู้ใช้>`
