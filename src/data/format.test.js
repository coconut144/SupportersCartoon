import { eventDateParts, formatEventDate } from './format';

test('งานวันเดียวแสดงวันเดียว', () => {
  expect(eventDateParts({ date: '2026-11-14' })).toEqual({ day: '14', month: 'พ.ย.', year: '2569', isRange: false });
  expect(formatEventDate({ date: '2026-11-14' })).toBe('14 พฤศจิกายน 2569');
});

test('งานหลายวันแสดงช่วงวันที่ ข้ามเดือนหรือข้ามปีก็แสดงทั้งสองฝั่ง', () => {
  expect(eventDateParts({ date: '2026-12-25', endDate: '2026-12-27' }))
    .toEqual({ day: '25–27', month: 'ธ.ค.', year: '2569', isRange: true });
  expect(eventDateParts({ date: '2026-12-30', endDate: '2027-01-02' }))
    .toEqual({ day: '30–2', month: 'ธ.ค.–ม.ค.', year: '2569–2570', isRange: true });
  expect(formatEventDate({ date: '2026-12-25', endDate: '2026-12-27' }))
    .toBe('25 ธันวาคม 2569 ถึง 27 ธันวาคม 2569');
});
