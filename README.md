# Fluentia — English & French courses

An online language school built for **Abderrahmane Amar Chaouch**, an English and French teacher based in Kuala Lumpur.
It works like a small Moodle: structured courses by CEFR level, lessons with slides and exercises, grades, level tests and certificates. Live 1-on-1 lessons can be booked on top.

Built from scratch with **HTML, CSS and vanilla JavaScript**: no framework, no build step, no dependencies.

**Live site:** https://abderrahmane21ch.github.io/fluentia/

## What's inside

**Courses.** English and French at levels A1, A2, B1 and B2. Each course has 5 lessons, for **40 lessons**, **198 slides**, **352 exercises** and **320 vocabulary words** in total. French is explained in English.

**Course pages.** Each course has a page with a header and an enrol card. It shows "What you'll learn", the full course content (lectures with durations and completion ticks), requirements, a description, the instructor and related courses.

**Course player.** A full-screen player with:
- a sidebar of lectures (slides, practice and summary) with completion ticks
- your progress in the top bar
- tabs for Overview, Notes, Q&A, Glossary and Announcements

**Slides.** Every example, dialogue and word has audio. Dialogues play line by line. You can use the keyboard (← → to move, F for full screen, N for a new note), swipe on a phone, or go full screen.

**Exercises.** Five types: multiple choice, gap fill, matching, sentence building and dictation. You get instant feedback and explanations, and answer checking is lenient with accents and punctuation. "Retry mistakes" repeats only what you got wrong.

**Productivity tools:**
- **Today plan:** generated from your progress, with time estimates.
- **Study timer:** counts only active study time. A weekly goal and a 7-day chart show your progress.
- **Study schedule:** a repeating calendar event (Google Calendar or .ics) with a reminder before each session.
- **Mistakes notebook:** every wrong answer is saved until you get it right.
- **Spaced-repetition vocabulary review (SM-2):** new words come back just before you'd forget them.
- **Notes linked to slides:** searchable and downloadable.
- **Q&A:** questions to the teacher, sent by email.

**My learning.** Tabs for Overview, My courses, Notes, Live lessons and Certificates.

**Search.** A header search with instant suggestions (press `/`). It covers courses, lessons, grammar topics and every vocabulary word.

**Also included:**
- placement test and level tests with certificates
- live-lesson booking in your own timezone, with USD credits, rescheduling, cancellation and calendar export
- a classroom with a whiteboard for each live lesson
- light and dark themes, a responsive layout and keyboard support

**Try it in one click:** on **Sign in**, choose **"Explore with a demo student account"**.

## Run locally

Open `index.html` in a browser. For the microphone features, serve the folder over `http://localhost`:

```bash
python3 -m http.server 8000
```

## Adding or editing lessons

Lessons live in `assets/js/content/<language>-<level>.js`. Each lesson has this shape:

```js
{
  title: 'My family', focus: 'Possessive adjectives · have got', minutes: 20,
  goals: ['…'],
  slides: [ { t: 'table', title, head: [...], rows: [[...]] }, { t: 'text', title, body: ['…'] },
            { t: 'dialogue', title, lines: [[speaker, line, translation?]] }, { t: 'examples', title, items: [[sentence, note]] },
            { t: 'vocab', title, words: [[term, meaning]] }, { t: 'mistakes', title, items: [[wrong, right, why]] } ],
  vocab: [[term, meaning], …],
  practice: [ ['choice', question, [correct, ...wrong], explanation],
              ['gap', 'Text with ___', ['answer', 'alternative'], explanation],
              ['match', instruction, [[left, right], …]],
              ['order', 'Sentence to rebuild.', 'translation (optional)'],
              ['listen', 'Sentence to dictate.'] ],
  summary: ['…']
}
```

Text supports `**bold**`, `*italic*` and `~~strikethrough~~`. A cover slide, a key-vocabulary slide and a summary slide are added automatically.

## Customise

`assets/js/config.js` holds the teacher profile, availability, live-lesson prices (USD), lesson topics and booking rules.

## Project structure

```
index.html
assets/css/styles.css          design system (light + dark)
assets/js/config.js            teacher & business settings
assets/js/data.js              course registry, placement test, FAQ
assets/js/content/*.js         the 40 lessons
assets/js/core.js              storage, time zones, accounts, progress, SRS, booking, speech
assets/js/ui.js                icons, dialogs, toasts, search, certificates
assets/js/exercises.js         exercise engine
assets/js/router.js, app.js    routing and app shell
assets/js/pages/*.js           one file per page (home, courses, lesson player, my learning, search, review, …)
assets/img/                    course thumbnails and the teacher photo
```

## About the data

This portfolio version stores accounts and progress in the browser (`localStorage`), and checkout is a demo.
In production, the same modules would talk to an API (for example Node/Express or Firebase), with Stripe or PayPal for payments.
