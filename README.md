# Daily planner

A printed planner for people who don't do well with apps. One day is one open spread: the people you want to invest in and the spiritual things on the left, the day itself on the right, and small places along the bottom to keep what you don't want to forget.

![One day, filled in with made-up entries](example-day.png)

*The names and entries in the picture are made up.*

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

## Fonts

Marcellus and Alegreya Sans, both under the SIL Open Font License. The license texts are in `src/fonts`.
