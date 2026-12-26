import './styles/App.css';
import './styles/Header.css';
import { BrowserRouter as Router, Routes, Route, Navigate, NavLink, Link, useLocation, useNavigationType } from 'react-router-dom';
import Home from './pages/home/Home';
import Event from './pages/event/Event';
import PlanPage from './pages/event/PlanPage';
import Work from './pages/work/Work';
import Gallery from './pages/gallery/Gallery';
import Support from './pages/support/Support';
import GameHub from './pages/game/GameHub';
import NaamtokGame from './pages/game/NaamtokGame';
import NextGirlsGame from './pages/game/NextGirlsGame';
import QuizGame from './pages/game/QuizGame';
import FanCardMaker from './pages/game/FanCardMaker';
import CertificateMaker from './pages/game/CertificateMaker';
import HeartPage from './pages/game/HeartPage';
import HeartAdmin from './pages/game/HeartAdmin';
import WishPage from './pages/game/WishPage';
import NewYearPage from './pages/game/NewYearPage';
import NewYearAdmin from './pages/game/NewYearAdmin';
import Credits from './pages/credits/Credits';
import Footer from './components/Footer';
import Splash from './components/Splash';
import features from './config/features.json';
import { useEffect, useRef } from 'react';

// เปิด/ปิดหน้าได้ที่ src/config/features.json (ปิดแล้วเข้าลิงก์เดิมจะพากลับไปหน้าเกม)
const ifOn = (feature, element) => (features[feature] ? element : <Navigate to="/game" replace />);


// วัดความสูงหัวเว็บ (ติดด้านบนจอ) เก็บไว้ใน --header-h ให้ CSS เว้นที่ใต้หัวเว็บ
// ความสูงเปลี่ยนตามจอ (มือถือเมนูขึ้นบรรทัดใหม่) เลยวัดใหม่ทุกครั้งที่ขนาดเปลี่ยน
function useHeaderHeight(ref) {
  useEffect(() => {
    const header = ref.current;
    if (!header || typeof ResizeObserver === 'undefined') return undefined;
    const root = document.documentElement;
    const update = () => root.style.setProperty('--header-h', `${header.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, [ref]);
}

// เปลี่ยนหน้า (กดเมนู/ลิงก์) ให้เริ่มที่บนสุดของหน้าใหม่ ไม่ค้างตำแหน่งเลื่อนของหน้าเดิม
// ยกเว้นกดย้อนกลับ/ไปข้างหน้าของเบราว์เซอร์ (POP) ปล่อยให้เบราว์เซอร์คืนตำแหน่งเดิมให้
function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, navigationType]);
  return null;
}

function App() {
  const headerRef = useRef(null);
  useHeaderHeight(headerRef);
  return (
    <Router>
      <ScrollToTop />
      <div className="App">
        <Splash />
        <header className="main-header" ref={headerRef}>
          <Link to="/" className="site-name"><img src="/images/logo-cartoon.png" alt="Cartoon" width="800" height="300" /><small aria-hidden="true">♡ fan site</small></Link>

          <nav className="main-nav" aria-label="เมนูหลัก">
            <NavLink to="/" end className="nav-link">Home</NavLink>
            <NavLink to="/event" className="nav-link">Events</NavLink>
            <NavLink to="/work" className="nav-link">Videos</NavLink>
            <NavLink to="/gallery" className="nav-link">Gallery</NavLink>
            <NavLink to="/game" className="nav-link">Games</NavLink>
            <NavLink to="/support" className="nav-link">Support</NavLink>
          </nav>
        </header>


        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/event" element={<Event />} />
            <Route path="/event/:planId" element={<PlanPage />} />
            <Route path="/work" element={<Work />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/support" element={<Support />} />
            {/* หน้าติดตามเดิมย้ายไปเป็นปุ่มใน Hero หน้าหลัก ลิงก์เก่าพากลับหน้าหลัก */}
            <Route path="/follow" element={<Navigate to="/" replace />} />
            <Route path="/game" element={<GameHub />} />
            <Route path="/game/naamtok" element={<NaamtokGame />} />
            <Route path="/game/next-girls" element={<NextGirlsGame />} />
            <Route path="/game/quiz" element={<QuizGame />} />
            <Route path="/game/card" element={<FanCardMaker />} />
            <Route path="/game/certificate" element={ifOn('certificate', <CertificateMaker />)} />
            <Route path="/game/newyear" element={ifOn('newYear', <NewYearPage />)} />
            <Route path="/game/newyear/admin" element={<NewYearAdmin />} />
            <Route path="/wish" element={<WishPage />} />
            <Route path="/credits" element={ifOn('newYear', <Credits />)} />
            <Route path="/heart" element={ifOn('hearts', <HeartPage />)} />
            <Route path="/heart/admin" element={<HeartAdmin />} />
            {/* หน้าเดิมที่ถูกรวมเข้าหน้าหลักและ footer แล้ว เก็บไว้ไม่ให้ลิงก์เก่าเสีย */}
            <Route path="/artist" element={<Navigate to="/" replace />} />
            <Route path="/contact" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <Footer />
      </div>
    </Router>
  );
}

export default App;
