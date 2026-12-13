// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// react-router v7 ใช้ TextEncoder ซึ่ง jsdom ของ Jest ใน react-scripts ไม่มีให้
import { TextEncoder, TextDecoder } from 'util';
Object.assign(global, { TextEncoder, TextDecoder });

// jsdom ไม่มี window.scrollTo จริง (เรียกแล้วขึ้น "Not implemented") ให้เป็นฟังก์ชันว่างไว้ เทสต์ที่ต้องเช็กค่อย spy ทับ
window.scrollTo = () => {};
