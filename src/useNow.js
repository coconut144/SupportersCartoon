import { useEffect, useState } from 'react';

// นาฬิกาที่อัปเดตทุก 30 วินาที พอสำหรับนับถอยหลังและสถานะการจองระดับนาที
export default function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
