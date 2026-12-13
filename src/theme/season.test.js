import { isChristmasSeason, applySeasonTheme } from './season';

test('ธีมคริสต์มาสเปิดทั้งเดือนธันวาคม เดือนอื่นปิด', () => {
  expect(isChristmasSeason(new Date(2026, 11, 1))).toBe(true);
  expect(isChristmasSeason(new Date(2026, 11, 31, 23, 59))).toBe(true);
  expect(isChristmasSeason(new Date(2026, 10, 30))).toBe(false);
  expect(isChristmasSeason(new Date(2027, 0, 1))).toBe(false);
});

test('ใส่และเอา class theme-christmas ออกจาก <html> ตามวันที่', () => {
  const root = document.createElement('html');
  applySeasonTheme(new Date(2026, 11, 13), root);
  expect(root).toHaveClass('theme-christmas');
  applySeasonTheme(new Date(2027, 0, 8), root);
  expect(root).not.toHaveClass('theme-christmas');
});
