// One example day filled in by a made-up person, to test the writing room. node sample.js
process.argv[2] = require('path').join(__dirname, 'sample-settings.json');
const { html, S, G, day } = require('./build.js'), { Y } = G;
const { chromium } = require('playwright-core');
const hand = (x, r, s, x1) => `<text class="h" x="${x * 72}" y="${(Y(r) - .05) * 72}" data-max="${x1 ? (x1 - x) * 72 : 999}">${s}</text>`;
const tk = (x, r) => `<path class="p" d="M${x * 72 + 2} ${(Y(r) - .1) * 72}l3 4l8 -13"/>`, ar = (x, r) => `<path class="p" d="M${x * 72 + 1} ${(Y(r) - .1) * 72}h17m-4 -3.5l4 3.5l-4 3.5"/>`;
const l = [[2.13,0,'Ten quiet minutes before I pick up the phone',7.75],[2.13,1,'Thank Him for getting us home safe Sunday night',7.75],
 [2.13,4,'Ask how the meeting went',4.84],[5.04,4,'Strength for Thursday',7.75],[2.13,5,'Pick up his gray suit',4.84],[5.04,5,'Rest. He is worn out',7.75],
 [2.13,7,'Mail her winter coat',4.84],[5.04,7,'Good friends at college',7.75],[2.13,8,'Practice driving, 20 min',4.84],[5.04,8,'Courage for tryouts',7.75],[2.13,9,'Read with her tonight',4.84],
 [2.13,11,'Call after lunch',4.84],[5.04,11,'Her test results Friday',7.75],[2.13,12,'Soup to her by 5:30',4.84],[5.04,12,'Healing, no fear',7.75],
 [2.13,15,'Psalm 27. Wait for the Lord, it says it twice',7.75],[2.13,17,'The young couple who came Sunday',7.75],[2.13,18,'Wisdom about the house',7.75],[2.36,19,'Learn Psalm 27:4 by heart',7.75],
 [2.13,24,'A deer walked right up to the church door in the',7.75],[2.13,25,'middle of the staff meeting and looked in at us!',7.75],[2.13,27,'Caleb got the job. We prayed since October',7.75]];
const r = [[1.23,5,'Coffee, Psalm 27',3.9],[1.23,6,'7:40 Grace to school',3.9],[1.23,8,'9:15 staff meeting',3.9],[1.23,11,'Lunch with Beth',3.9],[1.23,13,'2:30 dentist, Noah',3.9],[1.23,15,'Practice until 5:30',3.9],[1.23,18,'Women’s study, here',3.9],
 [4.98,1,'1'],[6.75,1,'two helpers',8.05],[6.3,2,'text Ruth',8.05],[5.39,3,'Count chairs for Sunday',8.05],[5.95,6,'chili, use the beef',8.05],[4.98,7,'2'],[5.8,7,'electric, due 15th',8.05],[5.39,8,'Call about the dryer',8.05],[5.39,11,'Library books back',8.05],[5.39,12,'Card for Carol',8.05],
 [4.18,16,'Women’s breakfast Feb 6: ask Ruth',8.05],[4.18,17,'Noah turns 16, Jan 30: order cake',8.05],
 [2.58,24,'$50 to the young mom ahead of me at the store',8.05],[2.58,26,'$118 back from the insurance. No idea why!',8.05],[2.58,28,'Everyone at the table at the same time tonight',8.05]];
(async () => {
  require('fs').mkdirSync(__dirname + '/../out/look', { recursive: true });
  const [a, b] = day(G.U(2027, 1, 12)), put = (s, t) => s.replace('</svg>', t + '</svg>');
  const A = put(a, l.map(x => hand(...x)).join('') + tk(2.1, 19)), B = put(b, r.map(x => hand(...x)).join('') + [1, 2, 6, 7, 11].map(k => tk(5.12, k)).join('') + [3, 8].map(k => ar(5.12, k)).join(''));
  const br = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }), p = await br.newPage();
  await p.setContent(html([A, B]) + '<style>.h{font-family:"Segoe Print";font-size:11.5px;fill:#1f3a93!important}.p{stroke:#1f3a93!important;stroke-width:1.3}</style>'); await p.evaluate(() => document.fonts.ready);
  console.log('over the line:', await p.evaluate(() => [...document.querySelectorAll('text[data-max]')].filter(t => t.getComputedTextLength() > +t.dataset.max).map(t => t.textContent)));
  await p.pdf({ path: __dirname + '/../out/look/sample.pdf', preferCSSPageSize: true, printBackground: true }); await br.close();
})();
