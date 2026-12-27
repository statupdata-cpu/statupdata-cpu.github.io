# STATUP website

The site is plain HTML, CSS and JavaScript. GitHub Pages publishes it from this repository. All files stay in one place, without folders.

## Where to change things

| What you want to do | File |
|---|---|
| Add a 2027 live class, date, teacher, meeting link or recording | `batch-2027-….js` files (one per subject; `batch-2027-paper1.js` is for Paper 1 and shows on every NET course page) |
| Add or remove a student login | `students.js`, sorted by course and batch (make extra lines on `add-student.html`) |
| Change the student form link, faculty form link or HR mail on all pages | `settings.js` |
| Turn on student performance for all devices, feedback, and notifications from a Google Sheet | `settings.js`, paste the web app address in `SHEET_URL` (steps are in the separate file "STATUP website script") |
| Add or remove a notification (main site or one course) | `notifications.js`, or the Notifications tab of the Google Sheet |
| Turn the AI Tutor and Ask STATUP on or off | `settings.js`, `AI_HELPER` (the Gemini key and the daily limits are only in the Google Sheet script) |
| Change what the AI knows about STATUP | `ai-facts.txt` |
| Stop the demo login | `students.js`: delete the one line inside `visitor` |
| Change the last day of access for Paper 1 and all NET courses | `students.js`, `NET_ACCESS_UNTIL` near the top |
| Add an old-style recorded lecture, note, set, book or PYQ for Statistics | `statnet.html` (lists near the bottom) |
| Add Paper 2 notes, question sets or PYQ for another subject | `ugcnet-<subject>.html` (`P2_UNITS` and `P2_PYQS`) |
| Questions of the Test Series | `qb_u1.js` to `qb_u10.js` (Statistics practice), `qb_pyq_stat1.js` and `qb_pyq_stat2.js` (Statistics PYQ), `qb_p1_…` (Paper 1 PYQ), and `qb_ec.js` Economics, `qb_co.js` Commerce, `qb_en.js` English, `qb_mc.js` Mass Communication, `qb_hi.js` History, `qb_mg.js` Management (Paper 2 practice). `tests-data.js` has the topic list and the number of questions in each unit and topic. It must be made again after questions are added |
| Test Series, My Performance, Notifications: how they work and look | `tests.js`, `progress.js`, `notices.js`, `study.css` |
| AI Tutor and Ask STATUP: how they work and look | `ai.js`, end of `styles.css` |
| Colours, spacing and fonts | `styles.css` (all pages), `course.css` (course pages) |

## A 2027 class, example

```js
{ topics: ["Basic Concepts of Probability"], teacher: 'Teacher name', date: '2027-02-01', time: '7:00 PM', live: 'https://meet.google.com/…', video: '' },
```

After the class, paste the recording link in `video`. The card then shows the video.

Never put passwords or student names in any file of this repository. Everyone can read it.
The ready IDs show the name Student. To show the real name, type it in your private Google Sheet, tab Student IDs. The website shows it after the next login.

Icons: Lucide (ISC licence). Maths: KaTeX (MIT). Font: Archivo (OFL). 3D hero: three.js (MIT).
