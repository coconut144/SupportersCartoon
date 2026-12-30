// Vercel Function: หลังบ้านของการ์ดอวยพรปีใหม่
//   POST /api/admin/login { key }                    → { session } ใช้ได้ 12 ชั่วโมง ส่งกลับมาใน header Authorization ทุกคำขอ
//   GET  /api/admin/overview                         → จำนวนการ์ด ผู้โชคดีทุกลำดับ และค่าที่ยังไม่ได้ตั้ง
//   GET  /api/admin/wishes?after=<id>&pending=1      → การ์ดทั้งหมด หรือเฉพาะที่มีรูปรออนุมัติ
//   GET  /api/admin/photo?id=<id>                    → รูปของการ์ด (รวมที่ยังไม่อนุมัติ)
//   POST /api/admin/hide  { id, hidden }             → ซ่อน/แสดง (ลำดับไม่เปลี่ยน)
//   POST /api/admin/photo { id, status }             → approved / rejected / pending
//   POST /api/admin/given { seq, given }             → บันทึกว่ามอบรางวัลของลำดับนี้แล้ว หรือยกเลิก
//   POST /api/admin/forget { seq }                   → ลบชื่อ OPC ของลำดับนี้ (ได้หลังบันทึกว่ามอบแล้ว)
//   POST /api/admin/open  { open }                   → เปิด/ปิดรับการ์ด

const lib = require('../_lib/newYear');

const PAGE = 50;
const LOGIN_LIMIT = 10; // ลองรหัสได้กี่ครั้งต่อนาทีต่อ IP
const PHOTO_STATUSES = ['pending', 'approved', 'rejected'];

const adminCard = (raw, seq, visible, photoStatus) => {
  const card = raw && lib.parseCard(raw);
  if (!card) return null;
  return {
    id: card.id,
    seq: Number(seq),
    name: card.name || lib.ANONYMOUS_NAME,
    message: card.message,
    color: card.color,
    sticker: card.sticker,
    textSize: card.textSize || 0,
    createdAt: card.createdAt,
    hidden: visible === null,
    photoStatus: photoStatus || 'none',
  };
};

async function readCards(ids) {
  if (!ids.length) return [];
  const results = await lib.redis([
    ['HMGET', lib.keyOf('cards'), ...ids],
    ['HMGET', lib.keyOf('photos'), ...ids],
    ...ids.map((id) => ['ZSCORE', lib.keyOf('order'), id]),
    ...ids.map((id) => ['ZSCORE', lib.keyOf('board'), id]),
  ]);
  const [raw, photos, ...scores] = results;
  return ids.map((id, i) => adminCard(raw[i], scores[i], scores[ids.length + i], photos[i])).filter(Boolean);
}

async function overview() {
  const config = lib.settings();
  const [prizeRaw, photosRaw] = await lib.redis([['HGETALL', lib.keyOf('prize')], ['HGETALL', lib.keyOf('photos')]]);
  const prize = lib.toObject(prizeRaw);
  const winners = config.winners || [];
  const ids = winners.map(({ seq }) => prize[lib.winnerField(seq, 'id')]).filter(Boolean);
  const cards = await readCards(ids);
  const missing = [];
  if (!config.seqsOk) missing.push('NEWYEAR_WINNER_SEQ (ตัวเลข คั่นด้วย , ห้ามซ้ำ)');
  if (!config.namesOk) missing.push('NEWYEAR_PRIZE_NAME (ชื่อเดียว หรือเท่าจำนวนลำดับ คั่นด้วย |)');
  if (!config.photos) missing.push('Vercel Blob (แนบรูปไม่ได้)');
  // TURNSTILE_SECRET_KEY ไม่บังคับ จึงไม่เตือนในหน้าแอดมิน (ดูวิธีตั้งใน docs/new-year.md)
  return {
    total: Number(prize.total || 0),
    open: prize.closed !== '1',
    pendingPhotos: Object.values(lib.toObject(photosRaw)).filter((status) => status === 'pending').length,
    winners: winners.map(({ seq, prizeName }) => ({
      seq,
      prizeName,
      card: cards.find((card) => card.id === prize[lib.winnerField(seq, 'id')]) || null,
      opcName: prize[lib.winnerField(seq, 'opc')] || '',
      givenAt: Number(prize[lib.winnerField(seq, 'given')]) || null,
    })),
    missing,
  };
}

async function listCards({ after, pending }) {
  if (pending) {
    const [photosRaw] = await lib.redis([['HGETALL', lib.keyOf('photos')]]);
    const ids = Object.entries(lib.toObject(photosRaw)).filter(([, status]) => status === 'pending').map(([id]) => id);
    const cards = await readCards(ids.slice(0, PAGE));
    return { cards: cards.sort((a, b) => a.seq - b.seq), next: null };
  }
  let max = '+inf';
  if (after) {
    const [score] = await lib.redis([['ZSCORE', lib.keyOf('order'), String(after)]]);
    if (score === null) throw lib.fail(400, 'โหลดหน้าใหม่แล้วลองอีกครั้ง');
    max = `(${score}`;
  }
  const [ids] = await lib.redis([['ZREVRANGEBYSCORE', lib.keyOf('order'), max, '-inf', 'LIMIT', 0, PAGE + 1]]);
  const page = ids.slice(0, PAGE);
  return { cards: await readCards(page), next: ids.length > PAGE ? page[page.length - 1] : null };
}

async function requireCard(id) {
  const [raw, seq, photoStatus] = await lib.redis([
    ['HGET', lib.keyOf('cards'), String(id)],
    ['ZSCORE', lib.keyOf('order'), String(id)],
    ['HGET', lib.keyOf('photos'), String(id)],
  ]);
  const card = raw && lib.parseCard(raw);
  if (!card) throw lib.fail(404, 'ไม่พบการ์ดใบนี้');
  return { card, seq, photoStatus };
}

// ลำดับนี้ต้องเป็นลำดับที่ตั้งไว้และมีผู้โชคดีแล้ว คืนฟังก์ชันสร้างชื่อช่องของลำดับนั้น
async function requireWinner(seq) {
  const winner = (lib.settings().winners || []).find((item) => item.seq === seq);
  if (!winner) throw lib.fail(400, 'ไม่พบรางวัลของลำดับนี้');
  const field = (name) => lib.winnerField(winner.seq, name);
  const [winnerId] = await lib.redis([['HGET', lib.keyOf('prize'), field('id')]]);
  if (!winnerId) throw lib.fail(409, 'ยังไม่มีผู้โชคดี');
  return field;
}

const actions = {
  'GET overview': async () => overview(),
  'GET wishes': async (req) => listCards(req.query || {}),
  'GET photo': async (req, res) => {
    const { card } = await requireCard((req.query || {}).id);
    if (!card.photoPath) throw lib.fail(404, 'การ์ดใบนี้ไม่มีรูป');
    await lib.sendPhoto(res, card.photoPath, 'private, no-store');
  },
  'POST hide': async (req) => {
    const { id, hidden } = lib.readBody(req);
    const { card, seq } = await requireCard(id);
    await lib.redis([hidden ? ['ZREM', lib.keyOf('board'), card.id] : ['ZADD', lib.keyOf('board'), seq, card.id]]);
    return { id: card.id, hidden: Boolean(hidden) };
  },
  'POST photo': async (req) => {
    const { id, status } = lib.readBody(req);
    if (!PHOTO_STATUSES.includes(status)) throw lib.fail(400, 'สถานะรูปไม่ถูกต้อง');
    const { card } = await requireCard(id);
    if (!card.photoPath) throw lib.fail(404, 'การ์ดใบนี้ไม่มีรูป');
    await lib.redis([['HSET', lib.keyOf('photos'), card.id, status]]);
    return { id: card.id, photoStatus: status };
  },
  'POST given': async (req) => {
    const { seq, given } = lib.readBody(req);
    const field = await requireWinner(seq);
    await lib.redis([given ? ['HSET', lib.keyOf('prize'), field('given'), Date.now()] : ['HDEL', lib.keyOf('prize'), field('given')]]);
    return overview();
  },
  'POST forget': async (req) => {
    const field = await requireWinner(lib.readBody(req).seq);
    const [givenAt] = await lib.redis([['HGET', lib.keyOf('prize'), field('given')]]);
    if (!givenAt) throw lib.fail(409, 'บันทึกว่ามอบแล้วก่อน จึงลบชื่อ OPC ได้');
    await lib.redis([['HDEL', lib.keyOf('prize'), field('opc')]]);
    return overview();
  },
  'POST open': async (req) => {
    const { open } = lib.readBody(req);
    await lib.redis([open ? ['HDEL', lib.keyOf('prize'), 'closed'] : ['HSET', lib.keyOf('prize'), 'closed', '1']]);
    return overview();
  },
};

async function login(req, res, config) {
  const [count] = await lib.redis(lib.rateCommands(req, 'login'));
  if (count > LOGIN_LIMIT) throw lib.fail(429, 'ลองถี่เกินไป รอสักครู่แล้วลองใหม่');
  const { key } = lib.readBody(req);
  if (typeof key !== 'string' || !lib.sameText(key, config.adminKey)) throw lib.fail(401, 'รหัสแอดมินไม่ถูกต้อง');
  return res.status(200).json({ session: lib.createAdminSession(config) });
}

module.exports = lib.withErrors(async (req, res) => {
  const config = lib.settings();
  if (!config.adminKey || !config.secret) throw lib.fail(503, 'ยังไม่ได้ตั้งค่า NEWYEAR_ADMIN_KEY และ NEWYEAR_SECRET');
  const action = `${req.method} ${(req.query || {}).action}`;
  if (action === 'POST login') return login(req, res, config);
  // ตรวจสิทธิ์ก่อนทุกคำขอ รวมถึงคำขอที่ไม่รู้จัก
  if (!lib.isAdminSession(config, req.headers.authorization)) throw lib.fail(401, 'เข้าสู่ระบบก่อน');
  const run = Object.prototype.hasOwnProperty.call(actions, action) ? actions[action] : null;
  if (!run) throw lib.fail(404, 'ไม่พบคำสั่งนี้');
  const result = await run(req, res);
  return result === undefined ? undefined : res.status(200).json(result);
});
