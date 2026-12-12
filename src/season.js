// ธีมตามเทศกาล: ทั้งเดือนธันวาคมเว็บเป็นธีมคริสต์มาส (สีแดง เขียว เทปลายลูกกวาด หิมะ)
// พ้นเดือนแล้วกลับเป็นสีชมพู/ฟ้าเดิมเอง ไม่ต้องแก้โค้ด
export function isChristmasSeason(date = new Date()) {
  return date.getMonth() === 11;
}

// ใส่ class ที่ <html> ก่อนวาดหน้าแรก จะได้ไม่เห็นสีเดิมแวบก่อนเปลี่ยน
export function applySeasonTheme(date = new Date(), root = document.documentElement) {
  root.classList.toggle('theme-christmas', isChristmasSeason(date));
}
