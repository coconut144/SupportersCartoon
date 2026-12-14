import './Ticket.css';
import React from 'react';
import { Link } from 'react-router-dom';
import { eventDateParts, formatEventDate } from '../data/format';
import { saleOf } from '../data/sale';
import useNow from './useNow';

// แฮชแท็กของงาน (#BNK48ChildrensDay2027) ลิงก์ไปหน้าแฮชแท็กบน Facebook
const hashtagUrl = (tag) => `https://web.facebook.com/hashtag/${encodeURIComponent(tag.replace(/^#/, '').toLowerCase())}`;

// ตั๋วกิจกรรมแปะสมุด: ต้นขั้ววันที่ | รอยปรุ | รายละเอียด + โปสเตอร์
// tone สลับสีต้นขั้ว/เทป, sticker = ข้อความสติกเกอร์วงกลม (ถ้ามี), past = งานที่ผ่านไปแล้ว
// now = เวลาที่ใช้คิดสถานะการจองบัตร (ไว้ใช้ในเทสต์ ปกติใช้นาฬิกาจริง)
function Ticket({ event, tone = 'pink', sticker, past = false, as: Tag = 'div', now }) {
  const { day, month, year, isRange } = eventDateParts(event);
  const clock = useNow();
  const sale = past ? null : saleOf(event, now || clock);
  const selling = sale && sale.phase === 'open';
  // ระหว่างเปิดจอง สติกเกอร์ชวนจองแทน "ไปกัน!"
  const label = sticker && selling ? 'จองเลย!' : sticker;
  // ลิงก์ซื้อบัตรจาก sale.url: เปิดจองเป็นปุ่มเด่น ยังไม่เปิดเป็นลิงก์ธรรมดา ปิดแล้วซ่อน
  const buyLink = sale && sale.phase !== 'closed' && event.sale.url;
  const hasLinks = buyLink || (!past && event.plan) || (event.links && event.links.length > 0);
  return (
    <Tag className={`sheet ticket is-${tone}${past ? ' is-past' : ''}${label ? ' has-sticker' : ''}`}>
      <span className={`tape ${tone === 'sky' ? 'tape-sky tape-right' : 'tape-left'}`} aria-hidden="true" />
      {label && <span className="sticker" aria-hidden="true">{label}</span>}

      <time
        className={`ticket-stub${isRange ? ' is-range' : ''}`}
        dateTime={event.date}
        aria-label={formatEventDate(event)}
      >
        <b aria-hidden="true">{day}</b>
        <span aria-hidden="true">{month}</span>
        <small aria-hidden="true">{year}</small>
      </time>

      <div className="ticket-perf" aria-hidden="true" />

      <div className="ticket-body">
        <div className="ticket-info">
          <strong className="ticket-title">{event.title}</strong>
          {event.location && <p className="ticket-location">{event.location}</p>}
          {sale && <p className={`ticket-sale is-${sale.phase}`}>{sale.text}</p>}
          {event.schedule && (
            <ul className="ticket-schedule">
              {event.schedule.map((slot) => <li key={slot}>{slot}</li>)}
            </ul>
          )}
          {event.note && <p className="ticket-note">{event.note}</p>}
          {event.hashtags && (
            <p className="ticket-tags">
              {event.hashtags.map((tag) => (
                <a key={tag} href={hashtagUrl(tag)} target="_blank" rel="noopener noreferrer">{tag}</a>
              ))}
            </p>
          )}
          {hasLinks && (
            <p className="ticket-links">
              {buyLink && (selling ? (
                <a href={buyLink} className="buy-button" target="_blank" rel="noopener noreferrer">
                  ซื้อบัตร
                </a>
              ) : (
                <a href={buyLink} className="hand-link" target="_blank" rel="noopener noreferrer">ซื้อบัตร</a>
              ))}
              {!past && event.plan && (
                <Link to={`/event/${event.plan.id}`} className="buy-button">ตารางกิจกรรม</Link>
              )}
              {(event.links || []).map((link) => (
                <a key={link.url} href={link.url} className="hand-link" target="_blank" rel="noopener noreferrer">{link.label}</a>
              ))}
            </p>
          )}
        </div>

        {(event.poster || event.images) && (
          <div className="ticket-posters">
            {event.poster && (
              <a href={event.poster} className="ticket-poster" target="_blank" rel="noopener noreferrer">
                <img src={event.poster} alt={`โปสเตอร์ ${event.title}`} loading="lazy" />
              </a>
            )}
            {/* รูปเสริมจากโพสต์อัปเดต (เช่นรูปสินค้า) แปะซ้อนใต้โปสเตอร์ */}
            {(event.images || []).map((image) => (
              <a key={image.src} href={image.src} className="ticket-poster is-extra" target="_blank" rel="noopener noreferrer">
                <img src={image.src} alt={`${image.label} ${event.title}`} loading="lazy" />
              </a>
            ))}
          </div>
        )}
      </div>
    </Tag>
  );
}

export default Ticket;
