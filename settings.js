// ════════════════════════════════════════════════════════════════════
//  STATUP SETTINGS: change a link here once and it changes on every page.
//  Write only between the quotes ' ' and press Commit changes.
// ════════════════════════════════════════════════════════════════════

// Payment form of the students: one Google Form for all UGC NET subjects, Paper 1 and Kerala SET
const REGISTER_FORM = 'https://forms.gle/Vtt3k1QPNVzwPgGb6';

// Faculty application form
const FACULTY_FORM = 'https://forms.gle/KV3rf8Y8UznTbmLS8';

// HR mail ID
const HR_MAIL = 'hr.statup@gmail.com';

// Google Sheet link (it ends with /exec). It turns on registration, student performance on all devices, the position in the course,
// the Feedback page, and notifications from your sheet. The steps are in the file "STATUP website script".
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbxmPrhDibfyiX2Eki1yHomdEQPi73MciIvXW7xEEPaDG447lyy8z14VieqJzoVKDdLX8A/exec';

// AI Tutor in the courses and the button "Ask STATUP" on the other pages. true: on. false: both are off.
// The Gemini key and the daily limits are in the sheet script, not here. What the AI knows about STATUP is in ai-facts.txt.
const AI_HELPER = true;

// ───── COURSES, FEES AND PAYMENT FORMS ─────
// Students first fill the short form on the Register page. Then the button "Open the payment form" opens the Google Form of that line.
//   fee    write only the number, for example 2999. For no fee on the website write ''
//   form   the Google Form for payment and the other details. If there is no such form, write ''
//          and the student sees: STATUP will message you on WhatsApp.
// If you change a fee here, it changes on every page of the website. Change it in the Google Form too.
const PROGRAMS = {
  statistics: { name: 'UGC NET Statistics with Paper 1', fee: 3999, form: REGISTER_FORM },
  economics: { name: 'UGC NET Economics with Paper 1', fee: 2999, form: REGISTER_FORM },
  commerce: { name: 'UGC NET Commerce with Paper 1', fee: 2999, form: REGISTER_FORM },
  english: { name: 'UGC NET English with Paper 1', fee: 2999, form: REGISTER_FORM },
  masscomm: { name: 'UGC NET Mass Communication & Journalism with Paper 1', fee: 2999, form: REGISTER_FORM },
  history: { name: 'UGC NET History with Paper 1', fee: 2999, form: REGISTER_FORM },
  management: { name: 'UGC NET Management with Paper 1', fee: 2999, form: REGISTER_FORM },
  paper1: { name: 'UGC NET Paper 1 only', fee: 1499, form: REGISTER_FORM },
  kset: { name: 'Kerala SET Statistics', fee: 2999, form: REGISTER_FORM },
  population: { name: 'UGC NET Population Studies Test Series', fee: '', form: 'https://forms.gle/mmuW5bv4GSzKFTYB6' },
  workshop_r: { name: 'Workshop: R Programming', fee: '', form: 'https://forms.gle/LtQoXyTuEkyiPMAB6' },
  workshop_spss: { name: 'Workshop: SPSS', fee: '', form: 'https://forms.gle/BSEpQ4ykPzGcWpHj7' },
  workshop_python: { name: 'Workshop: Python for Data Analysis', fee: '', form: 'https://forms.gle/jSExWyRFpXmQeFTf8' },
  project: { name: 'Project, Dissertation or Data Analysis Support', fee: '', form: 'https://forms.gle/nQUaVjkwQokqKQe49' },
  // The Google Forms of these four have no questions yet. Add the questions in Google, then paste the form link between the quotes of form.
  workshop_research: { name: 'Workshop: Research Methods and Thesis Design', fee: '', form: '' },
  software: { name: 'Software Training: SPSS, R, Python or Excel', fee: '', form: '' },
  tuition: { name: 'Individual or Group Tuition', fee: '', form: '' },
  tutorials: { name: 'Statistics Tutorials', fee: '', form: '' },
};

// ───── nothing to change below ─────
const RUPEES = n => '₹' + Number(n).toLocaleString('en-IN');
document.addEventListener('DOMContentLoaded', function () {
  const to = { register: REGISTER_FORM, faculty: FACULTY_FORM, hr: HR_MAIL && 'mailto:' + HR_MAIL };
  document.querySelectorAll('[data-link]').forEach(a => { if (to[a.dataset.link]) a.href = to[a.dataset.link]; });
  document.querySelectorAll('[data-hr]').forEach(a => { a.textContent = HR_MAIL; });
  // the fee of a course, wherever it stands on the page
  document.querySelectorAll('[data-fee]').forEach(e => { const p = PROGRAMS[e.dataset.fee]; if (p && p.fee) e.textContent = RUPEES(p.fee); else (e.closest('[data-fee-box]') || e).hidden = true; });
});
