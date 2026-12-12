import './Section.css';
import React, { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import events from './data/events.json';
import RoundPlanner from './RoundPlanner';

// หน้าตารางกิจกรรมของงาน (/event/<plan.id>) เปิดจากปุ่ม "ตารางกิจกรรม" บนตั๋ว
function PlanPage() {
  const { planId } = useParams();
  const event = events.find((e) => e.plan && e.plan.id === planId);

  // กดมาจากหน้าอื่นที่เลื่อนลงไปแล้ว ให้เริ่มที่หัวหน้า
  useEffect(() => {
    if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  }, [planId]);

  if (!event) return <Navigate to="/event" replace />;

  return (
    <section className="section plan-page">
      <div className="plan-page-head">
        <Link to="/event" className="hand-link">← Events</Link>
        <h1 className="page-title">ตารางกิจกรรม</h1>
        <p>{event.title}</p>
      </div>
      <RoundPlanner plan={event.plan} place={event.location} />
    </section>
  );
}

export default PlanPage;
