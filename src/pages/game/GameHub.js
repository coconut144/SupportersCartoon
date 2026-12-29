import '../../components/Section.css';
import './Game.css';
import React from 'react';
import { Link } from 'react-router-dom';
import { readBest, readHistory, summarize } from '../../game/shared';
import { readMember } from '../../game/fanCard';
import { readSent } from '../../game/newYear';
import features from '../../config/features.json';

const games = [
  {
    path: '/game/naamtok',
    title: 'น้ำตกไม่ผัก',
    description: 'แตะเขี่ยผักออกจากชามก๋วยเตี๋ยว ก่อนถึงมือน้องการ์ตูน',
    bestKey: 'naamtok-best',
    historyKey: 'naamtok',
    labels: { first: 'เริ่มเล่น', again: 'เล่นอีกรอบ' },
  },
  {
    path: '/game/next-girls',
    title: 'Stage Runner',
    description: 'พาน้องวิ่งเก็บหัวใจจากแฟนคลับ กระโดดหลบอุปกรณ์บนเวที',
    bestKey: 'next-girls-best',
    historyKey: 'next-girls',
    labels: { first: 'เริ่มเล่น', again: 'เล่นอีกรอบ' },
  },
  {
    path: '/game/quiz',
    title: 'รู้จักน้องการ์ตูนแค่ไหน?',
    description: 'ควิซ 10 ข้อเกี่ยวกับน้อง ตอบแล้วดูว่าเป็นแฟนระดับไหน',
    bestKey: 'quiz-best',
    bestLabel: (best) => `สถิติของคุณ ${best}/10 ข้อ`,
    labels: { first: 'เริ่มทำควิซ', again: 'ทำอีกรอบ' },
    // ได้ 8–9 ข้อ เหลืออีกนิดเดียวจะเต็ม
    badge: (best) => (best >= 8 && best < 10 ? 'เกือบเต็มแล้ว!' : null),
  },
  {
    path: '/game/card',
    title: 'ทำบัตรแฟนคลับ',
    description: 'ใส่ชื่อเล่น รับบัตร MEMBER ของตัวเอง',
    labels: { first: 'สร้างบัตร', again: 'ดูบัตรของฉัน' },
    // ทำบัตรแล้ว = มีข้อมูลสมาชิกเก็บไว้ในเครื่อง
    hasPlayed: () => readMember() !== null,
  },
  {
    path: '/game/newyear',
    feature: 'newYear',
    title: 'อวยพรปีใหม่',
    description: 'ทำการ์ดอวยพรปีใหม่ให้น้องการ์ตูน แล้วส่งขึ้นบอร์ด',
    labels: { first: 'เขียนการ์ดอวยพร', again: 'เขียนการ์ดเพิ่ม' },
    // ส่งได้หลายใบ เคยส่งแล้วจึงชวนเขียนเพิ่ม
    hasPlayed: () => readSent().length > 0,
    // ไม่ใช่เกม ปุ่มจึงเป็นแบบเส้นขอบเหมือนการ์ดอื่นเสมอ ไม่ขึ้นเป็นปุ่มเด่นสีชมพู
    primary: false,
  },
  {
    path: '/game/certificate',
    feature: 'certificate',
    title: 'ทำเกียรติบัตร',
    description: 'ร่วมโปรเจกต์ซัพพอร์ตน้องแล้ว รับเกียรติบัตรผู้ร่วมโปรเจกต์ไปเก็บไว้ได้เลย',
    labels: { first: 'ทำเกียรติบัตร' },
  },
  {
    path: '/heart',
    feature: 'hearts',
    title: 'Heart to Heart',
    description: 'เขียนคำอวยพรหรือกำลังใจถึงน้อง',
    labels: { first: 'ส่งใจ' },
  },
];

// สถานะของการ์ดแต่ละใบจากข้อมูลในเครื่อง
// played: true = เคยเล่น, false = ยังไม่เคย, null = ไม่รู้ (หน้าที่ไม่ได้เก็บประวัติ เช่น เกียรติบัตร)
function cardState(game) {
  const best = game.bestKey ? readBest(game.bestKey) : 0;
  const { plays, average } = game.historyKey ? summarize(readHistory(game.historyKey)) : { plays: 0, average: 0 };
  let played = null;
  if (game.hasPlayed) played = game.hasPlayed();
  else if (game.bestKey || game.historyKey) played = best > 0 || plays > 0;
  return { best, plays, average, played };
}

// การ์ดเกม: ทั้งการ์ดเป็นลิงก์ ปุ่มด้านล่างเป็นแค่ตัวบอกว่ากดได้ (span ไม่ใช่ปุ่มซ้อนในลิงก์)
function GameCard({ game, state, primary, index }) {
  const { best, plays, average, played } = state;
  const label = played ? game.labels.again || game.labels.first : game.labels.first;
  const badge = game.badge && game.badge(best) ? { text: game.badge(best), tone: 'sky' } : null;
  return (
    <Link to={game.path} className="sheet game-card">
      <span className={`tape ${index % 2 ? 'tape-sky tape-right' : 'tape-left'}`} aria-hidden="true" />
      <strong className="game-card-title">{game.title}</strong>
      <span className="game-card-desc">{game.description}</span>
      {best > 0 && <span className="game-card-best">{game.bestLabel ? game.bestLabel(best) : `สถิติของคุณ ${best} คะแนน`}</span>}
      {plays > 0 && <span className="game-card-stats">เล่นแล้ว {plays} รอบ · เฉลี่ย {average} คะแนน</span>}
      <span className="game-card-footer">
        <span className={`game-cta${primary ? ' game-cta--primary' : ''}`}>{label}</span>
        {badge && <span className={`game-badge game-badge--${badge.tone}`}>{badge.text}</span>}
      </span>
    </Link>
  );
}

function GameHub() {
  const shown = games.filter((game) => !game.feature || features[game.feature]);
  const states = shown.map(cardState);
  // ปุ่มเด่นสีชมพูได้ทีละใบ: การ์ดแรกที่ยังไม่เคยเล่น (ข้ามการ์ดที่ตั้ง primary: false)
  const primaryIndex = states.findIndex((state, index) => state.played === false && shown[index].primary !== false);
  return (
    <section className="section">
      <h1 className="page-title">Games</h1>
      <ul className="game-list">
        {shown.map((game, index) => (
          <li key={game.path}>
            <GameCard game={game} state={states[index]} primary={index === primaryIndex} index={index} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default GameHub;
