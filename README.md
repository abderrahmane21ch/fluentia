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

**Exercises.** Five types: multiple choice, gap fill, matching, sentence building and dictation. A first wrong answer gets a hint and a second try (a self-correction prompt) before the answer and explanation are shown. Answer checking is lenient with accents and punctuation, and "Retry mistakes" repeats only what you got wrong.

**Retrieval warm-up.** Every lesson opens with three words from the previous lesson to recall before checking.

**Productivity tools:**
- **Today plan:** generated from your progress, with time estimates.
- **Study timer:** counts only active study time. A weekly goal and a 7-day chart show your progress.
- **Study schedule:** a repeating calendar event (Google Calendar or .ics) with a reminder before each session.
- **Mistakes notebook:** every wrong answer is saved until you get it right.
- **Spaced-repetition vocabulary review (SM-2):** new words come back just before you'd forget them.
- **Notes linked to slides:** searchable and downloadable.
- **Q&A:** questions to the teacher, sent by email.

**My learning.** Tabs for Overview, My courses, Notes, Live lessons and Certificates.

**Teacher area** (`#/teacher`):
- **Students:** lessons completed, average score, study time, open mistakes, last activity and next live lesson for every student, with a detail view of what to work on next.
- **Lesson plans** for all 40 lessons, for 25- or 50-minute 1-on-1 classes:
  - six timed stages
  - concept-checking questions
  - instruction checks
  - likely mistakes with correction prompts
  - a speaking task and homework
- **Live teaching panel** next to each plan: a stage timer that warns when a stage runs over, and a correction log (prompted / recast / for later).
- **Lesson reports** for the student or a parent: can-do aims, new words, strengths, next steps, homework and stars. Reports can be copied, printed or emailed.

**Kids demo lesson** (`#/kids`): a 25-minute young-learner lesson at Cambridge Movers (A1) level. It includes:
- flashcards with actions
- listen-and-tap and "What's missing?" games
- comparatives with pictures
- a picture story
- stars for every success
- optional teacher notes for each step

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
assets/js/cloud-config.js      Supabase URL + publishable key (blank = local only)
assets/js/cloud.js             optional cloud sync, auth and shared bookings
assets/js/teaching.js          teacher notes: CCQs, lead-ins, speaking tasks
supabase/schema.sql            database tables, security policies and functions
assets/vendor/                 supabase-js (loaded only when configured)
assets/js/data.js              course registry, placement test, FAQ
assets/js/content/*.js         the 40 lessons
assets/js/core.js              storage, time zones, accounts, progress, SRS, booking, speech
assets/js/ui.js                icons, dialogs, toasts, search, certificates
assets/js/exercises.js         exercise engine
assets/js/router.js, app.js    routing and app shell
assets/js/pages/*.js           one file per page (home, courses, lesson player, my learning, search, review, …)
assets/img/                    course thumbnails and the teacher photo
```

## Cloud database (Supabase)

The site is **local-first**: it always saves to the browser (`localStorage`), so it works offline, from `file://`, and with no setup. Add a free [Supabase](https://supabase.com) project and it also gets:
- **Real accounts:** email and password with Supabase Auth, including password reset.
- **Progress backup and sync across devices:** saves are debounced, carry a version number, and conflicts are merged so a completed lesson or a better score is never lost.
- **Shared booking calendar:** the database refuses two lessons at the same time. Students only see *which* times are taken, never who booked them.
- **Teacher dashboard** listing every student.

If Supabase is unreachable (offline, or a paused free project), the site keeps working on the device and syncs later.

### Setup (about 10 minutes)

1. **Create the project.** Go to supabase.com → **New project** and wait for it to start.
2. **Create the tables.** Open **SQL Editor** → **New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates:
   - the `profiles`, `progress` and `bookings` tables
   - Row Level Security policies, so each student can only read and change their own data
   - the functions the app uses
3. **Set up email sign-in.** Open **Authentication → Providers → Email**.
   - For a demo, turn **Confirm email** off, so students can start straight away.
   - For real students, keep it on and add your own SMTP provider under **Authentication → Emails → SMTP Settings**. Supabase's built-in email only sends to your own team's addresses, about 2 an hour, so students would not get confirmation or reset emails without it.
4. **Set the site address.** Open **Authentication → URL Configuration**.
   - **Site URL:** `https://abderrahmane21ch.github.io/fluentia/`
   - **Redirect URLs:** `https://abderrahmane21ch.github.io/fluentia/**`, plus `http://localhost:8000/**` for local testing.
5. **Connect the site.** Copy the **Project URL** and the **publishable key** (`sb_publishable_…`) from **Project Settings → API Keys** into [`assets/js/cloud-config.js`](assets/js/cloud-config.js), then commit.
   - The publishable key is designed to be public; Row Level Security protects the data.
   - **Never** commit the secret / `service_role` key.
6. **Make yourself the teacher.** Sign up on the site with your own email, then run this once in the SQL Editor:
   ```sql
   update public.profiles set role = 'teacher'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
   **Teacher area → Students** now lists every student.

Good to know:
- **Pausing:** free projects pause after about a week without activity. You can restore them from the dashboard, and the site keeps working locally in the meantime.
- **Backups:** the free plan has no automatic backups, so use **Settings → Export my data**, or Supabase's database export, from time to time.
- **Bundled library:** supabase-js (v2.119.2, MIT licence) is included in `assets/vendor/` and only loads when a URL and key are set.

## Tests

The project was tested with Playwright (headless Chromium):
- every route, slide and all 352 exercises
- level tests, placement, sign-up, booking and review
- XSS payloads in every text field, broken deep links and corrupted storage
- booking across time zones (Kuala Lumpur, Ho Chi Minh City, London, New York)
- cloud sync against a simulated Supabase server: two devices, conflict merge, a double-booking race, offline and recovery
- no horizontal scrolling on mobile
- an axe-core accessibility audit (WCAG 2.2 AA tags) in light and dark themes

## About payments

Checkout is a demo. In production, the pricing page would hand off to Stripe or PayPal.
