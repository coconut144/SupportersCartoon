import React from 'react';

// ตัดข้อความเป็นคำ (ภาษาไทยไม่มีเว้นวรรค ใช้ Intl.Segmenter) ไม่ตัดกลางคำ สระและวรรณยุกต์จึงไม่หลุดจากตัวอักษร
export function splitWords(text) {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    return [...new Intl.Segmenter('th', { granularity: 'word' }).segment(text)].map((part) => part.segment);
  }
  return text.split(/(\s+)/).filter(Boolean);
}

// Mask Rise: แต่ละคำโผล่ขึ้นจากขอบล่างทีละคำ (เล่นครั้งเดียว)
// by="char" = ทีละตัวอักษร ใช้กับคำภาษาอังกฤษเท่านั้น (ภาษาไทยใช้ทีละคำ ไม่งั้นสระกับวรรณยุกต์จะหลุด)
// คนที่ตั้งค่า "ลดการเคลื่อนไหว" ในเครื่องจะเห็นข้อความนิ่ง ๆ ทันที (ดู .mask-rise ใน index.css)
function MaskRise({ as: Tag = 'h1', text, className = '', step = 90, delay: start = 0, by = 'word' }) {
  let index = 0;
  return (
    // aria-label: ให้โปรแกรมอ่านหน้าจออ่านเป็นข้อความเดียว ไม่อ่านแยกทีละคำ
    <Tag className={`mask-rise ${className}`.trim()} aria-label={text}>
      {(by === 'char' ? [...text] : splitWords(text)).map((word, i) => {
        if (!word.trim()) return word;
        const delay = start + index * step;
        index += 1;
        return (
          // eslint-disable-next-line react/no-array-index-key
          <span key={i} className="mask-rise-word" aria-hidden="true">
            <span className="mask-rise-inner" style={{ animationDelay: `${delay}ms` }}>{word}</span>
          </span>
        );
      })}
    </Tag>
  );
}

export default MaskRise;
