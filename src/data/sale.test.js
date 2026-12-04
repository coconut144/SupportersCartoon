import { saleOf, formatSaleTime } from './sale';

const event = {
  date: '2026-12-20',
  sale: { start: '2026-12-09T12:00', end: '2026-12-18T12:00', url: 'https://example.com/tickets' },
};
// เวลาไทย → Date
const at = (local) => new Date(`${local}:00+07:00`);

test('งานที่ไม่มีข้อมูลการขายบัตรได้ null', () => {
  expect(saleOf({ date: '2026-12-20' }, at('2026-12-10T10:00'))).toBeNull();
});

test('จัดรูปแบบเวลาจองเป็นวัน เดือนย่อ และเวลา', () => {
  expect(formatSaleTime('2026-12-09T12:00')).toBe('9 ธ.ค. 12:00');
});

test('ก่อนเปิดจองบอกเวลาเปิด', () => {
  expect(saleOf(event, at('2026-12-05T09:00'))).toEqual({ phase: 'soon', text: 'เปิดจอง 9 ธ.ค. 12:00' });
  expect(saleOf(event, at('2026-12-09T11:59')).phase).toBe('soon');
});

test('ระหว่างเปิดจองบอกเวลาปิด ใกล้ปิดบอกเวลาที่เหลือ', () => {
  expect(saleOf(event, at('2026-12-09T12:00'))).toEqual({ phase: 'open', text: 'เปิดจองแล้ว · ปิด 18 ธ.ค. 12:00' });
  expect(saleOf(event, at('2026-12-18T07:00')).text).toBe('เปิดจองแล้ว · ปิดจองใน 5 ชม.');
  expect(saleOf(event, at('2026-12-18T11:30')).text).toBe('เปิดจองแล้ว · ปิดจองใน 30 นาที');
});

test('หลังปิดจองบอกว่าปิดแล้ว', () => {
  expect(saleOf(event, at('2026-12-18T12:00'))).toEqual({ phase: 'closed', text: 'ปิดจองแล้ว' });
});
