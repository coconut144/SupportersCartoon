import { webcrypto } from 'crypto';
import { render, screen, within, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NewYearPage from './NewYearPage';
import NewYearAdmin from './NewYearAdmin';
import GameHub from './GameHub';
import {
  SUGGESTIONS, MESSAGE_MAX, STICKERS, pickSuggestion, countChars, canDownload, drawCard, readSent, wrapWish,
} from '../../game/newYear';

const CARD = { id: 'mine', name: 'มิว', message: 'สวัสดีปีใหม่', color: 1, sticker: 4, anonymous: false };
// เทสต์ตอนเปิดใช้งาน (ตอนปิดดูที่ src/config/features.test.js)
jest.mock('../../config/features.json', () => ({ certificate: false, hearts: false, newYear: true }));

let routes; // { 'GET /api/...': body หรือ { status, body } }
let calls;

// jsdom ของ react-scripts ไม่มี crypto ที่เบราว์เซอร์จริงมีทุกตัว
beforeAll(() => { Object.defineProperty(global, 'crypto', { value: webcrypto, configurable: true }); });

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  calls = [];
  routes = { 'GET /api/wishes': { cards: [], next: null, open: true } };
  global.fetch = jest.fn(async (url, options = {}) => {
    const key = `${options.method || 'GET'} ${url}`;
    calls.push({ key, body: options.body && JSON.parse(options.body), headers: options.headers });
    const found = routes[key];
    if (!found) throw new Error(`offline ${key}`);
    const { status = 200, body = found } = found;
    return { ok: status < 400, status, json: async () => body };
  });
});

afterEach(() => { delete global.fetch; jest.restoreAllMocks(); });

const open = (page = <NewYearPage />) => render(<MemoryRouter>{page}</MemoryRouter>);
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name) => fireEvent.click(screen.getByRole('button', { name }));

test('หน้าเกมมีเมนูอวยพรปีใหม่เป็นใบที่ 5', () => {
  open(<GameHub />);
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(5);
  expect(links[4]).toHaveAttribute('href', '/game/newyear');
  expect(within(links[4]).getByText('อวยพรปีใหม่')).toBeInTheDocument();
});

test('ข้อความสุ่มยาวไม่เกินกำหนด และสุ่มซ้ำไม่ได้ข้อเดิม', () => {
  SUGGESTIONS.forEach((text) => expect(countChars(text)).toBeLessThanOrEqual(MESSAGE_MAX));
  expect(pickSuggestion(() => 0, SUGGESTIONS[0])).toBe(SUGGESTIONS[1]);
});

test('ตัวอย่างการ์ดเปลี่ยนตามที่พิมพ์และสติกเกอร์ที่เลือก ข้อความเป็นข้อความล้วน', async () => {
  const { container } = open();
  await screen.findByText('ยังไม่มีการ์ดบนบอร์ด');
  type('ชื่อเล่น', 'มิว');
  type('คำอวยพร', '<img src=x> สวัสดี');
  fireEvent.click(screen.getByRole('radio', { name: 'ต้นคริสต์มาส' }));
  const note = container.querySelector('.ny-preview .ny-note');
  expect(note).toHaveTextContent('<img src=x> สวัสดี');
  expect(note.querySelector('img')).toBeNull();
  expect(within(note).getByRole('img', { name: 'ต้นคริสต์มาส' })).toBeInTheDocument();
  expect(screen.getByText('18/140')).toBeInTheDocument();
});

test('ต้องกรอกชื่อและข้อความก่อนส่ง แบบไม่ระบุตัวตนไม่ต้องมีชื่อ', async () => {
  routes['POST /api/wishes'] = { card: { ...CARD, name: 'ไม่ระบุตัวตน', anonymous: true }, won: false };
  open();
  press('ส่งขึ้นบอร์ด');
  expect(screen.getByRole('alert')).toHaveTextContent('ใส่ชื่อเล่นก่อน');
  type('ชื่อเล่น', 'ชื่อลับ');
  press('ส่งขึ้นบอร์ด');
  expect(screen.getByRole('alert')).toHaveTextContent('เขียนคำอวยพรก่อนนะ');
  type('คำอวยพร', 'สวัสดีปีใหม่');
  press('ส่งแบบไม่ระบุตัวตน');
  expect(await screen.findByRole('dialog')).toHaveTextContent('ขอบคุณนะ');
  const sentBody = calls.find((c) => c.key === 'POST /api/wishes').body;
  expect(JSON.stringify(sentBody)).not.toContain('ชื่อลับ');
  expect(JSON.stringify({ ...window.localStorage })).not.toContain('ชื่อลับ');
});

test('ส่งสำเร็จแล้วเล่นแอนิเมชันใส่ซองก่อน จบแล้วค่อยเปิดป๊อปอัป (ลดการเคลื่อนไหวแล้วข้ามไปเลย)', async () => {
  routes['POST /api/wishes'] = { card: CARD, won: false };
  window.matchMedia = jest.fn(() => ({ matches: false }));
  try {
    const { container } = open();
    type('ชื่อเล่น', 'มิว');
    type('คำอวยพร', 'สวัสดีปีใหม่');
    press('ส่งขึ้นบอร์ด');
    expect(await screen.findByText('ส่งการ์ดถึงน้องการ์ตูนแล้ว')).toBeInTheDocument();
    expect(container.querySelector('.ny-mail-card .ny-note')).toHaveTextContent('สวัสดีปีใหม่');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.animationEnd(container.querySelector('.ny-mail-stage'));
    expect(await screen.findByRole('dialog')).toHaveTextContent('ส่งการ์ดแล้ว ขอบคุณนะ');
    expect(container.querySelector('.ny-mail')).toBeNull();
  } finally {
    delete window.matchMedia;
  }
});

test('คนทั่วไปส่งแล้วเห็นการ์ดตัวเอง ไม่มีคำว่ารางวัล และส่งซ้ำไม่ได้', async () => {
  routes['POST /api/wishes'] = { card: CARD, won: false };
  const { container, unmount } = open();
  type('ชื่อเล่น', 'มิว');
  type('คำอวยพร', 'สวัสดีปีใหม่');
  press('ส่งขึ้นบอร์ด');
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toHaveTextContent('ส่งการ์ดแล้ว ขอบคุณนะ');
  expect(container).not.toHaveTextContent(/รางวัล|โชคดี/);
  fireEvent.click(within(dialog).getByRole('button', { name: 'ปิด' }));
  expect(screen.queryByLabelText('ชื่อเล่น')).not.toBeInTheDocument();
  expect(container.querySelectorAll('.ny-board .ny-note')).toHaveLength(1);
  unmount();

  routes['GET /api/wishes?mine=1'] = { card: CARD, won: false };
  open();
  expect(screen.getByText('เครื่องนี้ส่งการ์ดไปแล้ว ส่งได้คนละ 1 ครั้ง')).toBeInTheDocument();
  press('ดูการ์ดของฉัน');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('ผู้โชคดีเห็นรางวัลก่อน กรอกชื่อ OPC แล้วจึงเห็นการ์ด และเปิดกลับมาได้หลังรีเฟรช', async () => {
  const won = { card: CARD, won: true, claimToken: 'claim', prize: 'ของรางวัลทดสอบ', opcName: '', given: false };
  routes['POST /api/wishes'] = won;
  routes['POST /api/prize/contact'] = { opcName: 'มะปราง' };
  const { unmount } = open();
  type('ชื่อเล่น', 'มิว');
  type('คำอวยพร', 'สวัสดีปีใหม่');
  press('ส่งขึ้นบอร์ด');
  expect(await screen.findByRole('heading', { name: 'ยินดีด้วย!' })).toBeInTheDocument();
  expect(screen.getByText('ของรางวัลทดสอบ')).toBeInTheDocument();
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'ปิด' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('ส่งการ์ดแล้ว ขอบคุณนะ');
  unmount();

  routes['GET /api/wishes?mine=1'] = won;
  open();
  await waitFor(() => expect(calls.some((c) => c.key === 'GET /api/wishes?mine=1')).toBe(true));
  press('ดูรางวัลของฉัน');
  type('ชื่อ OPC', 'มะปราง');
  press('ส่งให้แอดมิน');
  expect(await screen.findByText(/ส่งให้แอดมินแล้ว/)).toHaveTextContent('มะปราง');
  expect(calls.find((c) => c.key === 'POST /api/prize/contact').body).toEqual({ claimToken: 'claim', opcName: 'มะปราง' });
  expect(readSent().opcName).toBe('มะปราง');
  press('แก้ไข');
  expect(screen.getByLabelText('ชื่อ OPC')).toHaveValue('มะปราง');
});

test('เน็ตหลุดหลังกดส่ง: ลองใหม่ด้วยรหัสเครื่องเดิม หรือเปิดหน้าใหม่แล้วได้ผลเอง', async () => {
  const { unmount } = open();
  type('ชื่อเล่น', 'มิว');
  type('คำอวยพร', 'สวัสดีปีใหม่');
  press('ส่งขึ้นบอร์ด');
  expect(await screen.findByText(/ส่งไม่ถึง/)).toBeInTheDocument();
  press('ส่งขึ้นบอร์ด');
  await waitFor(() => expect(calls.filter((c) => c.key === 'POST /api/wishes')).toHaveLength(2));
  const [first, second] = calls.filter((c) => c.key === 'POST /api/wishes');
  expect(second.body.token).toBe(first.body.token);
  await screen.findByText(/ส่งไม่ถึง/);
  unmount();

  routes['GET /api/wishes?mine=1'] = { card: CARD, won: true, claimToken: 'claim', prize: 'ของรางวัลทดสอบ', opcName: '' };
  open();
  expect(await screen.findByRole('heading', { name: 'ยินดีด้วย!' })).toBeInTheDocument();
});

test('แอดมินล้างข้อมูลแล้ว เครื่องที่เคยส่งกลับมาทำการ์ดใหม่ได้', async () => {
  window.localStorage.setItem('newyear-sent', JSON.stringify({ card: CARD, won: false }));
  routes['GET /api/wishes?mine=1'] = { card: null, won: false };
  open();
  expect(await screen.findByLabelText('ชื่อเล่น')).toBeInTheDocument();
});

test('ปิดรับการ์ดแล้วไม่เห็นฟอร์ม แต่ยังดูบอร์ดและโหลดเพิ่มได้', async () => {
  routes['GET /api/wishes'] = { cards: [{ ...CARD, id: 'a', message: 'ใบแรก' }], next: 'a', open: false };
  routes['GET /api/wishes?after=a'] = { cards: [{ ...CARD, id: 'b', message: 'ใบสอง' }], next: null, open: false };
  open();
  expect(await screen.findByText(/ปิดรับการ์ดแล้ว/)).toBeInTheDocument();
  press('ดูการ์ดเพิ่ม');
  expect(await screen.findByText('ใบสอง')).toBeInTheDocument();
  expect(screen.getByText('ใบแรก')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'ดูการ์ดเพิ่ม' })).not.toBeInTheDocument();
});

test('หลังบ้าน: ใส่รหัสแล้วเห็นข้อมูล รหัสไม่ถูกเก็บไว้ในเครื่อง', async () => {
  routes['POST /api/admin/login'] = { session: 'token' };
  routes['GET /api/admin/overview'] = {
    total: 12, open: true, pendingPhotos: 0, missing: [],
    winners: [
      { seq: 7, prizeName: 'รางวัลทดสอบ ก', card: { ...CARD, seq: 7, createdAt: 0 }, opcName: 'มะปราง', givenAt: null },
      { seq: 30, prizeName: 'รางวัลทดสอบ ข', card: null, opcName: '', givenAt: null },
    ],
  };
  routes['GET /api/admin/wishes'] = { cards: [{ ...CARD, seq: 12, createdAt: 0, hidden: false, photoStatus: 'none' }], next: null };
  routes['POST /api/admin/hide'] = { id: 'mine', hidden: true };
  open(<NewYearAdmin />);
  expect(calls).toHaveLength(0);
  type('รหัสแอดมิน', 'my-secret-key');
  press('เข้าสู่ระบบ');
  expect(await screen.findByText('มะปราง')).toBeInTheDocument();
  expect(calls.find((c) => c.key === 'GET /api/admin/overview').headers.Authorization).toBe('Bearer token');
  // ผู้โชคดีแต่ละลำดับมีกล่องของตัวเอง ลำดับที่ยังไม่มีคนได้บอกว่ารอใบที่เท่าไร
  expect(screen.getByRole('heading', { name: 'ผู้โชคดีคนที่ 7' })).toBeInTheDocument();
  expect(screen.getByText('รางวัลทดสอบ ข')).toBeInTheDocument();
  expect(screen.getByText('ยังไม่มีผู้โชคดี รอการ์ดใบที่ 30')).toBeInTheDocument();
  routes['POST /api/admin/given'] = routes['GET /api/admin/overview'];
  press('บันทึกว่ามอบแล้ว');
  await waitFor(() => expect(calls.find((c) => c.key === 'POST /api/admin/given')?.body).toEqual({ seq: 7, given: true }));
  press('ซ่อนการ์ด');
  expect(await screen.findByRole('button', { name: 'แสดงการ์ด' })).toBeInTheDocument();
  expect(JSON.stringify([{ ...window.localStorage }, { ...window.sessionStorage }])).not.toContain('my-secret-key');
});

test('บันทึกรูป: คอมกับ Android ดาวน์โหลดได้ ส่วน iPhone และเบราว์เซอร์ใน LINE ให้กดค้างแทน', () => {
  const agent = (userAgent, maxTouchPoints = 0) => canDownload({ userAgent, maxTouchPoints });
  expect(agent('Mozilla/5.0 (Windows NT 10.0) Chrome/140.0')).toBe(true);
  expect(agent('Mozilla/5.0 (Linux; Android 15) Chrome/140.0 Mobile')).toBe(true);
  expect(agent('Mozilla/5.0 (Macintosh; Intel Mac OS X) Safari/605')).toBe(true);
  expect(agent('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0) Safari/604')).toBe(false);
  expect(agent('Mozilla/5.0 (Macintosh; Intel Mac OS X) Safari/605', 5)).toBe(false); // iPad
  expect(agent('Mozilla/5.0 (Linux; Android 15) Chrome/140.0 Mobile Line/15.0')).toBe(false);
});

test('วาดการ์ดได้ทุกสีและทุกสติกเกอร์ ข้อความยาวสุดไม่ล้นกระดาษ', () => {
  const texts = [];
  let font = 0;
  const ctx = new Proxy({}, {
    get: (target, key) => {
      if (key === 'measureText') return (value) => ({ width: [...value].length * font * 0.55 });
      if (key === 'fillText') return (value, x, y) => texts.push({ value, x, y });
      return key in target ? target[key] : () => {};
    },
    set: (target, key, value) => { target[key] = value; if (key === 'font') font = Number(/(\d+)px/.exec(value)[1]); return true; },
  });
  const photo = { naturalWidth: 1000, naturalHeight: 600 };
  STICKERS.forEach((_, sticker) => {
    [null, photo].forEach((image) => {
      texts.length = 0;
      drawCard(ctx, { ...CARD, sticker, color: sticker % 4, message: 'ก'.repeat(MESSAGE_MAX) }, image);
      expect(texts.filter((t) => /^ก+$/.test(t.value)).map((t) => t.value).join('')).toHaveLength(MESSAGE_MAX);
      expect(Math.max(...texts.map((t) => t.y))).toBeLessThan(1190);
      expect(texts.some((t) => t.value === 'มิว')).toBe(true);
    });
  });
});

test('ตัดบรรทัดในรูปโดยไม่ให้ ๆ ขึ้นต้นบรรทัด', () => {
  const measure = (value) => [...value].length;
  for (let width = 6; width < 30; width += 1) {
    const lines = wrapWish('ขอให้มีความสุขมาก ๆ\nยิ้มเยอะ ๆ นะ', measure, width);
    lines.forEach((line) => expect(line.trim()).not.toMatch(/^ๆ/));
    expect(lines.join('').replace(/\s/g, '')).toBe('ขอให้มีความสุขมากๆยิ้มเยอะๆนะ');
  }
});
