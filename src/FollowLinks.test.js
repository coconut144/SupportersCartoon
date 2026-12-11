import { render, screen, within } from '@testing-library/react';
import FollowLinks from './FollowLinks';

test('แถบติดตามมี Facebook, Instagram, TikTok เปิดแท็บใหม่ และอ่านชื่อบัญชีได้', () => {
  render(<FollowLinks />);
  const nav = screen.getByRole('navigation', { name: 'ช่องทางการติดตาม' });
  const links = within(nav).getAllByRole('link');
  expect(links.map((a) => a.getAttribute('aria-label'))).toEqual([
    'Facebook @cartoon.bnk48official (เปิดในแท็บใหม่)',
    'Instagram @cartoon.bnk48office (เปิดในแท็บใหม่)',
    'TikTok @cartoon.bnk48official (เปิดในแท็บใหม่)',
  ]);
  links.forEach((a) => {
    expect(a).toHaveAttribute('target', '_blank');
    expect(a).toHaveAttribute('rel', 'noopener noreferrer');
  });
  expect(links[2]).toHaveAttribute('href', 'https://www.tiktok.com/@cartoon.bnk48official');
});

test('วงกลมไอคอนใช้สีประจำแบรนด์ของแต่ละแพลตฟอร์ม', () => {
  render(<FollowLinks />);
  const brands = screen.getAllByRole('link').map((a) => [...a.classList].find((c) => c.startsWith('brand-circle--')));
  expect(brands).toEqual(['brand-circle--facebook', 'brand-circle--instagram', 'brand-circle--tiktok']);
});

test('มีข้อความ Official Socials และป้ายชื่อบัญชีในแต่ละปุ่ม', () => {
  const { container } = render(<FollowLinks />);
  expect(screen.getByText(/Official Socials/)).toBeInTheDocument();
  const tips = [...container.querySelectorAll('.follow-pill__tip')].map((tip) => tip.textContent);
  expect(tips).toEqual(['@cartoon.bnk48official', '@cartoon.bnk48office', '@cartoon.bnk48official']);
});
