// ════════════════════════════════════════════════════════════════════
//  STATUP NOTIFICATIONS
//
//  ADD A NOTIFICATION   Copy one block from { to }, and paste it at the top of the list, just below the line  const NOTIFICATIONS = [
//                       Change the words between the quotes ' ' and press Commit changes.
//  REMOVE               Delete the block from { to },   It also goes away by itself after the "until" date.
//
//  for     'all'                     shows on the Notifications page, the home page and inside every course
//          'statistics'              shows only inside that course. For two courses write 'statistics, kset'
//                                    Course names: statistics, economics, commerce, english, masscomm, history, management, paper1, kset
//  date    year-month-day, for example 2026-12-24
//  until   last day to show it. Leave '' to keep it
//  link    a full link, or REGISTER for the Register page, or FACULTY for the faculty form. Leave '' for no button
//  Do not write a ' inside the text.
// ════════════════════════════════════════════════════════════════════
const NOTIFICATIONS = [
  {
    for: 'all', date: '2026-12-25', until: '2027-01-31', type: 'Feedback',
    title: 'December 2026 batch: please give your feedback',
    text: 'UGC NET December 2026 batch students, please open the Feedback page, log in with your student ID and password, and write a few lines about your classes and notes. You can add your photo too. Your feedback helps new students.',
    button: 'Give feedback', link: 'feedback.html',
  },
  {
    for: 'all', date: '2026-12-24', until: '2027-06-01', type: 'Admission',
    title: '2027 admission open: UGC NET June 2027 batch',
    text: 'Live classes run from 1 February to 1 June 2027, Monday to Friday. Choose Statistics, Economics, Commerce, English, Mass Communication, History or Management. Every subject course includes Paper 1. You can also join Paper 1 only or Kerala SET Statistics. Fill the short form on the Register page, then pay and send the Google Form.',
    button: 'Register now', link: 'REGISTER',
  },
  {
    for: 'all', date: '2026-12-24', until: '2027-01-15', type: 'Faculty',
    title: 'Faculty needed for all UGC NET subjects and Paper 1',
    text: 'PG second year students and above can apply. One unit has 8 online classes: 3 theory classes and 5 MCQ discussion classes. Fill the form or mail your resume to hr.statup@gmail.com. Last date: 15 January 2027.',
    button: 'Apply as faculty', link: 'FACULTY',
  },
  {
    for: 'all', date: '2026-12-24', until: '', type: 'Tests',
    title: 'Test Series and My Performance are open in every course',
    text: 'Take PYQ, mock, unit-wise and topic-wise tests. My Performance shows your logins, study time, scores, critical topics and easy topics. It also shows your position in the course.',
    button: '', link: '',
  },
  {
    for: 'all', date: '2026-12-22', until: '2027-01-10', type: 'Free login',
    title: 'Free login until 10 January 2027',
    text: 'You can look inside every course before you join. The free login is written on the login page of each course.',
    button: '', link: '',
  },
  {
    for: 'economics, commerce, english, masscomm, history, management', date: '2026-12-24', until: '', type: 'Tests',
    title: 'Paper 2 tests are open',
    text: '200 practice questions at UGC NET level: 20 in each unit, with answers and explanations. Open Test Series for unit-wise, topic-wise, mock and surprise tests. Previous year question tests will be added later.',
    button: '', link: '',
  },
  {
    for: 'statistics, kset', date: '2026-12-24', until: '', type: 'Tests',
    title: 'New PYQ tests: UGC NET Statistics June 2026 and ISS 2019 to 2025',
    text: 'Open Test Series, then PYQ papers. Unit-wise and topic-wise PYQ sets are also ready.',
    button: '', link: '',
  },
  {
    for: 'paper1, statistics, economics, commerce, english, masscomm, history, management', date: '2026-12-24', until: '', type: 'Tests',
    title: 'Four new Paper 1 tests from June 2026',
    text: 'The 22 June and 23 June 2026 papers, morning and evening, are now in Test Series.',
    button: '', link: '',
  },
];
