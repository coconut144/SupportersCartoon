// การ์ดอวยพรปีใหม่: ตัวเลือกของการ์ด ข้อมูลในเครื่อง คุยกับ server และวาดการ์ดเป็นรูป
// คุยกับ /api/wishes และ /api/prize/contact (ดู api/_lib/newYear.js) จำนวนสีและสติกเกอร์ต้องตรงกับฝั่ง api

import { HAND, HEAD, loadCertificateFonts, setFont, fitText, roundRect, splitWords, wrapLines } from './certificate';
import { STICKERS, STICKER_COLOR } from './newYearStickers';

export { STICKERS, STICKER_COLOR };

export const NAME_MAX = 20;
export const MESSAGE_MAX = 140;
export const OPC_NAME_MAX = 60;
export const ANONYMOUS_NAME = 'ไม่ระบุตัวตน';
export const FILE_NAME = 'new-year-card-2027.jpg';
export const PHOTO_MAX_SIDE = 1000;

// bg = กระดาษ, line = กรอบและเส้นประ, deep = ตัวหนังสือหัวการ์ด (อ่านชัดบน bg)
export const COLORS = [
  { label: 'ชมพู', bg: '#ffd9dc', line: '#ee9aa4', deep: '#a8203a' },
  { label: 'เหลือง', bg: '#fff0b8', line: '#dfb545', deep: '#7d5200' },
  { label: 'ฟ้า', bg: '#d8e8fa', line: '#8ab3df', deep: '#1c5690' },
  { label: 'เขียว', bg: '#d9ecdc', line: '#8bbd97', deep: '#23613d' },
  { label: 'ขาว', bg: '#fffefb', line: '#d8cbbb', deep: '#2b3a6b' },
];

export const CARD_HEADING = 'Happy New Year 2027';

// ขนาดตัวหนังสือที่คนเขียนเลือกได้ เป็นขนาดจริง (px) บนตัวอย่างการ์ด บอร์ดและรูปที่บันทึกย่อขยายตามสัดส่วน
// ลำดับในรายการคือเลขที่เก็บใน server (ต้องตรงกับ TEXT_SIZE_COUNT ใน api) ช่อง 0 = อัตโนมัติตามความยาวข้อความ
export const TEXT_SIZES_CHOICES = [null, 16, 18, 20, 22, 24, 26];

// ขนาดที่เลือก (px บนตัวอย่างการ์ด) หรือ null ถ้าเลือกอัตโนมัติ
export const textPx = (textSize) => TEXT_SIZES_CHOICES[textSize] || null;

// อัตโนมัติ: ข้อความสั้นใช้ตัวใหญ่ ข้อความยาวใช้ตัวเล็กลง คืน 0 (ใหญ่) / 1 / 2 (เล็ก)
export const textStep = (message) => {
  const length = countChars(message.trim());
  return length <= 40 ? 0 : (length <= 80 ? 1 : 2);
};

// คำอวยพรสำหรับปุ่มสุ่ม กดแล้วแก้ต่อเองได้ (แต่ละข้อยาวไม่เกิน MESSAGE_MAX ตัวอักษร)
export const SUGGESTIONS = [
  'สวัสดีปีใหม่นะน้องการ์ตูน ขอให้ปีนี้มีแต่เรื่องให้ยิ้ม',
  'ปีใหม่นี้ขอให้น้องการ์ตูนสุขภาพแข็งแรง นอนหลับเต็มอิ่มทุกคืน',
  'Happy New Year 2027 ขอให้ทุกความฝันของน้องการ์ตูนเป็นจริง',
  'ปีใหม่นี้ขอให้ก๋วยเตี๋ยวน้ำตกทุกชามไม่มีผักเลยสักใบ',
  'ขอให้ปีนี้น้องการ์ตูนได้ขึ้นทุกเวทีที่อยากขึ้น จะตามไปเชียร์ทุกงาน',
  'ขอบคุณที่เป็นรอยยิ้มให้กันมาตลอดปี ปีใหม่นี้ขอให้น้องมีความสุขมาก ๆ',
  'ปีใหม่แล้ว ขอให้ใจดีกับตัวเองเยอะ ๆ เหนื่อยก็พักได้นะ',
  'ขอให้ปี 2027 เจอแต่คนใจดี เจอแต่เรื่องดี ๆ ตลอดทั้งปี',
  'สวัสดีปีมะแม ขอให้น้องการ์ตูนสดใสร่าเริงตลอดปีเลยนะ',
  'ปีหน้าก็จะอยู่ตรงนี้เหมือนเดิม สวัสดีปีใหม่นะน้องการ์ตูน',
];

export function pickSuggestion(rng = Math.random, previous = '') {
  const pool = SUGGESTIONS.filter((text) => text !== previous);
  return pool[Math.floor(rng() * pool.length)];
}

export const EMPTY_DRAFT = { name: '', message: '', color: 0, sticker: 0, textSize: 0, photo: '', photoSize: null, crop: null };

export const countChars = (text) => [...text].length;

const indexIn = (list, index) => (Number.isInteger(index) && index >= 0 && index < list.length ? index : 0);

export function normalizeCard(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const text = (value) => (typeof value === 'string' ? value : '');
  return {
    ...source,
    id: text(source.id),
    name: text(source.name),
    message: text(source.message),
    photo: text(source.photo),
    color: indexIn(COLORS, source.color),
    sticker: indexIn(STICKERS, source.sticker),
    textSize: indexIn(TEXT_SIZES_CHOICES, source.textSize),
  };
}

const hash = (text) => {
  let h = 0;
  for (const ch of String(text)) h = (h * 31 + ch.codePointAt(0)) | 0;
  return Math.abs(h);
};

// มุมเอียงและสีหมุดคงที่ตาม id ของการ์ด (การ์ดที่ยังไม่ส่งใช้แบบเดียวกันหมด)
const TILTS = [-1.6, 1.2, -0.6, 1.8, -1.1];
export const PIN_COLORS = ['#cf3a4f', '#2f7d57'];
export const tiltOf = (id) => (id ? TILTS[hash(id) % TILTS.length] : TILTS[0]);
export const pinColorOf = (id) => PIN_COLORS[id ? hash(`pin${id}`) % 2 : 0];

// หมุดวาดเองสำหรับเว็บนี้ (กรอบ 512 × 512) ใช้ทั้งในหน้าเว็บและในรูป
export const PIN_PATH = 'M340 22L463 118Q482 133 467 152Q451 172 429 158L414 148Q358 219 376 271Q388 308 368 333Q358 346 344 335L263 272L119 438Q108 445 112 433L239 253L158 190Q144 179 154 166Q173 141 212 143Q267 148 322 77L309 64Q290 47 306 26Q321 7 340 22z';

// ================== ข้อมูลในเครื่อง ==================

const SENT_KEY = 'newyear-sent';       // การ์ดที่ส่งสำเร็จจากเครื่องนี้ ใหม่สุดก่อน
const PENDING_KEY = 'newyear-pending'; // รหัสของการ์ดที่กดส่งแล้วแต่ยังไม่รู้ผล
const OLD_DEVICE_KEY = 'newyear-device'; // รุ่นแรกที่ส่งได้เครื่องละใบ ใช้อ่านการ์ดเก่าเท่านั้น
const TOKEN_PATTERN = /^[A-Za-z0-9-]{16,64}$/;

const store = {
  get(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
  set(key, value) { try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; } },
  remove(key) { try { window.localStorage.removeItem(key); } catch (e) { /* ลบไม่ได้ก็ไม่เป็นไร */ } },
};

function randomToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// รหัสการ์ด: การ์ดแต่ละใบมีรหัสของตัวเอง ส่งได้หลายใบ
// กดส่งแล้วเน็ตหลุด รหัสยังค้างอยู่ กดส่งใหม่จึงได้การ์ดใบเดิม ไม่ขึ้นซ้ำ ส่งสำเร็จแล้วใบต่อไปได้รหัสใหม่
// เก็บไม่ได้ (โหมดส่วนตัว) ก็จำไว้ในหน้าไปจนกว่าจะปิดหน้า
let memoryPending = null;
export function pendingToken() {
  const saved = store.get(PENDING_KEY) || memoryPending;
  return saved && TOKEN_PATTERN.test(saved) ? saved : null;
}

export function startCard() {
  const token = pendingToken() || randomToken();
  memoryPending = token;
  store.set(PENDING_KEY, token);
  return token;
}

export const clearPending = () => { memoryPending = null; store.remove(PENDING_KEY); };

function readEntry(data, fallbackToken) {
  if (!data || !data.card || typeof data.card.message !== 'string') return null;
  const token = typeof data.token === 'string' && TOKEN_PATTERN.test(data.token) ? data.token : fallbackToken;
  return token ? { ...data, token, card: normalizeCard(data.card) } : null;
}

// การ์ดที่ส่งสำเร็จจากเครื่องนี้ แต่ละใบ = { token, card, won, ...ข้อมูลรับของถ้ามี } ใหม่สุดก่อน
export function readSent() {
  try {
    const data = JSON.parse(store.get(SENT_KEY));
    if (Array.isArray(data)) return data.map((entry) => readEntry(entry)).filter(Boolean);
    const old = readEntry(data, store.get(OLD_DEVICE_KEY)); // รุ่นแรกเก็บไว้ใบเดียว
    return old ? [old] : [];
  } catch (e) {
    return [];
  }
}

// รูปกินที่มาก เก็บรูปไว้แค่ใบล่าสุด พื้นที่ยังไม่พอก็เก็บแต่ข้อความ
export function saveSent(list) {
  const noPhoto = (entry) => ({ ...entry, card: { ...entry.card, photo: '' } });
  if (!store.set(SENT_KEY, JSON.stringify(list.map((entry, i) => (i === 0 ? entry : noPhoto(entry)))))) {
    store.set(SENT_KEY, JSON.stringify(list.map(noPhoto)));
  }
}

// ใส่การ์ดใบใหม่ไว้หน้าสุด (ใบเดิมที่ id ซ้ำถูกแทน) ถ้าเป็นใบที่ค้างส่งอยู่ ใบต่อไปจะได้รหัสใหม่
export function addSent(list, entry) {
  if (entry.token === pendingToken()) clearPending();
  return [entry, ...list.filter((item) => item.card.id !== entry.card.id)];
}

export const clearSent = () => { store.remove(SENT_KEY); store.remove(OLD_DEVICE_KEY); clearPending(); };

// ================== คุยกับ server ==================

export async function request(url, options) {
  if (typeof fetch !== 'function') throw new Error('offline');
  let response;
  try {
    response = await fetch(url, options);
  } catch (e) {
    throw new Error('offline');
  }
  // ตอบกลับมาไม่ใช่ JSON (เช่น npm start ที่ไม่มี /api) ถือว่าต่อ server ไม่ได้
  const data = await response.json().catch(() => null);
  if (!data) throw new Error('offline');
  if (!response.ok) throw Object.assign(new Error(data.error || 'ทำรายการไม่สำเร็จ'), { status: response.status });
  return data;
}

export const postJson = (url, body, headers = {}) => request(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

export async function fetchBoard(after) {
  const data = await request(`/api/wishes${after ? `?after=${encodeURIComponent(after)}` : ''}`);
  return {
    cards: (Array.isArray(data.cards) ? data.cards : []).map(normalizeCard),
    next: data.next || null,
    open: data.open !== false,
  };
}

// ส่งแบบไม่ระบุตัวตน: ไม่มีชื่อเล่นอยู่ในคำขอเลย
export function buildSubmission(token, draft, anonymous, turnstile) {
  const body = {
    token,
    message: draft.message.trim(),
    color: draft.color,
    sticker: draft.sticker,
    textSize: draft.textSize || 0,
    anonymous,
  };
  if (!anonymous) body.name = draft.name.trim();
  if (draft.photo) body.photo = draft.photo;
  if (turnstile) body.turnstile = turnstile;
  return body;
}

export const sendCard = (submission) => postJson('/api/wishes', submission);
export const fetchMine = (token) => request('/api/wishes?mine=1', { headers: { 'x-device-token': token } });
export const sendContact = (claimToken, opcName) => postJson('/api/prize/contact', { claimToken, opcName });

// ================== รูปที่แนบ ==================

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image'));
    image.src = src;
  });
}

// ย่อให้ด้านยาวไม่เกิน 1000px แล้วแปลงเป็น JPEG ใหม่ ข้อมูลตำแหน่งในไฟล์เดิมจึงไม่ติดไปด้วย
export async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/jpeg', 0.82);
    if (!data.startsWith('data:image/jpeg')) throw new Error('image');
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// รูปที่แนบพร้อมขนาด ไว้จัดตำแหน่งในกรอบ
export async function preparePhoto(file) {
  const src = await shrinkPhoto(file);
  const image = await loadImage(src);
  return { src, width: image.naturalWidth, height: image.naturalHeight };
}

// ================== จัดรูปในกรอบ ==================

// กรอบรูปบนการ์ดกว้าง:สูง = 3:2 (ทั้งหน้าเว็บ .ny-note-photo และในรูปที่บันทึก)
export const PHOTO_RATIO = 3 / 2;
export const ZOOM_MAX = 3;
export const DEFAULT_CROP = { x: 0.5, y: 0.5, zoom: 1 };

const clamp = (value, min, max) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : (min + max) / 2));

// crop = จุดของรูป (0–1) ที่อยู่กลางกรอบ กับระดับขยาย (1 = รูปพอดีเต็มกรอบ)
// คืนขนาดและตำแหน่งของรูปเทียบกับกรอบ (1 = เท่ากรอบ) โดยไม่ให้มีช่องว่างในกรอบ
export function photoLayout(size, crop = DEFAULT_CROP) {
  const zoom = clamp(crop.zoom, 1, ZOOM_MAX);
  const cover = Math.max(PHOTO_RATIO / size.width, 1 / size.height);
  const w = (size.width * cover * zoom) / PHOTO_RATIO;
  const h = size.height * cover * zoom;
  const x = clamp(crop.x, 1 / (2 * w), 1 - 1 / (2 * w));
  const y = clamp(crop.y, 1 / (2 * h), 1 - 1 / (2 * h));
  return { x, y, zoom, w, h, left: 0.5 - x * w, top: 0.5 - y * h };
}

// เลื่อนรูปตามที่ลาก (dx, dy เป็นสัดส่วนของกรอบ ลากไปทางขวา = เห็นส่วนซ้ายของรูปมากขึ้น)
export function moveCrop(size, crop, dx, dy) {
  const layout = photoLayout(size, crop);
  const next = photoLayout(size, { zoom: layout.zoom, x: layout.x - dx / layout.w, y: layout.y - dy / layout.h });
  return { x: next.x, y: next.y, zoom: next.zoom };
}

export function zoomCrop(size, crop, zoom) {
  const next = photoLayout(size, { ...crop, zoom });
  return { x: next.x, y: next.y, zoom: next.zoom };
}

// ตัดรูปตามที่จัดไว้เป็น JPEG สัดส่วน 3:2 ส่งขึ้น server แบบนี้ บอร์ดกับรูปที่บันทึกจึงเห็นตรงกัน
export async function cropPhoto(src, crop) {
  const image = await loadImage(src);
  const size = { width: image.naturalWidth, height: image.naturalHeight };
  const { x, y, w, h } = photoLayout(size, crop || DEFAULT_CROP);
  const sw = size.width / w;
  const sh = size.height / h;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(3, Math.round(Math.min(PHOTO_MAX_SIDE, sw)));
  canvas.height = Math.max(2, Math.round(canvas.width / PHOTO_RATIO));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('image');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, x * size.width - sw / 2, y * size.height - sh / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  const data = canvas.toDataURL('image/jpeg', 0.85);
  if (!data.startsWith('data:image/jpeg')) throw new Error('image');
  return data;
}

// ================== การ์ดเป็นรูป ==================

export const CARD_W = 1080;
export const CARD_H = 1350;

// ระยะของโน้ตในรูป = ระยะใน NewYear.css (.ny-note กว้าง 320px) คูณราว 2.7 แก้ที่หนึ่งให้แก้อีกที่ด้วย
const NOTE_W = 860;
const PAD = 72;
const TEXT_TOP = 176;
const FOOT_H = 200;
const PHOTO_H = 488; // ข้างในกรอบ 684 × 456 = 3:2 เท่ากรอบในหน้าเว็บ
const TEXT_SIZES = [62, 54, 46];
const LINE = 1.7; // ระยะบรรทัด = ระยะห่างเส้นบรรทัด (ตรงกับ line-height ของ .ny-note-message)
const INK = STICKER_COLOR;

// ตัดบรรทัดตามคำ และไม่ให้ ๆ ไปขึ้นต้นบรรทัดใหม่ (ติดไปกับคำข้างหน้าเสมอ)
export function wrapWish(text, measure, maxWidth) {
  return text.split('\n').flatMap((paragraph) => {
    if (!paragraph.trim()) return [''];
    const words = splitWords(paragraph.replace(/\s+ๆ/g, '\u00a0ๆ')).reduce((list, word) => {
      if (list.length && (/^[\u00a0ๆ]/.test(word) || list[list.length - 1].endsWith('\u00a0'))) list[list.length - 1] += word;
      else list.push(word);
      return list;
    }, []);
    return wrapLines(paragraph, measure, maxWidth, 40, words);
  });
}

// หาขนาดตัวหนังสือที่ใหญ่ที่สุดที่ข้อความยังอยู่ในกระดาษ
function planNote(ctx, card, hasPhoto) {
  const fixed = TEXT_TOP + (hasPhoto ? PHOTO_H + 34 : 0) + 30 + FOOT_H;
  const measure = (value) => ctx.measureText(value).width;
  // ขนาดที่เลือกเองเทียบกับตัวอย่างการ์ด (กว้าง 320px) คูณราว 2.7 เท่ากับขนาดอัตโนมัติ
  let size = (textPx(card.textSize) ? Math.round(textPx(card.textSize) * 2.7) : TEXT_SIZES[textStep(card.message)]) + 2;
  let lines = [];
  do {
    size -= 2;
    setFont(ctx, 500, size, HAND);
    lines = wrapWish(card.message.trim(), measure, NOTE_W - PAD * 2);
  } while (lines.length * size * LINE > 1150 - fixed && size > 22);
  return { lines, size, height: Math.max(740, fixed + lines.length * size * LINE) };
}

// กระดาษเขียนจดหมาย: พื้นสีพร้อมเงา
function drawPaper(ctx, color, height) {
  ctx.save();
  ctx.shadowColor = 'rgba(31, 43, 91, 0.18)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = color.bg;
  roundRect(ctx, 0, 0, NOTE_W, height, 16);
  ctx.fill();
  ctx.restore();
}

// แสตมป์มุมขวาบน: ขอบหยักรอยปรุแบบแสตมป์จดหมาย ข้างในเป็นรูปน้องตอนเด็ก (ตัวเดียวกับในรูปตารางรอบ)
// หน้าเว็บวาดแบบเดียวกันใน .ny-note-stamp (NewYear.css) แก้ที่หนึ่งให้แก้อีกที่ด้วย
export const STAMP_SRC = '/images/plan-sticker.png';
const STAMP_W = 124;
const STAMP_H = 148;
const STAMP_HOLE = 6;
const STAMP_INSET = 11;

// onPhoto = การ์ดมีรูป: แปะทับมุมขวาบนของรูป เอียงซ้าย (ตรงกับ .ny-note-photo-wrap .ny-note-stamp)
// ไม่มีรูป: มุมขวาบนของการ์ด เอียงขวา
function drawStamp(ctx, color, image, onPhoto = false) {
  const w = STAMP_W / 2;
  const h = STAMP_H / 2;
  ctx.save();
  if (onPhoto) {
    ctx.translate(NOTE_W - PAD + 32 - w, TEXT_TOP - 43 + h);
    ctx.rotate(-0.14);
  } else {
    ctx.translate(NOTE_W - 36 - w, 30 + h);
    ctx.rotate(0.1);
  }

  // กระดาษแสตมป์ แล้วเจาะรอยปรุด้วยวงกลมสีเดียวกับการ์ดตลอดขอบ
  ctx.save();
  ctx.shadowColor = 'rgba(31, 43, 91, 0.16)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#fffdf9';
  ctx.fillRect(-w, -h, STAMP_W, STAMP_H);
  ctx.restore();
  ctx.fillStyle = color.bg;
  const holes = (from, to, fixed, vertical) => {
    const count = Math.round((to - from) / (STAMP_HOLE * 3));
    for (let i = 0; i <= count; i += 1) {
      const at = from + ((to - from) * i) / count;
      ctx.beginPath();
      ctx.arc(vertical ? fixed : at, vertical ? at : fixed, STAMP_HOLE, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  holes(-w, w, -h, false);
  holes(-w, w, h, false);
  holes(-h, h, -w, true);
  holes(-h, h, w, true);

  // พื้นสีกระดาษ แล้ววางรูปน้อง (พื้นโปร่งใส) ทั้งตัวชิดล่างของกรอบ
  const x = -w + STAMP_INSET;
  const y = -h + STAMP_INSET;
  const iw = STAMP_W - STAMP_INSET * 2;
  const ih = STAMP_H - STAMP_INSET * 2;
  ctx.fillStyle = color.bg;
  ctx.fillRect(x, y, iw, ih);
  if (image && image.naturalWidth) {
    const scale = Math.min((iw - 6) / image.naturalWidth, (ih - 6) / image.naturalHeight);
    const dw = image.naturalWidth * scale;
    const dh = image.naturalHeight * scale;
    ctx.drawImage(image, -dw / 2, y + ih - dh, dw, dh);
  }
  ctx.strokeStyle = color.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, iw, ih);
  ctx.restore();
}

// เส้นบรรทัดใต้ข้อความ ห่างเท่าระยะบรรทัด ลากต่อจนถึงท้ายการ์ด
function drawRules(ctx, color, top, bottom, lineHeight) {
  ctx.save();
  ctx.strokeStyle = color.line;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let y = top + lineHeight; y <= bottom; y += lineHeight) {
    ctx.moveTo(PAD, y);
    ctx.lineTo(NOTE_W - PAD, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawPhoto(ctx, photo, y) {
  const w = NOTE_W - PAD * 2;
  const border = 16;
  const innerW = w - border * 2;
  const innerH = PHOTO_H - border * 2;
  const sw = Math.min(photo.naturalWidth, (photo.naturalHeight * innerW) / innerH);
  const sh = (sw * innerH) / innerW;
  ctx.save();
  ctx.shadowColor = 'rgba(31, 43, 91, 0.2)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#fff';
  ctx.fillRect(PAD, y, w, PHOTO_H);
  ctx.restore();
  ctx.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) / 2, sw, sh, PAD + border, y + border, innerW, innerH);
}

// ท้ายการ์ด: สติกเกอร์ทางซ้าย และ "From ชื่อ" ชิดขวา
function drawFoot(ctx, card, color, height) {
  const sticker = STICKERS[card.sticker];
  const hasSeal = sticker.path && typeof Path2D === 'function';
  const right = NOTE_W - PAD;
  const baseline = height - 96;
  const maxW = NOTE_W - PAD * 2 - (sticker.path ? 190 : 0) - 90;

  // ชื่อชิดขวา ย่อให้พอดีที่ว่าง แล้ววาง "From" (ฟอนต์เดียวกับหัวการ์ด) ไว้หน้าชื่อ
  const name = card.name.trim() || ANONYMOUS_NAME;
  ctx.fillStyle = INK;
  fitText(ctx, name, right, baseline, maxW, 48, 600, HAND, 'right');
  const nameW = ctx.measureText(name).width;
  ctx.fillStyle = color.deep;
  ctx.textAlign = 'right';
  setFont(ctx, 600, 32, HEAD);
  ctx.fillText('From', right - nameW - 18, baseline);
  if (!hasSeal) return;

  ctx.save();
  ctx.translate(PAD + 72, height - 142);
  ctx.rotate(-0.14);
  // สติกเกอร์ติดบนกระดาษตรง ๆ ไม่มีกรอบหรือพื้นรอง
  ctx.scale(0.26, 0.26);
  ctx.translate(-256, -256);
  ctx.fillStyle = INK;
  ctx.fill(new Path2D(sticker.path));
  ctx.restore();
}

export function drawCard(ctx, raw, photo = null, stamp = null) {
  const card = normalizeCard(raw);
  const color = COLORS[card.color];
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // พื้นกระดาษตารางสีครีม
  ctx.fillStyle = '#fbf8f2';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = '#e6eadf';
  for (let at = 30; at < CARD_H; at += 60) {
    ctx.fillRect(0, at, CARD_W, 2);
    ctx.fillRect(at, 0, 2, CARD_H);
  }

  const { lines, size, height } = planNote(ctx, card, Boolean(photo));
  const top = Math.max(80, (CARD_H - height) / 2);
  ctx.translate(CARD_W / 2, top + height / 2);
  ctx.rotate((tiltOf(card.id) * Math.PI) / 180);
  ctx.translate(-NOTE_W / 2, -height / 2);

  drawPaper(ctx, color, height);
  ctx.fillStyle = color.deep;
  ctx.textAlign = 'left';
  setFont(ctx, 600, 42, HEAD);
  ctx.fillText(CARD_HEADING, PAD, 126);

  let y = TEXT_TOP;
  if (photo) {
    drawPhoto(ctx, photo, y);
    y += PHOTO_H + 34;
  }

  // ข้อความเริ่มบรรทัดแรกใต้หัวการ์ด นั่งบนเส้นบรรทัดที่ลากต่อลงไปจนถึงชื่อ
  const lineHeight = size * LINE;
  drawRules(ctx, color, y, height - FOOT_H + 20, lineHeight);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  setFont(ctx, 500, size, HAND);
  lines.forEach((line, index) => ctx.fillText(line, PAD, y + size * 1.22 + index * lineHeight));

  drawFoot(ctx, card, color, height);
  // แสตมป์วาดทับเส้นบรรทัด เหมือนแปะไว้บนกระดาษ
  drawStamp(ctx, color, stamp, Boolean(photo));
  // รูปการ์ด (ป๊อปอัปหลังส่งและรูปที่บันทึก) ไม่มีหมุด หมุดมีแค่การ์ดที่ปักบนบอร์ดกับตัวอย่างข้างฟอร์ม
  ctx.restore();
}

// คืน canvas ของการ์ด หรือ null ถ้าเครื่องนี้วาดไม่ได้ (รอฟอนต์และรูปโหลดก่อนวาดเสมอ)
export async function paintCard(card) {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;
  await loadCertificateFonts();
  const [photo, stamp] = await Promise.all([
    card.photo ? loadImage(card.photo).catch(() => null) : null,
    loadImage(STAMP_SRC).catch(() => null),
  ]);
  drawCard(ctx, card, photo, stamp);
  return canvas;
}

export const canvasToJpeg = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));

// เบราว์เซอร์ในแอป (LINE, Facebook, Instagram ฯลฯ) กดดาวน์โหลดแล้วเงียบ ส่วน iPhone รูปไปอยู่ใน Files ไม่ใช่อัลบั้ม
// สองกรณีนี้แสดงรูปให้กดค้างบันทึกแทน
export function canDownload(nav = navigator) {
  const agent = nav.userAgent || '';
  if (/Line\/|FBAN|FBAV|Instagram|MicroMessenger|TikTok|musical_ly|; wv\)/i.test(agent)) return false;
  const isIos = /iPad|iPhone|iPod/.test(agent) || (/Macintosh/.test(agent) && nav.maxTouchPoints > 1);
  return !isIos && 'download' in document.createElement('a');
}
