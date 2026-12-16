/**
 * @file config.js
 * @description Application Configuration for Unit 20.2 Interactive Physics Learning Portal
 * (Radioactivity). Conforms to Physics Learning Standard (v1.13.0).
 */

/**
 * localStorage namespace for this project. GitHub Pages projects served from the same origin
 * share localStorage, so every key MUST start with this prefix and MUST NOT collide with the
 * keys of the other units.
 */
export const STORAGE_NAMESPACE = 'u20_2_';

export const APP_CONFIG = {
  appName: 'Physics Unit 20.2: Radioactivity',
  projectName: 'Unit-20-Nuclear-Physics-20.2',
  version: '0.1.0',
  standardVersion: 'v1.13.0',
  courseCode: 'ว33206',
  courseName: 'ฟิสิกส์ 6 (ม.6)',
  chapterNumber: 20,
  sectionNumber: '20.2',
  chapterTitleTh: 'ฟิสิกส์นิวเคลียร์ (20.2 กัมมันตภาพรังสี)',
  chapterTitleEn: 'Nuclear Physics: 20.2 Radioactivity',
  schoolName: 'โรงเรียนห้องสอนศึกษา ในพระอุปถัมภ์ฯ',
  author: 'Nopphorn Somboonchai',

  /**
   * Feature availability. P01 delivers the learning content, P02 adds the simulations (SIM01,
   * SIM02 and the INFO01 infographic) and P03 adds PRA01 (20-question practice)
   * and EXAM01 (5-question timed practice exam).
   */
  features: Object.freeze({
    learning: Object.freeze({ available: true, phase: 'P01' }),
    simulations: Object.freeze({ available: true, phase: 'P02' }),
    practice: Object.freeze({ available: true, phase: 'P03' }),
    exam: Object.freeze({ available: true, phase: 'P03' })
  }),

  // --- P03 baseline values (Practice / Timed Exam), Owner-approved in P01 and used since P03. ---
  minRollNumber: 1,
  maxRollNumber: 40,
  numericAnswerTolerance: 0.03, // ±3% by default; a question may set its own (0 = every digit, decision R2-D03)

  exam: {
    durationMinutes: 15,
    totalQuestions: 5,
    maxScore: 10,
    scorePerQuestion: 2,
    passingScore: 6, // 60%
    tolerancePercent: 3.0 // ±3% for general numeric answers; mass numbers and atomic numbers are exact
  },

  diceLab: Object.freeze({
    // SHA-256 of "<projectName>:<passcode>". Not a secret store: see src/application/lab-access.js.
    teacherPasscodeHash: '10f58ba79804693482b2a329e39c7c57d0c8e4774b85c8c3b22eb9a5fe2ef728'
  }),

  storageKeys: {
    examResult: `${STORAGE_NAMESPACE}exam_latest_result`,
    examSession: `${STORAGE_NAMESPACE}exam_active_session`,
    userPreferences: `${STORAGE_NAMESPACE}user_prefs`
  }
};

/**
 * P03 assessment settings that are not part of the approved baseline above. The student-number
 * range is derived from that baseline so there is a single source of truth.
 *
 *  - Practice (PRA01): 20 questions in 3 categories (7 concept, 8 calculation, 5 application).
 *  - Practice exam (EXAM01): 5 questions made of 3 concept + 2 calculation questions, i.e. 60% / 40%
 *    of the 10 points (the point values themselves live in `APP_CONFIG.exam`).
 *  - Generated questions: at most `maxGenerationRetries` regenerations before a question is refused
 *    (Dynamic-Quiz-System-Rules.md, recommended default 3).
 */
export const ASSESSMENT_SETTINGS = Object.freeze({
  practiceQuestionCount: 20,
  practiceCategories: 3,
  examConceptQuestions: 3,
  examCalculationQuestions: 2,
  studentNumberRange: Object.freeze({
    min: APP_CONFIG.minRollNumber,
    max: APP_CONFIG.maxRollNumber
  }),
  maxGenerationRetries: 3,
  maxAnswerLength: 40,
  fullNameLength: Object.freeze({ min: 2, max: 60 }),
  classroomLength: Object.freeze({ min: 1, max: 20 })
});
