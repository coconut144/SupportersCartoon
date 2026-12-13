import '../../components/Section.css';
import './Gallery.css';
import React from 'react';

// หน้าแกลเลอรีรูปน้องการ์ตูน ตอนนี้ยังไม่มีรูป แสดงเป็นป้าย Coming Soon ไปก่อน
// กรอบรูปเปล่า 3 ใบเป็นแค่ของตกแต่ง
function Gallery() {
  return (
    <section className="section">
      <h1 className="page-title">Gallery</h1>
      <div className="sheet gallery-soon">
        <span className="tape tape-center" aria-hidden="true" />
        <div className="gallery-soon-frames" aria-hidden="true">
          <span className="gallery-soon-frame" />
          <span className="gallery-soon-frame" />
          <span className="gallery-soon-frame" />
        </div>
        <p className="gallery-soon-title">Coming Soon</p>
      </div>
    </section>
  );
}

export default Gallery;
