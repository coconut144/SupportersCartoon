import { render, screen, within, fireEvent, waitFor } from '@testing-library/react';
import events from '../../data/events.json';
import RoundPlanner, { planTotals, cutoffTime, planImageData, pickedDates, scheduleImageData } from './RoundPlanner';
import { drawPlanImage, planImageHeight } from './planImage';

const plan = events.find((e) => e.plan).plan;

beforeEach(() => localStorage.clear());

// เปิดแท็บวัน (ช่วงวันงาน แท็บแรกจะเป็นวันนี้ เลยกดเลือกเองทุกครั้ง)
const openDay = (weekday) => fireEvent.click(screen.getByRole('tab', { name: new RegExp(`^${weekday}`) }));

test('ข้อมูลรอบ Santy Factory ครบ 10 รอบ และทุกรอบชี้ไปกิจกรรมที่มีอยู่', () => {
  const rounds = plan.days.flatMap((day) => day.slots.filter((slot) => slot.activity));
  expect(rounds).toHaveLength(10);
  rounds.forEach((slot) => expect(plan.activities[slot.activity]).toBeDefined());
  expect(plan.ticket.price).toBe(250);
});

test('แท็บ 3 วัน เปิดทีละวัน และช่วงเวทีไม่มีปุ่มเพิ่ม', () => {
  render(<RoundPlanner plan={plan} />);
  const tabs = screen.getAllByRole('tab');
  expect(tabs.map((tab) => tab.textContent)).toEqual(['ศุกร์25 ธ.ค.3 รอบ', 'เสาร์26 ธ.ค.4 รอบ', 'อาทิตย์27 ธ.ค.3 รอบ']);

  openDay('ศุกร์');
  expect(screen.getByRole('tab', { name: /^ศุกร์/ })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('tabpanel', { name: /25 ธันวาคม/ })).toBeInTheDocument();
  expect(screen.queryByRole('tabpanel', { name: /27 ธันวาคม/ })).not.toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'จำนวนครั้ง Santy Magic Stamp! Round 1' })).toBeInTheDocument();
  expect(screen.queryByRole('group', { name: /HACHI CHA/ })).not.toBeInTheDocument();

  openDay('อาทิตย์');
  const sunday = screen.getByRole('tabpanel', { name: /27 ธันวาคม/ });
  expect(within(sunday).getByText('Shock Me Girls Screening')).toBeInTheDocument();
  expect(within(sunday).queryByText(/ธีมแต่งตัว/)).not.toBeInTheDocument();

  // ลูกศรขวาจากวันอาทิตย์วนกลับไปวันศุกร์
  fireEvent.keyDown(screen.getByRole('tab', { name: /^อาทิตย์/ }), { key: 'ArrowRight' });
  expect(screen.getByRole('tab', { name: /^ศุกร์/ })).toHaveAttribute('aria-selected', 'true');
});

test('เลือกรอบแล้วรวม Ticket กับเงิน ไม่มีช่องกรอกงบ', () => {
  render(<RoundPlanner plan={plan} />);
  const summary = screen.getByLabelText('สรุปแผน');
  expect(within(summary).getByText('0 บาท')).toBeInTheDocument();

  // Magic Stamp 2 ครั้ง (2 Ticket) + Sprinkle วันอาทิตย์ 1 ครั้ง (4 Ticket) = 6 Ticket = 1,500 บาท
  openDay('ศุกร์');
  fireEvent.click(screen.getByRole('button', { name: 'เพิ่ม จำนวนครั้ง Santy Magic Stamp! Round 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'เพิ่ม จำนวนครั้ง Santy Magic Stamp! Round 1' }));
  openDay('อาทิตย์');
  fireEvent.click(screen.getByRole('button', { name: 'เพิ่ม จำนวนครั้ง Santy Sprinkle Party! Round 2' }));
  expect(within(summary).getByText('2 รอบ · 6 Ticket')).toBeInTheDocument();
  expect(within(summary).getByText('1,500 บาท')).toBeInTheDocument();
  // แท็บบอกจำนวน Ticket ที่เลือกของแต่ละวัน
  expect(screen.getByRole('tab', { name: /^ศุกร์/ })).toHaveTextContent('2 Ticket');
  expect(screen.getByRole('tab', { name: /^อาทิตย์/ })).toHaveTextContent('4 Ticket');
  expect(screen.queryByText(/^เลือกแล้ว/)).not.toBeInTheDocument();

  expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
});

test('Snap & Smile เลือกแพ็กเกจ 10 Ticket แล้วนับตามแพ็กเกจ', () => {
  render(<RoundPlanner plan={plan} />);
  const summary = screen.getByLabelText('สรุปแผน');
  openDay('เสาร์');
  fireEvent.click(screen.getByRole('radio', { name: /10 Ticket/ }));
  expect(within(summary).getByText('2,500 บาท')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('radio', { name: /6 Ticket/ }));
  expect(within(summary).getByText('1,500 บาท')).toBeInTheDocument();
});

test('เลือกครบทุกรอบ ลบแผน และจำแผนไว้ในเครื่อง', () => {
  const { unmount } = render(<RoundPlanner plan={plan} />);
  fireEvent.click(screen.getByRole('button', { name: 'เลือกครบทุกรอบ' }));
  // ครบ 10 รอบ (รวม HACHI CHA / Merchandise ที่ไม่ใช้ Ticket): ศ. 1+1 · ส. 6+1+4 · อา. 1+4 = 18 Ticket
  const all = planTotals(plan, JSON.parse(localStorage.getItem(`plan-${plan.id}`)).picks);
  expect(all.rounds).toBe(10);
  expect(all.tickets).toBe(18);
  expect(within(screen.getByLabelText('สรุปแผน')).getByText('4,500 บาท')).toBeInTheDocument();

  unmount();
  render(<RoundPlanner plan={plan} />);
  expect(within(screen.getByLabelText('สรุปแผน')).getByText('4,500 บาท')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'ลบแผน' }));
  expect(within(screen.getByLabelText('สรุปแผน')).getByText('0 บาท')).toBeInTheDocument();
});

test('ไม่มีตารางภาพรวม แต่ละรอบมี id ให้ลิงก์ตรงไปได้', () => {
  render(<RoundPlanner plan={plan} />);
  expect(screen.queryByRole('table', { name: 'ภาพรวม 3 วัน' })).not.toBeInTheDocument();
  expect(document.getElementById('slot-2026-12-25-1')).toHaveTextContent('Santy Magic Stamp!');
});

test('บอกเวลาปิดรับแถว กติกา จำนวน Ticket ครบทุกรอบ และทริค', () => {
  expect(cutoffTime('10:30–11:30', 15)).toBe('11:15');
  expect(cutoffTime('14:00–15:00', 15)).toBe('14:45');

  render(<RoundPlanner plan={plan} />);

  openDay('ศุกร์');
  const stamp = document.getElementById('slot-2026-12-25-1');
  expect(within(stamp).getByText('ปิดรับแถว 11:15 น. (นับต่อ 10 คิว)')).not.toHaveClass('is-tight');
  // กติกาอยู่ใน dropdown ปิดไว้ก่อน ส่วนเวลาปิดแถวโชว์ตลอด
  const rules = within(stamp).getByText('กติกาและเงื่อนไข').closest('details');
  expect(rules).not.toHaveAttribute('open');
  expect(within(rules).getByText(/คละ 1 จาก 58 แบบ/)).toBeInTheDocument();

  // Sprinkle Party นับต่อแค่ 5 คิว ป้ายเด่นกว่ากิจกรรมอื่น
  const sprinkle = document.getElementById('slot-2026-12-27-2');
  expect(within(sprinkle).getByText('ปิดรับแถว 12:15 น. (นับต่อแค่ 5 คิวเท่านั้น!)')).toHaveClass('is-tight');

  // HACHI CHA ไม่มีเวลาปิดแถวและไม่นับ Ticket
  const hachi = document.getElementById('slot-2026-12-25-4');
  expect(within(hachi).queryByText(/ปิดรับแถว/)).not.toBeInTheDocument();
  expect(within(hachi).getByText('ไม่ใช้ Ticket · ซื้อหน้างาน')).toBeInTheDocument();
  expect(within(hachi).getByText(/จ่ายเงินที่บูธ$/)).toBeInTheDocument();
  expect(within(hachi).getByText(/เต็ม 1 ชั่วโมงตลอดรอบ ไม่สลับกลุ่มเมมเบอร์/)).toBeInTheDocument();

  expect(screen.getByRole('heading', { name: /ข้อควรระวังและทริคการเดินสาย/ })).toBeInTheDocument();
  expect(screen.getByText(/วันอาทิตย์น้องลงบูธติดกัน 10:30–13:30/)).toBeInTheDocument();
});

test('สรุปจำนวนบัตรคำนวณจากรอบที่เลือกจริง', () => {
  render(<RoundPlanner plan={plan} />);
  const box = () => screen.getByRole('heading', { name: /สรุปจำนวนบัตรที่ใช้/ }).parentElement;
  expect(within(box()).getByText(/ยังไม่ได้เลือกรอบ/)).toBeInTheDocument();

  // ศุกร์: Magic Stamp 2 ครั้ง + Snowball 1 ครั้ง · เสาร์: Snap & Smile แพ็กเกจ 10
  openDay('ศุกร์');
  fireEvent.click(screen.getByRole('button', { name: 'เพิ่ม จำนวนครั้ง Santy Magic Stamp! Round 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'เพิ่ม จำนวนครั้ง Santy Magic Stamp! Round 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'เพิ่ม จำนวนครั้ง Santy Snowball Go! Round 6' }));
  openDay('เสาร์');
  fireEvent.click(screen.getByRole('radio', { name: /10 Ticket/ }));

  const summary = box();
  expect(within(summary).getByText('1×2 + 1')).toBeInTheDocument();
  expect(within(summary).getByText('= 3 Ticket')).toBeInTheDocument();
  expect(within(summary).getByText('1 × 2 ครั้ง = 2 Ticket')).toBeInTheDocument();
  expect(within(summary).getByText('= 10 Ticket')).toBeInTheDocument();
  // วันอาทิตย์ยังไม่ได้เลือก ไม่ขึ้นในสรุป
  expect(within(summary).queryByText(/27 ธันวาคม/)).not.toBeInTheDocument();
  expect(within(summary).getByText('13 Ticket')).toBeInTheDocument();
  expect(within(summary).getByText('3,250 บาท')).toBeInTheDocument();
});

test('HACHI CHA กดเพิ่มเข้าแผนได้ นับเป็นรอบแต่ไม่นับ Ticket', () => {
  render(<RoundPlanner plan={plan} />);
  openDay('ศุกร์');
  const go = screen.getByRole('button', { name: 'ไปรอบนี้ HACHI CHA Round 4' });
  expect(go).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(go);
  expect(go).toHaveAttribute('aria-pressed', 'true');
  expect(document.getElementById('slot-2026-12-25-4')).toHaveClass('is-picked');

  const bar = screen.getByLabelText('สรุปแผน');
  expect(within(bar).getByText('1 รอบ · 0 Ticket')).toBeInTheDocument();
  expect(within(bar).getByText('0 บาท')).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: /^ศุกร์/ })).toHaveTextContent('เลือก 1 รอบ');

  const summary = screen.getByRole('heading', { name: /สรุปจำนวนบัตรที่ใช้/ }).parentElement;
  expect(within(summary).getByText('HACHI CHA', { exact: false })).toBeInTheDocument();
  expect(within(summary).getByText('ไม่ใช้ Ticket')).toBeInTheDocument();
  expect(within(summary).queryByRole('code')).not.toBeInTheDocument();

  // กดอีกครั้งเอาออกจากแผน
  fireEvent.click(go);
  expect(go).toHaveAttribute('aria-pressed', 'false');
  expect(within(bar).getByText('0 รอบ · 0 Ticket')).toBeInTheDocument();
});

test('รูปแผน: ใส่เฉพาะรอบที่เลือก พร้อมเวลาปิดรับแถวและยอดรวม', () => {
  const picks = {
    '2026-12-25#1': { times: 2, option: 0 }, // Magic Stamp ×2
    '2026-12-26#1': { times: 1, option: 1 }, // Snap & Smile แพ็กเกจ 10
    '2026-12-26#8': { times: 1, option: 0 }, // HACHI CHA
  };
  const data = planImageData(plan, planTotals(plan, picks));
  expect(data.title).toBe('🎄 Santy Factory');
  // วันที่ตามที่เลือก (ศ.–ส.) ไม่ใช่วันงานทั้ง 3 วัน หัวรูปไม่มีสถานที่หรือบรรทัดสรุป
  expect(data.subtitle).toBe('แผนของฉัน · 25–26 ธ.ค. 2026');
  expect(data.place).toBeUndefined();
  expect(data.summary).toBeUndefined();
  expect(pickedDates(['2026-12-27'])).toBe('27 ธ.ค. 2026');
  expect(pickedDates(['2026-12-25', '2026-12-27'])).toBe('25, 27 ธ.ค. 2026');
  expect(pickedDates(['2026-12-25', '2026-12-26', '2026-12-27'])).toBe('25–27 ธ.ค. 2026');
  expect(data.days.map((d) => d.label)).toEqual(['วันศุกร์ที่ 25 ธันวาคม', 'วันเสาร์ที่ 26 ธันวาคม']);
  expect(data.days[0].items[0]).toMatchObject({
    time: '10:30', name: '🎅 Santy Magic Stamp!', tickets: '1×2 = 2 Ticket',
    note: 'Round 1 · 10:30–11:30 · ปิดรับแถว 11:15 น.',
  });
  expect(data.days[1].items[0].name).toBe('🎅 Santy Snap & Smile! (10 Ticket)');
  expect(data.days[1].items[1]).toMatchObject({ name: '🍵 HACHI CHA', tickets: 'ไม่ใช้ Ticket', note: 'Round 8 · 17:30–18:30' });
  expect(data.total).toBe('รวม 3 รอบ · 12 Ticket');
  expect(data.baht).toBe('3,000 บาท');
  expect(data.footer).toBe(`© ${new Date().getFullYear()} · Made with ♡ by Cartoon BNK48 Fanclub`);

  // วาดลง context จำลอง: ข้อความสำคัญอยู่ในรูปครบ
  const written = [];
  const ctx = new Proxy({}, {
    get: (target, key) => {
      if (key === 'fillText') return (t) => written.push(t);
      if (key === 'measureText') return (t) => ({ width: t.length * 7 });
      if (key in target) return target[key];
      return () => {};
    },
    set: (target, key, value) => { target[key] = value; return true; },
  });
  drawPlanImage(ctx, data);
  ['🎄 Santy Factory', 'แผนของฉัน · 25–26 ธ.ค. 2026', 'วันเสาร์ที่ 26 ธันวาคม', '1×2 = 2 Ticket', 'ไม่ใช้ Ticket', 'รวม 3 รอบ · 12 Ticket', '3,000 บาท']
    .forEach((t) => expect(written).toContain(t));
  expect(planImageHeight(data)).toBeGreaterThan(400);
});

test('ปุ่มบันทึกรูปแผนขึ้นเมื่อเลือกรอบแล้ว และบอกถ้าเบราว์เซอร์ทำรูปไม่ได้', async () => {
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  render(<RoundPlanner plan={plan} />);
  expect(screen.queryByRole('button', { name: 'บันทึกรูป' })).not.toBeInTheDocument();
  openDay('ศุกร์');
  fireEvent.click(screen.getByRole('button', { name: 'เพิ่ม จำนวนครั้ง Santy Magic Stamp! Round 1' }));
  expect(screen.queryByRole('button', { name: 'แชร์' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'บันทึกรูป' }));
  await waitFor(() => expect(screen.getByText(/เบราว์เซอร์นี้ทำรูปไม่ได้/)).toBeInTheDocument());
  jest.restoreAllMocks();
});

test('แชร์ตาราง: กดได้เลยโดยไม่ต้องเลือกรอบ ข้อความขึ้นในแถบหัว', async () => {
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const { container } = render(<RoundPlanner plan={plan} />);
  fireEvent.click(screen.getByRole('button', { name: 'แชร์ตาราง' }));
  await waitFor(() => expect(screen.getByText(/เบราว์เซอร์นี้ทำรูปไม่ได้/)).toBeInTheDocument());
  expect(container.querySelector('.planner-head .planner-head-note')).toHaveTextContent(/เบราว์เซอร์นี้ทำรูปไม่ได้/);
  jest.restoreAllMocks();
});

test('รูปตารางกิจกรรม: ครบทุกวันทุกรอบ ช่วงเวที และไม่มียอดรวม', () => {
  const data = scheduleImageData(plan);
  expect(data.title).toBe('🎄 Santy Factory');
  expect(data.subtitle).toBe('ตารางกิจกรรม · 25–27 ธ.ค. 2026');
  expect(data.total).toBeUndefined();
  expect(data.days.map((d) => d.items.length)).toEqual(plan.days.map((d) => d.slots.length));
  const [fri, sat, sun] = data.days;
  expect(fri.items[0]).toMatchObject({ time: '10:30', name: '🎅 Santy Magic Stamp!', tickets: '1 Ticket', note: 'Round 1 · 10:30–11:30 · ปิดรับแถว 11:15 น.' });
  expect(fri.items[1]).toMatchObject({ name: '🍵 HACHI CHA', tickets: 'ซื้อหน้างาน', free: true });
  expect(fri.items[3]).toEqual({ time: '19:00', name: 'Christmas Stage', stage: true });
  expect(sat.items[0].tickets).toBe('6 / 10 Ticket');
  expect(sat.items[2].note).toBe('Round 5 · 14:30–15:30 · ปิดรับแถว 15:15 น. · นับต่อแค่ 5 คิว');
  expect(sun.items[2]).toMatchObject({ name: 'Merchandise', tickets: 'ซื้อหน้างาน' });

  const written = [];
  const ctx = new Proxy({}, {
    get: (target, key) => {
      if (key === 'fillText') return (t) => written.push(t);
      if (key === 'measureText') return (t) => ({ width: t.length * 7 });
      if (key in target) return target[key];
      return () => {};
    },
    set: (target, key, value) => { target[key] = value; return true; },
  });
  drawPlanImage(ctx, data);
  ['ตารางกิจกรรม · 25–27 ธ.ค. 2026', 'วันอาทิตย์ที่ 27 ธันวาคม', 'Christmas Stage', '6 / 10 Ticket', 'ซื้อหน้างาน']
    .forEach((t) => expect(written).toContain(t));
  expect(written.some((t) => /^รวม/.test(t))).toBe(false);
});

test('รูปที่บันทึกมีรูปจิ๋วน้องการ์ตูนมุมขวาของแถบหัว ถ้าโหลดรูปไม่ได้ก็ยังวาดรูปได้', () => {
  const makeCtx = () => {
    const calls = { text: [], images: [] };
    const ctx = new Proxy({}, {
      get: (target, key) => {
        if (key === 'fillText') return (t) => calls.text.push(t);
        if (key === 'drawImage') return (...args) => calls.images.push(args);
        if (key === 'measureText') return (t) => ({ width: t.length * 7 });
        if (key in target) return target[key];
        return () => {};
      },
      set: (target, key, value) => { target[key] = value; return true; },
    });
    return { ctx, calls };
  };
  const data = scheduleImageData(plan);
  const sticker = { width: 200, height: 200 };

  const withSticker = makeCtx();
  drawPlanImage(withSticker.ctx, data, sticker);
  expect(withSticker.calls.images).toHaveLength(1);
  expect(withSticker.calls.images[0][0]).toBe(sticker);
  expect(withSticker.calls.text).not.toContain('❄ ✦ ❄');
  expect(withSticker.calls.text).toContain('ตารางกิจกรรม · 25–27 ธ.ค. 2026');

  const without = makeCtx();
  drawPlanImage(without.ctx, data);
  expect(without.calls.images).toHaveLength(0);
  expect(without.calls.text).toContain('❄ ✦ ❄');
});
