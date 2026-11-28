import events from './events.json';

// วันนี้ในรูปแบบ YYYY-MM-DD ตามเวลาเครื่องผู้ชม เทียบกับวันที่ในไฟล์ได้ตรง ๆ
const today = new Date().toLocaleDateString('en-CA');

const byDate = (a, b) => a.date.localeCompare(b.date);

// งานหลายวัน (มี endDate) ยังนับเป็นงานที่กำลังจะมาจนถึงวันสุดท้าย
const lastDay = (event) => event.endDate || event.date;

export const upcoming = events.filter((event) => lastDay(event) >= today).sort(byDate);
export const past = events.filter((event) => lastDay(event) < today).sort(byDate).reverse();
