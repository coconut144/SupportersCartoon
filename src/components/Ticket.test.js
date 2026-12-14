import { render, screen } from '@testing-library/react';
import Ticket from './Ticket';

const event = {
  title: 'Birthday Fanmeet',
  date: '2026-12-20',
  sale: { start: '2026-12-09T12:00', end: '2026-12-18T12:00', url: 'https://example.com/tickets' },
  links: [{ label: 'โพสต์ประกาศ', url: 'https://example.com/post' }],
};
const at = (local) => new Date(`${local}:00+07:00`);

test('ก่อนเปิดจอง: ป้ายบอกเวลาเปิด ลิงก์ซื้อบัตรธรรมดา สติกเกอร์เดิม', () => {
  render(<Ticket event={event} sticker="ไปกัน!" now={at('2026-12-05T09:00')} />);
  expect(screen.getByText('เปิดจอง 9 ธ.ค. 12:00')).toHaveClass('ticket-sale', 'is-soon');
  expect(screen.getByRole('link', { name: 'ซื้อบัตร' })).toHaveClass('hand-link');
  expect(screen.getByText('ไปกัน!')).toHaveClass('sticker');
});

test('ระหว่างเปิดจอง: ปุ่มซื้อบัตรเด่นอยู่ก่อนลิงก์อื่น และสติกเกอร์เป็น "จองเลย!"', () => {
  render(<Ticket event={event} sticker="ไปกัน!" now={at('2026-12-10T09:00')} />);
  expect(screen.getByText('เปิดจองแล้ว · ปิด 18 ธ.ค. 12:00')).toHaveClass('is-open');
  const links = screen.getAllByRole('link');
  expect(links[0]).toHaveClass('buy-button');
  expect(links[0]).toHaveTextContent('ซื้อบัตร');
  expect(links[0]).toHaveAttribute('href', 'https://example.com/tickets');
  expect(screen.getByText('จองเลย!')).toHaveClass('sticker');
  expect(screen.queryByText('ไปกัน!')).not.toBeInTheDocument();
});

test('หลังปิดจอง: ป้ายปิดจองแล้ว ไม่มีลิงก์ซื้อบัตร เหลือโพสต์ประกาศ', () => {
  render(<Ticket event={event} now={at('2026-12-19T09:00')} />);
  expect(screen.getByText('ปิดจองแล้ว')).toHaveClass('is-closed');
  expect(screen.queryByRole('link', { name: /ซื้อบัตร/ })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'โพสต์ประกาศ' })).toBeInTheDocument();
});

test('ตั๋วที่ผ่านไปแล้วไม่แสดงสถานะการจอง', () => {
  render(<Ticket event={event} past now={at('2026-12-21T09:00')} />);
  expect(screen.queryByText('ปิดจองแล้ว')).not.toBeInTheDocument();
});

test('รูปเสริม (images) แปะต่อจากโปสเตอร์ กดแล้วเปิดรูปเต็ม', () => {
  const withImages = {
    ...event,
    poster: '/images/events/poster.jpg',
    images: [{ label: 'Official Merchandise', src: '/images/events/merch.jpg' }],
  };
  render(<Ticket event={withImages} now={at('2026-12-05T09:00')} />);
  expect(screen.getByAltText('โปสเตอร์ Birthday Fanmeet')).toHaveAttribute('src', '/images/events/poster.jpg');
  const merch = screen.getByAltText('Official Merchandise Birthday Fanmeet');
  expect(merch).toHaveAttribute('src', '/images/events/merch.jpg');
  expect(merch.closest('a')).toHaveAttribute('href', '/images/events/merch.jpg');
});

test('แฮชแท็กของงานลิงก์ไปหน้าแฮชแท็กบน Facebook', () => {
  render(<Ticket event={{ ...event, hashtags: ['#BNK48ChildrensDay2027'] }} now={at('2026-12-05T09:00')} />);
  expect(screen.getByRole('link', { name: '#BNK48ChildrensDay2027' }))
    .toHaveAttribute('href', 'https://web.facebook.com/hashtag/bnk48childrensday2027');
});
