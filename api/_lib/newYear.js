// ส่วนกลางของการ์ดอวยพรปีใหม่ (ไฟล์ใน api/_lib ไม่ถูกเปิดเป็น API) ใช้โดย api/wishes.js, api/prize/contact.js และ api/admin/[action].js
//
// เก็บใน Upstash Redis ตัวเดียวกับตารางอันดับ ทุก key ขึ้นต้นด้วย NEWYEAR_PREFIX (ค่าเริ่มต้น newyear)
//   <prefix>:cards   hash        id → JSON ของการ์ด (ไม่แก้หลังส่ง)
//   <prefix>:order   sorted set  id ทุกใบ คะแนน = ลำดับที่ส่ง
//   <prefix>:board   sorted set  เฉพาะใบที่แสดงบนบอร์ด (ซ่อน = เอาออกจากชุดนี้ ลำดับใน order ไม่เปลี่ยน)
//   <prefix>:photos  hash        id → pending / approved / rejected (เฉพาะใบที่แนบรูป)
//   <prefix>:prize   hash        total, winner_seq, winner_id, claim_hash, opc_name, given_at, closed
//
// ค่าลับอยู่ใน environment variables ของ Vercel เท่านั้น ห้ามเขียนค่าจริงลงในโค้ด เทสต์ หรือ README (repo นี้เปิดสาธารณะ)

const crypto = require('crypto');

const NAME_MAX = 20;
const MESSAGE_MAX = 140;
const OPC_NAME_MAX = 60;
const COLOR_COUNT = 4;     // ต้องตรงกับ COLORS ใน src/game/newYear.js
const STICKER_COUNT = 6;   // ต้องตรงกับ STICKERS (ช่อง 0 = ไม่ติด)
const ANONYMOUS_NAME = 'ไม่ระบุตัวตน';
const PHOTO_MAX_BYTES = 1.5 * 1024 * 1024;
const PHOTO_MAX_SIDE = 1000;
const ADMIN_SESSION_MS = 12 * 3600 * 1000;

const fail = (status, message) => Object.assign(new Error(message), { status, expose: true });

// ================== ค่าตั้งต้นจาก env ==================

function settings() {
  const winnerSeq = Number(process.env.NEWYEAR_WINNER_SEQ);
  return {
    winnerSeq: Number.isInteger(winnerSeq) && winnerSeq > 0 ? winnerSeq : null,
    prizeName: process.env.NEWYEAR_PRIZE_NAME || null,
    secret: process.env.NEWYEAR_SECRET || null,
    adminKey: process.env.NEWYEAR_ADMIN_KEY || null,
    turnstileSecret: process.env.TURNSTILE_SECRET_KEY || null,
    photos: Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID),
  };
}

const keyOf = (name) => `${process.env.NEWYEAR_PREFIX || 'newyear'}:${name}`;

// ================== Redis ==================

async function redis(commands) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw fail(503, 'ยังไม่ได้เชื่อม Upstash Redis');

  const response = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!response.ok) throw new Error(`Redis ตอบกลับ ${response.status}`);
  const results = await response.json();
  return results.map((item) => {
    if (item.error) throw new Error(item.error);
    return item.result;
  });
}

// บันทึกการ์ดและนับลำดับในสคริปต์เดียว Redis รันสคริปต์ทีละตัวจนจบ จึงไม่มีคำขออื่นแทรกกลาง
//   คืน [0, การ์ดเดิม]  เครื่องนี้ส่งไปแล้ว ไม่นับเพิ่ม
//       [1, การ์ดใหม่]  บันทึกแล้ว
//       [2, '']        ปิดรับแล้ว
const SUBMIT_SCRIPT = `
local cards, order, board, photos, prize = KEYS[1], KEYS[2], KEYS[3], KEYS[4], KEYS[5]
local id, card, target, claimHash, hasPhoto = ARGV[1], ARGV[2], tonumber(ARGV[3]), ARGV[4], ARGV[5]
local existing = redis.call('HGET', cards, id)
if existing then return {0, existing} end
if redis.call('HGET', prize, 'closed') == '1' then return {2, ''} end
local seq = redis.call('HINCRBY', prize, 'total', 1)
redis.call('HSET', cards, id, card)
redis.call('ZADD', order, seq, id)
redis.call('ZADD', board, seq, id)
if hasPhoto == '1' then redis.call('HSET', photos, id, 'pending') end
if seq == target and redis.call('HSETNX', prize, 'winner_id', id) == 1 then
  redis.call('HSET', prize, 'winner_seq', seq, 'claim_hash', claimHash)
end
return {1, card}
`;

const submitCommand = (id, card, winnerSeq, claimHash) => [
  'EVAL', SUBMIT_SCRIPT, 5,
  keyOf('cards'), keyOf('order'), keyOf('board'), keyOf('photos'), keyOf('prize'),
  id, JSON.stringify(card), winnerSeq, claimHash, card.photoPath ? '1' : '0',
];

// ผล HGETALL จาก Upstash REST เป็นอาร์เรย์แบน [field, value, ...]
function toObject(flat) {
  if (!Array.isArray(flat)) return flat || {};
  const object = {};
  for (let i = 0; i < flat.length; i += 2) object[flat[i]] = flat[i + 1];
  return object;
}

function parseCard(raw) {
  try {
    const card = JSON.parse(raw);
    return card && typeof card.message === 'string' ? card : null;
  } catch (e) {
    return null;
  }
}

// นับจำนวนครั้งต่อนาทีต่อ IP คืนคำสั่ง 2 ตัวไว้ใส่ใน pipeline (ผลของตัวแรกคือจำนวนครั้ง)
const ipOf = (req) => String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
const rateCommands = (req, name) => {
  const key = keyOf(`rate:${name}:${ipOf(req)}`);
  return [['INCR', key], ['EXPIRE', key, 60, 'NX']];
};

// ================== รหัสและสิทธิ์ ==================

const sha256 = (text) => crypto.createHash('sha256').update(String(text)).digest('hex');
const hmac = (secret, text) => crypto.createHmac('sha256', secret).update(text).digest('hex');
const sameText = (a, b) => crypto.timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));

// id ของการ์ดคือแฮชของรหัสเครื่อง: เครื่องเดิมได้ id เดิมเสมอ (ส่งซ้ำไม่นับเพิ่ม) และย้อนกลับไปหารหัสเครื่องไม่ได้
function cardIdOf(deviceToken) {
  if (typeof deviceToken !== 'string' || !/^[A-Za-z0-9-]{16,64}$/.test(deviceToken)) return null;
  return sha256(`card:${deviceToken}`).slice(0, 24);
}

// โทเค็นรับสิทธิ์คำนวณจากรหัสเครื่องกับคีย์ลับ เน็ตหลุดแล้วลองใหม่จึงได้โทเค็นเดิม ฐานข้อมูลเก็บแค่แฮช
const claimTokenOf = (secret, deviceToken) => hmac(secret, `claim:${deviceToken}`);

const adminSignature = ({ secret, adminKey }, expires) => hmac(secret, `admin:${expires}:${sha256(adminKey)}`);

function createAdminSession(config, now = Date.now()) {
  const expires = now + ADMIN_SESSION_MS;
  return `${expires}.${adminSignature(config, expires)}`;
}

function isAdminSession(config, header, now = Date.now()) {
  const match = /^Bearer (\d{10,16})\.([0-9a-f]{64})$/.exec(String(header || ''));
  if (!match || !config.secret || !config.adminKey) return false;
  return Number(match[1]) > now && sameText(match[2], adminSignature(config, match[1]));
}

// ================== ตรวจข้อมูล ==================

const hasLink = (text) => /https?:|www\.|\.(com|net|org|co|me|ly|gg)\b/i.test(text);

// ตัดอักขระควบคุมและช่องว่างซ้ำ (เก็บ < > ไว้ได้ เพราะหน้าเว็บแสดงเป็นข้อความล้วน เช่น <3)
function tidy(raw, keepLines = false) {
  if (typeof raw !== 'string') return '';
  const text = raw.normalize('NFC').replace(/\r\n?/g, '\n');
  return (keepLines
    ? text.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n')
    : text.replace(/[\u0000-\u001f\u007f\s]+/g, ' ')
  ).trim();
}

function requireText(raw, max, label, keepLines = false) {
  const text = tidy(raw, keepLines);
  if (!text) throw fail(400, `ใส่${label}ก่อนนะ`);
  if ([...text].length > max) throw fail(400, `${label}ยาวได้ไม่เกิน ${max} ตัวอักษร`);
  if (hasLink(text)) throw fail(400, `ใส่ลิงก์ใน${label}ไม่ได้`);
  return text;
}

// อ่านขนาดภาพจากส่วนหัวของ JPEG คืน null ถ้าไม่ใช่ JPEG
function jpegSize(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let at = 2;
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    if (marker === 0xff) { at += 1; continue; }
    // SOF0-SOF15 ยกเว้น DHT (C4), JPG (C8), DAC (CC)
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7) };
    }
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  return null;
}

// รูปส่งมาเป็น data URL ของ JPEG ที่ย่อจากในเครื่องแล้ว ตรวจชนิดกับขนาดซ้ำจากเนื้อไฟล์จริง
function readPhoto(raw) {
  if (raw === undefined || raw === null || raw === '') return null;
  const match = typeof raw === 'string' && /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(raw);
  if (!match) throw fail(400, 'รูปนี้ใช้ไม่ได้ ลองเลือกรูปใหม่');
  if (match[1].length > (PHOTO_MAX_BYTES * 4) / 3 + 4) throw fail(413, 'รูปใหญ่เกินไป ลองเลือกรูปอื่น');
  const bytes = Buffer.from(match[1], 'base64');
  const size = jpegSize(bytes);
  if (!size || !size.width || !size.height || Math.max(size.width, size.height) > PHOTO_MAX_SIDE) {
    throw fail(400, 'รูปนี้ใช้ไม่ได้ ลองเลือกรูปใหม่');
  }
  return bytes;
}

const pickIndex = (raw, count) => (Number.isInteger(raw) && raw >= 0 && raw < count ? raw : 0);

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try {
    return JSON.parse(req.body || '{}') || {};
  } catch (e) {
    return {};
  }
}

// ================== รูป (Vercel Blob แบบส่วนตัว) ==================

async function savePhoto(id, bytes) {
  const { put } = require('@vercel/blob');
  const blob = await put(`newyear/${id}.jpg`, bytes, { access: 'private', contentType: 'image/jpeg', addRandomSuffix: true });
  return blob.pathname;
}

async function deletePhoto(path) {
  const { del } = require('@vercel/blob');
  await del(path);
}

async function sendPhoto(res, path, cacheControl) {
  const { get } = require('@vercel/blob');
  const result = await get(path, { access: 'private' });
  if (!result || result.statusCode !== 200) throw fail(404, 'ไม่พบรูป');
  const chunks = [];
  for await (const chunk of result.stream) chunks.push(Buffer.from(chunk));
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', cacheControl);
  res.status(200).send(Buffer.concat(chunks));
}

// ครอบ handler: ไม่ให้แคช และไม่ส่งรายละเอียดข้อผิดพลาดภายในออกไป
const withErrors = (run) => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    return await run(req, res);
  } catch (error) {
    if (!error.expose) console.error(error);
    return res.status(error.expose ? error.status : 500).json({ error: error.expose ? error.message : 'ระบบขัดข้อง ลองใหม่อีกครั้ง' });
  }
};

module.exports = {
  NAME_MAX, MESSAGE_MAX, OPC_NAME_MAX, COLOR_COUNT, STICKER_COUNT, ANONYMOUS_NAME, SUBMIT_SCRIPT,
  fail, settings, keyOf, redis, submitCommand, toObject, parseCard, rateCommands, ipOf,
  sha256, sameText, cardIdOf, claimTokenOf, createAdminSession, isAdminSession,
  requireText, tidy, readPhoto, jpegSize, pickIndex, readBody, savePhoto, deletePhoto, sendPhoto, withErrors,
};
