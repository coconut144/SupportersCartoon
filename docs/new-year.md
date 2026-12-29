# อวยพรปีใหม่: วิธีตั้งค่าและดูแล

- หน้าแฟนคลับ `/game/newyear` (เมนู "อวยพรปีใหม่" ในหน้า Games)
- หน้าแอดมิน `/game/newyear/admin` ไม่มีลิงก์จากหน้าแฟนคลับ
- เปิด/ปิดทั้งฟีเจอร์ที่ `newYear` ใน `src/config/features.json` หรือปิดรับการ์ดอย่างเดียวจากหน้าแอดมิน

> repo นี้เปิดสาธารณะ ห้ามเขียนค่าจริงของตารางด้านล่างลงในโค้ด เทสต์ หรือเอกสาร

## Environment variables

ตั้งใน Vercel → Settings → Environment Variables แล้ว Redeploy ค่าที่เป็นความลับให้เลือก Sensitive

| ชื่อ | จำเป็น | ใช้ทำอะไร |
| --- | --- | --- |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | ใช่ | Upstash Redis ตัวเดียวกับตารางอันดับ (มีอยู่แล้ว) |
| `NEWYEAR_WINNER_SEQ` | ใช่ | ลำดับของผู้โชคดี เป็นจำนวนเต็ม ถ้ามีหลายคนคั่นด้วย `,` ห้ามซ้ำ |
| `NEWYEAR_PRIZE_NAME` | ใช่ | ชื่อรางวัลที่แสดงในป๊อปอัปพิเศษ ถ้าแต่ละคนได้คนละอย่างคั่นด้วย `\|` เรียงตามลำดับใน `NEWYEAR_WINNER_SEQ` ใส่ชื่อเดียวได้ถ้าทุกคนได้ของเหมือนกัน |
| `NEWYEAR_SECRET` | ใช่ | ข้อความสุ่มยาว ๆ ใช้เซ็นโทเค็น ห้ามเปลี่ยนหลังเปิดรับการ์ดแล้ว |
| `NEWYEAR_ADMIN_KEY` | ใช่ | รหัสเข้าหน้าแอดมิน ตั้งให้ยาวและเดายาก |
| `BLOB_STORE_ID` หรือ `BLOB_READ_WRITE_TOKEN` | ถ้าจะให้แนบรูป | Vercel ใส่ให้เองเมื่อเชื่อม Blob |
| `TURNSTILE_SECRET_KEY` และ `REACT_APP_TURNSTILE_SITE_KEY` | แนะนำ | กันบอท ต้องตั้งคู่กัน |
| `NEWYEAR_PREFIX` | ไม่ | ชื่อนำหน้าข้อมูลใน Redis (ค่าเริ่มต้น `newyear`) |

ตัวอย่างรูปแบบ (ค่าสมมติ): `NEWYEAR_WINNER_SEQ` = `5, 16` คู่กับ `NEWYEAR_PRIZE_NAME` = `รางวัล ก | รางวัล ข` แปลว่าการ์ดใบที่ 5 ได้รางวัล ก และใบที่ 16 ได้รางวัล ข

ถ้าค่าที่จำเป็นยังไม่ครบหรือรูปแบบผิด (เช่น จำนวนชื่อรางวัลไม่ตรงกับจำนวนลำดับ) ระบบจะไม่รับการ์ดและขึ้นว่า "ยังไม่เปิดรับการ์ด" หน้าแอดมินจะบอกว่าขาดค่าไหน

สร้างค่าสุ่มสำหรับ `NEWYEAR_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**สำหรับ Preview** ให้ตั้ง `NEWYEAR_PREFIX` เป็น `newyear-preview` เฉพาะ environment Preview ไม่อย่างนั้นการทดสอบจะนับรวมกับข้อมูลจริง

### Vercel Blob (รูปที่แนบ)

Vercel → Storage → Create → Blob → เลือกสิทธิ์ **Private** → Connect กับโปรเจกต์นี้

### Cloudflare Turnstile (กันบอท)

Cloudflare → Turnstile → Add widget → ใส่โดเมนของเว็บ → เอา Site Key ใส่ `REACT_APP_TURNSTILE_SITE_KEY` และ Secret Key ใส่ `TURNSTILE_SECRET_KEY` (Site Key ถูกฝังตอน build จึงต้อง Redeploy)

## ทดสอบกับฐานข้อมูลจริง

ส่งพร้อมกัน 20 เครื่องด้วยข้อมูลแยกชุด และลบทิ้งเองเมื่อจบ ต้องใช้ Node 20.6 ขึ้นไป

```bash
npx vercel env pull .env.local
node --env-file=.env.local scripts/check-new-year.js
```

ถ้าตั้ง `KV_REST_API_TOKEN` เป็น Sensitive คำสั่ง `env pull` จะไม่ดึงค่ามาให้ ต้องคัดลอกจาก Upstash Console ใส่ `.env.local` เอง (ไฟล์นี้ไม่ถูก commit)

## ล้างข้อมูลทดสอบก่อนเปิดจริง

1. Upstash Console → CLI แล้วรัน (ลบการ์ดทั้งหมดและเริ่มนับใหม่ **เอาคืนไม่ได้**)

   ```
   DEL newyear:cards newyear:order newyear:board newyear:photos newyear:prize
   ```

2. ลบโฟลเดอร์ `newyear/` ใน Vercel Blob
3. เครื่องที่เคยทดสอบแค่เปิดหน้าใหม่ ระบบจะเห็นว่าการ์ดถูกล้างแล้วและให้ทำใหม่ได้

## งานของแอดมิน

- **อนุมัติรูป:** กด "รูปรออนุมัติ" การ์ดขึ้นบอร์ดทันทีที่ส่ง แต่รูปขึ้นหลังอนุมัติ
- **ซ่อนการ์ด:** ลำดับไม่เปลี่ยน รูปที่เคยขึ้นบอร์ดอาจยังเปิดได้จากแคชไม่เกินราว 5 นาที
- **หลังมอบของแล้ว:** ในกล่องของผู้โชคดีคนนั้น กด "บันทึกว่ามอบแล้ว" แล้วกด "ลบชื่อ OPC"
