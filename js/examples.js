/* examples.js : วงจรตัวอย่างพร้อมโค้ด (กดเปิดแล้ววางชิ้นส่วน ต่อสาย และใส่โค้ดให้ทันที) */
(function () {
  'use strict';
  const J2 = SIM.J2, J3 = SIM.J3;
  /* รู: แถว a–j หรือ +F −F (รางฝั่งล่าง/หน้า) +B −B (รางฝั่งบน/หลัง) และเลขคอลัมน์ 1–63 แบบที่พิมพ์บนเบรดบอร์ด */
  const ROW = { '+F': 0, '-F': 1, a: 2, b: 3, c: 4, d: 5, e: 6, f: 7, g: 8, h: 9, i: 10, j: 11, '+B': 12, '-B': 13 };
  const H = (row, col) => `h:${col - 1}:${ROW[row]}`;
  const A = (row, col) => [col - 1, ROW[row]];
  const E = (lbl, k = 'S') => { let i = J2.indexOf(lbl); if (i >= 0) return `e:J2:${i}:${k}`; i = J3.indexOf(lbl); return `e:J3:${i}:${k}`; };
  const PW = (t, k = 0) => `e:P:${t}:${k}`;
  const P = (uid, i) => `p:${uid}:${i}`;
  const ex = (o) => (window.EXAMPLES = window.EXAMPLES || []).push(o);
  /* ชุดไฟเลี้ยงที่ใช้บ่อย */
  const RAIL_F = [[PW('GND', 0), H('-F', 3), 'black'], [PW('3V3', 0), H('+F', 4), 'red']];
  const RAIL_B5 = [[PW('GND', 1), H('-B', 3), 'black'], [PW('5V', 1), H('+B', 4), 'red']];
  const RAIL_B3 = [[PW('GND', 1), H('-B', 3), 'black'], [PW('3V3', 1), H('+B', 4), 'red']];
  /* LED + R 220 Ω ที่ GPIO23 (ใช้ซ้ำหลายตัวอย่าง) */
  const LED23 = (uid, c = 'red') => ({
    parts: [{ uid, id: 'resistor', at: A('b', 10), p: { r: 220 } }, { uid: uid + 1, id: 'led', at: A('d', 14), p: { c } }],
    wires: [[E('23'), H('a', 10), 'yellow'], [H('a', 15), H('-F', 16), 'black']],
  });
  const W = (list) => list.map(([a, b, col]) => ({ a, b, col }));
  const build = (o) => () => ({ v: 1, vsel: o.vsel || '3V3', code: o.code, parts: o.parts.map((q) => Object.assign({ rot: 0, p: {} }, q)), wires: W(o.wires), env: o.env });

  ex({
    title: '1. LED กะพริบ (Blink) บนเบรดบอร์ด', start: true,
    desc: 'ขา GPIO23 → ตัวต้านทาน 220 Ω → LED → GND ลองเปลี่ยนค่า delay แล้วรันใหม่ หรือใช้มัลติมิเตอร์วัดแรงดันคร่อม LED',
    hint: 'กด ▶ อัปโหลดและรัน · ชี้เมาส์ที่รูเพื่อดูว่ารูไหนต่อถึงกัน',
    build: build({
      parts: LED23(1).parts, wires: [RAIL_F[0], ...LED23(1).wires],
      code: `// LED กะพริบทุก 0.5 วินาที
#define LED_PIN 23

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("เริ่มโปรแกรม Blink");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);   // จ่ายไฟ 3.3 V ออกขา 23
  Serial.println("LED ติด");
  delay(500);
  digitalWrite(LED_PIN, LOW);    // หยุดจ่ายไฟ
  Serial.println("LED ดับ");
  delay(500);
}
`,
    }),
  });

  ex({
    title: '2. LED บนบอร์ด (ไม่ต้องต่อสาย)',
    desc: 'ESP32 มี LED สีน้ำเงินต่อกับ GPIO2 อยู่บนบอร์ดแล้ว ใช้ทดสอบว่าบอร์ดทำงานได้ก่อนต่อวงจรจริง',
    build: build({
      parts: [], wires: [],
      code: `// LED_BUILTIN คือ GPIO2 บนบอร์ด ESP32 DevKit
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(200);
  digitalWrite(LED_BUILTIN, LOW);
  delay(800);
}
`,
    }),
  });

  ex({
    title: '3. ปุ่มกดสลับเปิด–ปิด LED',
    desc: 'ปุ่มต่อ GPIO4 กับ GND ใช้ INPUT_PULLUP จึงอ่านได้ LOW ตอนกด · คลิกค้างที่ปุ่มสีแดงเพื่อกด',
    hint: 'รันโปรแกรมแล้วคลิกค้างที่ปุ่มสีแดง',
    build: build({
      parts: [...LED23(1).parts, { uid: 3, id: 'button', at: A('d', 21) }],
      wires: [RAIL_F[0], RAIL_B3[0], ...LED23(1).wires, [E('4'), H('a', 21), 'green'], [H('j', 21), H('-B', 22), 'black']],
      code: `// กดหนึ่งครั้ง LED สลับสถานะ (มีหน่วงกันเด้ง)
const int BTN = 4;
const int LED = 23;
bool ledOn = false;

void setup() {
  pinMode(BTN, INPUT_PULLUP);   // ไม่กด = HIGH, กด = LOW
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  if (digitalRead(BTN) == LOW) {
    ledOn = !ledOn;
    digitalWrite(LED, ledOn);
    Serial.print("กดปุ่ม! LED = ");
    Serial.println(ledOn ? "ติด" : "ดับ");
    delay(50);                          // กันหน้าสัมผัสเด้ง
    while (digitalRead(BTN) == LOW);    // รอจนปล่อยปุ่ม
  }
}
`,
    }),
  });

  ex({
    title: '4. หรี่ไฟ LED ด้วยโพเทนชิโอมิเตอร์ (ADC + PWM)',
    desc: 'ขากลางของโพเทนชิโอมิเตอร์ต่อ GPIO34 อ่านค่า 0–4095 แล้วแปลงเป็นความสว่าง PWM 0–255 · เลื่อนล้อเมาส์บนปุ่มหมุนเพื่อปรับ',
    build: build({
      parts: [...LED23(1).parts, { uid: 3, id: 'pot', at: A('c', 29), p: { pos: 40 } }],
      wires: [...RAIL_F, ...LED23(1).wires, [H('a', 29), H('+F', 29), 'red'], [H('a', 33), H('-F', 34), 'black'], [E('34'), H('a', 31), 'green']],
      code: `// อ่านค่าแอนะล็อกแล้วปรับความสว่าง LED
const int POT = 34;
const int LED = 23;

void setup() {
  Serial.begin(115200);
  ledcAttach(LED, 5000, 8);      // PWM 5 kHz ความละเอียด 8 บิต
}

void loop() {
  int raw = analogRead(POT);                 // 0 – 4095
  int duty = map(raw, 0, 4095, 0, 255);      // 0 – 255
  ledcWrite(LED, duty);
  float volt = raw * 3.3 / 4095;
  Serial.printf("ADC = %4d  แรงดัน = %.2f V  PWM = %d\\n", raw, volt, duty);
  delay(200);
}
`,
    }),
  });

  ex({
    title: '5. ไฟเปิดเองตอนมืด (LDR)',
    desc: 'LDR กับตัวต้านทาน 10 kΩ เป็นวงจรแบ่งแรงดันเข้า GPIO35 · ลองเลื่อนแถบ "แสงสว่าง" ในแผงสภาพแวดล้อม',
    hint: 'เปิดแผง "สภาพแวดล้อม" แล้วเลื่อนแสงลง',
    env: { light: 70 },
    build: build({
      env: { light: 70 },
      parts: [...LED23(1).parts, { uid: 3, id: 'ldr', at: A('c', 41) }, { uid: 4, id: 'resistor', at: A('b', 42), p: { r: 10000 } }],
      wires: [...RAIL_F, ...LED23(1).wires, [H('a', 41), H('+F', 41), 'red'], [H('a', 46), H('-F', 46), 'black'], [E('35'), H('e', 42), 'green']],
      code: `// ไฟทางอัตโนมัติ: มืดแล้ว LED ติด
const int LDR = 35;
const int LED = 23;
const int DARK = 1500;   // ค่าน้อยกว่านี้ถือว่ามืด

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int light = analogRead(LDR);
  Serial.print("ค่าแสง: ");
  Serial.println(light);
  if (light < DARK) {
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
  delay(300);
}
`,
    }),
  });

  ex({
    title: '6. วัดอุณหภูมิ DHT11 แสดงบนจอ LCD',
    desc: 'DHT11 ต่อ GPIO4 · จอ LCD 16×2 ใช้ I²C (SDA = GPIO21, SCL = GPIO22) และต้องใช้ไฟ 5V จึงมีคำเตือนสีเหลืองเรื่อง pull-up 5 V ให้อ่านในแท็บตรวจวงจร · ปรับอุณหภูมิได้ที่แผงสภาพแวดล้อม',
    build: build({
      parts: [{ uid: 1, id: 'dht11', at: A('f', 21) }, { uid: 2, id: 'lcd', at: [-2.5, -9.5] }],
      wires: [...RAIL_B3, [H('j', 21), E('4'), 'yellow'], [H('j', 22), H('+B', 22), 'red'], [H('j', 23), H('-B', 23), 'black'],
        [P(2, 0), PW('GND', 0), 'black'], [P(2, 1), PW('5V', 0), 'red'], [P(2, 2), E('21'), 'blue'], [P(2, 3), E('22'), 'green']],
      code: `#include <DHT.h>
#include <LiquidCrystal_I2C.h>

DHT dht(4, DHT11);
LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  Serial.begin(115200);
  dht.begin();
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("ESP32 Weather");
  delay(1000);
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (isnan(t) || isnan(h)) {
    Serial.println("อ่าน DHT11 ไม่ได้ ตรวจการต่อสาย");
    delay(2000);
    return;
  }
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Temp: ");
  lcd.print(t, 1);
  lcd.print(" C");
  lcd.setCursor(0, 1);
  lcd.print("Hum : ");
  lcd.print(h, 0);
  lcd.print(" %");
  Serial.printf("อุณหภูมิ %.1f C  ความชื้น %.0f %%\\n", t, h);
  delay(2000);
}
`,
    }),
  });

  ex({
    title: '7. วัดระยะ HC-SR04 + บัซเซอร์เตือนถอย',
    desc: 'HC-SR04 ใช้ไฟ 5V ขา Echo ผ่านวงจรแบ่งแรงดัน 1 kΩ + 2 kΩ ก่อนเข้า GPIO18 · ใกล้กว่า 20 ซม. บัซเซอร์จะดังถี่ขึ้น',
    hint: 'เลื่อนแถบ "ระยะวัตถุ" เพื่อขยับกล่องหน้าเซนเซอร์',
    build: build({
      env: { dist: 60 },
      parts: [{ uid: 1, id: 'hcsr04', at: A('i', 34), rot: 2 }, { uid: 2, id: 'resistor', at: A('f', 32), p: { r: 1000 } }, { uid: 3, id: 'resistor', at: A('g', 36), p: { r: 2000 } }, { uid: 4, id: 'buzzer', at: A('e', 13) }],
      wires: [...RAIL_B5, RAIL_F[0], [H('j', 34), H('+B', 34), 'red'], [H('j', 31), H('-B', 31), 'black'], [H('g', 33), E('5'), 'orange'], [H('h', 36), E('18'), 'yellow'], [H('j', 40), H('-B', 41), 'black'],
        [E('23'), H('a', 13), 'green'], [H('a', 16), H('-F', 16), 'black']],
      code: `// เซนเซอร์ถอยหลังรถ
const int TRIG = 5;
const int ECHO = 18;
const int BUZZ = 23;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(BUZZ, OUTPUT);
}

float readCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);       // ยิงคลื่น 10 ไมโครวินาที
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long us = pulseIn(ECHO, HIGH, 30000);
  return us * 0.0343 / 2;         // เสียงเดินทางไปและกลับ
}

void loop() {
  float cm = readCm();
  Serial.print("ระยะ: ");
  Serial.print(cm);
  Serial.println(" cm");
  if (cm > 0 && cm < 20) {
    digitalWrite(BUZZ, HIGH);
    delay(cm * 10);
    digitalWrite(BUZZ, LOW);
    delay(cm * 10);
  } else {
    digitalWrite(BUZZ, LOW);
    delay(200);
  }
}
`,
    }),
  });

  ex({
    title: '8. สวนอัจฉริยะ: ดินแห้งแล้วรดน้ำเอง',
    desc: 'เซนเซอร์ปักในกระถาง ต่อ GPIO34 · รีเลย์ (GPIO23) เปิดปั๊มจากรางถ่าน 3V',
    hint: 'กดรัน แล้วรอดินแห้ง ปั๊มจะรดน้ำเอง',
    build: build({
      env: { soil: 60 },
      parts: [{ uid: 1, id: 'soil', at: [7.5, -4.5] }, { uid: 2, id: 'relay', at: [-5, -9] }, { uid: 3, id: 'pump', at: [1.5, -9.4] }, { uid: 4, id: 'aa', at: [16.5, -9.5], rot: 2 }],
      wires: [[P(1, 0), E('34', 'V'), 'red'], [P(1, 1), E('34', 'G'), 'black'], [P(1, 3), E('34', 'S'), 'yellow'],
        [P(2, 0), PW('5V', 1), 'red'], [P(2, 1), E('23', 'G'), 'black'], [P(2, 2), E('23', 'S'), 'orange'],
        [P(4, 0), P(2, 4), 'red'], [P(2, 3), P(3, 0), 'red'], [P(3, 1), P(4, 1), 'black']],
      code: `// รดน้ำต้นไม้อัตโนมัติ
const int SOIL = 34;
const int RELAY = 23;
const int DRY = 2500;    // ค่ามากกว่านี้ = ดินแห้ง

void setup() {
  Serial.begin(115200);
  pinMode(RELAY, OUTPUT);
  digitalWrite(RELAY, LOW);
}

void loop() {
  int v = analogRead(SOIL);
  int pct = map(v, 4095, 0, 0, 100);   // ดินแห้งได้ค่าสูง จึงกลับด้าน
  Serial.printf("ค่าดิบ %d  ความชื้นประมาณ %d %%\\n", v, pct);
  if (v > DRY) {
    Serial.println("ดินแห้ง -> เปิดปั๊ม");
    digitalWrite(RELAY, HIGH);
  } else {
    digitalWrite(RELAY, LOW);
  }
  delay(1000);
}
`,
    }),
  });

  ex({
    title: '9. สัญญาณกันขโมย PIR',
    desc: 'PIR ต้องใช้ไฟ 5V ขา OUT ให้ 3.3 V จึงต่อ GPIO27 ได้ตรง · กดปุ่ม "มีคนเดินผ่าน" ในแผงสภาพแวดล้อม',
    hint: 'รันโปรแกรมแล้วกด "มีคนเดินผ่าน (PIR)"',
    build: build({
      parts: [...LED23(1).parts, { uid: 3, id: 'pir', at: A('c', 46) }],
      wires: [RAIL_F[0], ...LED23(1).wires, [PW('5V', 0), H('a', 46), 'red'], [H('a', 48), H('-F', 48), 'black'], [E('27'), H('b', 47), 'yellow']],
      code: `// ตรวจจับคนเดินผ่าน
const int PIR = 27;
const int LED = 23;
int count = 0;

void setup() {
  Serial.begin(115200);
  pinMode(PIR, INPUT);
  pinMode(LED, OUTPUT);
}

void loop() {
  if (digitalRead(PIR) == HIGH) {
    count++;
    Serial.print("ตรวจพบการเคลื่อนไหว ครั้งที่ ");
    Serial.println(count);
    for (int i = 0; i < 6; i++) {
      digitalWrite(LED, HIGH);
      delay(150);
      digitalWrite(LED, LOW);
      delay(150);
    }
  }
  delay(100);
}
`,
    }),
  });

  ex({
    title: '10. เซอร์โวหมุนตามโพเทนชิโอมิเตอร์',
    desc: 'สายส้มของเซอร์โวต่อ GPIO13 สายแดงต่อ 5V · หมุนโพเทนชิโอมิเตอร์ (GPIO34) แขนเซอร์โวจะหมุนตาม 0–180°',
    build: build({
      parts: [{ uid: 1, id: 'pot', at: A('c', 29), p: { pos: 50 } }, { uid: 2, id: 'servo', at: [-4, 9.5] }],
      wires: [...RAIL_F, [H('a', 29), H('+F', 29), 'red'], [H('a', 33), H('-F', 34), 'black'], [E('34'), H('a', 31), 'green'],
        [P(2, 0), E('13', 'G'), 'brown'], [P(2, 1), PW('5V', 0), 'red'], [P(2, 2), E('13', 'S'), 'orange']],
      code: `#include <ESP32Servo.h>

Servo arm;
const int POT = 34;

void setup() {
  Serial.begin(115200);
  arm.attach(13);
}

void loop() {
  int raw = analogRead(POT);
  int angle = map(raw, 0, 4095, 0, 180);
  arm.write(angle);
  Serial.print("มุมเซอร์โว: ");
  Serial.println(angle);
  delay(50);
}
`,
    }),
  });

  ex({
    title: '11. วงแหวน LED สีรุ้ง (NeoPixel)',
    desc: 'สาย DI ต่อ GPIO15 ใช้ไลบรารี Adafruit NeoPixel ควบคุมสีแต่ละดวง',
    build: build({
      parts: [{ uid: 1, id: 'ring', at: [1.5, 9.5], rot: 2 }],
      wires: [[P(1, 0), E('15'), 'green'], [P(1, 1), PW('5V', 0), 'red'], [P(1, 2), PW('GND', 0), 'black']],
      code: `#include <Adafruit_NeoPixel.h>

#define PIN 15
#define N 12
Adafruit_NeoPixel ring(N, PIN, NEO_GRB + NEO_KHZ800);
long hue = 0;

void setup() {
  ring.begin();
  ring.setBrightness(120);
}

void loop() {
  for (int i = 0; i < N; i++) {
    int h = hue + i * 65536L / N;
    ring.setPixelColor(i, ring.ColorHSV(h));
  }
  ring.show();
  hue += 1024;
  delay(30);
}
`,
    }),
  });

  ex({
    title: '12. จอ OLED แสดงข้อความและกราฟแท่ง',
    desc: 'จอ OLED เสียบบนเบรดบอร์ด SCL = GPIO22, SDA = GPIO21 · โค้ดวาดตัวอักษรและแท่งตามค่าโพเทนชิโอมิเตอร์',
    build: build({
      parts: [{ uid: 1, id: 'oled', at: A('h', 21) }, { uid: 2, id: 'pot', at: A('c', 41), p: { pos: 60 } }],
      wires: [...RAIL_B3, ...RAIL_F, [H('j', 21), H('-B', 21), 'black'], [H('j', 22), H('+B', 22), 'red'], [H('i', 23), E('22'), 'green'], [H('i', 24), E('21'), 'blue'],
        [H('a', 41), H('+F', 41), 'red'], [H('a', 45), H('-F', 46), 'black'], [E('34'), H('a', 43), 'yellow']],
      code: `#include <Wire.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("ไม่พบจอ OLED");
  }
}

void loop() {
  int raw = analogRead(34);
  int w = map(raw, 0, 4095, 0, 120);
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.println("ESP32 LAB");
  display.setTextSize(2);
  display.setCursor(0, 22);
  display.print(raw);
  display.drawRect(0, 48, 124, 12, SSD1306_WHITE);
  display.fillRect(2, 50, w, 8, SSD1306_WHITE);
  display.display();
  delay(100);
}
`,
    }),
  });

  ex({
    title: '13. ไฟฟ้าพื้นฐาน: แบตเตอรี่ 9V + LED อนุกรม',
    desc: 'ไม่ต้องเขียนโค้ด แบต 9V จ่ายผ่านตัวต้านทาน 470 Ω ไปยัง LED สองดวงต่ออนุกรม · ใช้มัลติมิเตอร์วัดแรงดันคร่อมแต่ละชิ้นแล้วรวมกัน (กฎของเคอร์ชอฟฟ์)',
    hint: 'กดปุ่ม มิเตอร์ (M) แล้วคลิกรูสองจุดเพื่อวัดแรงดัน',
    build: build({
      parts: [{ uid: 1, id: 'bat9v', at: [12.5, -7.5], rot: 2 }, { uid: 2, id: 'resistor', at: A('+F', 53), rot: 1, p: { r: 470 } }, { uid: 3, id: 'led', at: A('d', 53), p: { c: 'red' } }, { uid: 4, id: 'led', at: A('e', 54), p: { c: 'yellow' } }],
      wires: [[P(1, 0), H('+F', 57), 'red'], [P(1, 1), H('-F', 58), 'black'], [H('a', 55), H('-F', 55), 'black']],
      code: `// ตัวอย่างนี้ไม่ใช้ ESP32 วงจรทำงานทันทีจากแบตเตอรี่
void setup() {
}

void loop() {
}
`,
    }),
  });
})();
