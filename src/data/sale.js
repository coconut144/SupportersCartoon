// สถานะการขายบัตรของงาน จาก event.sale = { start, end, url } (เวลาไทย "YYYY-MM-DDTHH:mm")
// soon = ยังไม่เปิดจอง, open = กำลังเปิดจอง, closed = ปิดจองแล้ว
import { dateParts } from './format';

const HOUR = 60 * 60 * 1000;

const toDate = (local) => new Date(`${local}:00+07:00`);

// "2026-12-09T12:00" → "9 ธ.ค. 12:00"
export function formatSaleTime(local) {
  const { day, month } = dateParts(local.slice(0, 10));
  return `${day} ${month} ${local.slice(11, 16)}`;
}

// คืน { phase, text } หรือ null ถ้างานไม่มีข้อมูลการขายบัตร
export function saleOf(event, now = new Date()) {
  const sale = event.sale;
  if (!sale || !sale.start || !sale.end) return null;

  const t = now.getTime();
  if (t < toDate(sale.start).getTime()) {
    return { phase: 'soon', text: `เปิดจอง ${formatSaleTime(sale.start)}` };
  }

  const left = toDate(sale.end).getTime() - t;
  if (left <= 0) return { phase: 'closed', text: 'ปิดจองแล้ว' };

  // ใกล้ปิดจอง (ไม่ถึง 24 ชม.) บอกเวลาที่เหลือแทน ให้รีบจอง
  if (left < 24 * HOUR) {
    const hours = Math.floor(left / HOUR);
    const minutes = Math.max(1, Math.floor((left % HOUR) / 60000));
    return { phase: 'open', text: `เปิดจองแล้ว · ปิดจองใน ${hours > 0 ? `${hours} ชม.` : `${minutes} นาที`}` };
  }
  return { phase: 'open', text: `เปิดจองแล้ว · ปิด ${formatSaleTime(sale.end)}` };
}
