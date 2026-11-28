// วันที่ในไฟล์ข้อมูลเก็บเป็น YYYY-MM-DD จึงจัดรูปแบบด้วย UTC เพื่อไม่ให้วันเลื่อนตามโซนเวลา
export function formatDate(isoDate, locale, month = 'short') {
  return new Date(isoDate).toLocaleDateString(locale, {
    day: 'numeric',
    month,
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// แยกวันที่สำหรับต้นขั้วตั๋ว: วัน (14) เดือน (พ.ย.) ปี (2569)
export function dateParts(isoDate) {
  const date = new Date(isoDate);
  const part = (options) => date.toLocaleDateString('th-TH', { ...options, timeZone: 'UTC' });
  return {
    day: part({ day: 'numeric' }),
    month: part({ month: 'short' }),
    year: part({ year: 'numeric' }).replace(/\D/g, ''),
  };
}

// วันที่ของงาน (งานหลายวันมี endDate) สำหรับต้นขั้วตั๋ว: 25–27 ธ.ค. 2569
// ถ้าข้ามเดือนจะได้ 30–2 / ธ.ค.–ม.ค. และถ้าข้ามปีจะได้ 2569–2570
export function eventDateParts(event) {
  const start = dateParts(event.date);
  if (!event.endDate || event.endDate === event.date) return { ...start, isRange: false };
  const end = dateParts(event.endDate);
  const join = (a, b) => (a === b ? a : `${a}–${b}`);
  return {
    day: `${start.day}–${end.day}`,
    month: join(start.month, end.month),
    year: join(start.year, end.year),
    isRange: true,
  };
}

// วันที่ของงานแบบเต็มสำหรับโปรแกรมอ่านหน้าจอ: 25 ธันวาคม 2569 ถึง 27 ธันวาคม 2569
export function formatEventDate(event, locale = 'th-TH') {
  const start = formatDate(event.date, locale, 'long');
  if (!event.endDate || event.endDate === event.date) return start;
  return `${start} ถึง ${formatDate(event.endDate, locale, 'long')}`;
}
