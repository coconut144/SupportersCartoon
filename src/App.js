import './App.css';
import './Header.css';
import { BrowserRouter as Router, Routes, Route, Navigate, NavLink, Link } from 'react-router-dom';
import Home from './Home';
import Event from './Event';
import PlanPage from './PlanPage';
import Work from './Work';
import Gallery from './Gallery';
import Support from './Support';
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
