// วาดแผนการไปงานเป็นรูป (PNG) ธีมคริสต์มาส ไว้บันทึกหรือแชร์
// รับข้อมูลที่จัดไว้แล้ว (ข้อความพร้อมแสดง) แล้ววาดลง canvas อย่างเดียว ไม่รู้จักโครงสร้างแผน

export const IMAGE_W = 540; // ความกว้างที่ออกแบบ (px) วาดจริงคูณ SCALE ให้คมบนมือถือ
export const SCALE = 2;

const PAD = 28;
const HEAD_H = 98;
const STRIPE_H = 8;
const DAY_H = 40;
const ITEM_H = 54;
const DAY_GAP = 14;
const STAGE_H = 32;   // ช่วงเวที: บรรทัดเดียว ไม่มีหมายเหตุ
const TOTAL_H = 96;
const FOOT_H = 44;

const C = {
  paper: '#fffaf2',
  snow: 'rgba(31, 90, 61, 0.07)',
  head: '#1f5a3d',
  gold: '#f5c84c',
  red: '#b3122e',
  ink: '#26305a',
  muted: '#6b7288',
  line: '#ead9bd',
  gold2: '#8a5f00', // ทองเข้ม (ตัวหนังสือช่วงเวที)
};

const FONTS = [
  '600 28px Prompt',
  '500 16px Prompt',
  '600 20px Prompt',
  '500 15px "JetBrains Mono"',
  '400 13px "Noto Sans Thai"',
];

// รอฟอนต์ของเว็บก่อนวาด ไม่งั้นตัวหนังสือในรูปเป็นฟอนต์ระบบ
export async function loadPlanFonts() {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return;
  try {
    await Promise.all(FONTS.map((font) => document.fonts.load(font, 'Santy การ์ตูน 0123')));
  } catch {
    // โหลดไม่ได้ก็วาดด้วยฟอนต์สำรอง
  }
}

const itemHeight = (item) => (item.stage ? STAGE_H : ITEM_H);

// ความสูงของรูปตามจำนวนวัน/รอบ (รูปตารางทั้งงานไม่มีส่วนยอดรวม)
export function planImageHeight(data) {
  const body = data.days.reduce(
    (sum, day) => sum + DAY_H + day.items.reduce((h, item) => h + itemHeight(item), 0) + DAY_GAP,
    0,
  );
  return HEAD_H + STRIPE_H + 20 + body + (data.total ? TOTAL_H : 12) + FOOT_H;
}

// ตัดข้อความที่ยาวเกินช่องแล้วเติม …
function fit(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

function text(ctx, value, x, y, { font, color, align = 'left', max } = {}) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(max ? fit(ctx, value, max) : value, x, y);
}

/*
  data = {
    title, subtitle, footer,
    days: [{ label, color, items: [{ time, name, tickets, note, free }, { time, name, stage: true }] }],
    total: 'รวม 3 รอบ · 8 Ticket', baht: '2,000 บาท',   // ไม่ใส่ = ไม่มีส่วนยอดรวม (รูปตารางทั้งงาน)
  }
*/
export function drawPlanImage(ctx, data) {
  const W = IMAGE_W;
  const H = planImageHeight(data);
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.textBaseline = 'alphabetic';

  // พื้นครีมโรยจุดหิมะ
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.snow;
  for (let y = 11; y < H; y += 22) {
    for (let x = 11; x < W; x += 22) {
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // แถบหัวเขียว + ขอบลายลูกกวาด
  ctx.fillStyle = C.head;
  ctx.fillRect(0, 0, W, HEAD_H);
  text(ctx, '❄ ✦ ❄', W - PAD, 26, { font: '500 14px Prompt', color: 'rgba(255,255,255,0.5)', align: 'right' });
  text(ctx, data.title, PAD, 50, { font: '600 28px Prompt', color: '#fff', max: W - PAD * 2 - 70 });
  text(ctx, data.subtitle, PAD, 78, { font: '500 16px Prompt', color: C.gold, max: W - PAD * 2 });
  for (let x = 0; x < W; x += 24) {
    ctx.fillStyle = C.red;
    ctx.fillRect(x, HEAD_H, 12, STRIPE_H);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 12, HEAD_H, 12, STRIPE_H);
  }

  // แต่ละวัน: ชื่อวัน แล้วรอบที่เลือก (เวลา ชื่อกิจกรรม จำนวน Ticket / หมายเหตุใต้ชื่อ)
  let y = HEAD_H + STRIPE_H + 20;
  data.days.forEach((day) => {
    ctx.fillStyle = day.color;
    ctx.fillRect(PAD, y + 8, 5, 22);
    text(ctx, day.label, PAD + 14, y + 27, { font: '600 20px Prompt', color: day.color, max: W - PAD * 2 - 14 });
    y += DAY_H;
    day.items.forEach((item) => {
      if (item.stage) {
        // ช่วงเวที: เวลา + ชื่อสีทอง บรรทัดเดียว
        text(ctx, item.time, PAD, y + 21, { font: '500 15px "JetBrains Mono"', color: C.gold2 });
        text(ctx, item.name, PAD + 66, y + 21, { font: '500 15px Prompt', color: C.gold2, max: W - PAD * 2 - 66 });
        y += STAGE_H;
        return;
      }
      text(ctx, item.time, PAD, y + 22, { font: '500 15px "JetBrains Mono"', color: C.ink });
      ctx.font = '600 15px Prompt';
      const ticketW = ctx.measureText(item.tickets).width;
      text(ctx, item.tickets, W - PAD, y + 22, { font: '600 15px Prompt', color: item.free ? '#1f6b45' : C.red, align: 'right' });
      text(ctx, item.name, PAD + 66, y + 22, { font: '500 16px Prompt', color: C.ink, max: W - PAD * 2 - 66 - ticketW - 14 });
      if (item.note) text(ctx, item.note, PAD + 66, y + 42, { font: '400 13px "Noto Sans Thai"', color: C.muted, max: W - PAD * 2 - 66 });
      y += ITEM_H;
    });
    y += DAY_GAP;
  });

  // ยอดรวม: เส้นประ แล้วจำนวนรอบ/Ticket ซ้าย เงินขวา (รูปตารางทั้งงานข้าม)
  if (!data.total) {
    y += 12;
  } else {
    ctx.strokeStyle = 'rgba(31, 90, 61, 0.3)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(PAD, y + 4);
    ctx.lineTo(W - PAD, y + 4);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, data.total, PAD, y + 48, { font: '600 18px Prompt', color: C.ink });
    text(ctx, data.baht, W - PAD, y + 50, { font: '600 28px Prompt', color: C.red, align: 'right' });
    y += TOTAL_H;
  }

  // ท้ายรูป
  ctx.fillStyle = C.line;
  ctx.fillRect(0, y, W, 1);
  text(ctx, data.footer, W / 2, y + 28, { font: '400 13px "Noto Sans Thai"', color: C.muted, align: 'center', max: W - PAD * 2 });
}

// วาดลง canvas ใหม่ (ไม่แสดงบนหน้า) แล้วคืนเป็น Blob PNG; เบราว์เซอร์ที่วาดไม่ได้คืน null
export async function renderPlanImage(data) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return null;
  canvas.width = IMAGE_W * SCALE;
  canvas.height = planImageHeight(data) * SCALE;
  await loadPlanFonts();
  drawPlanImage(ctx, data);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
