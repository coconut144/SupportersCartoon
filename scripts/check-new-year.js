// ทดสอบการนับลำดับของการ์ดอวยพรปีใหม่กับ Upstash Redis ตัวจริง: ส่งพร้อมกัน 20 เครื่อง แล้วลองส่งซ้ำ
// ใช้ key ชั่วคราวแยกจากข้อมูลจริง และลบทิ้งเมื่อจบ (ลำดับกับรางวัลในนี้เป็นค่าสมมติ)
//   npx vercel env pull .env.local
//   node --env-file=.env.local scripts/check-new-year.js

const assert = require('assert');

Object.assign(process.env, {
  NEWYEAR_PREFIX: `newyear-check-${Date.now()}`,
  NEWYEAR_WINNER_SEQ: '5, 16',
  NEWYEAR_PRIZE_NAME: 'check-a | check-b',
  NEWYEAR_SECRET: 'check',
});
delete process.env.TURNSTILE_SECRET_KEY;

const wishes = require('../api/wishes');
const lib = require('../api/_lib/newYear');

const DEVICES = 20;

async function send(n) {
  const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
  await wishes({
    method: 'POST',
    query: {},
    headers: { 'x-forwarded-for': `check-${n}` },
    body: { token: `check-device-token-${n}`, name: `เครื่อง ${n}`, message: 'ทดสอบ', color: 0, sticker: 0 },
  }, res);
  assert.strictEqual(res.code, 200, JSON.stringify(res.body));
  return res.body;
}

async function main() {
  try {
    const devices = Array.from({ length: DEVICES }, (_, i) => i + 1);
    const first = await Promise.all(devices.map(send));
    const again = await Promise.all(devices.map(send));
    const order = await lib.redis([['ZRANGE', lib.keyOf('order'), 0, -1, 'WITHSCORES'], ['HGET', lib.keyOf('prize'), 'total']]);
    const seqs = order[0].filter((_, i) => i % 2).map(Number);
    assert.deepStrictEqual(first.filter((r) => r.won).map((r) => r.prize).sort(), ['check-a', 'check-b'], 'ต้องมีผู้โชคดีลำดับละคน');
    assert.deepStrictEqual(again, first, 'ส่งซ้ำต้องได้ผลเดิม');
    assert.deepStrictEqual(seqs, devices, 'ลำดับต้องไม่ซ้ำและไม่ข้าม');
    assert.strictEqual(Number(order[1]), DEVICES, 'ส่งซ้ำต้องไม่นับเพิ่ม');
    console.log(`ผ่าน: ส่งพร้อมกัน ${DEVICES} เครื่อง ผู้โชคดี 2 คนได้รางวัลถูกลำดับ ลำดับไม่ซ้ำ ส่งซ้ำได้ผลเดิม`);
  } finally {
    const names = ['cards', 'order', 'board', 'photos', 'prize', ...Array.from({ length: DEVICES }, (_, i) => `rate:send:check-${i + 1}`)];
    await lib.redis([['DEL', ...names.map(lib.keyOf)]]);
  }
}

main().catch((error) => { console.error('ไม่ผ่าน:', error.message); process.exitCode = 1; });
