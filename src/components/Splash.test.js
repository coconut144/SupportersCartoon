import { render, screen, act, fireEvent } from '@testing-library/react';
import Splash from './Splash';

const splash = () => screen.queryByTestId('splash');

beforeEach(() => {
  window.sessionStorage.clear();
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

test('หน้าโหลด: ขึ้นครั้งแรกที่เข้าเว็บ หายไปเอง และไม่ขึ้นซ้ำในแท็บเดิม', () => {
  const { unmount } = render(<Splash />);
  expect(splash()).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getByAltText('Cartoon')).toHaveAttribute('src', '/images/logo-cartoon.png');
  act(() => { jest.advanceTimersByTime(1900); });
  expect(splash()).toHaveClass('is-leaving');
  act(() => { jest.advanceTimersByTime(600); });
  expect(splash()).toBeNull();
  unmount();

  render(<Splash />);
  expect(splash()).toBeNull();
});

test('หน้าโหลด: แตะเพื่อข้ามได้', () => {
  render(<Splash />);
  fireEvent.click(splash());
  expect(splash()).toHaveClass('is-leaving');
});

test('หน้าโหลด: เครื่องที่ตั้งค่าลดการเคลื่อนไหวไม่เห็นหน้านี้', () => {
  window.matchMedia = jest.fn(() => ({ matches: true }));
  try {
    render(<Splash />);
    expect(splash()).toBeNull();
  } finally {
    delete window.matchMedia;
  }
});
