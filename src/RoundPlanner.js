import './RoundPlanner.css';
import React, { useEffect, useMemo, useState } from 'react';
import { renderPlanImage } from './planImage';

const MAX_TIMES = 20;
const baht = (n) => n.toLocaleString('th-TH');

// วันในตาราง: วันศุกร์ที่ 25 ธันวาคม
const dayLabel = (iso) => new Date(iso).toLocaleDateString('th-TH', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
});

// แท็บวัน: "ศุกร์" + "25 ธ.ค." (เขียนชื่อวันเอง เพราะแต่ละเบราว์เซอร์ย่อไม่เหมือนกัน)
const WEEKDAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสฯ', 'ศุกร์', 'เสาร์'];
const tabDay = (iso) => {
  const date = new Date(iso);
  return {
    weekday: WEEKDAYS[date.getUTCDay()],
    date: date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
  };
};

// วันที่เปิดแท็บไว้ก่อน: ถ้าวันนี้อยู่ในงานเปิดวันนี้ ไม่งั้นวันแรก
const firstDayIndex = (plan) => {
  const today = new Date().toLocaleDateString('en-CA');
  const index = plan.days.findIndex((day) => day.date === today);
  return index < 0 ? 0 : index;
};

const slotKey = (day, slot) => `${day.date}#${slot.round}`;
// id ของแถวแต่ละรอบ ไว้ลิงก์ตรงไปที่รอบนั้นได้ (#slot-2026-12-25-1)
const slotId = (day, slot) => `slot-${day.date}-${slot.round}`;

// เวลาปิดรับแถว: เวลาจบรอบลบไป n นาที (10:30–11:30, 15 -> 11:15)
export function cutoffTime(time, minutes) {
  const [h, m] = time.split('–')[1].split(':').map(Number);
  const total = h * 60 + m - minutes;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// แผนที่เลือกไว้เก็บในเครื่อง กลับมาเปิดใหม่ยังอยู่
function loadSaved(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && saved.picks && typeof saved.picks === 'object') return { picks: saved.picks };
  } catch {
    // ค่าที่เก็บไว้เสีย ใช้แผนว่าง
  }
  return { picks: {} };
}

// รวมจำนวน Ticket และเงินของแผน: ต่อวัน และทั้งงาน
export function planTotals(plan, picks) {
  const days = plan.days.map((day) => {
    let rounds = 0;
    let tickets = 0;
    const items = [];
    day.slots.forEach((slot) => {
      const pick = picks[slotKey(day, slot)];
      if (!slot.activity || !pick || pick.times < 1) return;
      const options = plan.activities[slot.activity].options;
      // กิจกรรมที่ไม่ใช้ Ticket (HACHI CHA) เลือกเข้าแผนได้ นับเป็นรอบ แต่ 0 Ticket
      const each = options ? (options[pick.option] || options[0]).tickets : 0;
      const times = options ? pick.times : 1;
      rounds += 1;
      tickets += each * times;
      const many = options && options.length > 1;
      items.push({ slot, activity: plan.activities[slot.activity], each, times, free: !options, many });
    });
    return { date: day.date, rounds, tickets, items };
  });
  const tickets = days.reduce((sum, d) => sum + d.tickets, 0);
  return {
    days,
    rounds: days.reduce((sum, d) => sum + d.rounds, 0),
    tickets,
    cost: tickets * plan.ticket.price,
  };
}

// สีของแต่ละวันในรูป (ตรงกับแท็บ: แดง เขียว ทอง)
const IMAGE_DAY_COLORS = ['#b3122e', '#1f6b45', '#8a5f00'];

// วันที่เลือกไปหาน้อง: ติดกันเป็นช่วง (25–26 ธ.ค. 2026) ไม่ติดกันคั่นด้วยจุลภาค (25, 27 ธ.ค. 2026)
export function pickedDates(isoDates) {
  if (isoDates.length === 0) return '';
  const dates = isoDates.map((iso) => new Date(iso));
  const last = dates[dates.length - 1];
  const sameMonth = dates.every((d) => d.getUTCMonth() === last.getUTCMonth());
  const short = (d) => d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const label = (d) => (sameMonth ? String(d.getUTCDate()) : short(d));
  const DAY = 24 * 60 * 60 * 1000;
  const consecutive = dates.every((d, i) => i === 0 || d - dates[i - 1] === DAY);
  let days;
  if (dates.length === 1) days = label(last);
  else if (consecutive) days = `${label(dates[0])}–${label(last)}`;
  else days = dates.map(label).join(', ');
  const month = sameMonth ? ` ${last.toLocaleDateString('th-TH', { month: 'short', timeZone: 'UTC' })}` : '';
  return `${days}${month} ${last.getUTCFullYear()}`;
}

// จัดข้อความสำหรับวาดรูปแผน: เฉพาะวัน/รอบที่เลือก พร้อมเวลาปิดรับแถว
export function planImageData(plan, totals) {
  const picked = totals.days.filter((day) => day.rounds > 0);
  return {
    title: `${plan.icon ? `${plan.icon} ` : ''}${plan.title}`,
    // วันที่ตามที่เลือกไปจริง ไม่ใช่วันจัดงานทั้งหมด
    subtitle: `แผนของฉัน · ${pickedDates(picked.map((day) => day.date))}`,
    // เครดิตเดียวกับท้ายเว็บ
    footer: `© ${new Date().getFullYear()} · Made with ♡ by Cartoon BNK48 Fanclub`,
    days: totals.days
      .map((day, i) => ({ day, color: IMAGE_DAY_COLORS[i % IMAGE_DAY_COLORS.length] }))
      .filter(({ day }) => day.rounds > 0)
      .map(({ day, color }) => ({
        label: dayLabel(day.date),
        color,
        items: day.items.map((item) => {
          const cutoff = !item.free && plan.cutoffMinutes ? cutoffTime(item.slot.time, plan.cutoffMinutes) : '';
          const tickets = item.times > 1 ? `${item.each}×${item.times} = ${item.each * item.times} Ticket` : `${item.each} Ticket`;
          return {
            time: item.slot.time.split('–')[0],
            name: `${item.activity.icon ? `${item.activity.icon} ` : ''}${item.activity.name}${item.many ? ` (${item.each} Ticket)` : ''}`,
            tickets: item.free ? 'ไม่ใช้ Ticket' : tickets,
            free: item.free,
            note: `Round ${item.slot.round} · ${item.slot.time}${cutoff ? ` · ปิดรับแถว ${cutoff} น.` : ''}`,
          };
        }),
      })),
    total: `รวม ${totals.rounds} รอบ · ${totals.tickets} Ticket`,
    baht: `${baht(totals.cost)} บาท`,
  };
}

// จัดข้อความสำหรับวาดรูปตารางกิจกรรมทั้งงาน: ทุกวัน ทุกรอบ ไม่ต้องเลือกรอบก่อน (ไม่มียอดรวม)
export function scheduleImageData(plan) {
  return {
    title: `${plan.icon ? `${plan.icon} ` : ''}${plan.title}`,
    subtitle: `ตารางกิจกรรม · ${pickedDates(plan.days.map((day) => day.date))}`,
    footer: `© ${new Date().getFullYear()} · Made with ♡ by Cartoon BNK48 Fanclub`,
    days: plan.days.map((day, i) => ({
      label: dayLabel(day.date),
      color: IMAGE_DAY_COLORS[i % IMAGE_DAY_COLORS.length],
      items: day.slots.map((slot) => {
        const time = slot.time.split('–')[0];
        // ช่วงเวที: บรรทัดเดียว สีทอง
        if (!slot.activity) return { time, name: slot.title, stage: true };
        const activity = plan.activities[slot.activity];
        const options = activity.options;
        const name = `${activity.icon ? `${activity.icon} ` : ''}${activity.name}`;
        if (!options) {
          return { time, name, tickets: 'ซื้อหน้างาน', free: true, note: `Round ${slot.round} · ${slot.time} · ไม่ใช้ Ticket` };
        }
        const cutoff = plan.cutoffMinutes ? cutoffTime(slot.time, plan.cutoffMinutes) : '';
        const queue = activity.queueAfterCutoff || plan.queueAfterCutoff;
        const tight = queue < plan.queueAfterCutoff;
        return {
          time,
          name,
          // หลายแพ็กเกจบอกครบ: 6 / 10 Ticket
          tickets: `${options.map((option) => option.tickets).join(' / ')} Ticket`,
          note: `Round ${slot.round} · ${slot.time}${cutoff ? ` · ปิดรับแถว ${cutoff} น.` : ''}${tight ? ` · นับต่อแค่ ${queue} คิว` : ''}`,
        };
      }),
    })),
  };
}

// ไอคอนในปุ่ม: วาดเป็น SVG ขนาดเท่ากัน จะได้อยู่กึ่งกลางแถวเดียวกับตัวหนังสือ (ตัวอักษรลูกศรสูงไม่เท่ากันแต่ละฟอนต์)
const iconProps = {
  width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
};
const ShareIcon = () => (
  <svg {...iconProps}><path d="M4 13v6h16v-6M12 15V4M7 9l5-5 5 5" /></svg>
);

const SaveIcon = () => (
  <svg {...iconProps}><path d="M12 4v11M7 10l5 5 5-5M4 19h16" /></svg>
);

const TrashIcon = () => (
  <svg {...iconProps}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
);


// มือถือที่แชร์ไฟล์ได้ (LINE / IG) ถึงจะโชว์ปุ่มแชร์
const canShareFiles = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function'
  && typeof File === 'function' && navigator.canShare({ files: [new File([''], 'plan.png', { type: 'image/png' })] });

// ปุ่มส่งแค่ +1 / -1 แล้วให้ state คิดจากค่าล่าสุดเอง กดรัว ๆ ก็นับครบ
function Stepper({ label, value, onStep }) {
  return (
    <div className="planner-stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onStep(-1)} disabled={value < 1} aria-label={`ลด ${label}`}>−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onStep(1)} disabled={value >= MAX_TIMES} aria-label={`เพิ่ม ${label}`}>+</button>
    </div>
  );
}

// หนึ่งรอบ: การ์ดอ่านง่ายบนมือถือ (เวลา + ปุ่มจำนวนอยู่บน, กิจกรรม, ราคา, กติกา)
function SlotCard({ plan, day, slot, pick, onPick }) {
  // ช่วงเวลาบนเวที (ไม่มีรอบ) แสดงไว้ให้รู้ ไม่นับเงิน
  if (!slot.activity) {
    return (
      <li className="planner-slot is-stage">
        <span className="planner-time">{slot.time}</span>
        <span className="planner-stage"><span className="planner-icon" aria-hidden="true">⭐</span>{slot.title}</span>
      </li>
    );
  }

  const activity = plan.activities[slot.activity];
  const options = activity.options;
  const times = pick ? pick.times : 0;
  const option = pick ? pick.option : 0;
  const label = `${activity.name} Round ${slot.round}`;
  const price = plan.ticket.price;
  // คิวที่สตาฟนับต่อหลังตัดแถว: ปกติ 10 บางกิจกรรมน้อยกว่า (Sprinkle Party 5)
  const queue = activity.queueAfterCutoff || plan.queueAfterCutoff;
  const tight = queue < plan.queueAfterCutoff;
  const cutoff = options && plan.cutoffMinutes && cutoffTime(slot.time, plan.cutoffMinutes);

  return (
    <li id={slotId(day, slot)} className={`planner-slot${times > 0 ? ' is-picked' : ''}${options ? '' : ' is-free'}`}>
      <div className="planner-slot-top">
        <span className="planner-time">
          {slot.time}
          <small>Round {slot.round}</small>
        </span>
        {options ? (
          <Stepper label={`จำนวนครั้ง ${label}`} value={times} onStep={(d) => onPick((cur) => ({ times: cur.times + d, option: cur.option }))} />
        ) : (
          // ไม่ใช้ Ticket: กดเพิ่ม/เอาออกจากแผนอย่างเดียว ไม่มีจำนวนครั้ง
          <button
            type="button"
            className="planner-go"
            aria-pressed={times > 0}
            aria-label={`ไปรอบนี้ ${label}`}
            onClick={() => onPick((cur) => ({ times: cur.times > 0 ? 0 : 1, option: 0 }))}
          >
            {times > 0 ? '✓ ไปรอบนี้' : '+ ไปรอบนี้'}
          </button>
        )}
      </div>

      <div className="planner-what">
        <strong>
          {activity.icon && <span className="planner-icon" aria-hidden="true">{activity.icon}</span>}
          {activity.name}
        </strong>
        {activity.desc && <p>{activity.desc}</p>}
      </div>

      <div className="planner-tickets">
        {!options && <span className="planner-chip is-free">ไม่ใช้ Ticket · ซื้อหน้างาน</span>}
        {options && options.length === 1 && (
          <span className="planner-chip">{options[0].tickets} Ticket · {baht(options[0].tickets * price)} บาท</span>
        )}
        {options && options.length > 1 && (
          // หลายแพ็กเกจ (Snap & Smile 6 / 10) กดเลือกได้
          <div className="planner-options" role="radiogroup" aria-label={`แพ็กเกจ ${label}`}>
            {options.map((opt, i) => (
              <button
                key={opt.tickets}
                type="button"
                role="radio"
                aria-checked={option === i}
                onClick={() => onPick((cur) => ({ times: Math.max(cur.times, 1), option: i }))}
              >
                <b>{opt.tickets} Ticket</b>
                <small>{baht(opt.tickets * price)} บาท</small>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="planner-rules">
        {/* เวลาปิดแถวสำคัญสุด โชว์ตลอด ส่วนกติกาละเอียดกดเปิดดูเอง */}
        {cutoff && (
          <p className={`planner-cutoff${tight ? ' is-tight' : ''}`}>
            {tight
              ? `ปิดรับแถว ${cutoff} น. (นับต่อแค่ ${queue} คิวเท่านั้น!)`
              : `ปิดรับแถว ${cutoff} น. (นับต่อ ${queue} คิว)`}
          </p>
        )}
        {activity.details && (
          <details className="planner-detail">
            <summary>กติกาและเงื่อนไข</summary>
            <ul>
              {activity.details.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </details>
        )}
      </div>
    </li>
  );
}

// สรุปจำนวนบัตรจากรอบที่เลือกจริง: แยกวัน แต่ละรอบบอก Ticket × จำนวนครั้ง แล้วรวมทั้งงาน
function TicketSummary({ plan, totals }) {
  const days = totals.days.filter((day) => day.rounds > 0);
  return (
    <div className="planner-minimum">
      <h3>
        สรุปจำนวนบัตรที่ใช้
        <small>คำนวณจากรอบที่เลือกไว้</small>
      </h3>
      {days.length === 0 ? (
        <p className="planner-minimum-empty">ยังไม่ได้เลือกรอบ กด + ที่รอบที่อยากไป แล้วจำนวนบัตรจะขึ้นตรงนี้</p>
      ) : (
        <ul>
          {days.map((day) => (
            <li key={day.date} className="planner-minimum-day">
              <div className="planner-minimum-row">
                <span>{dayLabel(day.date)}</span>
                {day.items.some((item) => !item.free) && (
                  <code>
                    {day.items.filter((item) => !item.free)
                      .map((item) => (item.times > 1 ? `${item.each}×${item.times}` : `${item.each}`)).join(' + ')}
                  </code>
                )}
                <b>= {day.tickets} Ticket</b>
              </div>
              <ul>
                {day.items.map((item) => (
                  <li key={item.slot.round}>
                    <span>
                      {item.activity.icon && <span className="planner-icon" aria-hidden="true">{item.activity.icon}</span>}
                      {item.activity.name} <small>Round {item.slot.round}</small>
                    </span>
                    <span>
                      {item.free
                        ? 'ไม่ใช้ Ticket'
                        : `${item.times > 1 ? `${item.each} × ${item.times} ครั้ง = ` : ''}${item.each * item.times} Ticket`}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
          <li className="is-total">
            <span>รวมทั้งหมด</span>
            <b>{totals.tickets} Ticket</b>
            <small>{baht(totals.cost)} บาท</small>
          </li>
        </ul>
      )}
    </div>
  );
}

// ตารางรอบของน้องในงาน ให้แฟนเลือกรอบ/จำนวนครั้ง แล้วรวม Ticket และเงินให้
function RoundPlanner({ plan }) {
  const storageKey = `plan-${plan.id}`;
  const [state, setState] = useState(() => loadSaved(storageKey));
  const { picks } = state;

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // เก็บไม่ได้ (โหมดส่วนตัว) ก็ใช้ต่อได้ แค่ไม่จำ
    }
  }, [storageKey, state]);

  const [dayIndex, setDayIndex] = useState(() => firstDayIndex(plan));
  // ข้อความหลังทำรูป: where = 'schedule' (ปุ่มในแถบหัว) หรือ 'plan' (ปุ่มด้านล่าง) ให้ขึ้นใกล้ปุ่มที่กด
  const [imageNote, setImageNoteState] = useState({ where: '', text: '' });
  const totals = useMemo(() => planTotals(plan, picks), [plan, picks]);
  const price = plan.ticket.price;

  // รูป 2 แบบ วาดตอนกดปุ่ม (ไม่ต้องมี canvas ค้างบนหน้า)
  //   schedule = ตารางกิจกรรมทั้งงาน (ปุ่ม "แชร์ตาราง" ในแถบหัว ไม่ต้องเลือกรอบ)
  //   plan     = แผนของฉัน เฉพาะรอบที่เลือก (ปุ่ม "บันทึกรูป" ด้านล่าง)
  const images = {
    schedule: { data: () => scheduleImageData(plan), file: `schedule-${plan.id}.png`, text: `ตารางกิจกรรม ${plan.title} ♡ #StandByToon` },
    plan: { data: () => planImageData(plan, totals), file: `plan-${plan.id}.png`, text: `แผนไปงาน ${plan.title} ♡ #StandByToon` },
  };

  // ดาวน์โหลดไฟล์ตรง ๆ (คอม หรือเบราว์เซอร์ที่แชร์ไฟล์ไม่ได้)
  const downloadImage = (blob, fileName, setImageNote) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setImageNote('บันทึกรูปแล้ว ถ้าใช้มือถือ รูปจะอยู่ในไฟล์ดาวน์โหลด');
  };

  // มือถือเปิดเมนูแชร์ (ในเมนูมี "บันทึกรูปภาพ" ลงคลังรูป / ส่ง LINE / IG ได้) เครื่องที่แชร์ไฟล์ไม่ได้ บันทึกรูปให้เลย
  const shareImage = async (kind) => {
    const { data, file: fileName, text } = images[kind];
    const setImageNote = (note) => setImageNoteState({ where: kind, text: note });
    setImageNote('');
    const blob = await renderPlanImage(data());
    if (!blob) {
      setImageNote('เบราว์เซอร์นี้ทำรูปไม่ได้ ลองแคปหน้าจอแทนนะ');
      return;
    }
    if (!canShareFiles) {
      downloadImage(blob, fileName, setImageNote);
      return;
    }
    try {
      await navigator.share({ files: [new File([blob], fileName, { type: 'image/png' })], text });
    } catch (e) {
      // กดยกเลิกเอง ไม่ต้องทำอะไร ส่วนแชร์ไม่สำเร็จด้วยเหตุอื่น บันทึกรูปให้แทน
      if (!e || e.name !== 'AbortError') downloadImage(blob, fileName, setImageNote);
    }
  };

  // ลูกศรซ้าย/ขวาเลื่อนแท็บวัน (แบบ tablist มาตรฐาน)
  const onTabKey = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (dayIndex + step + plan.days.length) % plan.days.length;
    setDayIndex(next);
    const tab = document.getElementById(`planner-tab-${plan.days[next].date}`);
    if (tab) tab.focus();
  };

  // update = ฟังก์ชันรับค่าปัจจุบันของรอบนั้น ({ times, option }) แล้วคืนค่าใหม่
  const setPick = (key, update) => setState((s) => {
    const next = { ...s.picks };
    const pick = update(s.picks[key] || { times: 0, option: 0 });
    const times = Math.min(Math.max(pick.times, 0), MAX_TIMES);
    if (times === 0) delete next[key];
    else next[key] = { times, option: pick.option };
    return { ...s, picks: next };
  });

  const pickEvery = () => setState((s) => {
    const next = {};
    plan.days.forEach((day) => day.slots.forEach((slot) => {
      if (slot.activity) next[slotKey(day, slot)] = s.picks[slotKey(day, slot)] || { times: 1, option: 0 };
    }));
    return { ...s, picks: next };
  });

  return (
    <div className={`sheet planner${plan.theme ? ` is-${plan.theme}` : ''}`}>
      <span className="tape tape-left" aria-hidden="true" />

      <div className="planner-head">
        <div>
          <p className="planner-head-title">
            {plan.icon && <span aria-hidden="true">{plan.icon} </span>}
            {plan.title}
          </p>
          <p>
            {plan.ticket.name} <b>ใบละ {baht(price)} บาท</b>
          </p>
        </div>
        <div className="planner-head-actions">
          <button type="button" className="planner-pick-all" onClick={pickEvery}>เลือกครบทุกรอบ</button>
          <button type="button" className="planner-share-schedule" onClick={() => shareImage('schedule')}>
            <ShareIcon />แชร์ตาราง
          </button>
        </div>
        {imageNote.where === 'schedule' && imageNote.text && (
          <p className="planner-head-note" role="status">{imageNote.text}</p>
        )}
      </div>

      {/* แท็บเลือกวัน: มือถือดูทีละวัน ไม่ต้องเลื่อนยาว */}
      <div className="planner-tabs" role="tablist" aria-label="เลือกวัน" onKeyDown={onTabKey}>
        {plan.days.map((day, i) => {
          const { weekday, date } = tabDay(day.date);
          const selected = i === dayIndex;
          return (
            <button
              key={day.date}
              id={`planner-tab-${day.date}`}
              type="button"
              role="tab"
              className={`planner-tab is-day-${i}`}
              aria-selected={selected}
              aria-controls={`planner-panel-${day.date}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setDayIndex(i)}
            >
              <b>{weekday}</b>
              <span>{date}</span>
              {totals.days[i].rounds > 0
                ? (
                  <small className="planner-tab-badge">
                    {totals.days[i].tickets > 0 ? `${totals.days[i].tickets} Ticket` : `เลือก ${totals.days[i].rounds} รอบ`}
                  </small>
                )
                : <small>{day.slots.filter((slot) => slot.activity).length} รอบ</small>}
            </button>
          );
        })}
      </div>

      {plan.days.map((day, i) => (
        <section
          key={day.date}
          id={`planner-panel-${day.date}`}
          role="tabpanel"
          className={`planner-day is-day-${i}`}
          aria-label={dayLabel(day.date)}
          hidden={i !== dayIndex}
        >
          <div className="planner-day-head">
            <h3>{dayLabel(day.date)}</h3>
          </div>
          <ol className="planner-slots">
            {day.slots.map((slot) => (
              <SlotCard
                key={slot.activity ? slotKey(day, slot) : slot.time}
                plan={plan}
                day={day}
                slot={slot}
                pick={picks[slotKey(day, slot)]}
                onPick={(pick) => setPick(slotKey(day, slot), pick)}
              />
            ))}
          </ol>
        </section>
      ))}

      <TicketSummary plan={plan} totals={totals} />

      {plan.tips && (
        <div className="planner-tips">
          <h3><span aria-hidden="true">💡 </span>ข้อควรระวังและทริคการเดินสาย</h3>
          <ol>
            {plan.tips.map((tip) => <li key={tip}>{tip}</li>)}
          </ol>
        </div>
      )}

      <div className="planner-summary" aria-label="สรุปแผน">
        <div className="planner-total">
          <span>{totals.rounds} รอบ · {totals.tickets} Ticket</span>
          <strong aria-live="polite">{baht(totals.cost)} บาท</strong>
        </div>
      </div>

      {/* ปุ่มอยู่นอกแถบสรุป แถบที่ติดจอจะได้ไม่สูงเกิน: ซื้อ Ticket · บันทึกรูปแผน · ลบแผน */}
      <div className="planner-actions">
        <a className="btn planner-buy" href={plan.ticket.url} target="_blank" rel="noopener noreferrer">ซื้อ Ticket</a>
        {totals.rounds > 0 && (
          <>
            <button type="button" className="btn planner-share" onClick={() => shareImage('plan')}>
              <SaveIcon />บันทึกรูป
            </button>
            <button
              type="button"
              className="planner-clear"
              aria-label="ลบแผน"
              title="ลบแผน"
              onClick={() => {
                setImageNoteState({ where: '', text: '' });
                setState((s) => ({ ...s, picks: {} }));
              }}
            >
              <TrashIcon />
            </button>
          </>
        )}
        {imageNote.where === 'plan' && imageNote.text && <p className="planner-save-note" role="status">{imageNote.text}</p>}
      </div>
    </div>
  );
}

export default RoundPlanner;
