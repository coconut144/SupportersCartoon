import '../../components/Section.css';
import './Credits.css';
import React from 'react';
import { STICKERS, STICKER_COLOR } from '../../game/newYearStickers';

const LICENSE_URL = 'https://creativecommons.org/licenses/by/3.0/';
const icons = STICKERS.filter((sticker) => sticker.source);

// หน้าเครดิต (ลิงก์จากท้ายเว็บ): งานของคนอื่นที่สัญญาอนุญาตกำหนดให้ระบุชื่อผู้สร้าง
function Credits() {
  return (
    <section className="section">
      <h1 className="page-title">Credits</h1>
      <div className="sheet credits">
        <h2>สติกเกอร์ในการ์ดอวยพรปีใหม่</h2>
        <p>
          ไอคอนจาก <a href="https://game-icons.net" target="_blank" rel="noreferrer">game-icons.net</a> ใช้ภายใต้{' '}
          <a href={LICENSE_URL} target="_blank" rel="noreferrer">CC BY 3.0</a> โดยเปลี่ยนสีจากต้นฉบับ
        </p>
        <ul>
          {icons.map(({ path, source }) => (
            <li key={source.url}>
              <svg viewBox="0 0 512 512" aria-hidden="true"><path fill={STICKER_COLOR} d={path} /></svg>
              <span><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a> โดย {source.author}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default Credits;
