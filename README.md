# STATUP website

The site is plain HTML, CSS and JavaScript. GitHub Pages publishes it from this repository. All files stay in one place, without folders.

## Where to change things

| What you want to do | File |
|---|---|
| Add a 2027 live class, date, teacher, meeting link or recording | `batch-2027-….js` files (one per subject; `batch-2027-paper1.js` is for Paper 1 and shows on every NET course page) |
| Add or remove a student login | `students.js`, sorted by course and batch (make extra lines on `add-student.html`) |
| Turn on student feedback | `feedback.js`, paste the web app address in `FEEDBACK_URL` (steps are in the separate feedback script file) |
| Remove or change the common login | `students.js`: delete the `COMMON_LOGIN` line, or change the words between its quotes |
| Change the last day of access for Paper 1 and all NET courses | `students.js`, `NET_ACCESS_UNTIL` near the top |
| Add an old-style recorded lecture, note, set, book or PYQ for Statistics | `statnet.html` (lists near the bottom) |
| Add Paper 2 notes, question sets or PYQ for another subject | `ugcnet-<subject>.html` (`P2_UNITS` and `P2_PYQS`) |
| Add MCQs | `qb_u1.js` to `qb_u10.js` (Statistics), `qb_p1_…` (Paper 1) |
| Colours, spacing and fonts | `styles.css` (all pages), `course.css` (course pages) |

## A 2027 class, example

```js
{ topics: ["Basic Concepts of Probability"], teacher: 'Teacher name', date: '2027-02-01', time: '7:00 PM', live: 'https://meet.google.com/…', video: '' },
```

After the class, paste the recording link in `video`. The card then shows the video.

Never put passwords or student names in any file of this repository. Everyone can read it.

Icons: Lucide (ISC licence). Maths: KaTeX (MIT). Font: Archivo (OFL). 3D hero: three.js (MIT).
