import './Section.css';
import './Support.css';
import React from 'react';
import socials from './data/socials.json';
import { LinkChannel } from './Support';

// หน้าช่องทางการติดตาม: ช่องทางของน้องการ์ตูน ใช้การ์ดแบบเดียวกับหน้าซัพพอร์ต
// แก้ข้อความ ชื่อบัญชี และลิงก์ได้ที่ src/data/socials.json
function Follow() {
  return (
    <section className="section">
      <h1 className="page-title">ช่องทางการติดตาม</h1>
      <div className="support-row follow-row">
        {socials.map((channel, index) => (
          <LinkChannel key={channel.title} channel={channel} tone={index % 2 ? 'sky' : 'pink'} />
        ))}
      </div>
    </section>
  );
}

export default Follow;
