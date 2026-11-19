import './App.css';
import './Header.css';
import { BrowserRouter as Router, Routes, Route, Navigate, NavLink, Link } from 'react-router-dom';
import Home from './Home';
import Event from './Event';
import Work from './Work';
import Support from './Support';
import Follow from './Follow';
import GameHub from './GameHub';
import NaamtokGame from './NaamtokGame';
import NextGirlsGame from './NextGirlsGame';
import QuizGame from './QuizGame';
import FanCardMaker from './FanCardMaker';
import CertificateMaker from './CertificateMaker';
import HeartPage from './HeartPage';
import HeartAdmin from './HeartAdmin';
import WishPage from './WishPage';
import Footer from './Footer';
import Splash from './Splash';
import features from './features.json';

// เปิด/ปิดหน้าได้ที่ src/features.json (ปิดแล้วเข้าลิงก์เดิมจะพากลับไปหน้าเกม)
const ifOn = (feature, element) => (features[feature] ? element : <Navigate to="/game" replace />);


function App() {
  return (
    <Router>
      <div className="App">
        <Splash />
        <header className="main-header">
          <Link to="/" className="site-name">Cartoon<small aria-hidden="true">♡ fan site</small></Link>

          <nav className="main-nav">
            <NavLink to="/" end className="nav-link">หน้าหลัก</NavLink>
            <NavLink to="/event" className="nav-link">กิจกรรม</NavLink>
            <NavLink to="/work" className="nav-link">วิดีโอ</NavLink>
            <NavLink to="/follow" className="nav-link">ติดตาม</NavLink>
            <NavLink to="/game" className="nav-link">เกม</NavLink>
            <NavLink to="/support" className="nav-link">ซัพพอร์ต</NavLink>
          </nav>
        </header>


        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/event" element={<Event />} />
            <Route path="/work" element={<Work />} />
            <Route path="/support" element={<Support />} />
            <Route path="/follow" element={<Follow />} />
            <Route path="/game" element={<GameHub />} />
            <Route path="/game/naamtok" element={<NaamtokGame />} />
            <Route path="/game/next-girls" element={<NextGirlsGame />} />
            <Route path="/game/quiz" element={<QuizGame />} />
            <Route path="/game/card" element={<FanCardMaker />} />
            <Route path="/game/certificate" element={ifOn('certificate', <CertificateMaker />)} />
            <Route path="/wish" element={<WishPage />} />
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
