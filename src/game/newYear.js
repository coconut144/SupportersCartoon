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
];

export const CARD_TITLE = 'Happy New Year 2027';

// ข้อความสั้นใช้ตัวใหญ่ ข้อความยาวใช้ตัวเล็กลง: คืน 0 (ใหญ่) / 1 / 2 (เล็ก)
export const textStep = (message) => {
  const length = countChars(message.trim());
  return length <= 40 ? 0 : (length <= 80 ? 1 : 2);
};

// เกล็ดหิมะหกแฉก (จุดกลางอยู่ที่ 0,0 รัศมี 20) ใช้เป็นลายบนกระดาษ
export const FLAKE_PATH = Array.from({ length: 6 }, (_, i) => {
  const point = (x, y) => {
    const angle = (i * Math.PI) / 3;
    return `${(x * Math.cos(angle) - y * Math.sin(angle)).toFixed(2)} ${(x * Math.sin(angle) + y * Math.cos(angle)).toFixed(2)}`;
  };
  return `M0 0L${point(0, -20)}M${point(-5, -17)}L${point(0, -12)}L${point(5, -17)}`;
}).join('');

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

export const EMPTY_DRAFT = { name: '', message: '', color: 0, sticker: 0, photo: '' };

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

const DEVICE_KEY = 'newyear-device';
const SENT_KEY = 'newyear-sent';
const PENDING_KEY = 'newyear-pending';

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

// รหัสเครื่อง: 1 เครื่อง 1 การ์ด เก็บไม่ได้ (โหมดส่วนตัว) ก็ใช้ค่าเดิมไปจนกว่าจะปิดหน้า ลองส่งซ้ำจึงยังเป็นคนเดิม
let memoryToken = null;
export function readDevice() {
  const saved = store.get(DEVICE_KEY) || memoryToken;
  if (saved && /^[A-Za-z0-9-]{16,64}$/.test(saved)) return saved;
  memoryToken = randomToken();
  store.set(DEVICE_KEY, memoryToken);
  return memoryToken;
}

// ผลที่ส่งสำเร็จจากเครื่องนี้ (การ์ด + ข้อมูลรับของถ้ามี)
export function readSent() {
  try {
    const data = JSON.parse(store.get(SENT_KEY));
    return data && data.card && typeof data.card.message === 'string' ? { ...data, card: normalizeCard(data.card) } : null;
  } catch (e) {
    return null;
  }
}

export function saveSent(sent) {
  // พื้นที่ไม่พอเพราะรูป เก็บเฉพาะข้อความแทน
  if (!store.set(SENT_KEY, JSON.stringify(sent))) {
    store.set(SENT_KEY, JSON.stringify({ ...sent, card: { ...sent.card, photo: '' } }));
  }
  store.remove(PENDING_KEY);
}

export const clearSent = () => { store.remove(SENT_KEY); store.remove(PENDING_KEY); };

// จำไว้ว่ากำลังส่ง ถ้าเน็ตหลุดหรือปิดหน้าไปก่อนได้คำตอบ เปิดใหม่จะถามผลจาก server ให้เอง
export const markPending = () => store.set(PENDING_KEY, '1');
export const clearPending = () => store.remove(PENDING_KEY);
export const hasPending = () => store.get(PENDING_KEY) === '1';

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
export function buildSubmission(device, draft, anonymous, turnstile) {
  const body = {
    token: device,
    message: draft.message.trim(),
    color: draft.color,
    sticker: draft.sticker,
    anonymous,
  };
  if (!anonymous) body.name = draft.name.trim();
  if (draft.photo) body.photo = draft.photo;
  if (turnstile) body.turnstile = turnstile;
  return body;
}

export const sendCard = (submission) => postJson('/api/wishes', submission);
export const fetchMine = (device) => request('/api/wishes?mine=1', { headers: { 'x-device-token': device } });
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

// ================== การ์ดเป็นรูป ==================

export const CARD_W = 1080;
export const CARD_H = 1350;

// ระยะของโน้ตในรูป = ระยะใน NewYear.css (.ny-note กว้าง 320px) คูณราว 2.7 แก้ที่หนึ่งให้แก้อีกที่ด้วย
const NOTE_W = 860;
const PAD = 72;
const TEXT_TOP = 176;
const FOOT_H = 200;
const PHOTO_H = 466;
const TEXT_SIZES = [62, 54, 46];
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
  let size = TEXT_SIZES[textStep(card.message)] + 2;
  let lines = [];
  do {
    size -= 2;
    setFont(ctx, 500, size, HAND);
    lines = wrapWish(card.message.trim(), measure, NOTE_W - PAD * 2);
  } while (lines.length * size * 1.55 > 1150 - fixed && size > 22);
  return { lines, size, height: Math.max(740, fixed + lines.length * size * 1.55) };
}

function drawFlake(ctx, x, y, scale, color, width) {
  if (typeof Path2D !== 'function') return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(FLAKE_PATH));
  ctx.restore();
}

// กระดาษ: เงา ลายเกล็ดหิมะสีขาว และกรอบเส้นบาง
function drawPaper(ctx, color, height) {
  ctx.save();
  ctx.shadowColor = 'rgba(31, 43, 91, 0.18)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = color.bg;
  roundRect(ctx, 0, 0, NOTE_W, height, 16);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, 0, 0, NOTE_W, height, 16);
  ctx.clip();
  drawFlake(ctx, NOTE_W - 50, 130, 9.4, 'rgba(255, 255, 255, 0.6)', 1.7);
  drawFlake(ctx, 60, height - 250, 5.4, 'rgba(255, 255, 255, 0.6)', 1.9);
  ctx.restore();

  ctx.strokeStyle = color.line;
  ctx.lineWidth = 4;
  roundRect(ctx, 26, 26, NOTE_W - 52, height - 52, 10);
  ctx.stroke();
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

// ท้ายการ์ด: เส้นประ ชื่อ และสติกเกอร์บนตราวงกลมสีขาว
function drawFoot(ctx, card, color, height) {
  const sticker = STICKERS[card.sticker];
  const top = height - FOOT_H + 10;
  ctx.strokeStyle = color.line;
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(PAD, top);
  ctx.lineTo(NOTE_W - PAD - (sticker.path ? 170 : 0), top);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = INK;
  fitText(ctx, card.name.trim() || ANONYMOUS_NAME, PAD, height - 96, NOTE_W - PAD * 2 - (sticker.path ? 190 : 0), 48, 600, HAND, 'left');
  if (!sticker.path || typeof Path2D !== 'function') return;

  ctx.save();
  ctx.translate(NOTE_W - PAD - 72, height - 142);
  ctx.rotate(0.14);
  ctx.fillStyle = '#fffdf9';
  ctx.beginPath();
  ctx.arc(0, 0, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.scale(0.19, 0.19);
  ctx.translate(-256, -256);
  ctx.fillStyle = INK;
  ctx.fill(new Path2D(sticker.path));
  ctx.restore();
}

export function drawCard(ctx, raw, photo = null) {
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
  const top = Math.max(135, (CARD_H - height) / 2 + 30);
  ctx.translate(CARD_W / 2, top + height / 2);
  ctx.rotate((tiltOf(card.id) * Math.PI) / 180);
  ctx.translate(-NOTE_W / 2, -height / 2);

  drawPaper(ctx, color, height);
  ctx.fillStyle = color.deep;
  ctx.textAlign = 'center';
  setFont(ctx, 600, 36, HEAD);
  ctx.fillText(CARD_TITLE, NOTE_W / 2, 126);

  let y = TEXT_TOP;
  if (photo) {
    drawPhoto(ctx, photo, y);
    y += PHOTO_H + 34;
  }

  // ข้อความอยู่กลางพื้นที่ว่างระหว่างหัวกับท้ายการ์ด
  const lineHeight = size * 1.55;
  y += Math.max(0, (height - FOOT_H - y - lines.length * lineHeight) / 2);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  setFont(ctx, 500, size, HAND);
  lines.forEach((line, index) => ctx.fillText(line, PAD, y + size * 1.08 + index * lineHeight));

  drawFoot(ctx, card, color, height);

  if (typeof Path2D === 'function') {
    ctx.save();
    ctx.translate(NOTE_W / 2 - 88, -112);
    ctx.scale(0.346, 0.346);
    ctx.fillStyle = pinColorOf(card.id);
    ctx.fill(new Path2D(PIN_PATH));
    ctx.restore();
  }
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
  const photo = card.photo ? await loadImage(card.photo).catch(() => null) : null;
  drawCard(ctx, card, photo);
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
