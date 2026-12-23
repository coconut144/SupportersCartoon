// ตอนปิดใช้งานตาม src/config/features.json: ไม่มีการ์ดในหน้าเกม ลิงก์เดิมพากลับหน้าเกม และ api ไม่รับการ์ดใหม่
import { render, screen } from '@testing-library/react';
import App from '../App';
import features from './features.json';

const handler = require('../../api/hearts');
const wishes = require('../../api/wishes');

const off = !features.certificate && !features.hearts;

beforeEach(() => window.history.pushState({}, '', '/'));

(off ? test : test.skip)('ปิดทำเกียรติบัตรและ Heart to Heart: ไม่อยู่ในหน้าเกม และเข้าลิงก์เดิมแล้วกลับหน้าเกม', async () => {
  window.history.pushState({}, '', '/game');
  const { unmount } = render(<App />);
  expect(screen.getByRole('link', { name: /น้ำตกไม่ผัก/ })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /ทำเกียรติบัตร/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Heart to Heart/ })).not.toBeInTheDocument();
  unmount();

  for (const path of ['/game/certificate', '/heart']) {
    window.history.pushState({}, '', path);
    const view = render(<App />);
    expect(window.location.pathname).toBe('/game');
    view.unmount();
  }

  window.history.pushState({}, '', '/heart/admin');
  render(<App />);
  expect(screen.getByLabelText('รหัสแอดมิน')).toBeInTheDocument();
  expect(screen.getByText(/ปิดรับการ์ดใหม่แล้ว/)).toBeInTheDocument();
});

(off ? test : test.skip)('ปิด Heart to Heart: api ไม่รับการ์ดใหม่', async () => {
  const res = { headers: {}, setHeader() {}, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
  await handler({ method: 'POST', headers: {}, body: { token: 'a'.repeat(20), name: 'มิว', message: 'สู้ ๆ' } }, res);
  expect(res.statusCode).toBe(403);
  expect(res.body.error).toMatch(/ปิดรับ/);
});

(features.newYear ? test.skip : test)('ปิดอวยพรปีใหม่: ไม่มีในหน้าเกมและท้ายเว็บ ลิงก์ตรงพากลับหน้าเกม และ api ไม่รับการ์ด', async () => {
  window.history.pushState({}, '', '/game');
  const { container, unmount } = render(<App />);
  expect(container).not.toHaveTextContent(/อวยพรปีใหม่|เครดิต/);
  unmount();

  for (const path of ['/game/newyear', '/credits']) {
    window.history.pushState({}, '', path);
    const view = render(<App />);
    expect(window.location.pathname).toBe('/game');
    view.unmount();
  }

  const res = { setHeader() {}, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
  await wishes({ method: 'POST', query: {}, headers: {}, body: { token: 'a'.repeat(20), name: 'มิว', message: 'สวัสดีปีใหม่' } }, res);
  expect(res.statusCode).toBe(403);
});
