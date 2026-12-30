// เทสต์ API ของการ์ดอวยพรปีใหม่ ลำดับและชื่อรางวัลในไฟล์นี้เป็นค่าสมมติ ไม่ใช่ค่าจริงที่ตั้งไว้ใน Vercel
import fs from 'fs';
import path from 'path';

jest.mock('../config/features.json', () => ({ newYear: true }));
jest.mock('@vercel/blob', () => {
  const files = new Map();
  return {
    files,
    put: async (name, bytes) => { const pathname = name.replace('.jpg', `-${files.size}.jpg`); files.set(pathname, bytes); return { pathname }; },
    get: async (name) => (files.has(name) ? { statusCode: 200, stream: [files.get(name)] } : null),
    del: async (name) => { files.delete(name); },
  };
});

const blob = require('@vercel/blob');
const { createRedis } = require('./fakeRedis');
const wishes = require('../../api/wishes');
const contact = require('../../api/prize/contact');
const admin = require('../../api/admin/[action]');
const lib = require('../../api/_lib/newYear');
const client = require('../game/newYear');

const LUCKY = 4;          // ผู้โชคดีคนแรก
const SECOND = 7;         // ผู้โชคดีคนที่สอง
const PRIZE = 'ของรางวัลทดสอบ ก';
const PRIZE_2 = 'ของรางวัลทดสอบ ข';
const ADMIN_KEY = 'test-admin-key';
let redis;
let turnstileOk;

const device = (n) => `device-${String(n).padStart(4, '0')}-test-token`;

async function call(handler, req) {
  const res = { statusCode: 200, headers: {}, body: null };
  res.setHeader = (key, value) => { res.headers[key] = value; };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.body = body; return res; };
  res.send = res.json;
  await handler({ headers: {}, query: {}, ...req }, res);
  return res;
}

const send = (n, extra = {}) => call(wishes, {
  method: 'POST',
  headers: { 'x-forwarded-for': `10.0.0.${n}` },
  body: { token: device(n), name: `แฟน${n}`, message: `สวัสดีปีใหม่ ${n}`, color: 1, sticker: 4, anonymous: false, ...extra },
});
const sendMany = async (from, to) => {
  const results = [];
  for (let n = from; n <= to; n += 1) results.push(await send(n));
  return results;
};
const board = (query = {}) => call(wishes, { method: 'GET', query });
const mine = (n) => call(wishes, { method: 'GET', query: { mine: '1' }, headers: { 'x-device-token': device(n) } });
const saveContact = (body) => call(contact, { method: 'POST', body });

const login = async () => (await call(admin, { method: 'POST', query: { action: 'login' }, body: { key: ADMIN_KEY } })).body.session;
const asAdmin = (session, method, action, { body, query } = {}) => call(admin, {
  method, body, query: { action, ...query }, headers: { authorization: `Bearer ${session}` },
});

// JPEG ที่มีเฉพาะส่วนหัวพอให้อ่านขนาดได้
const jpeg = (width, height) => {
  const bytes = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0, 0, 0, 0, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9]);
  bytes.writeUInt16BE(height, 7);
  bytes.writeUInt16BE(width, 9);
  return `data:image/jpeg;base64,${bytes.toString('base64')}`;
};

beforeEach(() => {
  Object.assign(process.env, {
    KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', NEWYEAR_WINNER_SEQ: `${LUCKY}, ${SECOND}`, NEWYEAR_PRIZE_NAME: `${PRIZE} | ${PRIZE_2}`,
    NEWYEAR_SECRET: 'test-secret', NEWYEAR_ADMIN_KEY: ADMIN_KEY, BLOB_READ_WRITE_TOKEN: 'b',
  });
  delete process.env.TURNSTILE_SECRET_KEY;
  blob.files.clear();
  redis = createRedis();
  turnstileOk = true;
  global.fetch = jest.fn(async (url, options) => {
    // หน่วงเวลาไม่เท่ากัน ให้คำขอที่ส่งพร้อมกันสลับลำดับกันได้เหมือนของจริง
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 8));
    const body = JSON.parse(options.body);
    return { ok: true, json: async () => (url.includes('turnstile') ? { success: turnstileOk } : redis.pipeline(body)) };
  });
});

afterEach(() => { delete global.fetch; jest.restoreAllMocks(); });

test('ตัวเลือกฝั่งหน้าเว็บกับ server ตรงกัน', () => {
  expect(client.COLORS).toHaveLength(lib.COLOR_COUNT);
  expect(client.STICKERS).toHaveLength(lib.STICKER_COUNT);
  expect([client.NAME_MAX, client.MESSAGE_MAX, client.OPC_NAME_MAX, client.ANONYMOUS_NAME])
    .toEqual([lib.NAME_MAX, lib.MESSAGE_MAX, lib.OPC_NAME_MAX, lib.ANONYMOUS_NAME]);
});

test('คนอื่นได้แค่การ์ด ผู้โชคดีแต่ละลำดับได้รางวัลของลำดับตัวเอง', async () => {
  const prizes = { [LUCKY]: PRIZE, [SECOND]: PRIZE_2 };
  const results = await sendMany(1, SECOND + 1);
  results.forEach(({ statusCode, body }, i) => {
    expect(statusCode).toBe(200);
    if (prizes[i + 1]) {
      expect(body).toMatchObject({ won: true, prize: prizes[i + 1], opcName: '', given: false });
      expect(body.claimToken).toMatch(/^[0-9a-f]{64}$/);
    } else {
      expect(Object.keys(body).sort()).toEqual(['card', 'won']);
      expect(body.won).toBe(false);
    }
    expect(Object.keys(body.card).sort()).toEqual(['anonymous', 'color', 'id', 'message', 'name', 'sticker', 'textSize']);
  });
});

test('ส่งพร้อมกัน 20 เครื่อง ได้ผู้โชคดีลำดับละคนและลำดับไม่ซ้ำ', async () => {
  const results = await Promise.all(Array.from({ length: 20 }, (_, i) => send(i + 1)));
  expect(results.every((r) => r.statusCode === 200)).toBe(true);
  expect(results.filter((r) => r.body.won).map((r) => r.body.prize).sort()).toEqual([PRIZE, PRIZE_2]);
  const seqs = [...redis.db.get('newyear:order').values()].sort((a, b) => a - b);
  expect(seqs).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
});

test('เครื่องเดียวกดส่งพร้อมกันหลายครั้ง นับครั้งเดียวและได้ผลเดียวกัน', async () => {
  await sendMany(1, LUCKY - 1);
  const results = await Promise.all(Array.from({ length: 6 }, () => send(LUCKY)));
  expect(new Set(results.map((r) => JSON.stringify(r.body))).size).toBe(1);
  expect(results[0].body.won).toBe(true);
  expect(redis.db.get('newyear:prize').get('total')).toBe(String(LUCKY));
});

test('ผู้โชคดีลองส่งซ้ำหรือรีเฟรชหน้าแล้วยังได้ผลเดิม', async () => {
  const results = await sendMany(1, LUCKY);
  await sendMany(LUCKY + 1, LUCKY + 2);
  const first = results[LUCKY - 1].body;
  expect((await send(LUCKY, { message: 'ข้อความใหม่' })).body).toEqual(first);
  expect((await mine(LUCKY)).body).toEqual(first);
  expect((await mine(1)).body.won).toBe(false);
  expect((await mine(99)).body).toEqual({ card: null, won: false });
});

test('ชื่อ OPC บันทึกได้เฉพาะโทเค็นที่ถูกต้อง และฐานข้อมูลไม่เก็บโทเค็นตัวจริง', async () => {
  expect((await saveContact({ claimToken: 'x', opcName: 'ใครก็ได้' })).statusCode).toBe(403); // ยังไม่มีผู้โชคดี
  const { claimToken } = (await sendMany(1, LUCKY))[LUCKY - 1].body;
  for (const body of [{ opcName: 'ก' }, { claimToken: 'x'.repeat(64), opcName: 'ก' }, { claimToken: [claimToken], opcName: 'ก' }]) {
    expect((await saveContact(body)).statusCode).toBe(403);
  }
  expect(redis.db.get('newyear:prize').has(`w:${LUCKY}:opc`)).toBe(false);
  expect((await saveContact({ claimToken, opcName: '  ' })).statusCode).toBe(400);
  expect((await saveContact({ claimToken, opcName: 'ก'.repeat(61) })).statusCode).toBe(400);
  expect((await saveContact({ claimToken, opcName: ' มะปราง ' })).body).toEqual({ opcName: 'มะปราง' });
  expect((await saveContact({ claimToken, opcName: 'มะปราง 2' })).body).toEqual({ opcName: 'มะปราง 2' });
  expect(JSON.stringify([...redis.db.get('newyear:prize')])).not.toContain(claimToken);
});

test('ผู้โชคดีแต่ละคนแก้ได้แค่ชื่อ OPC ของตัวเอง', async () => {
  const results = await sendMany(1, SECOND);
  const first = results[LUCKY - 1].body.claimToken;
  const second = results[SECOND - 1].body.claimToken;
  expect(first).not.toBe(second);
  await saveContact({ claimToken: first, opcName: 'คนแรก' });
  await saveContact({ claimToken: second, opcName: 'คนที่สอง' });
  const prize = redis.db.get('newyear:prize');
  expect([prize.get(`w:${LUCKY}:opc`), prize.get(`w:${SECOND}:opc`)]).toEqual(['คนแรก', 'คนที่สอง']);
  expect((await mine(SECOND)).body).toMatchObject({ prize: PRIZE_2, opcName: 'คนที่สอง' });

  const session = await login();
  await asAdmin(session, 'POST', 'given', { body: { seq: LUCKY, given: true } });
  expect((await saveContact({ claimToken: first, opcName: 'แก้' })).statusCode).toBe(409);
  expect((await saveContact({ claimToken: second, opcName: 'แก้ได้' })).statusCode).toBe(200); // คนที่สองยังไม่ได้มอบ
});

test('ไม่ระบุตัวตน: ไม่มีชื่อในคำขอ ฐานข้อมูล และบอร์ด', async () => {
  const draft = { name: 'ชื่อลับ', message: 'สวัสดีปีใหม่', color: 0, sticker: 0, photo: '' };
  expect(JSON.stringify(client.buildSubmission(device(1), draft, true))).not.toContain('ชื่อลับ');
  expect(client.buildSubmission(device(1), draft, false).name).toBe('ชื่อลับ');
  const res = await send(1, { anonymous: true, name: 'ชื่อลับ' }); // มีคนแก้คำขอเองให้แนบชื่อมา
  expect(res.body.card.name).toBe('ไม่ระบุตัวตน');
  expect(JSON.stringify([...redis.db].map(([key, value]) => [key, value instanceof Map ? [...value] : value]))).not.toContain('ชื่อลับ');
  expect((await board()).body.cards[0].name).toBe('ไม่ระบุตัวตน');
});

test('ข้อมูลที่ไม่ผ่านการตรวจไม่ถูกนับ', async () => {
  const bad = [
    { message: '' }, { message: 'ก'.repeat(141) }, { name: '' }, { name: 'ก'.repeat(21) }, { message: 'ดู www.spam.com' },
    { token: 'สั้น' }, { photo: 'data:image/png;base64,AAAA' }, { photo: 'data:image/jpeg;base64,AAAA' }, { photo: jpeg(1001, 10) },
  ];
  for (let i = 0; i < bad.length; i += 1) expect((await send(i + 1, bad[i])).statusCode).toBe(400);
  expect(redis.db.has('newyear:order')).toBe(false);
  expect(blob.files.size).toBe(0);
  // ค่าสีหรือสติกเกอร์แปลก ๆ กลับเป็นค่าแรก และเก็บ <3 ไว้ตามที่พิมพ์
  expect((await send(20, { color: 99, sticker: '1', textSize: 9, message: 'รักน้อง <3' })).body.card).toMatchObject({ color: 0, sticker: 0, textSize: 0, message: 'รักน้อง <3' });
  expect((await send(21, { textSize: 3 })).body.card.textSize).toBe(3);
  // กระดาษสีขาว (สีสุดท้าย) ส่งได้
  expect((await send(22, { color: client.COLORS.length - 1 })).body.card.color).toBe(4);
});

test('บอร์ดแบ่งหน้า ใหม่สุดก่อน ไม่ส่งลำดับ เวลา หรือจำนวนรวม', async () => {
  await sendMany(1, 30);
  const first = (await board()).body;
  expect(Object.keys(first).sort()).toEqual(['cards', 'next', 'open']);
  expect(first.cards).toHaveLength(24);
  expect(first.cards[0].name).toBe('แฟน30');
  first.cards.forEach((card) => expect(Object.keys(card).sort()).toEqual(['color', 'id', 'message', 'name', 'sticker', 'textSize']));
  const second = (await board({ after: first.next })).body;
  expect(second.cards.map((card) => card.name)).toEqual(['แฟน6', 'แฟน5', 'แฟน4', 'แฟน3', 'แฟน2', 'แฟน1']);
  expect(second.next).toBeNull();
});

test('รูปต้องอนุมัติก่อนขึ้นบอร์ด คนนอกเปิดรูปที่รออนุมัติหรือถูกซ่อนไม่ได้', async () => {
  const { card } = (await send(1, { photo: jpeg(800, 600) })).body;
  const photo = () => call(wishes, { method: 'GET', query: { photo: card.id } });
  expect((await board()).body.cards[0].photo).toBeUndefined();
  expect((await photo()).statusCode).toBe(404);

  const session = await login();
  expect((await asAdmin(session, 'GET', 'photo', { query: { id: card.id } })).headers['Content-Type']).toBe('image/jpeg');
  expect((await asAdmin(session, 'GET', 'wishes', { query: { pending: '1' } })).body.cards).toHaveLength(1);
  await asAdmin(session, 'POST', 'photo', { body: { id: card.id, status: 'approved' } });
  expect((await board()).body.cards[0].photo).toBe(`/api/wishes?photo=${card.id}`);
  expect((await photo()).statusCode).toBe(200);

  await asAdmin(session, 'POST', 'hide', { body: { id: card.id, hidden: true } });
  expect((await photo()).statusCode).toBe(404);
  expect((await board()).body.cards).toHaveLength(0);
});

test('ซ่อนการ์ดแล้วยังนับลำดับเดิม แสดงกลับมาอยู่ที่เดิม', async () => {
  const results = await sendMany(1, LUCKY - 1);
  const session = await login();
  const { id } = results[1].body.card;
  await asAdmin(session, 'POST', 'hide', { body: { id, hidden: true } });
  expect((await send(LUCKY)).body.won).toBe(true);
  await asAdmin(session, 'POST', 'hide', { body: { id, hidden: false } });
  expect((await board()).body.cards.map((card) => card.name)).toEqual(['แฟน4', 'แฟน3', 'แฟน2', 'แฟน1']);
});

test('หลังบ้าน: ไม่มีสิทธิ์เข้าไม่ได้ทุกคำขอ', async () => {
  const session = await login();
  const [expires, signature] = session.split('.');
  const requests = [['GET', 'overview'], ['GET', 'wishes'], ['GET', 'photo'], ['POST', 'hide'], ['POST', 'photo'], ['POST', 'given'], ['POST', 'forget'], ['POST', 'open'], ['GET', 'อื่น ๆ']];
  const forged = ['', `${Number(expires) + 1000}.${signature}`, `${expires}.${'0'.repeat(64)}`, ADMIN_KEY];
  for (const [method, action] of requests) {
    for (const value of forged) expect((await asAdmin(value, method, action, { body: {} })).statusCode).toBe(401);
  }
  expect(lib.isAdminSession(lib.settings(), `Bearer ${session}`, Date.now() + 13 * 3600 * 1000)).toBe(false); // หมดอายุ
  expect((await call(admin, { method: 'POST', query: { action: 'login' }, body: { key: 'ผิด' } })).statusCode).toBe(401);
});

test('หลังบ้าน: เดารหัสถี่เกินไปถูกพัก', async () => {
  const attempt = () => call(admin, { method: 'POST', query: { action: 'login' }, body: { key: 'ผิด' } });
  for (let i = 0; i < 10; i += 1) expect((await attempt()).statusCode).toBe(401);
  expect((await attempt()).statusCode).toBe(429);
});

test('หลังบ้าน: ดูผู้โชคดีทุกลำดับ บันทึกว่ามอบแล้ว ยกเลิกได้ และลบชื่อ OPC หลังมอบ', async () => {
  const session = await login();
  const empty = (await asAdmin(session, 'GET', 'overview')).body;
  expect(empty).toMatchObject({ total: 0, open: true, missing: expect.not.arrayContaining([expect.stringMatching(/NEWYEAR/)]) });
  // Turnstile ไม่บังคับ: ไม่ตั้งก็ไม่ขึ้นเตือนในหน้าแอดมิน
  expect(empty.missing.some((item) => /TURNSTILE/.test(item))).toBe(false);
  expect(empty.winners).toEqual([
    { seq: LUCKY, prizeName: PRIZE, card: null, opcName: '', givenAt: null },
    { seq: SECOND, prizeName: PRIZE_2, card: null, opcName: '', givenAt: null },
  ]);
  expect((await asAdmin(session, 'POST', 'given', { body: { seq: LUCKY, given: true } })).statusCode).toBe(409);
  expect((await asAdmin(session, 'POST', 'given', { body: { seq: 99, given: true } })).statusCode).toBe(400);
  expect((await asAdmin(session, 'POST', 'given', { body: { seq: String(LUCKY), given: true } })).statusCode).toBe(400);

  const { claimToken } = (await sendMany(1, LUCKY))[LUCKY - 1].body;
  await saveContact({ claimToken, opcName: 'มะปราง' });
  const winnerOf = (body) => body.winners.find((winner) => winner.seq === LUCKY);
  const overview = (await asAdmin(session, 'GET', 'overview')).body;
  expect(overview.total).toBe(LUCKY);
  expect(winnerOf(overview)).toMatchObject({ opcName: 'มะปราง', givenAt: null, card: { seq: LUCKY } });
  expect(overview.winners[1].card).toBeNull();
  expect((await asAdmin(session, 'POST', 'forget', { body: { seq: LUCKY } })).statusCode).toBe(409);
  expect(winnerOf((await asAdmin(session, 'POST', 'given', { body: { seq: LUCKY, given: true } })).body).givenAt).toBeGreaterThan(0);
  expect((await saveContact({ claimToken, opcName: 'แก้ทีหลัง' })).statusCode).toBe(409);
  expect(winnerOf((await asAdmin(session, 'POST', 'given', { body: { seq: LUCKY, given: false } })).body)).toMatchObject({ opcName: 'มะปราง', givenAt: null });
  await asAdmin(session, 'POST', 'given', { body: { seq: LUCKY, given: true } });
  expect(winnerOf((await asAdmin(session, 'POST', 'forget', { body: { seq: LUCKY } })).body).opcName).toBe('');
});

test('ปิดรับการ์ดแล้วส่งใหม่ไม่ได้ แต่คนที่ส่งแล้วยังเห็นผลเดิม', async () => {
  const session = await login();
  const first = (await send(1)).body;
  await asAdmin(session, 'POST', 'open', { body: { open: false } });
  expect((await send(2)).statusCode).toBe(403);
  expect((await send(1)).body).toEqual(first);
  expect((await board()).body.open).toBe(false);
  await asAdmin(session, 'POST', 'open', { body: { open: true } });
  expect((await send(2)).statusCode).toBe(200);
});

test('ตั้งค่าไม่ครบหรือผิดรูปแบบไม่รับการ์ด และไม่บอกคนนอกว่าขาดอะไร', async () => {
  const broken = [
    ['NEWYEAR_WINNER_SEQ', undefined], ['NEWYEAR_PRIZE_NAME', undefined], ['NEWYEAR_SECRET', undefined],
    ['NEWYEAR_WINNER_SEQ', '4, 4'], ['NEWYEAR_WINNER_SEQ', '4, x'], ['NEWYEAR_WINNER_SEQ', '0'], ['NEWYEAR_WINNER_SEQ', '4.5'],
    ['NEWYEAR_PRIZE_NAME', 'ก | ข | ค'], ['NEWYEAR_PRIZE_NAME', ' | '],
  ];
  for (const [name, value] of broken) {
    const saved = process.env[name];
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
    const res = await send(1);
    expect(res.statusCode).toBe(503);
    expect(res.body.error).toBe('ยังไม่เปิดรับการ์ด รออีกนิดนะ');
    process.env[name] = saved;
  }
  expect(redis.db.has('newyear:order')).toBe(false);
});

test('อ่านลำดับกับชื่อรางวัล: คนเดียว หลายคนรางวัลเดียวกัน หรือคนละรางวัล', () => {
  expect(lib.readWinners('3', 'ก').winners).toEqual([{ seq: 3, prizeName: 'ก' }]);
  expect(lib.readWinners(' 3 , 8 ', 'ก').winners).toEqual([{ seq: 3, prizeName: 'ก' }, { seq: 8, prizeName: 'ก' }]);
  expect(lib.readWinners('3,8', 'ก (ข) | ค').winners).toEqual([{ seq: 3, prizeName: 'ก (ข)' }, { seq: 8, prizeName: 'ค' }]);
  expect(lib.readWinners('3,8', 'ก | ข | ค')).toMatchObject({ seqs: [3, 8], names: null, winners: null });
  expect(lib.readWinners('', 'ก')).toMatchObject({ seqs: null, winners: null });
});

test('หลังบ้านบอกว่าตั้งค่าผู้โชคดีผิดตรงไหน', async () => {
  process.env.NEWYEAR_PRIZE_NAME = 'ก | ข | ค';
  const session = await login();
  const { missing, winners } = (await asAdmin(session, 'GET', 'overview')).body;
  expect(missing.some((item) => item.startsWith('NEWYEAR_PRIZE_NAME'))).toBe(true);
  expect(missing.some((item) => item.startsWith('NEWYEAR_WINNER_SEQ'))).toBe(false);
  expect(winners).toEqual([]);
});

test('Turnstile: ตรวจเมื่อตั้งคีย์ไว้ ลองส่งซ้ำของเดิมไม่ต้องตรวจใหม่', async () => {
  process.env.TURNSTILE_SECRET_KEY = 'secret';
  expect((await send(1)).statusCode).toBe(400);
  turnstileOk = false;
  expect((await send(1, { turnstile: 'answer' })).statusCode).toBe(403);
  turnstileOk = true;
  expect((await send(1, { turnstile: 'answer' })).statusCode).toBe(200);
  expect((await send(1)).statusCode).toBe(200);
});

test('IP เดียวกันส่งได้หลายเครื่อง แต่ถี่เกินไปถูกพัก', async () => {
  const from = (n) => call(wishes, { method: 'POST', headers: { 'x-forwarded-for': '9.9.9.9' }, body: { token: device(n), name: 'ก', message: 'ข' } });
  for (let n = 1; n <= 10; n += 1) expect((await from(n)).statusCode).toBe(200);
  expect((await from(11)).statusCode).toBe(429);
});

test('ระบบขัดข้องไม่ส่งรายละเอียดภายในออกไป', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  global.fetch = jest.fn(async () => { throw new Error('secret-host:6379'); });
  const res = await board();
  expect(res.statusCode).toBe(500);
  expect(JSON.stringify(res.body)).not.toContain('secret-host');
});

test('โค้ดฝั่งหน้าเว็บไม่มีชื่อค่าลับ', () => {
  ['game/newYear.js', 'pages/game/NewYearPage.js', 'pages/game/NewYearParts.js', 'pages/game/NewYearAdmin.js'].forEach((file) => {
    const code = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    expect(code).not.toMatch(/WINNER_SEQ|winnerSeq|PRIZE_NAME/i);
  });
});
