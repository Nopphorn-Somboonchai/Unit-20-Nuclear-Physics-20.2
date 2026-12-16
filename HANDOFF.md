# HANDOFF — Unit 20.2 กัมมันตภาพรังสี

**สถานะ:** `R2 IMPLEMENTED — PENDING OWNER REVIEW` (2026-12-16)

พัฒนาครบ M0–M7 แล้ว ทั้งหมดอยู่ใน working tree เท่านั้น ยังไม่มี commit และ remote รายละเอียดอยู่ใน [PROJECT_STATE.md](PROJECT_STATE.md)

## 1. เปิดดูเว็บ

```bash
npm ci
npm run build
npm run serve      # http://localhost:8080
```

รันการทดสอบทั้งหมดด้วย `npm test && npm run test:e2e` ให้ปิด `npm run serve` ก่อน เพราะ E2E ใช้พอร์ต 8080

## 2. จุดที่ขอให้ตรวจ

1. **ข้อความที่ผู้พัฒนาเขียนเอง** — เจ้าของโครงการยืนยันแล้ว (R2-D08) รายการอยู่ใน [CONTENT_TRACEABILITY.md](CONTENT_TRACEABILITY.md) ข้อ 9
2. **ข้อความที่แก้ตามผลตัดสิน** — R2-D04 (แกมมา, PART C), R2-D05 (แอลฟา, PART B) และ R2-D07 (กัมมันตภาพกับครึ่งชีวิต, PART E)
3. **จุดที่เว็บต่างจากหนังสือเรียนหรือคู่มือ** — R2-M01 ถึง R2-M19 ใน [PROJECT_STATE.md](PROJECT_STATE.md) ข้อ 6 ครูที่สอนโดยใช้คู่มือควรทราบ โดยเฉพาะ R2-M08: คำถามข้อ 2 จ บนเว็บตอบบีตาตามหนังสือเรียน แต่คู่มือตอบแอลฟา
4. **SIM01, SIM02, INFO01** — การทดสอบอัตโนมัติใช้เฉพาะ Chromium

## 3. ขั้นตอนของเจ้าของโครงการหลังอนุมัติ

1. ถ้าแก้ไฟล์ใด ให้รัน `npm run build` ก่อน เพราะ `dist/bundle.js` และ `assets/styles/style.css` ต้องถูก commit ด้วย
2. สร้าง commit แรก (G2)
3. สร้าง repository บน GitHub ตั้ง remote แล้ว push (G3)
4. เปิด GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `(root)` แล้วตรวจหน้าเว็บจริงอีกครั้ง (G4)

## 4. กติกาสำหรับผู้พัฒนาคนถัดไป

- ค่าทุกค่าต้องคำนวณจาก `src/physics/` หรือมาจากหนังสือเรียนและคู่มือครู
- ไอโซโทปจริงใช้ครึ่งชีวิตตามหนังสือเรียนเท่านั้น ถ้าต้องสุ่มค่าอื่นให้ใช้ธาตุ X
- โจทย์ที่ต้องใช้ eˣ ต้องให้ค่า eˣ ในโจทย์ และคำตอบต้องคำนวณจากค่าที่พิมพ์ไว้นั้น
- ข้อเลขมวลและเลขอะตอมใช้ `tolerance: 0`
- SIM01 ห้ามเพิ่มเส้นหรือค่าจากทฤษฎี (R2-D02)
- หัวข้อในกล่องสูตรแสดงเป็นตัวพิมพ์ใหญ่ จึงห้ามใส่สัญลักษณ์ เช่น t หรือ n
- เมื่อแก้เนื้อหา ให้แก้แถวใน [CONTENT_TRACEABILITY.md](CONTENT_TRACEABILITY.md) ด้วย
- ไม่แก้ `vendor/katex/` และ `.agents/skills/`
- key ใน Local Storage ต้องขึ้นต้นด้วย `u20_2_`
