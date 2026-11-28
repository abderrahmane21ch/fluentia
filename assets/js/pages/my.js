/* ==========================================================================
   Fluentia — My learning: today plan, weekly goal, courses, notes,
   live lessons, certificates. Also the schedule and goal dialogs.
   ========================================================================== */
window.FL = window.FL || {};
FL.pages = FL.pages || {};
FL.views = FL.views || {};

/* -------------------------------------------------- Study schedule dialog */
FL.views.scheduleModal = function (done) {
  const { icon, esc } = FL.ui;
  const d = FL.db.load();
  const s = d.schedule || { days: [1, 3, 5], time: '19:00', minutes: 20 };
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const order = [1, 2, 3, 4, 5, 6, 0];
  FL.ui.modal({
    title: 'Schedule learning time',
    body: `<p class="small muted">Choose when you’ll study. You’ll get a repeating event in your calendar with a reminder 10 minutes before.</p>
      <div class="label mb-1">Days</div>
      <div class="day-pick" role="group" aria-label="Days">${order.map(i => `<button type="button" data-day="${i}" aria-pressed="${s.days.includes(i)}">${names[i]}</button>`).join('')}</div>
      <div class="grid g-2 mt-2" style="gap:0 14px">
        <div class="field"><label for="sc-time">Time</label><input id="sc-time" class="input" type="time" value="${esc(s.time)}"></div>
        <div class="field"><label for="sc-min">Duration</label><select id="sc-min" class="select">${[10, 15, 20, 30, 45, 60].map(m => `<option value="${m}" ${s.minutes === m ? 'selected' : ''}>${m} minutes</option>`).join('')}</select></div>
      </div>
      <p class="field-error" id="sc-err"></p>
      <div id="sc-done" hidden></div>`,
    actions: [
      ...(d.schedule ? [{ label: 'Remove schedule', className: 'btn-quiet', onClick() { FL.db.mutate(x => { x.schedule = null; }); FL.ui.toast('Schedule removed.', 'success'); done && done(); } }] : []),
      { label: 'Save schedule', className: 'btn-dark', onClick({ el }) {
        const days = [...el.querySelectorAll('[data-day][aria-pressed="true"]')].map(b => +b.dataset.day);
        const time = el.querySelector('#sc-time').value || '19:00';
        if (!days.length) { el.querySelector('#sc-err').textContent = 'Choose at least one day.'; return false; }
        const sched = { days, time, minutes: +el.querySelector('#sc-min').value };
        FL.db.mutate(x => { x.schedule = sched; });
        const box = el.querySelector('#sc-done');
        box.hidden = false;
        box.innerHTML = `<div class="notice good">${icon('check-circle')}<div><strong>Saved.</strong> Add it to your calendar so you get reminders:
          <div class="row wrap mt-1"><a class="btn btn-outline btn-sm" href="${esc(FL.study.scheduleGoogle(sched))}" target="_blank" rel="noopener">Google Calendar</a><button type="button" class="btn btn-outline btn-sm" data-ics>Apple / Outlook (.ics)</button></div></div></div>`;
        box.querySelector('[data-ics]').addEventListener('click', () => FL.ui.download('fluentia-study-time.ics', FL.study.scheduleIcs(sched), 'text/calendar'));
        el.querySelector('.modal-foot').innerHTML = '<button type="button" class="btn btn-dark" data-close>Done</button>';
        done && done();
        return false;
      } }
    ],
    onMount({ el }) { el.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')))); }
  });
};

FL.views.goalModal = function (done) {
  const d = FL.db.load();
  const cur = d.profile.weeklyMinutes || 60;
  FL.ui.modal({
    title: 'Weekly learning goal',
    body: `<p class="small muted">How much time do you want to spend learning each week? Time is counted only while you are actively studying.</p>
      <div class="option-list">${[[30, 'Casual', 'About 5 minutes a day'], [60, 'Regular', 'About 10 minutes a day'], [120, 'Serious', 'About 20 minutes a day'], [210, 'Intense', 'About 30 minutes a day']]
        .map(([m, t, s]) => `<button type="button" class="option" role="radio" aria-checked="${cur === m}" data-min="${m}"><span><strong>${m} minutes · ${t}</strong><small>${s}</small></span></button>`).join('')}</div>`,
    actions: [{ label: 'Cancel', className: 'btn-quiet' }, { label: 'Save goal', className: 'btn-dark', onClick({ el }) {
      const b = el.querySelector('.option[aria-checked="true"]');
      if (b) FL.db.mutate(x => { x.profile.weeklyMinutes = +b.dataset.min; });
      done && done();
    } }],
    onMount({ el }) { el.querySelectorAll('.option').forEach(b => b.addEventListener('click', () => el.querySelectorAll('.option').forEach(x => x.setAttribute('aria-checked', String(x === b))))); }
  });
};

/* ------------------------------------------------------------ My learning */
FL.pages.my = {
  title: 'My learning',
  auth: true,
  TABS: [['overview', 'Overview'], ['courses', 'My courses'], ['notes', 'Notes'], ['live', 'Live lessons'], ['certificates', 'Certificates']],
  render(p, q) {
    const tab = this.TABS.some(t => t[0] === q.tab) ? q.tab : 'overview';
    return `
    <section class="my-band"><div class="container">
      <h1>My learning</h1>
      <nav class="my-tabs" role="tablist">${this.TABS.map(([id, label]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${tab === id}">${label}</button>`).join('')}</nav>
    </div></section>
    <section class="container section-sm" id="my"></section>`;
  },
  mount(root, p, q) {
    const { icon, esc } = FL.ui;
    const el = root.querySelector('#my');
    const self = this;
    let tab = this.TABS.some(t => t[0] === q.tab) ? q.tab : 'overview';
    let courseFilter = 'all', noteQuery = '';
    FL.db.processCompletedLessons();

    function lessonItem(b, past) {
      const t = FL.schedule.lessonType(b.type);
      const st = FL.db.bookingStatus(b);
      const now = Date.now();
      const canJoin = now >= b.start - FL.config.booking.joinEarlyMinutes * 60000 && now < b.end;
      return `<div class="lesson-item">
        <div class="date-tile"><div class="m">${FL.time.fmt(b.start, { month: 'short' })}</div><div class="d">${FL.time.fmt(b.start, { day: 'numeric' })}</div></div>
        <div class="li-body"><strong>${esc(t.name)} · ${esc(b.topic || 'General')}</strong>
          <span class="small muted">${FL.time.fmt(b.start, { weekday: 'long' })}, ${FL.time.fmtTime(b.start)}–${FL.time.fmtTime(b.end)}${past ? '' : ` · ${st === 'live' ? '<span class="tag red">Live now</span>' : FL.time.relative(b.start)}`}</span></div>
        <div class="li-actions">${past ? `<a class="btn btn-quiet btn-sm" href="#/classroom/${b.id}">Lesson notes</a>` : `
          ${canJoin ? `<a class="btn btn-dark btn-sm" href="${esc(FL.config.teacher.meetingLink)}" target="_blank" rel="noopener">${icon('video')} Join</a>` : ''}
          <a class="btn btn-outline btn-sm" href="#/classroom/${b.id}">Classroom</a>
          <button type="button" class="icon-btn sm" data-ics="${b.id}" title="Add to calendar" aria-label="Add to calendar">${icon('calendar')}</button>
          ${st === 'upcoming' ? `<button type="button" class="icon-btn sm" data-resched="${b.id}" title="Reschedule" aria-label="Reschedule">${icon('repeat')}</button>
          <button type="button" class="icon-btn sm" data-cancel="${b.id}" title="Cancel" aria-label="Cancel lesson">${icon('x')}</button>` : ''}`}</div></div>`;
    }
    function heatmap(d) {
      const today = FL.time.localKey();
      const wd = (FL.time.weekdayOfKey(today) + 6) % 7;
      const start = FL.time.addDaysKey(today, -(16 * 7 + wd));
      let cells = '', active = 0;
      for (let i = 0; i < 17 * 7; i++) {
        const k = FL.time.addDaysKey(start, i);
        const min = Math.round((d.studyTime[k] || 0) / 60);
        const v = min || (d.activity[k] ? 1 : 0);
        if (v) active++;
        const l = v === 0 ? 0 : v <= 5 ? 1 : v <= 15 ? 2 : v <= 30 ? 3 : 4;
        cells += `<i data-l="${l}" class="${k > today ? 'future' : ''}" title="${k}: ${min ? min + ' min' : v ? 'active' : 'no activity'}"></i>`;
      }
      return `<div class="heatmap" role="img" aria-label="${active} active days in the last 17 weeks">${cells}</div><p class="tiny muted mt-1 mb-0">${active} active days in the last 17 weeks</p>`;
    }

    const VIEWS = {
      overview() {
        const user = FL.auth.current();
        const d = FL.db.load();
        const plan = FL.study.todayPlan(d);
        const left = plan.filter(x => !x.done).reduce((s, x) => s + x.min, 0);
        const week = FL.study.week(d);
        const weekMin = week.reduce((s, x) => s + x.min, 0);
        const goal = d.profile.weeklyMinutes || 60;
        const max = Math.max(goal / 7, ...week.map(x => x.min), 5);
        const streak = FL.game.streak(d);
        const ns = FL.study.nextStep(d);
        const lv = FL.course.levelOf(ns.lesson);
        const pr = FL.courseProgress(lv, d);
        const nextS = FL.study.nextSession(d.schedule);
        const mk = Object.keys(d.mistakes).length;
        const due = FL.srs.totalDue(d);
        const up = FL.db.myBookings().filter(b => ['upcoming', 'live'].includes(FL.db.bookingStatus(b)))[0];
        return `
        <p class="greet">${FL.time.greeting()}, <strong>${esc(FL.util.firstName(user.name))}</strong>. ${plan.every(x => x.done) ? 'You’ve done everything planned for today. Nice work.' : `About <strong>${left} minutes</strong> of study planned for today.`}</p>
        <div class="my-grid">
          <div class="stack">
            <div class="card">
              <div class="card-head"><h2 class="h3">Today</h2><span class="small muted">${FL.time.fmt(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' }, FL.time.browserTz())}</span></div>
              <ol class="today-list">${plan.map(x => `<li class="${x.done ? 'done' : ''}">
                <span class="cb ${x.done ? 'on' : ''}">${x.done ? icon('check') : ''}</span>
                <div><a href="${x.href}"><strong>${esc(x.title)}</strong></a><div class="tiny muted">${esc(x.sub)} · ${x.min} min</div></div>
                ${x.done ? '<span class="tiny muted">Done</span>' : `<a class="btn btn-outline btn-sm" href="${x.href}">Start</a>`}</li>`).join('')}</ol>
            </div>

            <a class="continue-card" href="${ns.href}">
              <img src="assets/img/${lv.key}.jpg" alt="">
              <div><div class="tiny muted">${esc(FL.course.title(lv))} · Lesson ${ns.lesson.n} of ${lv.lessons.length}</div>
                <strong>${esc(ns.lesson.title)}</strong>
                <div class="small">${esc(ns.label)} · ${ns.min} min</div>
                <div class="progress mt-1"><span style="width:${pr.pct}%"></span></div><div class="tiny muted mt-1">Course ${pr.pct}% complete</div></div>
              <span class="play">${icon('play')}</span>
            </a>

            <div class="card">
              <div class="card-head"><h2 class="h3">My to-do</h2><span class="small muted">${d.homework.filter(h => h.done).length} of ${d.homework.length} done</span></div>
              ${d.homework.length ? d.homework.map(h => `<div class="hw-item ${h.done ? 'done' : ''}"><input type="checkbox" data-hw="${h.id}" ${h.done ? 'checked' : ''} aria-label="Done: ${esc(h.text)}">
                <span class="hw-text">${esc(h.text)}</span>${h.link ? `<a class="small" href="${esc(h.link)}">Open</a>` : ''}${h.mine ? `<button type="button" class="icon-btn sm" data-hw-del="${h.id}" aria-label="Delete">${icon('trash')}</button>` : ''}</div>`).join('') : '<p class="muted small">Nothing here yet.</p>'}
              <form class="row mt-2" data-hw-add><input class="input" name="task" maxlength="140" placeholder="Add a task, e.g. “watch a film in French”" aria-label="New task"><button class="btn btn-outline" type="submit">Add</button></form>
            </div>
          </div>

          <div class="stack">
            <div class="card">
              <div class="card-head"><h2 class="h3">This week</h2><button type="button" class="btn-link small" data-goal>Edit goal</button></div>
              <p class="mb-1"><strong class="big-num">${weekMin}</strong> <span class="muted">of ${goal} min</span></p>
              <div class="progress ${weekMin >= goal ? 'green' : ''} mb-2"><span style="width:${Math.min(100, weekMin / goal * 100)}%"></span></div>
              <div class="bars" role="img" aria-label="Minutes studied per day">${week.map(x => `<div class="bar-col ${x.today ? 'today' : ''}"><span class="bar-v">${x.min || ''}</span><i style="height:${Math.round(x.min / max * 100)}%"></i><span class="bar-l">${x.label}</span></div>`).join('')}</div>
              <p class="tiny muted mt-1 mb-0">${streak ? `${streak}-day streak · ` : ''}${weekMin >= goal ? 'Goal reached this week.' : `${goal - weekMin} min to go.`}</p>
            </div>
            <div class="card">
              <div class="card-head"><h2 class="h3">Study schedule</h2><button type="button" class="btn-link small" data-schedule>${d.schedule ? 'Edit' : 'Set up'}</button></div>
              ${d.schedule ? `<p class="mb-1">${d.schedule.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(x => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x]).join(', ')} at ${esc(d.schedule.time)} · ${d.schedule.minutes} min</p>
                <p class="small muted mb-0">${nextS ? `Next: ${FL.time.fmt(nextS, { weekday: 'long', hour: 'numeric', minute: '2-digit' }, FL.time.browserTz())}` : ''}</p>`
                : '<p class="small muted mb-0">Pick the days and time you’ll study and add them to your calendar with reminders.</p>'}
            </div>
            <div class="card quick">
              <a href="#/review"><strong>${due}</strong><span>words to review</span></a>
              <a href="#/review?tab=mistakes"><strong>${mk}</strong><span>mistakes to fix</span></a>
              <a href="#/my?tab=notes"><strong>${d.lnotes.length}</strong><span>notes</span></a>
            </div>
            ${up ? `<div class="card"><div class="card-head"><h2 class="h3">Next live lesson</h2></div>${lessonItem(up, false)}</div>`
              : `<div class="card"><div class="card-head"><h2 class="h3">Live lessons</h2></div><p class="small muted">Practise speaking with ${esc(FL.config.teacher.shortName)} and get personal correction.</p><a class="btn btn-outline btn-sm" href="#/book${d.trialUsed ? '' : '?type=trial'}">${d.trialUsed ? 'Book a lesson' : 'Book a free trial'}</a></div>`}
            <div class="card"><div class="card-head"><h2 class="h3">Activity</h2></div>${heatmap(d)}</div>
          </div>
        </div>`;
      },
      courses() {
        const d = FL.db.load();
        const mine = FL.study.enrolledLevels(d);
        const filt = mine.filter(l => { const pr = FL.courseProgress(l, d); return courseFilter === 'all' || (courseFilter === 'done' ? pr.pct === 100 : pr.pct < 100); });
        return `<div class="row between wrap mb-2"><div class="seg">${[['all', 'All'], ['progress', 'In progress'], ['done', 'Completed']].map(([k, l]) => `<button type="button" data-cf="${k}" aria-pressed="${courseFilter === k}">${l}</button>`).join('')}</div>
          <a class="btn btn-outline btn-sm" href="#/courses">Browse courses</a></div>
          ${filt.length ? `<div class="grid-cards g4">${filt.map(l => FL.views.courseCard(l, d, { learn: true })).join('')}</div>`
            : `<div class="empty">${mine.length ? 'No courses in this list.' : 'You haven’t enrolled in a course yet.'} <a href="#/courses">Find a course</a></div>`}`;
      },
      notes() {
        const d = FL.db.load();
        const f = FL.util.normalizeText(noteQuery);
        const list = FL.study.notes(null, d).filter(n => { const l = FL.course.lesson(n.lessonId); return l && (!f || FL.util.normalizeText(n.text + ' ' + l.title).includes(f)); });
        const groups = {};
        list.forEach(n => { const l = FL.course.lesson(n.lessonId); (groups[l.levelKey] = groups[l.levelKey] || []).push(n); });
        return `<div class="row between wrap mb-2"><input class="input" id="nq" type="search" value="${esc(noteQuery)}" placeholder="Search ${d.lnotes.length} notes" style="max-width:340px" aria-label="Search notes">
            ${d.lnotes.length ? '<button type="button" class="btn btn-outline btn-sm" data-dl-notes>Download all notes</button>' : ''}</div>
          ${list.length ? Object.entries(groups).map(([k, ns]) => { const lv = FL.course.levelByKey(k); return `<h2 class="h4 mt-3">${esc(FL.course.title(lv))}: ${esc(lv.name)}</h2>
            <ul class="notes">${ns.map(n => { const l = FL.course.lesson(n.lessonId); return `<li><a class="slide-badge" href="#/lesson/${l.id}?s=${n.slide}">L${l.n} · Slide ${n.slide + 1}</a>
              <div class="note-body"><div class="note-text">${esc(n.text)}</div><div class="tiny muted">${esc(l.title)} · ${FL.time.fmtDate(n.at, FL.time.browserTz())}</div></div></li>`; }).join('')}</ul>`; }).join('')
            : `<div class="empty">${d.lnotes.length ? 'No notes match your search.' : 'Your notes will appear here. In any lesson, open the <strong>Notes</strong> tab (or press <span class="kbd">N</span>) to write a note linked to the slide you’re on.'}</div>`}`;
      },
      live() {
        const d = FL.db.load();
        const mine = FL.db.myBookings();
        const up = mine.filter(b => ['upcoming', 'live'].includes(FL.db.bookingStatus(b)));
        const past = mine.filter(b => FL.db.bookingStatus(b) === 'completed').reverse();
        return `<div class="row between wrap mb-2"><p class="mb-0">You have <strong>${FL.util.plural(d.credits, 'lesson credit')}</strong>. <a href="#/pricing">Buy credits</a></p><a class="btn btn-dark btn-sm" href="#/book">Book a lesson</a></div>
          <div class="card"><h2 class="h3">Upcoming</h2>${up.length ? up.map(b => lessonItem(b, false)).join('') : '<p class="muted mb-0">No lessons booked.</p>'}</div>
          <div class="card mt-2"><h2 class="h3">Past lessons</h2>${past.length ? past.map(b => lessonItem(b, true)).join('') : '<p class="muted mb-0">Your completed lessons and their notes will appear here.</p>'}</div>`;
      },
      certificates() {
        const d = FL.db.load();
        return `<p class="muted">Pass a course’s level test with 70% or more to earn its certificate.</p>
          <div class="cert-list">${FL.course.allLevels().map(l => {
            const t = d.levelTests[l.key];
            const st = FL.learn.levelStats(l, d);
            return `<div class="cert-row ${t && t.passed ? 'earned' : ''}"><img src="assets/img/${l.key}.jpg" alt="">
              <div><strong>${esc(FL.course.title(l))}: ${esc(l.name)}</strong><div class="small muted">${t && t.passed ? `Earned · best score ${t.best}%` : `${st.done} of ${st.total} lessons · ${t ? `best test score ${t.best}%` : 'test not taken yet'}`}</div></div>
              ${t && t.passed ? `<button type="button" class="btn btn-dark btn-sm" data-cert="${l.key}">Download</button>` : `<a class="btn btn-outline btn-sm" href="#/test/${l.lang}/${l.id}">${st.done === st.total ? 'Take the test' : 'View test'}</a>`}</div>`;
          }).join('')}</div>`;
      }
    };

    function draw() {
      root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
      el.innerHTML = VIEWS[tab]();
      const nq = el.querySelector('#nq');
      if (nq) nq.addEventListener('input', FL.util.debounce(() => { noteQuery = nq.value; draw(); const n = el.querySelector('#nq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200));
    }
    root.addEventListener('click', async e => {
      const t = e.target;
      const tb = t.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; history.replaceState(null, '', '#/my' + (tab === 'overview' ? '' : '?tab=' + tab)); draw(); return; }
      const cf = t.closest('[data-cf]'); if (cf) { courseFilter = cf.dataset.cf; draw(); return; }
      if (t.closest('[data-goal]')) return FL.views.goalModal(draw);
      if (t.closest('[data-schedule]')) return FL.views.scheduleModal(draw);
      const ce = t.closest('[data-cert]'); if (ce) { const lv = FL.course.levelByKey(ce.dataset.cert); FL.pages.test.cert(lv, FL.db.load().levelTests[lv.key].best); return; }
      if (t.closest('[data-dl-notes]')) {
        const d = FL.db.load();
        const txt = FL.study.notes(null, d).map(n => { const l = FL.course.lesson(n.lessonId); return l ? `${FL.course.title(FL.course.levelOf(l))} · Lesson ${l.n}: ${l.title} · slide ${n.slide + 1}\n${n.text}\n` : ''; }).join('\n');
        FL.ui.download('fluentia-notes.txt', txt); return;
      }
      const ics = t.closest('[data-ics]'); if (ics) { const b = FL.db.myBookings().find(x => x.id === ics.dataset.ics); if (b) FL.ui.download(`lesson-${FL.time.dayKey(b.start)}.ics`, FL.cal.ics(b), 'text/calendar'); return; }
      const rs = t.closest('[data-resched]'); if (rs) { FL.router.go('/book?reschedule=' + rs.dataset.resched); return; }
      const cn = t.closest('[data-cancel]');
      if (cn) {
        const b = FL.db.myBookings().find(x => x.id === cn.dataset.cancel);
        if (!b) return;
        const refundable = b.start - Date.now() >= FL.config.booking.cancelHours * 3600000;
        const ok = await FL.ui.confirm({ title: 'Cancel this lesson?', body: `${FL.time.fmtDateLong(b.start)} at ${FL.time.fmtTime(b.start)}.<br><br>${refundable ? (b.credits ? `Your ${FL.util.plural(b.credits, 'credit')} will be refunded.` : 'This lesson was free.') : `<strong>It starts in less than ${FL.config.booking.cancelHours} hours, so the credit can’t be refunded.</strong>`}`, confirmLabel: 'Cancel lesson', cancelLabel: 'Keep it', danger: true });
        if (!ok) return;
        const r = FL.schedule.cancel(b.id);
        if (r.ok) { FL.ui.toast(r.refunded ? `Lesson cancelled. ${FL.util.plural(r.refunded, 'credit')} refunded.` : 'Lesson cancelled.', 'success'); draw(); }
        return;
      }
      const hd = t.closest('[data-hw-del]'); if (hd) { FL.db.mutate(d => { d.homework = d.homework.filter(h => h.id !== hd.dataset.hwDel); }); draw(); }
    });
    root.addEventListener('change', e => {
      const cb = e.target.closest('[data-hw]');
      if (!cb) return;
      FL.db.mutate(d => { const h = d.homework.find(x => x.id === cb.dataset.hw); if (h) h.done = cb.checked; });
      draw();
    });
    root.addEventListener('submit', e => {
      const f = e.target.closest('[data-hw-add]');
      if (!f) return;
      e.preventDefault();
      const text = f.task.value.trim();
      if (!text) return;
      FL.db.mutate(d => { d.homework.push({ id: FL.util.uid('hw_'), text: text.slice(0, 140), done: false, mine: true }); });
      draw();
      const i = el.querySelector('[data-hw-add] input'); if (i) i.focus();
    });

    draw();
    const timer = setInterval(() => { if (tab === 'overview' && !document.querySelector('.modal-backdrop') && !el.contains(document.activeElement)) { FL.db.processCompletedLessons(); draw(); } }, 60000);
    if (!FL.db.load().profile.onboarded) setTimeout(() => { if (el.isConnected) self.onboard(draw); }, 400);
    return () => clearInterval(timer);
  },

  onboard(done) {
    const { icon, esc } = FL.ui;
    const d = FL.db.load();
    const st = { step: 0, lang: d.profile.lang || 'en', level: d.profile.levels[d.profile.lang || 'en'] || '', minutes: d.profile.weeklyMinutes || 60 };
    const titles = ['What do you want to learn?', 'What’s your level?', 'How much time can you give each week?'];
    FL.ui.modal({
      bare: true,
      body: `<div class="modal-head"><h3 id="ob-t">Let’s set up your learning</h3><button type="button" class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div><div class="modal-body" id="ob"></div><div class="modal-foot" id="ob-foot"></div>`,
      onMount({ el, close }) {
        el.setAttribute('aria-labelledby', 'ob-t');
        const body = el.querySelector('#ob'), foot = el.querySelector('#ob-foot');
        const opt = (k, v, title, sub) => `<button type="button" class="option" role="radio" aria-checked="${String(st[k]) === String(v)}" data-k="${k}" data-v="${esc(v)}"><span><strong>${esc(title)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
        function render() {
          let html = `<p class="small muted mb-1">Step ${st.step + 1} of 3</p><h4 class="mb-2">${titles[st.step]}</h4><div class="option-list" role="radiogroup">`;
          if (st.step === 0) html += opt('lang', 'en', 'English', 'Courses A1 to B2') + opt('lang', 'fr', 'French', 'Courses A1 to B2, explained in English');
          if (st.step === 1) html += opt('level', '', 'I’m not sure', 'Take the 5-minute placement test') + FL.content[st.lang].levels.map(l => opt('level', l.code, `${l.code} — ${l.name}`, l.summary)).join('');
          if (st.step === 2) html += [[30, 'Casual', 'About 5 minutes a day'], [60, 'Regular', 'About 10 minutes a day'], [120, 'Serious', 'About 20 minutes a day'], [210, 'Intense', 'About 30 minutes a day']].map(([v, t, s]) => opt('minutes', v, `${v} minutes a week · ${t}`, s)).join('');
          body.innerHTML = html + '</div>';
          foot.innerHTML = `${st.step ? '<button type="button" class="btn btn-quiet" data-back>Back</button>' : ''}<button type="button" class="btn btn-dark" data-next>${st.step === 2 ? 'Finish' : 'Continue'}</button>`;
        }
        el.addEventListener('click', e => {
          const o = e.target.closest('.option');
          if (o) { st[o.dataset.k] = o.dataset.k === 'minutes' ? +o.dataset.v : o.dataset.v; body.querySelectorAll('.option').forEach(x => x.setAttribute('aria-checked', String(x === o))); return; }
          if (e.target.closest('[data-back]')) { st.step--; render(); return; }
          if (e.target.closest('[data-next]')) {
            if (st.step < 2) { if (st.step === 0 && !FL.content[st.lang].levels.some(l => l.code === st.level)) st.level = ''; st.step++; render(); return; }
            FL.db.mutate(dd => { dd.profile.lang = st.lang; if (st.level) dd.profile.levels[st.lang] = st.level; dd.profile.weeklyMinutes = st.minutes; dd.profile.onboarded = true; });
            if (st.level) { const lv = FL.course.level(st.lang, st.level); if (lv) FL.study.enroll(lv.key); }
            close();
            if (!st.level) { FL.ui.toast('Let’s find your level first.', 'info'); setTimeout(() => FL.router.go('/placement'), 300); }
            else { FL.ui.toast('All set. Your plan for today is ready.', 'success'); done && done(); }
          }
        });
        render();
      },
      onClose() { if (!FL.db.load().profile.onboarded) FL.db.mutate(dd => { dd.profile.onboarded = true; }); }
    });
  }
};
