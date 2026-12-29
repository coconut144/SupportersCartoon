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
  const [count, , prizeRaw] = await lib.redis([...lib.rateCommands(req, 'contact'), ['HGETALL', lib.keyOf('prize')]]);
  if (count > RATE_LIMIT) throw lib.fail(429, 'ส่งถี่เกินไป รอสักครู่แล้วลองใหม่');
  const prize = lib.toObject(prizeRaw);
  // โทเค็นของใครตรงกับแฮชที่เก็บไว้ของลำดับไหน คนนั้นคือผู้โชคดีลำดับนั้น
  const hashed = typeof claimToken === 'string' ? lib.sha256(claimToken) : null;
  const winner = hashed && (lib.settings().winners || []).find(({ seq }) => {
    const stored = prize[lib.winnerField(seq, 'claim')];
    return stored && lib.sameText(hashed, stored);
  });
  if (!winner) throw lib.fail(403, 'ไม่มีสิทธิ์ทำรายการนี้');
  if (prize[lib.winnerField(winner.seq, 'given')]) throw lib.fail(409, 'รายการนี้เสร็จเรียบร้อยแล้ว ถ้ามีปัญหาทักแอดมินใน OPC ได้เลย');
  const name = lib.requireText(opcName, lib.OPC_NAME_MAX, 'ชื่อ OPC');
  await lib.redis([['HSET', lib.keyOf('prize'), lib.winnerField(winner.seq, 'opc'), name]]);
  return res.status(200).json({ opcName: name });
});
