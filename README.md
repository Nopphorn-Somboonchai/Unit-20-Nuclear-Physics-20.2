# ⚛️ Interactive Physics Learning Portal (Unit 20.2)

> **รายวิชา ฟิสิกส์ 6 (ว33206) | บทที่ 20 ฟิสิกส์นิวเคลียร์ — หัวข้อ 20.2 กัมมันตภาพรังสี (Radioactivity)**

[![Standard](https://img.shields.io/badge/Physics_Learning_Standard-v1.13.0-orange.svg)](.agents/skills/physics-learning-standard/SKILL.md)
[![Status](https://img.shields.io/badge/Status-R2_pending_owner_review-yellow.svg)](#1-ข้อมูลและอัตลักษณ์ของโครงการ-project-identity)
[![Tests](https://img.shields.io/badge/Tests-241_Node_%2B_79_E2E-success.svg)](#8-การทดสอบและการตรวจสอบความถูกต้อง-validation-and-testing)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> [!IMPORTANT]
> **สถานะโครงการ `R2 IMPLEMENTED — PENDING OWNER REVIEW`**
> พัฒนาครบ 4 ส่วนแล้ว ได้แก่ บทเรียน PART A–E, Simulations (SIM01, SIM02, INFO01), ฝึกทำโจทย์ 20 ข้อ และสอบเก็บคะแนน 5 ข้อ
> โฟลเดอร์นี้ยัง **ไม่มี commit ไม่มี remote และยังไม่ได้ deploy** ขั้นตอนเหล่านี้รอเจ้าของโครงการอนุมัติ (ดู [HANDOFF.md](HANDOFF.md))

---

## 📌 สารบัญ

1. [ข้อมูลและอัตลักษณ์ของโครงการ](#1-ข้อมูลและอัตลักษณ์ของโครงการ-project-identity)
2. [สรุปภาพรวมโครงการ](#2-สรุปภาพรวมโครงการ-project-summary-and-overview)
3. [วัตถุประสงค์การเรียนรู้](#3-วัตถุประสงค์การเรียนรู้-learning-objectives)
4. [ขอบเขตฟิสิกส์ สูตร และข้อจำกัด](#4-ขอบเขตฟิสิกส์-สูตร-และข้อจำกัด-physics-scope)
5. [ฟีเจอร์การเรียนรู้](#5-ฟีเจอร์การเรียนรู้-learning-features)
6. [สถาปัตยกรรมและโครงสร้างโปรเจกต์](#6-สถาปัตยกรรมและโครงสร้างโปรเจกต์-architecture-and-structure)
7. [การติดตั้งและการใช้งาน](#7-การติดตั้งและการใช้งาน-installation-and-usage)
8. [การทดสอบและการตรวจสอบความถูกต้อง](#8-การทดสอบและการตรวจสอบความถูกต้อง-validation-and-testing)
9. [การเข้าถึง ภาษา และความเป็นส่วนตัว](#9-การเข้าถึง-ภาษา-และความเป็นส่วนตัว-accessibility-locale-and-privacy)
10. [ที่มา การนำกลับมาใช้ และสิทธิ์การใช้งาน](#10-ที่มา-การนำกลับมาใช้-และสิทธิ์การใช้งาน-provenance-references-and-license)

---

# 1. ข้อมูลและอัตลักษณ์ของโครงการ (Project Identity)

| ข้อมูลหลัก (Field) | รายละเอียด (Value) |
| :--- | :--- |
| Repository profile | `learning-unit` |
| Standard version | `1.13.0` |
| Compliance status | `Conditionally compliant` (ประเมินตนเอง มีรายการ NOT RUN ใน [PROJECT_STATE.md](PROJECT_STATE.md#8-ผลการตรวจสอบ)) |
| Standard reference | [physics-learning-standard](.agents/skills/physics-learning-standard/SKILL.md) |
| Maintainer | Nopphorn Somboonchai |
| Project status | `R2 IMPLEMENTED — PENDING OWNER REVIEW` |
| Package / version | `unit-20-nuclear-physics-20.2` / `0.1.0` |
| Target GitHub repository | ยังไม่ได้ตั้ง remote (ชื่อที่วางแผนไว้ `Unit-20-Nuclear-Physics-20.2`) |
| Out of scope | หัวข้อ 20.1 และ 20.3–20.5, Authentication, Admin, Firebase, backend และการเชื่อม Physics-Score-System |
| Target learners | นักเรียนระดับชั้นมัธยมศึกษาปีที่ 6 (Grade 12) |
| Course | ว33206 ฟิสิกส์ 6 (หลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน พ.ศ. 2560 สสวท.) ภาคเรียนที่ 2 |
| Unit | บทที่ 20 ฟิสิกส์นิวเคลียร์ (Nuclear Physics) |
| School | โรงเรียนห้องสอนศึกษา ในพระอุปถัมภ์ฯ |
| Primary UI language | ภาษาไทย ควบคู่คำศัพท์และสัญลักษณ์ทางฟิสิกส์มาตรฐานสากล |
| Learner data handling | บทเรียน Simulations และฝึกทำโจทย์ไม่เก็บข้อมูลผู้เรียน ส่วน EXAM01 เก็บชื่อ ชั้น เลขที่ คำตอบ และคะแนนไว้ใน Local Storage ของเครื่องนั้นเท่านั้น (key ขึ้นต้นด้วย `u20_2_`) |

---

# 2. สรุปภาพรวมโครงการ (Project Summary and Overview)

เว็บไซต์การเรียนรู้ฟิสิกส์ภาษาไทยสำหรับหัวข้อ **20.2 กัมมันตภาพรังสี** สร้างจาก snapshot ของ Unit 20.1 โดยคง UI, design system, สถาปัตยกรรม และพฤติกรรมของทุกโหมดไว้ เปลี่ยนเฉพาะเนื้อหา โมดูลฟิสิกส์ Simulation คลังโจทย์ และเกณฑ์ตรวจคำตอบรายข้อ

| ส่วน | หัวข้อ |
| :--- | :--- |
| **PART A** | 20.2.1 การค้นพบกัมมันตภาพรังสี — การทดลองของแบ็กเกอแรล, กูรี, คำศัพท์ 4 คำ, ความเข้าใจคลาดเคลื่อน 3 ข้อ |
| **PART B** | 20.2.2 รังสีแอลฟา บีตา และแกมมา — การเบนในสนามแม่เหล็ก, อำนาจทะลุผ่าน, ตาราง 20.4, ความเข้าใจคลาดเคลื่อน 6 ข้อ |
| **PART C** | 20.2.3 การสลายและสมการการสลาย — สมการ 20.4–20.7, ตัวอย่าง 20.4 และ 20.5, ความเข้าใจคลาดเคลื่อน 3 ข้อ |
| **PART D** | 20.2.4 กัมมันตภาพ — เครื่องนับไกเกอร์, กิจกรรม 20.1, ค่าคงตัวการสลาย, $A = \lambda N$, ตัวอย่าง 20.6 และ 20.7, ความเข้าใจคลาดเคลื่อน 3 ข้อ |
| **PART E** | 20.2.5 ครึ่งชีวิต — กิจกรรม 20.2, สมการ 20.9 และ 20.10, ตาราง 20.5, ตัวอย่าง 20.8 และ 20.9, ความเข้าใจคลาดเคลื่อน 4 ข้อ, คำถามตรวจสอบความเข้าใจ 9 ข้อ |

เนื้อหามาจากหนังสือเรียนและคู่มือครูของ สสวท. เท่านั้น ตรวจที่มาของแต่ละย่อหน้าได้ใน [CONTENT_TRACEABILITY.md](CONTENT_TRACEABILITY.md)

---

# 3. วัตถุประสงค์การเรียนรู้ (Learning Objectives)

ตามจุดประสงค์การเรียนรู้ของ สสวท. สำหรับหัวข้อ 20.2 (หนังสือเรียน หน้า 112) ผู้เรียนสามารถ:

1. บอกความหมายของกัมมันตภาพรังสี ธาตุกัมมันตรังสี และไอโซโทปกัมมันตรังสี (PART A)
2. ระบุชนิดและบอกสมบัติของรังสีที่แผ่จากธาตุและไอโซโทปกัมมันตรังสี (PART B)
3. เขียนสมการการสลายให้แอลฟา บีตา และแกมมา (PART C)
4. บอกความหมายของกัมมันตภาพและคำนวณปริมาณที่เกี่ยวข้อง (PART D)
5. ทดลองเพื่ออธิบายการสลายของนิวเคลียสกัมมันตรังสีและครึ่งชีวิต (PART D และ PART E)
6. คำนวณจำนวนนิวเคลียสกัมมันตรังสีที่เหลือจากการสลายและครึ่งชีวิต (PART E)

---

# 4. ขอบเขตฟิสิกส์ สูตร และข้อจำกัด (Physics Scope)

## 4.1 ค่าคงที่

| ค่าคงที่ | สัญลักษณ์ | ค่า | ที่มาในหนังสือเรียน |
| :--- | :--- | :--- | :--- |
| ลอการิทึมธรรมชาติของ 2 | $\ln 2$ | $0.693$ | หน้า 155 |
| หน่วยคูรี | $1\ \text{Ci}$ | $3.7 \times 10^{10}\ \text{Bq}$ | หน้า 148 |
| ค่าคงตัวอาโวกาโดร (ตัวอย่าง 20.7) | $N_A$ | $6.0221 \times 10^{23}\ \text{mol}^{-1}$ | หน้า 149 |
| ค่าคงตัวอาโวกาโดร (ปัญหาท้ายบท) | $N_A$ | $6.023 \times 10^{23}\ \text{mol}^{-1}$ | หน้า 212 |
| หนึ่งปี (ปัญหาท้ายบท) | — | $3.15 \times 10^{7}\ \text{s}$ | หน้า 212 |

ถ้าโจทย์กำหนดค่าคงที่มาเอง ให้ใช้ค่าของโจทย์นั้น

## 4.2 สมการหลัก

| สมการ | ความหมาย | เลขสมการในหนังสือเรียน |
| :--- | :--- | :--- |
| ${}^{A}_{Z}\text{X} \rightarrow {}^{A-4}_{Z-2}\text{Y} + {}^{4}_{2}\text{He}$ | การสลายให้แอลฟา | 20.4 |
| ${}^{A}_{Z}\text{X} \rightarrow {}^{A}_{Z+1}\text{Y} + {}^{0}_{-1}\text{e} + \overline{\nu}_e$ | การสลายให้บีตาลบ | 20.5 |
| ${}^{A}_{Z}\text{X} \rightarrow {}^{A}_{Z-1}\text{Y} + {}^{0}_{+1}\text{e} + \nu_e$ | การสลายให้บีตาบวก | 20.6 |
| ${}^{A}_{Z}\text{X}^* \rightarrow {}^{A}_{Z}\text{X} + \gamma$ | การสลายให้แกมมา | 20.7 |
| $A = \lambda N$ | กัมมันตภาพ | 20.8 |
| $N = N_0 e^{-\lambda t}$ (ใช้กับ $A$ และ $m$ ได้ด้วย) | ปริมาณที่เหลือ | 20.9a–20.9c |
| $N = N_0 / 2^n$ เมื่อ $t = nT_{1/2}$ | ปริมาณที่เหลือเมื่อเวลาเป็นจำนวนเต็มเท่าของครึ่งชีวิต | หน้า 154 |
| $T_{1/2} = 0.693/\lambda$ | ครึ่งชีวิต | 20.10b |

## 4.3 สมมติฐานและข้อจำกัด

- ครึ่งชีวิตของไอโซโทปจริงใช้ค่าที่หนังสือเรียนพิมพ์ไว้เท่านั้น ธาตุ X เป็นธาตุสมมติ
- โจทย์ที่ต้องใช้ $e^x$ ให้ค่า $e^x$ ไว้ในโจทย์
- SIM01 แสดงเฉพาะผลที่ทอดได้ ไม่มีเส้นหรือค่าจากทฤษฎี เพราะคู่มือครูใช้โมเดล 2 แบบที่ให้ผลต่างกัน (R2-D02)
- SIM02 บอกทิศการเบนเชิงคุณภาพ ไม่ได้คำนวณรัศมีความโค้ง
- กราฟใน INFO01 ใช้กับนิวเคลียสจำนวนมาก

## 4.4 ฐานอ้างอิงทางวิชาการ

| แหล่ง | ส่วนที่ใช้ |
| :--- | :--- |
| หนังสือเรียนรายวิชาเพิ่มเติม ฟิสิกส์ ม.6 เล่ม 6 (สสวท.) | หน้า 112, 131–160 และ 209–216 |
| คู่มือครูรายวิชาเพิ่มเติม ฟิสิกส์ ม.6 เล่ม 6 (สสวท.) | หัวข้อ 20.2: ความเข้าใจคลาดเคลื่อน แนวคำตอบ และเฉลย |

จุดที่แหล่งข้อมูลไม่ตรงกันและค่าที่เลือกใช้ บันทึกไว้ใน [PROJECT_STATE.md](PROJECT_STATE.md#6-ความไม่สอดคล้องในแหล่งข้อมูล)

---

# 5. ฟีเจอร์การเรียนรู้ (Learning Features)

## 5.1 SIM01 — ห้องทดลองลูกบาศก์

จำลองกิจกรรม 20.1 และ 20.2 โหมดค่าคงตัวการสลายทอด 30, 40 และ 50 ลูก อย่างละ 5 ครั้ง แล้วหาค่าเฉลี่ยและอัตราส่วน โหมดครึ่งชีวิตทอด 40 ลูกซ้ำ 3 รอบ แล้วอ่านจำนวนครั้งที่เหลือ 20, 10 และ 5 ลูก เลือกลูกเหลี่ยม 6, 10 หรือ 20 หน้า และแต้มสี 1 หรือ 2 หน้าได้

โค้ด: `src/application/dice-lab.js`, `src/adapters/canvas/dice-lab-plotter.js`, `src/adapters/ui/dice-lab-ui.js`

## 5.2 SIM02 — สำรวจรังสี α β γ

ดูแนวการเบนในสนามแม่เหล็ก (สลับทิศสนามได้) และการทะลุผ่านกระดาษ โลหะบาง และตะกั่วหนา พร้อมการ์ดสมบัติจากตาราง 20.4

โค้ด: `src/application/radiation-explorer.js`, `src/adapters/canvas/radiation-plotter.js`, `src/adapters/ui/radiation-explorer-ui.js`

## 5.3 INFO01 — กราฟการสลายและครึ่งชีวิต

เลือกไอโซโทป 10 ชนิดจากตาราง 20.5 หรือธาตุ X ที่กำหนดครึ่งชีวิตเอง แล้วดูปริมาณที่เหลือ ($N$, $A$ หรือ $m$) เมื่อเวลาผ่านไป 0 ถึง 5 เท่าของครึ่งชีวิต

โค้ด: `src/application/decay-curve-explorer.js`, `src/adapters/canvas/decay-curve-plotter.js`, `src/adapters/ui/decay-curve-ui.js`

## 5.4 PRA01 — ฝึกทำโจทย์

| หัวข้อ | รายละเอียด |
| :--- | :--- |
| โจทย์ | 20 ข้อ: แนวคิด 7 · การคำนวณ 8 · การประยุกต์ 5 |
| โหมดมาตรฐาน | ใช้ตัวเลขจากหนังสือเรียน |
| โหมดสุ่มตัวเลข | กรอกเลขที่ 1–40 ระบบสุ่มปริมาณแล้วคำนวณคำตอบใหม่จากสูตร ไอโซโทปจริงใช้ครึ่งชีวิตตามหนังสือเรียน ข้อที่ต้องเปลี่ยนค่าของธาตุใช้ธาตุสมมติ X |
| การตรวจคำตอบ | ปรนัยต้องตรงตัวเลือก เลขมวลและเลขอะตอมต้องตรงทุกหลัก ตัวเลขอื่นยอมรับได้ ±3% |
| หลังตอบ | แสดงผล คำตอบ คำอธิบาย และวิธีคิดพร้อมหน่วย |
| ข้อมูล | ไม่บันทึก |

## 5.5 EXAM01 — สอบเก็บคะแนน

| หัวข้อ | รายละเอียด |
| :--- | :--- |
| กติกา | 5 ข้อ (แนวคิด 3 + การคำนวณ 2) ข้อละ 2 คะแนน เต็ม 10 เวลา 15 นาที ผ่านเมื่อได้ 6 คะแนนขึ้นไป ไม่มีคะแนนบางส่วน |
| เวลา | เดินต่อแม้รีเฟรชหรือปิดหน้า หมดเวลาแล้วส่งอัตโนมัติ |
| การกู้คืน | เปิดใหม่แล้วทำต่อด้วยโจทย์และคำตอบเดิมได้ |
| ข้อมูลที่บันทึก | `u20_2_exam_active_session`, `u20_2_exam_latest_result` (เก็บเฉพาะผลล่าสุด ผู้เรียนลบได้) |
| ข้อจำกัด | ตรวจคะแนนในเบราว์เซอร์ จึงเหมาะกับการฝึกซ้อม |

---

# 6. สถาปัตยกรรมและโครงสร้างโปรเจกต์ (Architecture and Structure)

ทิศทางการพึ่งพา: `UI → Adapters → Application → Physics` โดย `src/physics/` ไม่มี DOM, Canvas, storage หรือ KaTeX

```text
.
├── index.html                  # หน้าเว็บเดียว: Home, Learn, Simulations, Practice, Exam
├── src/
│   ├── main.js                 # Composition root
│   ├── shared/                 # config.js (STORAGE_NAMESPACE = u20_2_), constants.js
│   ├── physics/                # decay.js, radiation-data.js, element-symbols.js, units.js
│   ├── application/            # explorer ของ SIM01/SIM02/INFO01, worked-examples, assessment, timed-assessment
│   ├── utils/                  # format.js, numeric-answer.js, seeded-random.js
│   └── adapters/               # ui/, canvas/, formula/ (KaTeX), storage/ (Local Storage)
├── assets/styles/              # main.css (Tailwind v4 source), animations.css, style.css (build output)
├── dist/bundle.js              # esbuild output
├── vendor/katex/               # KaTeX ออฟไลน์
├── tests/                      # Node tests, helpers/ และ e2e/
├── docs/                       # R2_IMPLEMENTATION_PLAN.md
├── .agents/skills/             # Physics Learning Standard v1.13.0 (ไม่แก้ไข)
├── CONTENT_TRACEABILITY.md     # ที่มาของเนื้อหาทุกย่อหน้า
├── PROJECT_STATE.md            # การตัดสินใจ inventory ผลทดสอบ ความเสี่ยง
└── HANDOFF.md                  # วิธีตรวจรับและขั้นตอนถัดไป
```

---

# 7. การติดตั้งและการใช้งาน (Installation and Usage)

ใช้ HTML5, JavaScript (ES Modules), Tailwind CSS v4, Canvas 2D/SVG, KaTeX ออฟไลน์ และ esbuild ไม่มี dependency ใหม่เมื่อเทียบกับ Unit 20.1

```bash
npm ci               # ติดตั้ง dependency ตาม package-lock.json
npm run build        # สร้าง assets/styles/style.css และ dist/bundle.js
npm test             # Node tests 7 ไฟล์ (241 checks)
npm run test:e2e     # E2E บน Chromium 6 ไฟล์ (79 tests) ต้องไม่มีโปรแกรมอื่นใช้พอร์ต 8080
npm run serve        # เปิดเว็บที่ http://localhost:8080
```

> [!NOTE]
> Tailwind อ่านไฟล์เอกสารและไฟล์ทดสอบด้วย จึงต้อง `npm run build` ใหม่หลังแก้ไฟล์ใด ๆ ก่อน commit
> ทุก asset ใช้ path สัมพัทธ์ จึงเผยแพร่บน GitHub Pages ใต้ sub-path ได้โดยไม่ต้อง build บนเซิร์ฟเวอร์

---

# 8. การทดสอบและการตรวจสอบความถูกต้อง (Validation and Testing)

```bash
npm run build && npm test && npm run test:e2e
```

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .agents/skills/physics-learning-standard/scripts/validate-repository.ps1 -Target .
```

| ชุดทดสอบ | ขอบเขต | Checks |
| :--- | :--- | ---: |
| [`tests/physics.test.js`](tests/physics.test.js) | ค่าอ้างอิงทุกแถวในแผน §7, การอนุรักษ์ A และ Z, การปฏิเสธ input ที่ไม่ถูกต้อง | 23 |
| [`tests/radiation-data.test.js`](tests/radiation-data.test.js) | ตาราง 20.4 และ 20.5 ตรงหนังสือเรียน, ที่มาของทุกรายการ, สัญลักษณ์ธาตุ | 11 |
| [`tests/utils.test.js`](tests/utils.test.js) | การจัดรูปแบบตัวเลขและเลขนัยสำคัญ | 17 |
| [`tests/storage.test.js`](tests/storage.test.js) | ใช้ prefix `u20_2_` เท่านั้น ไม่แตะข้อมูลของหน่วยอื่น | 12 |
| [`tests/explorer.test.js`](tests/explorer.test.js) | ผลการทอดและการอ่านกราฟของ SIM01, ทิศการเบนและการทะลุผ่านของ SIM02, ค่าของ INFO01 | 32 |
| [`tests/assessment.test.js`](tests/assessment.test.js) | คลังโจทย์ 7/8/5, โหมดสุ่ม, เกณฑ์ตรวจรายข้อ, EXAM01 และ schema | 76 |
| [`tests/integration.test.js`](tests/integration.test.js) | ชั้นสถาปัตยกรรม, ไม่มีเศษของ 20.1, ตัวเลขบนหน้าเว็บตรงกับโมดูลฟิสิกส์ | 70 |
| [`tests/e2e/`](tests/e2e) | smoke, scroll-regions, SIM01, SIM02, INFO01, practice-assessment ที่ 320/390/768/1280 px | 79 |

ผลการรันและรายการที่ NOT RUN อยู่ใน [PROJECT_STATE.md](PROJECT_STATE.md#8-ผลการตรวจสอบ)

---

# 9. การเข้าถึง ภาษา และความเป็นส่วนตัว (Accessibility, Locale and Privacy)

| ด้าน | แนวทางในระบบ |
| :--- | :--- |
| ภาษา | UTF-8, `<html lang="th">`, มีศัพท์ภาษาอังกฤษกำกับ |
| โครงสร้าง | skip link, `<main>`, หัวข้อรับ focus เมื่อเปลี่ยนส่วน |
| แท็บบทเรียน | `role="tablist/tab/tabpanel"` พร้อม `aria-selected` และ `aria-controls` |
| ตารางและสูตร | `<caption>`, `<th scope>`, KaTeX (MathML + HTML) |
| Canvas | `role="img"` + `aria-label` และมีค่าเดียวกันเป็นข้อความ SIM01 มีตารางบันทึกผลด้วย |
| สี | ไม่ใช้สีอย่างเดียว มีรูปร่าง ข้อความ หรือไอคอนกำกับ |
| พื้นที่เลื่อนแนวนอน | โฟกัสและเลื่อนด้วยคีย์บอร์ดได้ ทั้งหน้าไม่ล้นที่ 320 px |
| การเคลื่อนไหว | รองรับ `prefers-reduced-motion` |
| ความเป็นส่วนตัว | ข้อมูลผู้เรียนอยู่ในเครื่องเท่านั้น โหลดจากภายนอกเฉพาะฟอนต์ (Google Fonts) และไอคอน (Font Awesome) |
| ข้อจำกัดที่ทราบ | แท็บบทเรียนไม่รองรับปุ่มลูกศร เมนูมือถือไม่ปิดด้วย Escape และปุ่มนำทางบางปุ่มเตี้ยกว่า 44 px ทั้งหมดคงไว้ตาม Unit 20.1 (ขนาดปุ่ม: R1-D02) |

---

# 10. ที่มา การนำกลับมาใช้ และสิทธิ์การใช้งาน (Provenance, References and License)

**ที่มาของโค้ด:** snapshot (`git archive`) ของ Unit 20.1 ที่ commit `4450788` (ผู้เขียนเดียวกัน สัญญาอนุญาต MIT) โดยไม่นำประวัติ Git มาด้วย รายการไฟล์ที่คงไว้ ปรับ ลบ และสร้างใหม่อยู่ใน [PROJECT_STATE.md](PROJECT_STATE.md#4-inventory-keep--remove--adapt--new)

**เอกสารอ้างอิง**

- สสวท., *หนังสือเรียนรายวิชาเพิ่มเติม ฟิสิกส์ ชั้นมัธยมศึกษาปีที่ 6 เล่ม 6*, บทที่ 20
- สสวท., *คู่มือครูรายวิชาเพิ่มเติม ฟิสิกส์ ชั้นมัธยมศึกษาปีที่ 6 เล่ม 6*, บทที่ 20
- [Physics Learning Standard v1.13.0](.agents/skills/physics-learning-standard/SKILL.md)

repo นี้ไม่มีไฟล์หนังสือเรียนหรือคู่มือครู และภาพประกอบทั้งหมดวาดขึ้นใหม่

**สิทธิ์การใช้งาน:** [MIT License](LICENSE) — ใช้เพื่อการศึกษา พัฒนาต่อยอด และเผยแพร่ได้
#   U n i t - 2 0 - N u c l e a r - P h y s i c s - 2 0 . 2  
 