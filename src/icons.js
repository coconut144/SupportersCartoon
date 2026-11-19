import React from 'react';

// ไอคอนเส้นที่ใช้ในปุ่มและการ์ด สีตามตัวหนังสือ
const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const ArrowRight = () => (
  <svg {...base}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export const MusicNote = () => (
  <svg {...base} width={24} height={24}><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></svg>
);

export const Camera = () => (
  <svg {...base} width={24} height={24}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" /></svg>
);

export const ThumbUp = () => (
  <svg {...base} width={24} height={24}><path d="M7 10v11H4V10h3zM7 10l4-7a2.5 2.5 0 0 1 3 3l-1 4h5.5a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 17.1 21H7" /></svg>
);

export const Cross = () => (
  <svg {...base} width={24} height={24}><path d="M5 5l14 14M19 5L5 19" /></svg>
);
