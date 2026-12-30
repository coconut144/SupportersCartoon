import '../../components/Section.css';
import './Game.css';
import './NewYear.css';
import React, { useCallback, useEffect, useState } from 'react';
import { STICKERS, request, postJson } from '../../game/newYear';
import { thaiTime } from '../../game/hearts';
import { StickerIcon } from './NewYearParts';

const SESSION_KEY = 'newyear-admin';
const PHOTO_LABELS = { pending: 'รูปรออนุมัติ', approved: 'รูปขึ้นบอร์ดแล้ว', rejected: 'ไม่อนุมัติรูป' };

// เก็บสิทธิ์ไว้แค่ในแท็บนี้ ปิดแท็บแล้วต้องใส่รหัสใหม่ (ตัวรหัสไม่ถูกเก็บ)
const session = {
  read() { try { return window.sessionStorage.getItem(SESSION_KEY) || ''; } catch (e) { return ''; } },
  write(value) {
    try {
      if (value) window.sessionStorage.setItem(SESSION_KEY, value);
      else window.sessionStorage.removeItem(SESSION_KEY);
    } catch (e) { /* เก็บไม่ได้ก็ใช้ได้จนกว่าจะรีเฟรช */ }
  },
};

const messageOf = (error) => (error.message === 'offline' ? 'ต่อ server ไม่ได้ ลองใหม่ภายหลัง' : error.message);

function LoginForm({ onLogin }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!key.trim()) { setError('ใส่รหัสแอดมินก่อนนะ'); return; }
    setBusy(true);
    setError('');
    try {
      onLogin((await postJson('/api/admin/login', { key: key.trim() })).session);
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <form className="sheet heart-form heart-admin-form" onSubmit={handleSubmit}>
      <div className="cert-field">
        <label htmlFor="ny-admin-key">รหัสแอดมิน</label>
        <input
          id="ny-admin-key"
          type="password"
          value={key}
          autoComplete="off"
          onChange={(event) => { setKey(event.target.value); setError(''); }}
        />
      </div>
      <button type="submit" className="game-btn" disabled={busy}>{busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}</button>
      {error && <p className="ny-error" role="alert">{error}</p>}
    </form>
  );
}

// รูปต้องใช้สิทธิ์แอดมินใน header จึงโหลดด้วย fetch แทน src ตรง ๆ
function AdminPhoto({ card, token }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let url = '';
    let alive = true;
    fetch(`/api/admin/photo?id=${card.id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => {
        if (!blob || !alive) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => {});
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [card.id, token]);
  return src ? <img className="ny-admin-photo" src={src} alt={`รูปจาก ${card.name}`} /> : <p className="ny-hint">กำลังโหลดรูป…</p>;
}

function CardRow({ card, token, onAct }) {
  return (
    <li className={card.hidden ? 'is-hidden' : undefined}>
      <span className="ny-admin-seq">{card.seq}</span>
      <div className="ny-admin-text">
        <p><strong>{card.name}</strong> {STICKERS[card.sticker] && <StickerIcon index={card.sticker} label={STICKERS[card.sticker].label} />}</p>
        <p>{card.message}</p>
        {card.photoStatus !== 'none' && <AdminPhoto card={card} token={token} />}
        <p className="ny-hint">
          {[thaiTime(card.createdAt), PHOTO_LABELS[card.photoStatus], card.hidden && 'ซ่อนอยู่'].filter(Boolean).join(' · ')}
        </p>
      </div>
      <div className="ny-admin-actions">
        <button type="button" className="look-choice" onClick={() => onAct('hide', { id: card.id, hidden: !card.hidden })}>
          {card.hidden ? 'แสดงการ์ด' : 'ซ่อนการ์ด'}
        </button>
        {card.photoStatus !== 'none' && card.photoStatus !== 'approved' && (
          <button type="button" className="look-choice" onClick={() => onAct('photo', { id: card.id, status: 'approved' })}>อนุมัติรูป</button>
        )}
        {card.photoStatus !== 'none' && card.photoStatus !== 'rejected' && (
          <button type="button" className="look-choice" onClick={() => onAct('photo', { id: card.id, status: 'rejected' })}>
            {card.photoStatus === 'approved' ? 'เอารูปออกจากบอร์ด' : 'ไม่อนุมัติรูป'}
          </button>
        )}
      </div>
    </li>
  );
}

// ผู้โชคดี 1 ลำดับ: ยังไม่มีคนได้ก็บอกว่ายังไม่มีผู้โชคดี
function WinnerPanel({ winner, onAct }) {
  const { seq, prizeName, card, opcName, givenAt } = winner;
  return (
    <div className="sheet">
      <h2>ผู้โชคดีคนที่ {seq}</h2>
      <p className="ny-hint">{prizeName}</p>
      {!card ? <p>ยังไม่มีผู้โชคดี</p> : (
        <>
          <p className="ny-admin-big">{opcName || (givenAt ? 'ไม่มีชื่อ OPC' : 'ยังไม่ได้กรอกชื่อ OPC')}</p>
          <p><strong>{card.name}</strong><br />{card.message}</p>
          <p className="ny-hint">
            {givenAt ? `มอบแล้วเมื่อ ${thaiTime(givenAt)}` : `ส่งการ์ดเมื่อ ${thaiTime(card.createdAt)} · เทียบชื่อ OPC กับคนที่ทักมาก่อนมอบ`}
          </p>
          <div className="ny-admin-actions">
            <button type="button" className={`game-btn${givenAt ? ' game-btn-secondary' : ''}`} onClick={() => onAct('given', { seq, given: !givenAt })}>
              {givenAt ? 'ยกเลิกการบันทึก' : 'บันทึกว่ามอบแล้ว'}
            </button>
            {givenAt && opcName && (
              <button
                type="button"
                className="game-btn game-btn-secondary"
                onClick={() => { if (window.confirm('ลบชื่อ OPC ออกจากระบบ? ลบแล้วเอาคืนไม่ได้')) onAct('forget', { seq }); }}
              >
                ลบชื่อ OPC
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// หน้าแอดมิน (ไม่มีลิงก์จากหน้าแฟนคลับ) server ตรวจสิทธิ์ทุกคำขอ
function NewYearAdmin() {
  const [token, setToken] = useState(session.read);
  const [overview, setOverview] = useState(null);
  const [list, setList] = useState({ cards: [], next: null });
  const [pendingOnly, setPendingOnly] = useState(false);
  const [error, setError] = useState('');

  const changeToken = (value) => { session.write(value); setToken(value); setError(''); };

  const handleError = useCallback((e) => {
    if (e.status === 401) { session.write(''); setToken(''); }
    setError(e.status === 401 ? 'หมดเวลาแล้ว ใส่รหัสอีกครั้ง' : messageOf(e));
  }, []);

  const get = useCallback((path) => request(`/api/admin/${path}`, { headers: { Authorization: `Bearer ${token}` } }), [token]);

  const refresh = useCallback(async () => {
    try {
      const [nextOverview, nextList] = await Promise.all([get('overview'), get(`wishes${pendingOnly ? '?pending=1' : ''}`)]);
      setOverview(nextOverview);
      setList(nextList);
      setError('');
    } catch (e) {
      handleError(e);
    }
  }, [get, pendingOnly, handleError]);

  useEffect(() => { if (token) refresh(); }, [token, refresh]);

  const more = async () => {
    try {
      const page = await get(`wishes?after=${list.next}`);
      setList((previous) => ({ cards: [...previous.cards, ...page.cards], next: page.next }));
    } catch (e) {
      handleError(e);
    }
  };

  const act = async (action, body) => {
    try {
      const result = await postJson(`/api/admin/${action}`, body, { Authorization: `Bearer ${token}` });
      if (result.id) {
        setList((previous) => ({ ...previous, cards: previous.cards.map((card) => (card.id === result.id ? { ...card, ...result } : card)) }));
        setOverview(await get('overview'));
      } else {
        setOverview(result);
      }
      setError('');
    } catch (e) {
      handleError(e);
    }
  };

  return (
    <section className="section game ny-page">
      <header className="heart-hero">
        <p className="heart-kicker">NEW YEAR · ADMIN</p>
        <h1 className="visually-hidden">หลังบ้านอวยพรปีใหม่</h1>
      </header>
      {error && <p className="ny-error" role="alert">{error}</p>}

      {!token && <LoginForm onLogin={changeToken} />}
      {token && overview && (
        <>
          {overview.missing.length > 0 && <p className="empty-box">ยังไม่ได้ตั้งค่า: {overview.missing.join(', ')}</p>}
          {/* แถบสรุปเต็มความกว้าง: จำนวนทางซ้าย สถานะเปิด/ปิดรับอยู่มุมขวาเหนือสองปุ่ม แล้วผู้โชคดีทุกคนเรียงในแถวเดียวกัน */}
          <div className="sheet ny-admin-summary">
            <div className="ny-admin-count">
              <h2>คนส่งแล้ว</h2>
              <p className="ny-admin-big">{overview.total.toLocaleString('th-TH')}</p>
            </div>
            <div className="ny-admin-side">
              <p className={`ny-admin-status${overview.open ? ' is-open' : ''}`}>{overview.open ? 'กำลังเปิดรับการ์ด' : 'ปิดรับการ์ดแล้ว'}</p>
              <div className="ny-admin-actions">
                <button type="button" className="game-btn game-btn-secondary" onClick={() => act('open', { open: !overview.open })}>
                  {overview.open ? 'ปิดรับการ์ด' : 'เปิดรับการ์ด'}
                </button>
                <button type="button" className="game-btn game-btn-secondary" onClick={() => changeToken('')}>ออกจากระบบ</button>
              </div>
            </div>
          </div>
          {overview.winners.length > 0 && (
            <div className="ny-admin-winners" style={{ '--count': overview.winners.length }}>
              {overview.winners.map((winner) => <WinnerPanel key={winner.seq} winner={winner} onAct={act} />)}
            </div>
          )}

          <div className="sheet ny-admin-list">
            <h2>การ์ดทั้งหมด</h2>
            <div className="chips">
              <button type="button" className="chip" aria-pressed={!pendingOnly} onClick={() => setPendingOnly(false)}>ทั้งหมด</button>
              <button type="button" className="chip" aria-pressed={pendingOnly} onClick={() => setPendingOnly(true)}>
                รูปรออนุมัติ ({overview.pendingPhotos})
              </button>
              <button type="button" className="chip" onClick={refresh}>โหลดใหม่</button>
            </div>
            <ol>
              {list.cards.map((card) => <CardRow key={card.id} card={card} token={token} onAct={act} />)}
            </ol>
            {!list.cards.length && <p className="ny-hint">ไม่มีการ์ด</p>}
            {list.next && <button type="button" className="game-btn game-btn-secondary" onClick={more}>ดูเพิ่ม</button>}
          </div>
        </>
      )}
    </section>
  );
}

export default NewYearAdmin;
