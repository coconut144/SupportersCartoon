// Vercel Function: POST /api/prize/contact { claimToken, opcName } → { opcName }
// บันทึกชื่อ OPC ต้องมีโทเค็นที่เซิร์ฟเวอร์ออกให้เท่านั้น ส่งซ้ำเพื่อแก้ชื่อได้จนกว่าแอดมินจะบันทึกว่ามอบแล้ว

const lib = require('../_lib/newYear');

const RATE_LIMIT = 10;

module.exports = lib.withErrors(async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { claimToken, opcName } = lib.readBody(req);
  const [count, , claimHash, givenAt] = await lib.redis([
    ...lib.rateCommands(req, 'contact'),
    ['HGET', lib.keyOf('prize'), 'claim_hash'],
    ['HGET', lib.keyOf('prize'), 'given_at'],
  ]);
  if (count > RATE_LIMIT) throw lib.fail(429, 'ส่งถี่เกินไป รอสักครู่แล้วลองใหม่');
  if (typeof claimToken !== 'string' || !claimHash || !lib.sameText(lib.sha256(claimToken), claimHash)) {
    throw lib.fail(403, 'ไม่มีสิทธิ์ทำรายการนี้');
  }
  if (givenAt) throw lib.fail(409, 'รายการนี้เสร็จเรียบร้อยแล้ว ถ้ามีปัญหาทักแอดมินใน OPC ได้เลย');
  const name = lib.requireText(opcName, lib.OPC_NAME_MAX, 'ชื่อ OPC');
  await lib.redis([['HSET', lib.keyOf('prize'), 'opc_name', name]]);
  return res.status(200).json({ opcName: name });
});
