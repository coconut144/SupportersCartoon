import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  COLORS, STICKERS, STICKER_COLOR, ANONYMOUS_NAME, OPC_NAME_MAX, PIN_PATH, CARD_HEADING, STAMP_SRC, FILE_NAME,
  tiltOf, textStep, textPx, pinColorOf, paintCard, canvasToJpeg, canDownload, sendContact, photoLayout, moveCrop,
} from '../../game/newYear';
import { downloadBlob } from './HeartPage';

// ================== ของตกแต่ง ==================

// สโนว์แมนกับซานต้ายืนบนกองหิมะที่ขอบบนขวาของฟอร์ม วาดเองสำหรับเว็บนี้ ตกแต่งเฉย ๆ (โปรแกรมอ่านหน้าจอข้าม)
// เงาหิมะทำโดยวาดสีฟ้าอ่อนก่อน แล้วทับด้วยสีขาวที่เยื้องขึ้นซ้าย จากนั้นค่อยวาดเส้นขอบ
const INK = '#22305a';
export function WinterFriends() {
  const line = { stroke: INK, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <svg className="ny-friends" viewBox="0 0 160 100" aria-hidden="true" focusable="false">
      {/* ประกายหิมะ */}
      <g stroke="#9fbbe0" strokeWidth="1.6" strokeLinecap="round">
        <path d="M80 22v8M76 26h8" />
        <path d="M150 12v6M147 15h6" />
        <path d="M8 30v6M5 33h6" />
      </g>

      {/* ===== สโนว์แมน ===== */}
      <g {...line} fill="none">
        <path d="M24 70L9 59M14 63l-4-6M14 63l-6 1" />
      </g>
      <g className="ny-friends-wave" {...line} fill="none">
        <path d="M60 68l13-13M69 59l6 0M69 59l0-6" />
      </g>
      <ellipse cx="42" cy="76" rx="21" ry="19" fill="#e2ebf8" />
      <ellipse cx="40" cy="74" rx="19" ry="17" fill="#fff" />
      <ellipse cx="42" cy="76" rx="21" ry="19" fill="none" {...line} />
      <circle cx="42" cy="44" r="14" fill="#e2ebf8" />
      <circle cx="40.5" cy="42.5" r="12.5" fill="#fff" />
      <circle cx="42" cy="44" r="14" fill="none" {...line} />
      {/* หมวกไหมพรม */}
      <path d="M29 39q0-15 13-15t13 15z" fill="#f49ac0" {...line} />
      <path d="M35 27q-1 6 0 12M42 25v14M49 27q1 6 0 12" stroke="#d94a86" strokeWidth="1.2" fill="none" />
      <rect x="27" y="36" width="30" height="7" rx="3.5" fill="#d94a86" {...line} />
      <circle cx="42" cy="22" r="4.2" fill="#fff" {...line} />
      {/* หน้า */}
      <circle cx="37" cy="47" r="1.8" fill={INK} />
      <circle cx="47" cy="47" r="1.8" fill={INK} />
      <ellipse cx="33" cy="52" rx="3" ry="1.8" fill="#f7a8c4" />
      <ellipse cx="51" cy="52" rx="3" ry="1.8" fill="#f7a8c4" />
      <path d="M42 50l10 2.2-10 2.3z" fill="#f2994a" stroke="#c96a1f" strokeWidth="1" strokeLinejoin="round" />
      <path d="M38 55.5q4 2.5 8 0" {...line} fill="none" />
      {/* ผ้าพันคอ */}
      <path d="M28 58q14 8 28 0l1 5q-15 8-30 0z" fill="#5b9be0" {...line} />
      <path d="M47 62l4 13h-6l-2-12z" fill="#5b9be0" {...line} />
      <path d="M45 71h6" stroke="#fff" strokeWidth="1.4" />
      <circle cx="42" cy="72" r="1.9" fill={INK} />
      <circle cx="42" cy="80" r="1.9" fill={INK} />

      {/* ===== ซานต้า ===== */}
      <path d="M94 97V80q0-17 20-17t20 17v17z" fill="#e2463f" {...line} />
      <path d="M111 64v33h6V64" fill="#fff" stroke="none" />
      <rect x="94" y="81" width="40" height="6" fill={INK} />
      <rect x="109" y="79.5" width="10" height="9" rx="2" fill="none" stroke="#f5c84c" strokeWidth="2.2" />
      {/* แขนโบกมือ */}
      <g className="ny-friends-wave">
        <path d="M131 72l10-13" stroke="#e2463f" strokeWidth="6" strokeLinecap="round" />
        <circle cx="142.5" cy="56.5" r="4.6" fill="#2f7d57" {...line} />
      </g>
      {/* กล่องของขวัญ */}
      <rect x="83" y="81" width="17" height="15" rx="2" fill="#5b9be0" {...line} />
      <path d="M91.5 81v15M83 88h17" stroke="#f5c84c" strokeWidth="2" />
      <path d="M91.5 81q-6-6-7 0zM91.5 81q6-6 7 0z" fill="#f5c84c" stroke="#c99a1e" strokeWidth="1" strokeLinejoin="round" />
      {/* หน้า */}
      <circle cx="114" cy="47" r="13" fill="#f8d5bd" {...line} />
      <path d="M100.5 48q0 20 13.5 20t13.5-20q-6 6-13.5 6t-13.5-6z" fill="#fff" {...line} />
      <path d="M114 53q-5-3.5-9.5 0.5q4.5 3 9.5 0q5 3 9.5 0q-4.5-4-9.5-0.5z" fill="#fff" {...line} />
      <circle cx="114" cy="51" r="2.4" fill="#f29b9b" />
      <path d="M107 46q2.5-2.6 5 0M116 46q2.5-2.6 5 0" {...line} fill="none" />
      <ellipse cx="104.5" cy="50" rx="2.6" ry="1.6" fill="#f7a8c4" />
      <ellipse cx="123.5" cy="50" rx="2.6" ry="1.6" fill="#f7a8c4" />
      {/* หมวก */}
      <path d="M101 40q2-21 22-19q10 2 14 14l-5 2q-4-7-9-8q-8 4-8 11z" fill="#e2463f" {...line} />
      <rect x="99" y="36" width="30" height="8" rx="4" fill="#fff" {...line} />
      <circle cx="135" cy="38" r="4.6" fill="#fff" {...line} />

      {/* กองหิมะที่ทั้งคู่ยืน ปิดเส้นขอบฟอร์มให้ดูเหมือนหิมะเกาะ */}
      <path d="M2 99q10-7 26-5q12-4 26-1q14-3 28 0q14-4 30-1q14-3 28 0q14-1 18 7z" fill="#fff" stroke="#c9d8ee" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

// ================== โน้ต ==================

// ไม่มี label = ตกแต่งเฉย ๆ (ปุ่มเลือกมีชื่ออ่านให้อยู่แล้ว)
export function StickerIcon({ index, label }) {
  const { path } = STICKERS[index];
  if (!path) return null;
  return (
    <svg className="ny-sticker" viewBox="0 0 512 512" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <path fill={STICKER_COLOR} d={path} />
    </svg>
  );
}

// ลูกศรเลื่อนรูปทีละนิด (กด Shift ค้างเลื่อนทีละมาก) ทิศเดียวกับที่รูปขยับ
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// รูปในตัวอย่างการ์ด: ลากเพื่อเลือกส่วนที่จะโชว์ในกรอบ หรือโฟกัสแล้วกดลูกศร
// edit = { size: ขนาดรูปจริง, crop, onChange(crop) }
function PhotoEditor({ src, alt, edit }) {
  const frame = useRef(null);
  const drag = useRef(null);
  const { size, crop, onChange } = edit;
  const layout = photoLayout(size, crop);

  const start = (event) => {
    if (event.button > 0) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, crop: layout };
    if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event) => {
    const from = drag.current;
    const rect = frame.current.getBoundingClientRect();
    if (!from || from.id !== event.pointerId || !rect.width || !rect.height) return;
    onChange(moveCrop(size, from.crop, (event.clientX - from.x) / rect.width, (event.clientY - from.y) / rect.height));
  };
  const end = () => { drag.current = null; };
  const key = (event) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.1 : 0.03;
    onChange(moveCrop(size, crop, arrow[0] * step, arrow[1] * step));
  };

  return (
    <div
      ref={frame}
      className="ny-note-photo ny-note-photo-edit"
      role="group"
      tabIndex={0}
      aria-label="จัดตำแหน่งรูป ลากรูปหรือกดปุ่มลูกศรเพื่อเลื่อน"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={key}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        style={{ width: `${layout.w * 100}%`, height: `${layout.h * 100}%`, left: `${layout.left * 100}%`, top: `${layout.top * 100}%` }}
      />
      <span className="ny-note-photo-hint" aria-hidden="true">ลากเพื่อจัดรูป</span>
    </div>
  );
}

// การ์ด 1 ใบบนบอร์ด (ใช้เป็นตัวอย่างในฟอร์มด้วย) ข้อความของผู้ใช้แสดงเป็นข้อความล้วนเสมอ
// หน้าตาเป็นกระดาษเขียนจดหมาย: หัว "Happy New Year 2027" แสตมป์มุมขวาบน (มีรูปจะแปะทับมุมรูป) เส้นบรรทัดใต้ข้อความ เซ็นชื่อชิดขวา
// photoEdit (เฉพาะตัวอย่างในฟอร์ม) = ให้ลากจัดรูปในกรอบได้
export function NoteCard({ card, placeholder = false, photoEdit = null }) {
  const color = COLORS[card.color];
  const name = card.name.trim();
  const stamp = (
    <span className="ny-note-stamp" aria-hidden="true">
      <span className="ny-note-stamp-photo" style={{ backgroundImage: `url(${STAMP_SRC})` }} />
    </span>
  );
  return (
    <article
      className={`ny-note ny-text-${textStep(card.message)}${textPx(card.textSize) ? ' has-size' : ''}`}
      style={{
        '--paper-bg': color.bg, '--paper-line': color.line, '--paper-deep': color.deep, '--tilt': `${tiltOf(card.id)}deg`,
        ...(textPx(card.textSize) ? { '--msg-size': textPx(card.textSize) } : {}),
      }}
    >
      <svg className="ny-pin" viewBox="0 0 512 512" aria-hidden="true"><path fill={pinColorOf(card.id)} d={PIN_PATH} /></svg>
      {!card.photo && stamp}
      {/* การ์ดเล็ก (บอร์ดบนมือถือ) ที่ไม่พอบรรทัดเดียว ให้ปีขึ้นบรรทัดใหม่ทั้งคำ ไม่ตัดกลางวลี */}
      <p className="ny-note-title">
        <span>{CARD_HEADING.replace(/\s+\S+$/, '')}</span> <span>{CARD_HEADING.split(' ').pop()}</span>
      </p>
      {/* การ์ดที่มีรูป: แสตมป์เอียงแปะทับมุมขวาบนของรูปแบบสแครปบุ๊ก (อยู่นอกกรอบลากรูป จะได้ไม่โดนตัด) */}
      {card.photo && (
        <div className="ny-note-photo-wrap">
          {photoEdit
            ? <PhotoEditor src={card.photo} alt={`รูปจาก ${name || ANONYMOUS_NAME}`} edit={photoEdit} />
            : <img className="ny-note-photo" src={card.photo} alt={`รูปจาก ${name || ANONYMOUS_NAME}`} loading="lazy" />}
          {stamp}
        </div>
      )}
      {/* ยังไม่ได้พิมพ์ก็เหลือแค่เส้นบรรทัดว่าง ๆ ไว้ */}
      <p className="ny-note-message">{card.message.trim()}</p>
      <div className="ny-note-foot">
        {card.sticker > 0 && (
          <span className="ny-note-seal"><StickerIcon index={card.sticker} label={STICKERS[card.sticker].label} /></span>
        )}
        {/* ตัวอย่างในฟอร์มที่ยังไม่พิมพ์ชื่อเหลือแค่ "From" การ์ดบนบอร์ดที่ไม่มีชื่อขึ้นเป็นชื่อไม่ระบุตัวตน */}
        <strong>
          <small className="ny-note-from">From</small>{name || (placeholder ? '' : ANONYMOUS_NAME)}
        </strong>
      </div>
    </article>
  );
}

// ================== แอนิเมชันส่งการ์ด ==================

// คนที่ตั้ง "ลดการเคลื่อนไหว" (และตอนเทสต์ที่ไม่มี matchMedia) ข้ามแอนิเมชันไปเลย
export const prefersMotion = () => typeof window.matchMedia === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// หลังส่งสำเร็จ: การ์ดพับครึ่งแบบพับจดหมาย ซองเลื่อนขึ้นมารับ การ์ดเลื่อนลงซอง ฝาซองพับปิด ติดตราหัวใจ
// แล้วซองลอยออกไป จบแล้วเรียก onDone แตะที่ไหนก็ได้เพื่อข้าม
// การ์ดสูงไม่เท่ากัน (มีรูป/ข้อความยาว) จึงวัดความสูงแล้วย่อให้ครึ่งที่พับแล้วไม่ล้นซอง
const FOLDED_MAX = 176; // ความสูงสูงสุดของการ์ดที่พับแล้วในซอง (px) ซองสูง 200px
const MAIL_SCALE = 0.7;

export function MailAnimation({ card, onDone }) {
  const done = useRef(false);
  const fold = useRef(null);
  const [scale, setScale] = useState(MAIL_SCALE);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  useLayoutEffect(() => {
    const height = fold.current ? fold.current.offsetHeight : 0;
    if (height > 0) setScale(Math.min(MAIL_SCALE, (FOLDED_MAX * 2) / height));
  }, []);
  useEffect(() => {
    const timer = setTimeout(finish, 4800); // กันค้าง ถ้า animationend ไม่มา
    return () => clearTimeout(timer);
  });
  return (
    <div className="ny-mail" onClick={finish} role="presentation">
      <div className="ny-mail-stage" onAnimationEnd={(event) => { if (event.target === event.currentTarget) finish(); }}>
        <div className="ny-env-back" />
        <div className="ny-mail-card" style={{ '--mail-scale': scale }}>
          {/* พับครึ่ง: ครึ่งบนอยู่กับที่ ครึ่งล่างพลิกขึ้นมาทับ เห็นหลังกระดาษ */}
          <div className="ny-fold" ref={fold}>
            <div className="ny-fold-top"><NoteCard card={card} /></div>
            <div className="ny-fold-flap" aria-hidden="true">
              <div className="ny-fold-front"><NoteCard card={card} /></div>
              <div className="ny-fold-back" style={{ '--paper-bg': COLORS[card.color].bg, '--paper-line': COLORS[card.color].line }} />
            </div>
          </div>
        </div>
        <div className="ny-env-front" />
        <div className="ny-env-flap" />
        <span className="ny-env-seal" aria-hidden="true">♥</span>
      </div>
      <p className="ny-mail-text" role="status">ส่งการ์ดถึงน้องการ์ตูนแล้ว</p>
    </div>
  );
}

// ================== ป๊อปอัป ==================

export function Dialog({ labelledBy, onClose, className = '', children }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    // โฟกัสที่หัวข้อก่อน มือถือจะได้ไม่เด้งแป้นพิมพ์มาบังข้อความ
    const heading = dialog.querySelector('h2');
    if (heading) heading.focus();
    return () => { if (typeof dialog.close === 'function') dialog.close(); };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`ny-dialog ${className}`}
      aria-labelledby={labelledBy}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClose={() => { if (ref.current && !ref.current.open) onClose(); }}
    >
      {children}
    </dialog>
  );
}

// ================== บันทึกการ์ดเป็นรูป (ทำได้หลังส่งแล้ว ในป๊อปอัปขอบคุณ) ==================

const HOLD_TO_SAVE = 'กดค้างที่รูป (มือถือ) หรือคลิกขวา (คอม) แล้วเลือกบันทึกรูปภาพ';
const CANNOT_DRAW = 'เครื่องนี้วาดการ์ดเป็นรูปไม่ได้ ลองเปิดด้วยเบราว์เซอร์อื่น';

// คืน { ok, note } หรือ { image } เมื่อต้องให้ผู้ใช้กดค้างบันทึกเอง
async function saveCard(card) {
  const canvas = await paintCard(card);
  if (!canvas) return { note: CANNOT_DRAW };
  if (!canDownload()) return { image: canvas.toDataURL('image/jpeg', 0.92) };
  const blob = await canvasToJpeg(canvas);
  if (!blob) return { note: CANNOT_DRAW };
  downloadBlob(blob, FILE_NAME);
  return { note: 'บันทึกการ์ดแล้ว ดูได้ในไฟล์ดาวน์โหลด' };
}

const canShareFiles = () => {
  try {
    return typeof navigator.canShare === 'function'
      && navigator.canShare({ files: [new File([''], FILE_NAME, { type: 'image/jpeg' })] });
  } catch (e) {
    return false;
  }
};

// หลังส่ง: การ์ดของตัวเองพร้อมปุ่มบันทึก
export function ThanksDialog({ card, onClose }) {
  const [image, setImage] = useState('');
  const [canDraw, setCanDraw] = useState(true);
  const [note, setNote] = useState('');

  useEffect(() => {
    let alive = true;
    paintCard(card).then((canvas) => {
      if (!alive) return;
      if (canvas) setImage(canvas.toDataURL('image/jpeg', 0.92));
      else setCanDraw(false);
    });
    return () => { alive = false; };
  }, [card]);

  const handleSave = async () => {
    const result = await saveCard(card);
    setNote(result.note || HOLD_TO_SAVE);
  };

  const handleShare = async () => {
    const canvas = await paintCard(card);
    const blob = canvas && await canvasToJpeg(canvas);
    if (!blob) return;
    try {
      await navigator.share({ files: [new File([blob], FILE_NAME, { type: 'image/jpeg' })], text: 'สวัสดีปีใหม่นะน้องการ์ตูน ♡ #StandByToon' });
    } catch (e) {
      // ผู้ใช้กดยกเลิกการแชร์
    }
  };

  return (
    <Dialog labelledBy="ny-thanks-title" onClose={onClose}>
      <div className="ny-dialog-body">
        <h2 id="ny-thanks-title" tabIndex={-1}>{card.anonymous ? 'ขอบคุณนะ' : 'ส่งการ์ดแล้ว ขอบคุณนะ'}</h2>
        <p>นี่คือการ์ดของคุณ บันทึกเก็บไว้หรือแชร์ต่อได้เลย</p>
        {canDraw
          ? <div className="ny-dialog-card">{image && <img src={image} alt={`การ์ดของคุณ: ${card.message}`} />}</div>
          : <NoteCard card={card} />}
        {note && <p className="ny-hint" role="status">{note}</p>}
        <div className="ny-dialog-actions">
          {canDraw && <button type="button" className="game-btn" onClick={handleSave}>บันทึกการ์ดเป็นรูป</button>}
          {canDraw && canShareFiles() && <button type="button" className="game-btn game-btn-secondary" onClick={handleShare}>แชร์</button>}
          <button type="button" className="game-btn game-btn-secondary" onClick={onClose}>ปิด</button>
        </div>
      </div>
    </Dialog>
  );
}

// ================== ป๊อปอัปพิเศษ (ข้อมูลทั้งหมดมาจาก server) ==================

const WEEKDAYS = [...'อจอพพศส'];
const CONFETTI = ['#b3263f', '#ffffff', '#ffe08a', '#7fae93', '#8fb2e3'];

// ปฏิทินเดือนมกราคม 2027 (วันที่ 1 เป็นวันศุกร์)
function Calendar() {
  return (
    <div className="ny-calendar" aria-hidden="true">
      <p><span>มกราคม</span><span>2027</span></p>
      <div>
        {WEEKDAYS.map((day, i) => <span key={`w${i}`} className="is-weekday">{day}</span>)}
        {Array.from({ length: 5 }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: 31 }, (_, i) => <span key={i} className={i === 0 ? 'is-first' : undefined}>{i + 1}</span>)}
      </div>
    </div>
  );
}

function ContactForm({ sent, onSaved }) {
  const [name, setName] = useState(sent.opcName || '');
  const [editing, setEditing] = useState(!sent.opcName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!editing) { setEditing(true); return; }
    if (!name.trim()) { setError('ใส่ชื่อ OPC ก่อนนะ'); return; }
    setBusy(true);
    setError('');
    try {
      const result = await sendContact(sent.claimToken, name.trim());
      setName(result.opcName);
      setEditing(false);
      onSaved(result.opcName);
    } catch (e) {
      setError(e.message === 'offline' ? 'ส่งไม่ถึง ลองกดส่งอีกครั้ง' : e.message);
    } finally {
      setBusy(false);
    }
  };

  if (sent.given) return <p className="ny-contact">แอดมินบันทึกว่ามอบเรียบร้อยแล้ว ถ้ายังไม่ได้รับ ทักแอดมินใน OPC ได้เลย</p>;
  return (
    <form className="ny-contact" onSubmit={handleSubmit} noValidate>
      <h3>ติดต่อรับรางวัลทาง OPC</h3>
      <p>ใส่ชื่อที่คุณใช้ใน OPC แล้วทักแอดมินใน OPC เพื่อรับรางวัล</p>
      {editing ? (
        <div className="cert-field">
          <label htmlFor="ny-opc">ชื่อ OPC</label>
          <input
            id="ny-opc"
            type="text"
            value={name}
            maxLength={OPC_NAME_MAX}
            autoComplete="off"
            onChange={(event) => { setName(event.target.value); setError(''); }}
          />
        </div>
      ) : (
        <p role="status">ส่งให้แอดมินแล้ว ชื่อ OPC: <strong>{name}</strong></p>
      )}
      <p className="ny-hint">แอดมินเห็นคนเดียว ไม่ขึ้นบอร์ด ใช้ติดต่อเรื่องรางวัลเท่านั้น</p>
      {error && <p className="ny-error" role="alert">{error}</p>}
      <button type="submit" className={`game-btn${editing ? '' : ' game-btn-secondary'}`} disabled={busy}>
        {editing ? (busy ? 'กำลังส่ง…' : 'ส่งให้แอดมิน') : 'แก้ไข'}
      </button>
    </form>
  );
}

export function PrizeDialog({ sent, onClose, onSaved }) {
  return (
    <Dialog labelledBy="ny-prize-title" className="ny-prize" onClose={onClose}>
      <div className="ny-prize-top">
        <div className="ny-confetti" aria-hidden="true">
          {Array.from({ length: 22 }, (_, i) => (
            <span key={i} style={{ left: `${(i * 37) % 100}%`, background: CONFETTI[i % 5], animationDelay: `${((i * 13) % 20) / 10}s` }} />
          ))}
        </div>
        <Calendar />
      </div>
      <div className="ny-dialog-body">
        <h2 id="ny-prize-title" tabIndex={-1}>ยินดีด้วย!</h2>
        <p className="ny-prize-text">คุณคือผู้โชคดีได้รับ <strong>{sent.prize}</strong></p>
        <ContactForm sent={sent} onSaved={onSaved} />
        <p className="ny-hint">แคปหน้าจอนี้เก็บไว้ด้วยนะ</p>
        <button type="button" className="game-btn game-btn-secondary" onClick={onClose}>ปิด</button>
      </div>
    </Dialog>
  );
}

// ================== Cloudflare Turnstile ==================

const SITE_KEY = process.env.REACT_APP_TURNSTILE_SITE_KEY || '';
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise = null;

function loadTurnstile() {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve(window.turnstile);
      script.onerror = () => { scriptPromise = null; reject(new Error('turnstile')); };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

// คืน { box, needed, take } — take() ให้คำตอบที่ใช้ได้ครั้งเดียว แล้วขอใหม่เตรียมไว้
export function useTurnstile() {
  const box = useRef(null);
  const widget = useRef(null);
  const answer = useRef('');

  useEffect(() => {
    if (!SITE_KEY || !box.current) return undefined;
    let alive = true;
    loadTurnstile().then((turnstile) => {
      if (!alive || !box.current) return;
      widget.current = turnstile.render(box.current, {
        sitekey: SITE_KEY,
        appearance: 'interaction-only',
        callback: (value) => { answer.current = value; },
        'expired-callback': () => { answer.current = ''; },
      });
    }).catch(() => {});
    return () => {
      alive = false;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, []);

  return {
    box,
    needed: Boolean(SITE_KEY),
    take: () => {
      const value = answer.current;
      answer.current = '';
      if (value && widget.current && window.turnstile) window.turnstile.reset(widget.current);
      return value;
    },
  };
}
