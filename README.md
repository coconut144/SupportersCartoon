# Supporters Cartoon

แฟนไซต์ของ **Cartoon BNK48** รวมประวัติศิลปิน กิจกรรม ผลงาน และช่องทางการติดตาม

> เว็บนี้เป็นแฟนไซต์ ไม่ใช่เว็บทางการของ BNK48 รูปภาพและวิดีโอเป็นลิขสิทธิ์ของเจ้าของผลงาน

## เริ่มใช้งาน

```bash
npm install
npm start      # เปิด http://localhost:3000
npm test       # รันเทสต์ (ต้องรันผ่าน npm เพื่อให้ได้เลขเวอร์ชัน)
npm run build  # สร้างไฟล์สำหรับ deploy ไว้ในโฟลเดอร์ build/
```

## โครงสร้าง

```
src/
  index.js          จุดเริ่มของเว็บ (CRA บังคับให้อยู่ตรงนี้ เช่นเดียวกับ setupTests.js)
  App.js            header, เมนู และ routes
  styles/           CSS ระดับทั้งเว็บ
                      index.css สี ฟอนต์ และคอมโพเนนต์ที่ใช้ทุกหน้า (เทปกาว, สติกเกอร์, ปุ่ม),
                      App.css, Header.css หัวเว็บ, Christmas.css ธีมคริสต์มาส
  theme/            season.js เปิดธีมคริสต์มาสตามช่วงเวลา
  config/           features.json เปิด/ปิดหน้าเกียรติบัตร การ์ดหัวใจ และอวยพรปีใหม่ (api อ่านไฟล์นี้ด้วย)
  api-tests/        เทสต์ของ Vercel Function ใน api/ (ต้องอยู่ใน src เทสต์ถึงจะรัน)
  pages/            แต่ละหน้าอยู่ในโฟลเดอร์ของตัวเอง (โค้ด + CSS + เทสต์ของหน้านั้น)
    home/           หน้าหลัก Home.js (hero + โปรไฟล์ศิลปิน + งานถัดไป) และปุ่มติดตาม FollowLinks.js
    event/          หน้ากิจกรรม Event.js, หน้าจัดรอบ PlanPage.js + RoundPlanner.js, วาดรูปแผน planImage.js
    work/           หน้าวิดีโอ Work.js (คลิป YouTube)
    gallery/        หน้าแกลเลอรี Gallery.js
    credits/        หน้าเครดิต Credits.js (ลิงก์จากท้ายเว็บ)
    support/        หน้าซัพพอร์ต Support.js (OPC, TikTok และ X แฟนคลับ)
    game/           หน้ารวมเกม GameHub.js และทุกหน้าในหมวดเกม
                      NaamtokGame.js เกมน้ำตกไม่ผัก, NextGirlsGame.js เกม Stage Runner (URL และ key ยังเป็น next-girls),
                      QuizGame.js ควิซ, FanCardMaker.js บัตรแฟนคลับ 1080 × 1920, CertificateMaker.js เกียรติบัตร,
                      HeartPage.js / HeartAdmin.js การ์ดหัวใจ, WishPage.js คำอวยพร,
                      NewYearPage.js / NewYearAdmin.js อวยพรปีใหม่ (ส่วนย่อยใน NewYearParts.js),
                      Leaderboard.js ตารางอันดับรวม (คุยกับ api/scores.js), RunHistory.js ประวัติ 5 รอบล่าสุด
  components/       ส่วนที่ใช้ร่วมกันหลายหน้า
                      Ticket.js ตั๋วกิจกรรม (หน้าหลัก + หน้ากิจกรรม), BrandIcon.js ไอคอนแบรนด์, Footer.js ท้ายเว็บ,
                      Splash.js หน้าเปิดเว็บ, Section.css สไตล์หัวข้อของทุกหน้า, useNow.js เวลาปัจจุบัน
  game/             logic เกมและการวาดรูป (ไม่มีหน้าเว็บ), pixel art ที่ใช้ร่วมกัน (pixel.js) และสถิติ/แชร์ (shared.js)
  data/             ข้อมูลทั้งหมดของเว็บ และตัวช่วยจัดรูปแบบวันที่/นับถอยหลัง/รอบขาย
api/
  scores.js         Vercel Function ของตารางอันดับรวม เก็บใน Upstash Redis
  hearts.js         Vercel Function ของการ์ดหัวใจ
  wishes.js, prize/, admin/, _lib/newYear.js   Vercel Function ของอวยพรปีใหม่ (วิธีตั้งค่าใน docs/new-year.md)
scripts/            check-new-year.js ทดสอบอวยพรปีใหม่กับ Redis จริง
public/images/      รูปภาพ
```

## อัปเดตข้อมูล

แก้ไฟล์ใน `src/data/` ได้เลย ไม่ต้องแก้โค้ดของหน้าเว็บ

| ไฟล์ | ใช้กับ | หมายเหตุ |
| --- | --- | --- |
| `artist.json` | หน้าหลัก, footer | `birthDate` ใช้รูปแบบ `YYYY-MM-DD` · `source` คือที่มาของข้อมูล แสดงใต้ข้อมูลส่วนตัว |
| `events.json` | กิจกรรม | ต้องมี `title` และ `date` (`YYYY-MM-DD`) ใส่เพิ่มได้: `location`, `schedule` (รายการเวลา), `note`, `poster` (รูปใน `public/images/events/`), `images` (รูปเสริมแปะต่อใต้โปสเตอร์ แต่ละรูปมี `label` + `src` เช่นรูปสินค้าจากโพสต์อัปเดต), `links` (`label` + `url`) งานจะแยกเป็น "ตั๋วที่กำลังจะใช้" / "ตั๋วที่เก็บไว้" ตามวันที่เอง งานที่ใกล้ที่สุดจะขึ้นในหน้าหลักด้วย |
| `videos.json` | วิดีโอ | แบ่งเป็นหมวด (`categories`) แต่ละคลิปมี `title` และ `url` แบบ embed ของ YouTube (`https://www.youtube.com/embed/...`) ใส่ `date` (วันที่ลงคลิป) ได้ ชื่อหมวดจะกลายเป็นปุ่มกรองเอง หมวดที่ตั้ง `"sort": "newest"` จะเรียงคลิปใหม่สุดขึ้นก่อนเอง |
| `socials.json` | footer | แต่ละรายการมี `name` และ `url` |
| `support.json` | ซัพพอร์ต | รายการช่องทาง แต่ละอันมี `title`, `description` และใส่ `qr` (รูปใน `public/images/support/`), `url` + `label` (ข้อความบนปุ่ม) ได้ |

วันที่จะแสดงเป็นรูปแบบไทยอัตโนมัติ เช่น `2009-08-26` → `26 ส.ค. 2552`

## เลขเวอร์ชัน

เลขเวอร์ชันที่มุมขวาล่างของเว็บมาจาก `"version"` ใน `package.json` เวลาปล่อยเวอร์ชันใหม่ ใช้คำสั่ง

```bash
npm version patch --no-git-tag-version   # 1.0.0 → 1.0.1 แก้เล็กน้อย
npm version minor --no-git-tag-version   # 1.0.0 → 1.1.0 เพิ่มส่วนใหม่
```

## ตารางอันดับเกม

ตารางอันดับรวม (ทุกคนเห็นเหมือนกัน) ใช้ `api/scores.js` บน Vercel เก็บข้อมูลใน Upstash Redis

1. Vercel → โปรเจกต์นี้ → **Storage** → **Create Database** → **Upstash for Redis** (แผนฟรีพอ) → Connect กับโปรเจกต์
2. Vercel จะใส่ `KV_REST_API_URL` และ `KV_REST_API_TOKEN` ให้เอง (หรือใช้ `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` ก็ได้)
3. Redeploy แล้วตารางอันดับจะใช้งานได้

- เก็บแค่ชื่อเล่น (ไม่เกิน 16 ตัวอักษร) กับคะแนน ชื่อเดิมเก็บเฉพาะคะแนนที่ดีที่สุด
- ส่งได้ 5 ครั้งต่อนาทีต่อ IP เป็นตารางเล่นสนุก ไม่ได้กันโกงจริงจัง
- ลบชื่อที่ไม่เหมาะสมได้จาก Upstash Console: `ZREM leaderboard:naamtok <ชื่อ>` (หรือ `leaderboard:next-girls`)
- ตอนรัน `npm start` ในเครื่องจะไม่มี `/api` ตารางจะขึ้นว่า "ยังโหลดตารางอันดับไม่ได้" ซึ่งเป็นปกติ
