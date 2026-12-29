import '../../components/Section.css';
import './Game.css';
import './NewYear.css';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  NAME_MAX, MESSAGE_MAX, COLORS, STICKERS, TEXT_SIZES_CHOICES, EMPTY_DRAFT, DEFAULT_CROP, ZOOM_MAX, countChars, pickSuggestion, normalizeCard,
  readSent, saveSent, addSent, clearSent, startCard, pendingToken, clearPending,
  fetchBoard, fetchMine, buildSubmission, sendCard, preparePhoto, cropPhoto, zoomCrop,
} from '../../game/newYear';
import { Picker } from './HeartPage';
import { NoteCard, StickerIcon, ThanksDialog, PrizeDialog, MailAnimation, prefersMotion, useTurnstile } from './NewYearParts';

const COLOR_OPTIONS = COLORS.map((color, index) => ({ value: index, name: color.label, style: { background: color.bg } }));
const SIZE_OPTIONS = TEXT_SIZES_CHOICES.map((px, index) => (px
  ? { value: index, name: `ตัวหนังสือขนาด ${px}`, text: String(px) }
  : { value: index, name: 'ขนาดตัวหนังสืออัตโนมัติ', text: 'อัตโนมัติ' }));
const STICKER_OPTIONS = STICKERS.map(({ path, label }, index) => ({ value: index, name: label, text: path ? <StickerIcon index={index} /> : 'ไม่ติด' }));

// หิมะตกเฉพาะตอนอยู่หน้านี้ (ธีมคริสต์มาสของทั้งเว็บหมดสิ้นเดือนธันวาคม)
function useSnow() {
  useEffect(() => {
    document.documentElement.classList.add('is-snowing');
    return () => document.documentElement.classList.remove('is-snowing');
  }, []);
}

// ฟอร์มทำการ์ด onSent(ผลจาก server พร้อมรหัสการ์ด, รูปที่ตัดแล้ว)
// ส่งสำเร็จแล้วฟอร์มว่างรอใบต่อไป (เก็บชื่อ สี สติกเกอร์ และขนาดตัวหนังสือไว้ให้)
function CardForm({ onSent }) {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const nameRef = useRef(null);
  const messageRef = useRef(null);
  const turnstile = useTurnstile();

  const update = (key) => (value) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setError('');
  };

  const handlePhoto = async (event) => {
    const [file] = event.target.files;
    event.target.value = ''; // เลือกไฟล์เดิมซ้ำได้
    if (!file) return;
    try {
      const { src, width, height } = await preparePhoto(file);
      setDraft((previous) => ({ ...previous, photo: src, photoSize: { width, height }, crop: DEFAULT_CROP }));
      setError('');
    } catch (e) {
      setError('เปิดรูปนี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG');
    }
  };

  const send = async (anonymous) => {
    if (sending) return;
    if (!anonymous && !draft.name.trim()) {
      setError('ใส่ชื่อเล่นก่อน หรือเลือกส่งแบบไม่ระบุตัวตน');
      nameRef.current.focus();
      return;
    }
    if (!draft.message.trim()) {
      setError('เขียนคำอวยพรก่อนนะ');
      messageRef.current.focus();
      return;
    }
    const answer = turnstile.take();
    if (turnstile.needed && !answer) {
      setError('รอระบบตรวจสอบสักครู่ แล้วกดส่งอีกครั้ง');
      return;
    }
    setSending(true);
    setError('');
    let photo = '';
    try {
      photo = draft.photo ? await cropPhoto(draft.photo, draft.crop) : '';
    } catch (e) {
      setError('จัดรูปนี้ไม่ได้ ลองเลือกรูปใหม่');
      setSending(false);
      return;
    }
    const token = startCard();
    try {
      const result = await sendCard(buildSubmission(token, { ...draft, photo }, anonymous, answer));
      onSent({ ...result, token }, photo);
      setDraft((previous) => ({ ...EMPTY_DRAFT, name: previous.name, color: previous.color, sticker: previous.sticker, textSize: previous.textSize }));
    } catch (e) {
      // server ตอบว่าไม่รับ = ยังไม่ได้บันทึก ส่วนเน็ตหลุดหรือระบบขัดข้องอาจบันทึกไปแล้ว ให้ถามผลอีกทีตอนเปิดหน้าใหม่
      if (e.status && e.status < 500) clearPending();
      setError(e.message === 'offline' ? 'ส่งไม่ถึง ลองกดส่งอีกครั้ง การ์ดจะไม่ขึ้นซ้ำ' : e.message);
    }
    setSending(false);
  };

  const preview = { ...draft, id: '' };
  const photoEdit = draft.photo && draft.photoSize
    ? { size: draft.photoSize, crop: draft.crop || DEFAULT_CROP, onChange: update('crop') }
    : null;
  return (
    <div className="ny-studio">
      <form className="sheet ny-form" aria-label="ทำการ์ดอวยพร" onSubmit={(event) => { event.preventDefault(); send(false); }} noValidate>
        <span className="tape tape-center" aria-hidden="true" />

        <div className="cert-field">
          <label htmlFor="ny-name">ชื่อเล่น</label>
          <input
            ref={nameRef}
            id="ny-name"
            type="text"
            value={draft.name}
            maxLength={NAME_MAX}
            placeholder="เช่น มะปราง"
            autoComplete="nickname"
            onChange={(event) => update('name')(event.target.value)}
          />
        </div>

        <div className="cert-field">
          <label htmlFor="ny-message">คำอวยพร</label>
          <textarea
            ref={messageRef}
            id="ny-message"
            value={draft.message}
            maxLength={MESSAGE_MAX}
            rows={4}
            placeholder="ปีใหม่นี้ขอให้…"
            aria-describedby="ny-count"
            onChange={(event) => update('message')(event.target.value)}
          />
          <p className="ny-message-tools">
            <button type="button" className="look-choice" onClick={() => update('message')(pickSuggestion(Math.random, draft.message))}>
              สุ่มคำอวยพร
            </button>
            <span id="ny-count">{countChars(draft.message)}/{MESSAGE_MAX}</span>
          </p>
        </div>

        <Picker label="ขนาดตัวหนังสือ" options={SIZE_OPTIONS} value={draft.textSize} onChange={update('textSize')} />

        <div className="ny-photo">
          <span className="heart-picker-label" id="ny-photo-label">รูป (ไม่บังคับ)</span>
          {draft.photo && <img src={draft.photo} alt="รูปที่แนบ" />}
          <label className="ny-photo-pick">
            {draft.photo ? 'เปลี่ยนรูป' : 'แนบรูป'}
            {/* title ว่าง = ไม่ให้เบราว์เซอร์ขึ้น "No file chosen" ตอนชี้ */}
            <input type="file" accept="image/*" title="" aria-describedby="ny-photo-label" onChange={handlePhoto} />
          </label>
          {draft.photo && (
            <button type="button" className="look-choice" onClick={() => setDraft((previous) => ({ ...previous, photo: '', photoSize: null, crop: null }))}>
              เอารูปออก
            </button>
          )}
          {photoEdit && (
            <>
              <label className="ny-zoom">
                ขยายรูป
                <input
                  type="range"
                  min="1"
                  max={ZOOM_MAX}
                  step="0.05"
                  value={photoEdit.crop.zoom}
                  onChange={(event) => update('crop')(zoomCrop(photoEdit.size, photoEdit.crop, Number(event.target.value)))}
                />
              </label>
              <p className="ny-hint">ลากรูปในตัวอย่างการ์ดเพื่อเลือกส่วนที่จะโชว์</p>
            </>
          )}
        </div>

        <Picker label="สีกระดาษ" options={COLOR_OPTIONS} value={draft.color} onChange={update('color')} className="heart-swatch" />
        <Picker label="สติกเกอร์" options={STICKER_OPTIONS} value={draft.sticker} onChange={update('sticker')} className="ny-sticker-choice" />

        <div ref={turnstile.box} />
        {error && <p className="ny-error" role="alert">{error}</p>}
        <div className="ny-send">
          <button type="submit" className="game-btn" disabled={sending}>{sending ? 'กำลังส่ง…' : 'ส่งขึ้นบอร์ด'}</button>
          <button type="button" className="game-btn game-btn-secondary" disabled={sending} onClick={() => send(true)}>ส่งแบบไม่ระบุตัวตน</button>
        </div>
        <p className="ny-hint">ส่งได้หลายใบ แบบไม่ระบุตัวตน การ์ดยังขึ้นบอร์ด แต่ไม่แสดงและไม่เก็บชื่อเล่น รูปที่แนบจะขึ้นบอร์ดหลังแอดมินตรวจสอบ</p>
      </form>

      <div className="ny-preview">
        <p className="heart-preview-cap">ตัวอย่างการ์ดของคุณ</p>
        <NoteCard card={preview} placeholder photoEdit={photoEdit} />
      </div>
    </div>
  );
}

// การ์ดที่เครื่องนี้ส่งไปแล้ว (อยู่เหนือฟอร์ม ส่งเพิ่มได้เรื่อย ๆ)
function MyCards({ list, onShowCard, onShowPrize }) {
  const winners = list.filter((entry) => entry.won);
  const waiting = winners.some((entry) => !entry.opcName && !entry.given);
  return (
    <div className={`sheet ny-mine${winners.length ? ' is-won' : ''}`}>
      <div className="ny-mine-text">
        {winners.length > 0 && <h2>คุณคือผู้โชคดี!</h2>}
        {winners.length > 0 && <p>{waiting ? 'อย่าลืมใส่ชื่อ OPC ให้แอดมินนะ' : 'ทักแอดมินใน OPC เพื่อรับรางวัลได้เลย'}</p>}
        <p>ส่งการ์ดไปแล้ว <strong>{list.length}</strong> ใบ ขอบคุณนะ เขียนเพิ่มได้อีกเรื่อย ๆ</p>
      </div>
      <div className="ny-mine-actions">
        {winners.map((entry, i) => (
          <button key={entry.card.id} type="button" className="game-btn" onClick={() => onShowPrize(entry.card.id)}>
            {winners.length > 1 ? `ดูรางวัลของฉัน (${i + 1})` : 'ดูรางวัลของฉัน'}
          </button>
        ))}
        <button type="button" className="game-btn game-btn-secondary" onClick={() => onShowCard(list[0].card.id)}>ดูการ์ดล่าสุดของฉัน</button>
      </div>
    </div>
  );
}

function Board({ board, onMore }) {
  const { cards, next, status } = board;
  return (
    <section aria-labelledby="ny-board-title">
      <h2 className="hand-title" id="ny-board-title">การ์ดจากแฟนคลับ</h2>
      {status === 'error' && !cards.length && <p className="empty-box">ตอนนี้ยังโหลดบอร์ดไม่ได้ ลองใหม่ภายหลัง</p>}
      {status === 'loading' && !cards.length && <p className="empty-box">กำลังโหลดการ์ด…</p>}
      {status === 'ready' && !cards.length && <p className="empty-box">ยังไม่มีการ์ดบนบอร์ด</p>}
      <ul className="ny-board">
        {cards.map((card) => <li key={card.id}><NoteCard card={card} /></li>)}
      </ul>
      {next && (
        <div className="game-actions">
          <button type="button" className="game-btn game-btn-secondary" onClick={onMore} disabled={status === 'loading'}>
            {status === 'loading' ? 'กำลังโหลด…' : 'ดูการ์ดเพิ่ม'}
          </button>
        </div>
      )}
    </section>
  );
}

// ผลจาก server + รหัสการ์ด → รายการที่เก็บในเครื่อง (รูปเก็บแบบที่ตัดแล้ว ไว้บันทึกการ์ดเป็นรูป)
const toEntry = (result, token, photo) => ({ ...result, token, card: { ...normalizeCard(result.card), photo } });

// การ์ดอวยพรปีใหม่: ทำการ์ด ส่งขึ้นบอร์ด (ส่งได้หลายใบ) และบันทึกเป็นรูป
function NewYearPage() {
  const [sent, setSent] = useState(readSent); // ใหม่สุดก่อน
  const [dialog, setDialog] = useState(null); // { kind: 'prize-first' (ปิดแล้วต่อด้วยการ์ด) | 'prize' | 'thanks', id }
  const [mailing, setMailing] = useState(null); // การ์ดที่กำลังเล่นแอนิเมชันใส่ซอง
  const [board, setBoard] = useState({ cards: [], next: null, open: true, status: 'loading' });
  useSnow();

  const loadBoard = async (after) => {
    setBoard((previous) => ({ ...previous, status: 'loading' }));
    try {
      const page = await fetchBoard(after);
      setBoard((previous) => {
        // หน้าแรกโหลดเสร็จหลังกดส่ง: เก็บการ์ดที่เพิ่งส่งไว้ข้างบน ไม่ให้หายไป
        const fresh = new Set(page.cards.map((card) => card.id));
        return { ...page, cards: [...previous.cards.filter((card) => !fresh.has(card.id)), ...page.cards], status: 'ready' };
      });
    } catch (e) {
      setBoard((previous) => ({ ...previous, status: 'error' }));
    }
  };

  const changeSent = (change) => setSent((previous) => {
    const next = change(previous);
    saveSent(next);
    return next;
  });

  useEffect(() => { loadBoard(); }, []);

  // เปิดหน้าใหม่: ถามผลของใบที่กดส่งไว้แต่ยังไม่รู้ผล ใบล่าสุด และใบที่ได้รางวัล (ไม่ถามทุกใบ คนส่งเยอะจะได้ไม่ช้า)
  useEffect(() => {
    const saved = readSent();
    const pending = pendingToken();
    let alive = true;

    if (pending && !saved.some((entry) => entry.token === pending)) {
      fetchMine(pending).then((result) => {
        if (!alive) return;
        if (!result.card) { clearPending(); return; } // ครั้งก่อนส่งไม่ถึง
        const entry = toEntry(result, pending, '');
        changeSent((previous) => addSent(previous, entry));
        setDialog({ kind: entry.won ? 'prize-first' : 'thanks', id: entry.card.id });
      }).catch(() => {});
    }

    saved.forEach((entry, index) => {
      if (index > 0 && !entry.won) return;
      fetchMine(entry.token).then((result) => {
        if (!alive) return;
        if (!result.card) {
          // ใบล่าสุดหาย = แอดมินล้างข้อมูลแล้ว ล้างของในเครื่องทั้งหมด เริ่มใหม่ได้
          if (index === 0) { clearSent(); setSent([]); } else changeSent((previous) => previous.filter((item) => item.token !== entry.token));
          return;
        }
        changeSent((previous) => previous.map((item) => (item.token === entry.token ? toEntry(result, entry.token, item.card.photo) : item)));
      }).catch(() => {});
    });
    return () => { alive = false; };
  }, []);

  const handleSent = (result, photo) => {
    const entry = toEntry(result, result.token, photo);
    changeSent((previous) => addSent(previous, entry));
    // การ์ดบนบอร์ดยังไม่มีรูปจนกว่าแอดมินจะอนุมัติ
    setBoard((previous) => ({
      ...previous,
      cards: [{ ...entry.card, photo: '' }, ...previous.cards.filter((card) => card.id !== entry.card.id)],
    }));
    const first = { kind: entry.won ? 'prize-first' : 'thanks', id: entry.card.id };
    // เล่นแอนิเมชันใส่ซองก่อน แล้วค่อยเปิดป๊อปอัป (คนที่ตั้งลดการเคลื่อนไหวเปิดป๊อปอัปเลย)
    if (prefersMotion()) setMailing({ card: entry.card, then: first });
    else setDialog(first);
  };

  const active = dialog && sent.find((entry) => entry.card.id === dialog.id);
  const saveOpc = (opcName) => changeSent((previous) => previous.map((item) => (item.card.id === active.card.id ? { ...item, opcName } : item)));

  return (
    <section className="section game ny-page">
      <Link to="/game" className="hand-link game-back">← เกมทั้งหมด</Link>
      <header className="heart-hero">
        <p className="heart-kicker ny-kicker">HAPPY NEW YEAR 2027</p>
        <h1 className="page-title">อวยพรปีใหม่</h1>
      </header>

      {sent.length > 0 && (
        <MyCards list={sent} onShowCard={(id) => setDialog({ kind: 'thanks', id })} onShowPrize={(id) => setDialog({ kind: 'prize', id })} />
      )}
      {board.open ? <CardForm onSent={handleSent} /> : <p className="empty-box">ปิดรับการ์ดแล้ว ขอบคุณทุกคนที่ส่งคำอวยพรให้น้องนะ</p>}

      <Board board={board} onMore={() => loadBoard(board.next)} />

      {mailing && <MailAnimation card={mailing.card} onDone={() => { setDialog(mailing.then); setMailing(null); }} />}
      {active && dialog.kind === 'thanks' && <ThanksDialog card={active.card} onClose={() => setDialog(null)} />}
      {active && active.won && (dialog.kind === 'prize' || dialog.kind === 'prize-first') && (
        <PrizeDialog
          sent={active}
          onClose={() => setDialog(dialog.kind === 'prize-first' ? { kind: 'thanks', id: active.card.id } : null)}
          onSaved={saveOpc}
        />
      )}
    </section>
  );
}

export default NewYearPage;
