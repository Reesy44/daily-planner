# Daily planner

A daily planner for people who don't do well with apps, on paper or on a phone. One day is one open spread: the people you want to invest in and the spiritual things on the left, the day itself on the right, and small places along the bottom to keep what you don't want to forget.

![One day, filled in with made-up entries](example-day.png)

*The names and entries in the picture are made up.*

## On a phone

**https://reesy44.github.io/daily-planner/** opens on today. Add it to the home screen and it works like an app, also without internet.

- iPhone: open it in Safari, tap Share, then Add to Home Screen. Write in it from there.
- Android: open it in Chrome and tap Add to home screen.
- Computer: open the same address. The whole day fits in the window, and Chrome or Edge can install it from My planner.

What you write stays on that phone or computer. There's no account, and nothing is sent anywhere. Names, responsibilities and birthdays go in under My planner, and you can save a copy there too.

## Print it

The 2027 PDFs with empty lines are in [Plain version, no names](Plain%20version%2C%20no%20names). Start with the first week (9 sheets), then print the four books, about 100 sheets each.

- US Letter, both sides, flip on the long edge, actual size (100%).
- Only the cover has color. The inside is black.
- Print the "Every day card" on thick paper and cut it in half. It moves from day to day like a bookmark.

## What's inside

- **Every day:** God, husband, children and others, with room for what to do and what to pray for them. Bible reading, prayer, spiritual goals. Birthdays, the hours, responsibilities with a mark for "tomorrow", events being planned. Something remarkable, answered prayer, what God told me to give, what I received unexpectedly, thankful for.
- **Every month:** a calendar with US holidays and church days, and two pages to look back.
- **At the end of the year:** two pages for the whole year.

## Make your own

You need [Node.js](https://nodejs.org), Google Chrome, and Python with PyMuPDF (`pip install pymupdf`).

```
npm install
node src/build.js my-settings.json "My planner"
python src/check.py my-settings.json "My planner"
```

Copy `src/settings.json` to `my-settings.json` and fill in your names, responsibilities and birthdays. `src/sample-settings.json` shows how. Another year works too: holidays are calculated from `year`. The check must end with `ALL OK`.

Git ignores your own settings file and planner folder, so your family's details aren't uploaded by accident.

The phone version is in `docs`: plain HTML and JavaScript, nothing to build. After a change, run `node src/release.js` so phones fetch the new version. `node src/apptest.js chrome use`, `chrome size`, `chrome desk` and `chrome touch` test it.

## Fonts

Marcellus and Alegreya Sans, both under the SIL Open Font License. The license texts are in `src/fonts` and `docs/fonts`.
