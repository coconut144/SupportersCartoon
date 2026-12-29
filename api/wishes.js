// Vercel Function: การ์ดอวยพรปีใหม่ (ฝั่งแฟนคลับ)
//   GET  /api/wishes?after=<id>   → { cards, next, open } การ์ดบนบอร์ด ใหม่สุดก่อน แบ่งหน้าด้วย id ของใบสุดท้าย
//   GET  /api/wishes?photo=<id>   → รูปของการ์ดที่อนุมัติแล้วและไม่ถูกซ่อน
//   GET  /api/wishes?mine=1  + header x-device-token (รหัสการ์ด)  → { card, won, ... } ผลของการ์ดใบนั้น (ใช้หลังรีเฟรชหรือเน็ตหลุด)
//   POST /api/wishes { token (รหัสการ์ด ใบละรหัส ส่งได้หลายใบ), message, color, sticker, textSize, anonymous, name?, photo?, turnstile? } → { card, won, ... }
// ห้ามส่งลำดับที่ เวลา หรือจำนวนรวมกลับไปให้แฟนคลับ (ดู api/_lib/newYear.js)

const features = require('../src/config/features.json'); // "newYear": false = ปิดหน้าและไม่รับการ์ด
const lib = require('./_lib/newYear');

const PAGE = 24;
const RATE_LIMIT = 10; // ส่งได้กี่ครั้งต่อนาทีต่อ IP (หลายคนอาจใช้เน็ตเดียวกัน จึงไม่จำกัด 1 ครั้ง)

const publicCard = (card, photoStatus) => {
  const shown = { id: card.id, name: card.name || lib.ANONYMOUS_NAME, message: card.message, color: card.color, sticker: card.sticker, textSize: card.textSize || 0 };
  if (card.photoPath && photoStatus === 'approved') shown.photo = `/api/wishes?photo=${card.id}`;
  return shown;
};

async function readBoard(after) {
  let max = '+inf';
  if (after) {
    const [score] = await lib.redis([['ZSCORE', lib.keyOf('order'), after]]);
    if (score === null) throw lib.fail(400, 'โหลดหน้าใหม่แล้วลองอีกครั้ง');
    max = `(${score}`;
  }
  const [ids, closed] = await lib.redis([
    ['ZREVRANGEBYSCORE', lib.keyOf('board'), max, '-inf', 'LIMIT', 0, PAGE + 1],
    ['HGET', lib.keyOf('prize'), 'closed'],
  ]);
  const page = ids.slice(0, PAGE);
  let cards = [];
  if (page.length) {
    const [raw, statuses] = await lib.redis([
      ['HMGET', lib.keyOf('cards'), ...page],
      ['HMGET', lib.keyOf('photos'), ...page],
    ]);
    cards = raw
      .map((text, index) => { const card = lib.parseCard(text); return card && publicCard(card, statuses[index]); })
      .filter(Boolean);
  }
  return { cards, next: ids.length > PAGE ? page[page.length - 1] : null, open: closed !== '1' };
}

async function readPublicPhoto(res, id) {
  const [raw, status, visible] = await lib.redis([
    ['HGET', lib.keyOf('cards'), id],
    ['HGET', lib.keyOf('photos'), id],
    ['ZSCORE', lib.keyOf('board'), id],
  ]);
  const card = raw && lib.parseCard(raw);
  if (!card || !card.photoPath || status !== 'approved' || visible === null) throw lib.fail(404, 'ไม่พบรูป');
  await lib.sendPhoto(res, card.photoPath, 'public, max-age=300, s-maxage=300');
}

// ผลของการ์ดใบนี้ คนทั่วไปได้แค่การ์ดกับ won: false ส่วนอื่นมีเฉพาะผู้โชคดี
function resultFor(card, token, prize, config) {
  const winner = lib.winnerOfCard(config, prize, card.id);
  const result = {
    card: { id: card.id, name: card.name || lib.ANONYMOUS_NAME, message: card.message, color: card.color, sticker: card.sticker, textSize: card.textSize || 0, anonymous: card.anonymous },
    won: Boolean(winner),
  };
  if (winner) {
    result.claimToken = lib.claimTokenOf(config.secret, token);
    result.prize = winner.prizeName;
    result.opcName = prize[lib.winnerField(winner.seq, 'opc')] || '';
    result.given = Boolean(prize[lib.winnerField(winner.seq, 'given')]);
  }
  return result;
}

async function checkTurnstile(config, answer, ip) {
  if (!config.turnstileSecret) return;
  if (typeof answer !== 'string' || !answer) throw lib.fail(400, 'รอระบบตรวจสอบสักครู่ แล้วกดส่งอีกครั้ง');
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: config.turnstileSecret, response: answer.slice(0, 2048), remoteip: ip }),
  });
  const data = await response.json().catch(() => ({}));
  if (!data.success) throw lib.fail(403, 'ตรวจสอบไม่ผ่าน ลองกดส่งอีกครั้ง');
}

async function submit(req, res) {
  if (!features.newYear) throw lib.fail(403, 'ตอนนี้ปิดรับการ์ดแล้ว');
  const body = lib.readBody(req);
  const id = lib.cardIdOf(body.token);
  if (!id) throw lib.fail(400, 'ส่งไม่สำเร็จ ลองโหลดหน้าใหม่แล้วส่งอีกครั้ง');

  const config = lib.settings();
  // ขาดค่าใดค่าหนึ่งแล้วยังรับการ์ด ลำดับจะเดินไปโดยไม่มีผู้โชคดี จึงไม่รับจนกว่าจะตั้งครบ
  if (!config.winners || !config.secret) throw lib.fail(503, 'ยังไม่เปิดรับการ์ด รออีกนิดนะ');

  const [count, , existing, prizeRaw] = await lib.redis([
    ...lib.rateCommands(req, 'send'),
    ['HGET', lib.keyOf('cards'), id],
    ['HGETALL', lib.keyOf('prize')],
  ]);
  const prize = lib.toObject(prizeRaw);

  // ลองส่งใหม่ด้วยรหัสการ์ดเดิม: คืนผลเดิมทันที ไม่ตรวจหรือนับใหม่
  const saved = existing && lib.parseCard(existing);
  if (saved) return res.status(200).json(resultFor(saved, body.token, prize, config));

  if (count > RATE_LIMIT) throw lib.fail(429, 'ส่งถี่เกินไป รอสักครู่แล้วลองใหม่');
  if (prize.closed === '1') throw lib.fail(403, 'ตอนนี้ปิดรับการ์ดแล้ว');

  const anonymous = body.anonymous === true;
  const card = {
    id,
    name: anonymous ? '' : lib.requireText(body.name, lib.NAME_MAX, 'ชื่อเล่น'),
    message: lib.requireText(body.message, lib.MESSAGE_MAX, 'คำอวยพร', true),
    color: lib.pickIndex(body.color, lib.COLOR_COUNT),
    sticker: lib.pickIndex(body.sticker, lib.STICKER_COUNT),
    textSize: lib.pickIndex(body.textSize, lib.TEXT_SIZE_COUNT),
    anonymous,
    createdAt: Date.now(),
  };
  const photo = lib.readPhoto(body.photo);
  if (photo && !config.photos) throw lib.fail(503, 'ตอนนี้ยังแนบรูปไม่ได้ เอารูปออกแล้วส่งได้เลย');
  await checkTurnstile(config, body.turnstile, lib.ipOf(req));
  if (photo) card.photoPath = await lib.savePhoto(id, photo);

  const [[state, stored], latest] = await lib.redis([
    lib.submitCommand(id, card, config.winners, lib.sha256(lib.claimTokenOf(config.secret, body.token))),
    ['HGETALL', lib.keyOf('prize')],
  ]);
  // กดส่งซ้อนกันหรือเพิ่งปิดรับ: การ์ดใบนี้ไม่ได้ถูกบันทึก ลบรูปที่เพิ่งอัปโหลดทิ้ง
  if (state !== 1 && card.photoPath) await lib.deletePhoto(card.photoPath).catch(() => {});
  if (state === 2) throw lib.fail(403, 'ตอนนี้ปิดรับการ์ดแล้ว');
  return res.status(200).json(resultFor(lib.parseCard(stored), body.token, lib.toObject(latest), config));
}

async function readMine(req, res) {
  const token = req.headers['x-device-token'];
  const id = lib.cardIdOf(token);
  if (!id) throw lib.fail(400, 'ไม่พบการ์ดนี้');
  const [raw, prize] = await lib.redis([['HGET', lib.keyOf('cards'), id], ['HGETALL', lib.keyOf('prize')]]);
  const card = raw && lib.parseCard(raw);
  if (!card) return res.status(200).json({ card: null, won: false });
  return res.status(200).json(resultFor(card, token, lib.toObject(prize), lib.settings()));
}

module.exports = lib.withErrors(async (req, res) => {
  const query = req.query || {};
  if (req.method === 'GET') {
    if (query.mine) return readMine(req, res);
    if (query.photo) return readPublicPhoto(res, String(query.photo));
    return res.status(200).json(await readBoard(query.after ? String(query.after) : null));
  }
  if (req.method === 'POST') return submit(req, res);
  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
});
