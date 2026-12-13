# ตัวเลือกโทนสีเว็บ (เก็บไว้ใช้ทีหลัง)

ไฟล์นี้เก็บชุดสีที่เคยลองไว้ เว็บตอนนี้ใช้ **โทนเดิม (ครีม)** อยู่

ทุกชุดเปลี่ยนแค่สี ไม่เปลี่ยนการจัดวาง สีหลักของเว็บอยู่ใน `:root` ของ `src/styles/index.css`
วิธีใช้: คัดลอกค่าในชุดที่ต้องการไปแทนบรรทัดเดียวกันใน `:root` แล้วทำตาม "ไฟล์อื่นที่ต้องแก้" ของชุดนั้น

กฎการใช้สีที่ใช้กับทุกชุด

- ตัวหนังสือบนปุ่มชมพู `--pink` ใช้ `--ink` เสมอ ห้ามใช้ตัวขาว (contrast ไม่พอ)
- ตัวหนังสือสีชมพูบนพื้นขาวใช้ `--pink-deep` ห้ามใช้ `--pink` หรือ `--pink-soft`
- ตัวหนังสือหลักต้องเป็นสีเข้ม ตัวหนังสือสีพาสเทลบนพื้นพาสเทลอ่านไม่ออก
- รูปที่วาดบนแคนวาส (บัตรแฟนคลับ `src/game/fanCard.js`, เกียรติบัตร `src/game/certificate.js`) ใช้สีของตัวเอง ไม่เปลี่ยนตาม `:root`

---

## 0. โทนเดิม: สมุดครีม (ใช้อยู่ตอนนี้)

```css
:root {
  --paper: #fbf8f2;       /* พื้นกระดาษ */
  --grid: rgba(31, 111, 184, 0.08); /* เส้นตารางสมุดกราฟ */
  --card: #fffdf9;        /* กระดาษแผ่นที่แปะ */
  --line: #e8dcc8;        /* เส้นขอบ / เส้นประ */
  --ink: #22305a;         /* ตัวหนังสือหลัก */
  --muted: #5b6380;       /* ตัวหนังสือรอง */
  --pink: #ff7fb2;
  --pink-soft: #ffe3ee;
  --pink-deep: #b8275f;
  --sky: #6fc0ff;
  --sky-soft: #ddf0ff;
  --sky-deep: #1f6fb8;
  --tape-pink: rgba(255, 127, 178, 0.5);
  --tape-sky: rgba(111, 192, 255, 0.45);
  --shadow: 0 4px 12px rgba(34, 48, 90, 0.08);
}
```

---

## 1. ฟ้าอ่อน + แสงฟุ้ง (ลองใช้แล้ว ตาม REDESIGN.md แต่คงการจัดวางเดิม)

พื้นฟ้าอ่อนมาก การ์ดขาว เส้นขอบฟ้า มีแสงฟุ้งชมพูมุมขวาบนและฟ้าฝั่งซ้าย ชมพูกับฟ้าหลักเหมือนเดิม

```css
:root {
  --paper: #f3f9ff;       /* พื้นกระดาษ ฟ้าอ่อนมาก */
  --card: #ffffff;
  --line: #cfe8ff;
  --muted: #4f5f86;
  --shadow: 0 4px 12px rgba(111, 192, 255, 0.18);
  /* ค่าอื่นเหมือนโทนเดิม */
}
```

ไฟล์อื่นที่ต้องแก้

- `src/components/Ticket.css` ใน `.ticket.is-past .ticket-stub` เปลี่ยน `background: #efe8dc;` เป็น `background: #e6eef8;`
- `public/index.html` เปลี่ยน `<meta name="theme-color" content="#fbf8f2" />` เป็น `#f3f9ff`
- `public/manifest.json` เปลี่ยน `theme_color` และ `background_color` เป็น `#f3f9ff`
- `src/styles/App.css` เพิ่มแสงฟุ้งต่อท้ายไฟล์

```css
/* แสงฟุ้งสองจุดด้านหลังเนื้อหา: ชมพูมุมขวาบน ฟ้าฝั่งซ้าย (สีอย่างเดียว ไม่กระทบการจัดวาง) */
.App {
  position: relative;
  overflow: hidden;
  isolation: isolate;
}

.App::before,
.App::after {
  content: "";
  position: absolute;
  z-index: -1;
  border-radius: 50%;
  pointer-events: none;
}

.App::before {
  top: -140px;
  right: -120px;
  width: 420px;
  height: 420px;
  background: radial-gradient(circle, var(--pink) 0%, rgba(255, 127, 178, 0) 68%);
  opacity: 0.38;
}

.App::after {
  top: 520px;
  left: -180px;
  width: 460px;
  height: 460px;
  background: radial-gradient(circle, var(--sky) 0%, rgba(111, 192, 255, 0) 68%);
  opacity: 0.4;
}
```

---

## 2. สมุดพาสเทล (ใกล้ของเดิมที่สุด แค่นุ่มลง)

```css
:root {
  --paper: #fdf7fa;
  --card: #ffffff;
  --line: #f1e3ea;
  --ink: #2f3b66;
  --muted: #6b6f8f;
  --pink: #ffb3cf;
  --pink-soft: #ffe8f0;
  --pink-deep: #c0507e;
  --sky: #a8d8ff;
  --sky-soft: #e6f3ff;
  --sky-deep: #3b78b0;
  --tape-pink: rgba(255, 179, 207, 0.6);
  --tape-sky: rgba(168, 216, 255, 0.6);
}
```

---

## 3. สายไหมท้องฟ้า (พื้นฟ้าอ่อน แซมม่วงลาเวนเดอร์)

```css
:root {
  --paper: #f2f7ff;
  --card: #ffffff;
  --line: #dfe6f7;
  --ink: #363c78;
  --muted: #5d6590;
  --pink: #ffa8cc;
  --pink-soft: #ffe6f1;
  --pink-deep: #c0507e;
  --sky: #9fd0ff;
  --sky-soft: #ece6ff;    /* ลาเวนเดอร์อ่อน ใช้กับวงกลมไอคอน/ต้นขั้วตั๋วสีฟ้า */
  --sky-deep: #4a6fc0;
  --tape-pink: rgba(255, 168, 204, 0.6);
  --tape-sky: rgba(215, 201, 255, 0.7);
}
```

---

## 4. ชมพูนม (ชมพูเด่น ฟ้าเป็นสีรอง)

```css
:root {
  --paper: #fff5f8;
  --card: #ffffff;
  --line: #f5dde6;
  --ink: #5a3352;
  --muted: #7a5a6e;
  --pink: #f7a8c4;
  --pink-soft: #fde4ec;
  --pink-deep: #c0507e;
  --sky: #b9dcf5;
  --sky-soft: #e4f1fb;
  --sky-deep: #3d7aa8;
  --tape-pink: rgba(247, 168, 196, 0.6);
  --tape-sky: rgba(185, 220, 245, 0.8);
}
```

ชุด 2–4 ยังไม่ได้ลองบนเว็บจริง เป็นค่าจากภาพตัวอย่างเท่านั้น ใช้แล้วควรเปิดดูทุกหน้า โดยเฉพาะตัวหนังสือบนปุ่มและป้ายสี

---

## ดีไซน์เต็มรูปแบบ (เปลี่ยนการจัดวางด้วย)

ถ้าวันหลังอยากได้หน้าตาแบบเต็ม (หัวเว็บดาว + ป้าย BNK48, แถบเมนูมน, การ์ดมุมมน 26px, ปุ่มเม็ดยา, การ์ด JOIN OPC ใหญ่)
ดูสเปกที่ `REDESIGN.md` (ไฟล์ที่ได้จากแชทออกแบบ) ซึ่งเคยลองทำแล้วคืนกลับ เพราะต้องการคงการจัดวางเดิม
