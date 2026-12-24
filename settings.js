// ════════════════════════════════════════════════════════════════════
//  STATUP SETTINGS: change a link here once and it changes on every page.
//  Write only between the quotes ' ' and press Commit changes.
// ════════════════════════════════════════════════════════════════════

// Student registration form: one Google Form for all UGC NET subjects, Paper 1 and Kerala SET
const REGISTER_FORM = 'https://forms.gle/Vtt3k1QPNVzwPgGb6';

// Faculty application form
const FACULTY_FORM = 'https://forms.gle/KV3rf8Y8UznTbmLS8';

// HR mail ID
const HR_MAIL = 'hr.statup@gmail.com';

// Google Sheet link (it ends with /exec). It turns on student performance on all devices,
// the Feedback page, and notifications from your sheet. The steps are in the file "STATUP website script".
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbxmPrhDibfyiX2Eki1yHomdEQPi73MciIvXW7xEEPaDG447lyy8z14VieqJzoVKDdLX8A/exec';

// ───── nothing to change below ─────
document.addEventListener('DOMContentLoaded', function () {
  const to = { register: REGISTER_FORM, faculty: FACULTY_FORM, hr: HR_MAIL && 'mailto:' + HR_MAIL };
  document.querySelectorAll('[data-link]').forEach(a => { if (to[a.dataset.link]) a.href = to[a.dataset.link]; });
  document.querySelectorAll('[data-hr]').forEach(a => { a.textContent = HR_MAIL; });
});
