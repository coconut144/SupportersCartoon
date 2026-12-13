import './FollowLinks.css';
import React from 'react';
import socials from '../../data/socials.json';
import { BrandIcon } from '../../components/BrandIcon';

// ลิงก์บัญชีของน้องอยู่ใน src/data/socials.json
// ชื่อบัญชีดึงจาก @... ท้ายคำอธิบาย สีไอคอนเป็นสีประจำแบรนด์ตาม id
const SOCIALS = socials.map((channel) => ({
  id: channel.name.toLowerCase(),
  name: channel.name,
  handle: (channel.description.match(/@\S+$/) || [''])[0],
  url: channel.url,
}));

// แถบปุ่มติดตามใน Hero: ข้อความ "Official Socials ♡" กำกับว่าเป็นบัญชีทางการของน้อง
// ปุ่มวงกลมสีแบรนด์ไม่มีกรอบ ชี้หรือกด Tab แล้วขึ้นป้ายชื่อบัญชีเหนือปุ่ม
export default function FollowLinks({ items = SOCIALS, label = 'ช่องทางการติดตาม' }) {
  return (
    <nav className="follow-links" aria-label={label}>
      <p className="follow-links__label" aria-hidden="true">
        Official Socials <span className="follow-links__heart">♡</span>
      </p>
      <ul className="follow-links__list">
        {items.map((s) => (
          <li key={s.id}>
            <a
              className={`follow-pill brand-circle brand-circle--${s.id}`}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${s.name} ${s.handle} (เปิดในแท็บใหม่)`}
            >
              <BrandIcon id={s.id} />
              <span className="follow-pill__tip" aria-hidden="true">{s.handle}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
