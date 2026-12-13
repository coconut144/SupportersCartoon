import './Splash.css';
import React, { useEffect, useState } from 'react';
import MaskRise from './MaskRise';

const SEEN_KEY = 'splash-seen';
const SHOW_MS = 1900; // เวลาที่แสดงก่อนเริ่มเลื่อนออก
const LEAVE_MS = 600; // เวลาเลื่อนออก (ต้องตรงกับ .splash.is-leaving ใน Splash.css)

// แสดงครั้งแรกที่เข้าเว็บในแต่ละแท็บ รีเฟรชหรือกดเมนูไปหน้าอื่นจะไม่ขึ้นซ้ำ
// คนที่ตั้งค่า "ลดการเคลื่อนไหว" ในเครื่องจะไม่เห็นหน้านี้
function shouldShow() {
  try {
    if (window.sessionStorage.getItem(SEEN_KEY)) return false;
  } catch (e) {
    // อ่านไม่ได้ก็แสดงตามปกติ
  }
  const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return !reduce;
}

// หน้าโหลดเข้าสู่เว็บ: โลโก้ Cartoon ขึ้นทีละตัวอักษร (Mask Rise) แล้วทั้งหน้าเลื่อนขึ้นเผยเว็บด้านล่าง
// เว็บโหลดอยู่ด้านหลังตลอด หน้านี้แค่ทับไว้ แตะเพื่อข้ามได้
function Splash() {
  const [state, setState] = useState(() => (shouldShow() ? 'show' : 'gone'));

  // จำว่าเห็นแล้ว (ทำใน effect ไม่ทำตอนคำนวณ state เพราะ React อาจคำนวณซ้ำ)
  useEffect(() => {
    try {
      window.sessionStorage.setItem(SEEN_KEY, '1');
    } catch (e) {
      // เก็บไม่ได้ก็ขึ้นอีกครั้งรอบหน้า
    }
  }, []);

  useEffect(() => {
    if (state === 'show') {
      const timer = setTimeout(() => setState('leaving'), SHOW_MS);
      return () => clearTimeout(timer);
    }
    if (state === 'leaving') {
      const timer = setTimeout(() => setState('gone'), LEAVE_MS);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [state]);

  if (state === 'gone') return null;
  return (
    <div
      className={`splash${state === 'leaving' ? ' is-leaving' : ''}`}
      aria-hidden="true"
      data-testid="splash"
      onClick={() => setState('leaving')}
    >
      <div className="splash-logo">
        <MaskRise as="p" by="char" text="Cartoon" step={60} className="splash-name" />
        <p className="splash-tag">♡ fan site</p>
      </div>
      <span className="splash-tape" />
    </div>
  );
}

export default Splash;
