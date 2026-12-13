import '../../components/Section.css';
import './Support.css';
import React from 'react';
import channels from '../../data/support.json';
import { BrandIcon } from '../../components/BrandIcon';

// ช่องทางที่มี QR เป็นบัตรเข้ากลุ่มใบใหญ่ด้านบน ส่วนช่องทางที่มีแค่ลิงก์เป็นแถวโลโก้พร้อมชื่อบัญชี
const withQr = channels.filter((channel) => channel.qr);
const linkOnly = channels.filter((channel) => !channel.qr);

// ชื่อที่แสดงใต้โลโก้: ใช้ handle ในไฟล์ข้อมูลถ้ามี (เช่นเพจ Facebook ที่ไม่มี @) ไม่งั้นดึง @... ท้ายคำอธิบาย
const handleOf = (channel) => channel.handle || (channel.description.match(/@\S+$/) || [channel.label])[0];

function QrChannel({ channel }) {
  const [first, ...rest] = channel.title.split(' ');
  return (
    <div className="sheet support-pass">
      <div className="support-pass-main">
        <p className="support-code">LINE OPENCHAT · FREE ENTRY</p>
        <h1 className="page-title support-title">
          <span>{first}</span>{rest.length > 0 && <> <span>{rest.join(' ')}</span></>}
        </h1>
        <p className="support-desc">{channel.description}</p>
        {channel.url && (
          <a href={channel.url} className="btn" target="_blank" rel="noopener noreferrer">
            {channel.label}
          </a>
        )}
      </div>
      <div className="support-perf" aria-hidden="true" />
      <div className="support-qr-wrap">
        <div className="support-qr">
          <span className="tape tape-center support-qr-tape" aria-hidden="true" />
          <img src={channel.qr} alt={`QR code ${channel.description}`} />
        </div>
      </div>
    </div>
  );
}

// โลโก้วงกลมสีแบรนด์ 1 อัน พร้อมชื่อบัญชีด้านล่าง กดได้ทั้งก้อน
function SocialLink({ channel }) {
  const handle = handleOf(channel);
  return (
    <li>
      <a
        href={channel.url}
        className="support-social"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${channel.label} ${handle} (เปิดในแท็บใหม่)`}
      >
        <span className={`support-social-icon brand-circle brand-circle--${channel.title.toLowerCase()}`}>
          <BrandIcon id={channel.title.toLowerCase()} size={28} />
        </span>
        <span className="support-social-handle">{handle}</span>
      </a>
    </li>
  );
}

function Support() {
  return (
    <section className="section">
      {withQr.length === 0 && <h1 className="visually-hidden">Support</h1>}

      {withQr.map((channel) => <QrChannel key={channel.title} channel={channel} />)}

      {linkOnly.length > 0 && (
        <div>
          <h2 className="hand-title">ติดตามบ้านแฟนคลับ</h2>
          <ul className="support-socials">
            {linkOnly.map((channel) => <SocialLink key={channel.title} channel={channel} />)}
          </ul>
        </div>
      )}
    </section>
  );
}

export default Support;
