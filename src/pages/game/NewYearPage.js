import '../../components/Section.css';
import './Game.css';
import './NewYear.css';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  NAME_MAX, MESSAGE_MAX, COLORS, STICKERS, EMPTY_DRAFT, countChars, pickSuggestion, normalizeCard,
  readDevice, readSent, saveSent, clearSent, markPending, clearPending, hasPending,
  fetchBoard, fetchMine, buildSubmission, sendCard, shrinkPhoto,
} from '../../game/newYear';
import { Picker } from './HeartPage';
import { NoteCard, StickerIcon, ThanksDialog, PrizeDialog, MailAnimation, prefersMotion, useTurnstile } from './NewYearParts';

const COLOR_OPTIONS = COLORS.map((color, index) => ({ value: index, name: color.label, style: { background: color.bg } }));
const STICKER_OPTIONS = STICKERS.map(({ path, label }, index) => ({ value: index, name: label, text: path ? <StickerIcon index={index} /> : 'ไม่ติด' }));

// หิมะตกเฉพาะตอนอยู่หน้านี้ (ธีมคริสต์มาสของทั้งเว็บหมดสิ้นเดือนธันวาคม)
function useSnow() {
  useEffect(() => {
    document.documentElement.classList.add('is-snowing');
    return () => document.documentElement.classList.remove('is-snowing');
  }, []);
}

// ฟอร์มทำการ์ด onSent(ผลจาก server, รูปที่แนบ)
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
      update('photo')(await shrinkPhoto(file));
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
    markPending();
    try {
      const result = await sendCard(buildSubmission(readDevice(), draft, anonymous, answer));
      onSent(result, draft.photo);
    } catch (e) {
      // server ตอบว่าไม่รับ = ยังไม่ได้บันทึก ส่วนเน็ตหลุดหรือระบบขัดข้องอาจบันทึกไปแล้ว ให้ถามผลอีกทีตอนเปิดหน้าใหม่
      if (e.status && e.status < 500) clearPending();
      setError(e.message === 'offline' ? 'ส่งไม่ถึง ลองกดส่งอีกครั้ง การ์ดจะไม่ขึ้นซ้ำ' : e.message);
      setSending(false);
    }
  };

  const preview = { ...draft, id: '' };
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

        <div className="ny-photo">
          <span className="heart-picker-label" id="ny-photo-label">รูป (ไม่บังคับ)</span>
          {draft.photo && <img src={draft.photo} alt="รูปที่แนบ" />}
          <label className="ny-photo-pick">
            {draft.photo ? 'เปลี่ยนรูป' : 'แนบรูป'}
            <input type="file" accept="image/*" aria-describedby="ny-photo-label" onChange={handlePhoto} />
          </label>
          {draft.photo && <button type="button" className="look-choice" onClick={() => update('photo')('')}>เอารูปออก</button>}
        </div>

        <Picker label="สีกระดาษ" options={COLOR_OPTIONS} value={draft.color} onChange={update('color')} className="heart-swatch" />
        <Picker label="สติกเกอร์" options={STICKER_OPTIONS} value={draft.sticker} onChange={update('sticker')} className="ny-sticker-choice" />

        <div ref={turnstile.box} />
        {error && <p className="ny-error" role="alert">{error}</p>}
        <div className="ny-send">
          <button type="submit" className="game-btn" disabled={sending}>{sending ? 'กำลังส่ง…' : 'ส่งขึ้นบอร์ด'}</button>
          <button type="button" className="game-btn game-btn-secondary" disabled={sending} onClick={() => send(true)}>ส่งแบบไม่ระบุตัวตน</button>
        </div>
        <p className="ny-hint">แบบไม่ระบุตัวตน การ์ดยังขึ้นบอร์ด แต่ไม่แสดงและไม่เก็บชื่อเล่น รูปที่แนบจะขึ้นบอร์ดหลังแอดมินตรวจสอบ</p>
      </form>

      <div className="ny-preview">
        <p className="heart-preview-cap">ตัวอย่างการ์ดของคุณ</p>
        <NoteCard card={preview} placeholder />
      </div>
    </div>
  );
}

function SentPanel({ sent, onShowCard, onShowPrize }) {
  return (
    <div className="ny-studio">
      <div className="sheet ny-form ny-sent">
        <span className="tape tape-center" aria-hidden="true" />
        {sent.won ? (
          <>
            <h2>คุณคือผู้โชคดี!</h2>
            <p>{sent.opcName || sent.given ? 'ทักแอดมินใน OPC เพื่อรับรางวัลได้เลย' : 'อย่าลืมใส่ชื่อ OPC ให้แอดมินนะ'}</p>
            <button type="button" className="game-btn" onClick={onShowPrize}>ดูรางวัลของฉัน</button>
          </>
        ) : (
          <>
            <h2>{sent.card.anonymous ? 'ขอบคุณนะ' : 'ส่งการ์ดแล้ว ขอบคุณนะ'}</h2>
            <p>เครื่องนี้ส่งการ์ดไปแล้ว ส่งได้คนละ 1 ครั้ง</p>
          </>
        )}
        <button type="button" className={`game-btn${sent.won ? ' game-btn-secondary' : ''}`} onClick={onShowCard}>ดูการ์ดของฉัน</button>
      </div>
      <div className="ny-preview">
        <NoteCard card={sent.card} />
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

const withPhoto = (result, photo) => ({ ...result, card: { ...normalizeCard(result.card), photo } });

// การ์ดอวยพรปีใหม่: ทำการ์ด ส่งขึ้นบอร์ด และบันทึกเป็นรูป
function NewYearPage() {
  const [sent, setSent] = useState(readSent);
  const [dialog, setDialog] = useState(null); // 'prize-first' (ปิดแล้วต่อด้วยการ์ด) | 'prize' | 'thanks'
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

  const accept = (result, photo) => {
    const next = withPhoto(result, photo);
    saveSent(next);
    setSent(next);
    return next;
  };

  useEffect(() => { loadBoard(); }, []);

  // เคยส่งแล้ว หรือกดส่งไว้แต่ยังไม่รู้ผล: ถามผลล่าสุดจาก server
  useEffect(() => {
    const saved = readSent();
    const pending = hasPending();
    if (!saved && !pending) return undefined;
    let alive = true;
    fetchMine(readDevice()).then((result) => {
      if (!alive) return;
      if (!result.card) { // แอดมินล้างข้อมูลแล้ว หรือครั้งก่อนส่งไม่ถึง
        clearSent();
        setSent(null);
        return;
      }
      const next = accept(result, saved ? saved.card.photo : '');
      if (!saved) setDialog(next.won ? 'prize-first' : 'thanks');
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const handleSent = (result, photo) => {
    const next = accept(result, photo);
    // การ์ดบนบอร์ดยังไม่มีรูปจนกว่าแอดมินจะอนุมัติ
    setBoard((previous) => ({
      ...previous,
      cards: [{ ...next.card, photo: '' }, ...previous.cards.filter((card) => card.id !== next.card.id)],
    }));
    const firstDialog = next.won ? 'prize-first' : 'thanks';
    // เล่นแอนิเมชันใส่ซองก่อน แล้วค่อยเปิดป๊อปอัป (คนที่ตั้งลดการเคลื่อนไหวเปิดป๊อปอัปเลย)
    if (prefersMotion()) setMailing({ card: next.card, then: firstDialog });
    else setDialog(firstDialog);
  };

  return (
    <section className="section game ny-page">
      <Link to="/game" className="hand-link game-back">← เกมทั้งหมด</Link>
      <header className="heart-hero">
        <p className="heart-kicker ny-kicker">HAPPY NEW YEAR 2027</p>
        <h1 className="page-title">อวยพรปีใหม่</h1>
      </header>

      {sent && <SentPanel sent={sent} onShowCard={() => setDialog('thanks')} onShowPrize={() => setDialog('prize')} />}
      {!sent && board.open && <CardForm onSent={handleSent} />}
      {!sent && !board.open && <p className="empty-box">ปิดรับการ์ดแล้ว ขอบคุณทุกคนที่ส่งคำอวยพรให้น้องนะ</p>}

      <Board board={board} onMore={() => loadBoard(board.next)} />

      {mailing && <MailAnimation card={mailing.card} onDone={() => { setDialog(mailing.then); setMailing(null); }} />}
      {sent && dialog === 'thanks' && <ThanksDialog card={sent.card} onClose={() => setDialog(null)} />}
      {sent && sent.won && (dialog === 'prize' || dialog === 'prize-first') && (
        <PrizeDialog
          sent={sent}
          onClose={() => setDialog(dialog === 'prize-first' ? 'thanks' : null)}
          onSaved={(opcName) => { const next = { ...sent, opcName }; saveSent(next); setSent(next); }}
        />
      )}
    </section>
  );
}

export default NewYearPage;
