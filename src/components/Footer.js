import './Footer.css';
import React from 'react';
import { Link } from 'react-router-dom';
import features from '../config/features.json';

const version = process.env.REACT_APP_VERSION;

// เครดิตท้ายเว็บ แก้ชื่อทีมได้ตรงนี้ ปีเปลี่ยนเองตามปีปัจจุบัน
const CREDIT = 'Cartoon BNK48 Fanclub';

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="site-credit">
          <p>
            © {new Date().getFullYear()} · Made with <span className="site-credit-heart" aria-label="love">♡</span> by {CREDIT}
          </p>
          {/* หน้าเครดิตมีแต่ไอคอนของการ์ดอวยพรปีใหม่ จึงเปิดปิดพร้อมกัน (สัญญาอนุญาตบังคับให้มีเมื่อใช้ไอคอน) */}
          {features.newYear && <p><Link to="/credits">เครดิต</Link></p>}
          {version && <p className="site-version">v{version}</p>}
        </div>
      </div>
    </footer>
  );
}

export default Footer;
