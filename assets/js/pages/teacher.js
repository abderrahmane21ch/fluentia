/* ==========================================================================
   Fluentia: teacher area
   - #/teacher                 students, lesson plans and post-class reports
   - #/teacher/plan/<lesson>   lesson plan + live teaching panel (stage timer,
                               correction log)
   - #/teacher/report          after-lesson report for a student or parent

   With the cloud database on, only the teacher account sees real students.
   Without it (the portfolio version), the Students tab lists the accounts
   saved in this browser, such as the demo student.
   ========================================================================== */
window.FL = window.FL || {};
FL.pages = FL.pages || {};

FL.teacher = (function () {
  const REPORTS = 'teacher.reports';
  const LOG = 'teacher.log';

  function lessonLabel(l) { const lv = FL.course.levelOf(l); return `${FL.course.title(lv)} · Lesson ${l.n}: ${l.title}`; }

  // Summary numbers the teacher wants to see for one student.
  function summary(d, bookings, now = Date.now()) {
    const prog = Object.entries(d.progress);
    const done = prog.filter(([, p]) => p.completed).length;
    const scored = prog.map(([, p]) => p.best).filter(x => typeof x === 'number');
    let week = 0;
    for (let i = 0; i < 7; i++) week += d.studyTime[FL.time.addDaysKey(FL.time.localKey(), -i)] || 0;
    const lastTs = Math.max(0, ...prog.map(([, p]) => p.last || 0), d._savedAt || 0);
    const next = bookings.filter(b => b.status !== 'cancelled' && b.end > now).sort((a, b) => a.start - b.start)[0] || null;
    const lastId = d.last && FL.course.lesson(d.last) ? d.last : null;
    return {
      done, avg: scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null,
      weekMin: Math.round(week / 60), last: lastTs || null, next, mistakes: Object.keys(d.mistakes).length,
      lastLesson: lastId ? FL.course.lesson(lastId) : null, questions: d.questions.length
    };
  }

  async function students() {
    if (FL.cloud && FL.cloud.configured) {
      await FL.cloud.ready;
      if (!FL.cloud.isTeacher()) return { mode: 'locked', list: [] };
      const r = await FL.cloud.teacherData();
      return { mode: 'cloud', list: r.students.map(s => Object.assign(s, { bookings: r.bookings.filter(b => b.userId === s.id) })) };
    }
    const users = Object.values(FL.auth._users());
    const all = FL.db.allBookings();
    return { mode: 'local', list: users.map(u => ({ id: u.id, email: u.email, name: u.name, createdAt: u.createdAt, data: FL.db.load(u.id), bookings: all.filter(b => b.userId === u.id) })) };
  }

  function reports() { return FL.store.get(REPORTS, []); }
  function saveReport(r) { const list = reports().filter(x => x.id !== r.id); list.unshift(r); FL.store.set(REPORTS, list.slice(0, 100)); }
  function removeReport(id) { FL.store.set(REPORTS, reports().filter(x => x.id !== id)); }

  // Plain-text version of a report (for copying into a chat app or email).
  function reportText(r) {
    const lesson = r.lessonId === 'kids-movers-1' ? { title: FL.kids ? FL.kids.lesson.title : 'Young learners demo lesson' } : FL.course.lesson(r.lessonId);
    const lines = [
      `Lesson report: ${r.student}`,
      `${lesson ? lesson.title : ''} · ${r.date}`,
      '',
      'Today you can:', ...r.cando.map(c => `  ${c.ok ? '✓' : '…'} ${c.text}${c.ok ? '' : ' (still practising)'}`),
      r.words.length ? `\nNew words: ${r.words.join(', ')}` : '',
      r.strengths ? `\nWhat went well:\n${r.strengths}` : '',
      r.next ? `\nNext steps:\n${r.next}` : '',
      r.homework ? `\nHomework:\n${r.homework}` : '',
      `\nParticipation: ${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}`,
      r.comment ? `\nTeacher’s comment:\n${r.comment}` : '',
      `\n${FL.config.teacher.name}`
    ];
    return lines.filter(x => x !== '').join('\n');
  }

  return { lessonLabel, summary, students, reports, saveReport, removeReport, reportText, LOG };
})();

/* ------------------------------------------------------------- Hub page */
FL.pages.teacher = {
  title: 'Teacher area',
  TABS: [['students', 'Students'], ['plans', 'Lesson plans'], ['reports', 'Lesson reports']],
  render(params, query) {
    const tab = this.TABS.some(t => t[0] === query.tab) ? query.tab : 'students';
    return `
    <section class="page-head"><div class="container">
      <div class="crumbs"><a href="#/">Home</a><span>/</span><span>Teacher area</span></div>
      <h1>Teacher area</h1>
      <p class="muted mb-0" style="max-width:720px">The tools ${FL.ui.esc(FL.config.teacher.shortName)} uses around each lesson: follow every student’s progress, teach from a staged lesson plan, and send a clear report after class.</p>
    </div></section>
    <section class="section-tight"><div class="container">
      <div class="tabs" role="tablist">${this.TABS.map(([id, label]) => `<a class="tab" role="tab" href="#/teacher?tab=${id}" aria-selected="${tab === id}">${label}</a>`).join('')}</div>
      <div id="t-panel">${tab === 'plans' ? this.plans() : tab === 'reports' ? this.reportList() : '<p class="muted">Loading students…</p>'}</div>
    </div></section>`;
  },
  plans() {
    const { esc, icon } = FL.ui;
    const kids = FL.kids ? `<a class="card t-feature" href="#/kids">
        <span class="tag brand">Young learners · 25 min</span>
        <h2 class="h3 mt-1 mb-1">${esc(FL.kids.lesson.title)}</h2>
        <p class="muted small mb-1">${esc(FL.kids.lesson.summary)}</p>
        <span class="btn-link">Open the demo lesson ${icon('arrow-right')}</span></a>` : '';
    return `${kids}
      <p class="muted small mt-2">Every lesson has a plan for a 25- or 50-minute 1-on-1 class: stages with timings, concept-checking questions, likely mistakes, instruction checks and a speaking task.</p>
      ${FL.course.allLevels().map(lv => `<h2 class="h4 mt-3">${esc(FL.course.title(lv))} · ${esc(lv.name)}</h2>
        <div class="table-wrap"><table class="table"><thead><tr><th>Lesson</th><th>Language focus</th><th><span class="sr-only">Plan</span></th></tr></thead><tbody>
        ${lv.lessons.map(l => `<tr><td>${l.n}. ${esc(l.title)}</td><td class="muted small">${esc(l.focus)}</td><td style="text-align:right"><a class="btn btn-sm" href="#/teacher/plan/${l.id}">${icon('clipboard')} Lesson plan</a></td></tr>`).join('')}
        </tbody></table></div>`).join('')}`;
  },
  reportList() {
    const { esc, icon } = FL.ui;
    const list = FL.teacher.reports();
    return `<div class="row between wrap mb-2"><p class="muted small mb-0">After every class, the student (or a parent) gets a short report: what they can now do, new words, what went well, next steps and homework.</p>
      <a class="btn btn-primary btn-sm" href="#/teacher/report">${icon('plus')} New report</a></div>
      ${list.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Student</th><th>Lesson</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>
        ${list.map(r => { const l = FL.course.lesson(r.lessonId); return `<tr><td>${esc(r.date)}</td><td>${esc(r.student)}</td><td class="small">${esc(l ? l.title : (FL.kids ? FL.kids.lesson.title : ''))}</td>
          <td style="text-align:right;white-space:nowrap"><a class="btn btn-sm" href="#/teacher/report?id=${encodeURIComponent(r.id)}">Open</a> <button class="btn btn-sm btn-quiet" data-del="${esc(r.id)}" aria-label="Delete report for ${esc(r.student)}">${icon('trash')}</button></td></tr>`; }).join('')}
        </tbody></table></div>` : `<div class="empty">${icon('clipboard')}<p class="mb-1">No reports yet.</p><a class="btn btn-sm" href="#/teacher/report?sample=1">See a sample report</a></div>`}`;
  },
  studentsHtml(res) {
    const { esc, icon } = FL.ui;
    if (res.mode === 'locked') return `<div class="notice">${icon('shield')}<div><strong>Only the teacher account can see students.</strong><br><span class="small">Sign in with the teacher account to see every student’s progress. The lesson plans and reports are open to everyone.</span></div></div>`;
    const note = res.mode === 'local'
      ? `<div class="notice mb-2">${icon('info')}<div class="small">This portfolio version keeps accounts in the browser, so this list shows the students saved on this device. Try it with the <button type="button" class="btn-link" data-demo>demo student</button>. With the cloud database switched on, it lists every student, and only the teacher can open it.</div></div>`
      : '';
    if (!res.list.length) return note + `<div class="empty">${icon('users')}<p class="mb-0">No students yet.</p></div>`;
    const rows = res.list.map(s => ({ s, m: FL.teacher.summary(s.data, s.bookings) })).sort((a, b) => (b.m.last || 0) - (a.m.last || 0));
    return note + `<div class="table-wrap"><table class="table t-students"><thead><tr><th>Student</th><th>Lessons done</th><th>Average score</th><th>Study time (7 days)</th><th>Open mistakes</th><th>Last active</th><th>Next live lesson</th></tr></thead><tbody>
      ${rows.map(({ s, m }) => `<tr><td><button type="button" class="btn-link" data-student="${esc(s.id)}"><strong>${esc(s.name)}</strong></button><div class="tiny muted">${esc(s.email || '')}</div></td>
        <td>${m.done}</td><td>${m.avg == null ? '–' : m.avg + '%'}</td><td>${m.weekMin} min</td>
        <td>${m.mistakes ? `<span class="tag warn">${m.mistakes}</span>` : '0'}</td>
        <td class="small">${m.last ? FL.time.relative(m.last) : 'never'}</td>
        <td class="small">${m.next ? FL.time.fmt(m.next.start, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–'}</td></tr>`).join('')}
      </tbody></table></div>`;
  },
  studentModal(s) {
    const { esc, icon } = FL.ui;
    const d = s.data, m = FL.teacher.summary(d, s.bookings);
    const levels = FL.course.allLevels().map(lv => ({ lv, st: FL.learn.levelStats(lv, d) })).filter(x => x.st.started || x.st.done);
    const mistakes = FL.study.mistakes(d).slice(0, 6);
    FL.ui.modal({
      title: s.name, wide: true,
      body: `<div class="grid g-3 mb-2" style="gap:12px">
          <div class="card t-kpi"><span class="tiny muted">Lessons completed</span><strong>${m.done}</strong></div>
          <div class="card t-kpi"><span class="tiny muted">Average best score</span><strong>${m.avg == null ? '–' : m.avg + '%'}</strong></div>
          <div class="card t-kpi"><span class="tiny muted">Study time, last 7 days</span><strong>${m.weekMin} min</strong></div></div>
        <h4>Courses</h4>
        ${levels.length ? levels.map(({ lv, st }) => `<div class="mb-1"><div class="row between small"><span>${esc(FL.course.title(lv))}</span><span class="muted">${st.done}/${st.total} lessons${st.avg != null ? ` · avg ${st.avg}%` : ''}</span></div><div class="progress"><span style="width:${st.pct}%"></span></div></div>`).join('') : '<p class="muted small">Not started a course yet.</p>'}
        <h4 class="mt-2">Mistakes to work on in the next lesson</h4>
        ${mistakes.length ? `<ul class="small">${mistakes.map(x => `<li><strong>${esc(String(x.raw[1]).replace(/\*\*/g, ''))}</strong> <span class="muted">(${esc(x.lesson.title)}${x.given ? ` · answered “${esc(x.given)}”` : ''}${x.count > 1 ? ` · ${x.count}×` : ''})</span></li>`).join('')}</ul>` : '<p class="muted small">No open mistakes.</p>'}
        ${d.questions.length ? `<h4 class="mt-2">Questions for the teacher</h4><ul class="small">${d.questions.slice(0, 5).map(q => `<li>${esc(q.title)}</li>`).join('')}</ul>` : ''}`,
      actions: [{ label: 'Close' }, { label: 'Write a lesson report', className: 'btn-primary', onClick: () => { FL.router.go(`/teacher/report?student=${encodeURIComponent(s.name)}${m.lastLesson ? '&lesson=' + m.lastLesson.id : ''}`); } }]
    });
  },
  mount(root, params, query) {
    const panel = root.querySelector('#t-panel');
    const tab = query.tab || 'students';
    let list = [];
    if (tab === 'students') {
      FL.teacher.students().then(res => {
        if (!panel.isConnected) return;
        list = res.list;
        panel.innerHTML = this.studentsHtml(res);
      }).catch(e => { if (panel.isConnected) panel.innerHTML = `<div class="notice warn">${FL.ui.icon('alert')}<div>Could not load students: ${FL.ui.esc(e.message || e)}</div></div>`; });
    }
    panel.addEventListener('click', async e => {
      const st = e.target.closest('[data-student]');
      if (st) { const s = list.find(x => x.id === st.dataset.student); if (s) this.studentModal(s); }
      if (e.target.closest('[data-demo]')) {
        const me = FL.auth.current();
        if (!me) { await FL.demo.signIn(); FL.router.render(); }
        else FL.ui.toast('Sign out first, then open the demo student from the sign-in page.', 'info');
      }
      const del = e.target.closest('[data-del]');
      if (del && await FL.ui.confirm({ title: 'Delete this report?', confirmLabel: 'Delete', danger: true })) { FL.teacher.removeReport(del.dataset.del); FL.router.render(); }
    });
  }
};

/* ------------------------------------------------- Lesson plan + cockpit */
FL.pages.teacherPlan = {
  title: 'Lesson plan',
  build(lesson, minutes) {
    const T = FL.teaching, notes = T.plans[lesson.id] || {};
    const prev = FL.course.prevAny(lesson);
    const round = x => Math.max(1, Math.round(x));
    const mins = T.stages.map(s => round(s.share * minutes));
    const diff = minutes - mins.reduce((a, b) => a + b, 0); mins[2] += diff;
    const slideTitles = lesson.slides.map(s => s.title);
    const mistakes = [].concat(...lesson.slides.filter(s => s.t === 'mistakes').map(s => s.items));
    const types = Array.from(new Set(lesson.practice.map(p => p[0])));
    const prevWords = prev ? prev.vocab.slice(0, 4).map(v => v[0]) : lesson.vocab.slice(0, 3).map(v => v[0]);
    return {
      notes, mins, prev, mistakes, types, prevWords, slideTitles,
      stages: [
        { do: prev ? `Greet the student and check how they are. Quick retrieval from “${prev.title}”: ask them to use ${prevWords.map(w => `“${w}”`).join(', ')} in a sentence. Praise effort, correct gently.` : 'Greet the student, ask two personal questions and note their level of confidence. Explain the aim of today’s lesson in one sentence.', student: 'Talks, remembers and uses last lesson’s language.', slides: 'Cover slide' },
        { do: `Ask: “${notes.lead || 'What do you already know about this topic?'}” Listen for the target language; don’t correct yet, just note it.`, student: 'Answers from personal experience.', slides: 'Cover slide' },
        { do: 'Go through the slides. Elicit before you explain: ask the student to guess the rule from the examples, then confirm it. Check meaning with the concept questions below, and drill pronunciation of the key forms (model, repeat, individual).', student: 'Notices the pattern, answers concept questions, repeats key sentences.', slides: slideTitles.join(' · ') },
        { do: `Do the practice exercises together. Give instructions, then check them (ICQs below). When the student makes a mistake, prompt first (“Again?”, “Past or present?”) so they can self-correct; recast only if they can’t.`, student: `${lesson.practice.length} exercises (${types.join(', ')}).`, slides: 'Practice' },
        { do: `Speaking task: ${notes.task || 'role-play the dialogue, then change it to talk about the student’s own life.'} Let the student talk; write down errors for delayed correction.`, student: 'Speaks freely for 3–5 minutes using the new language.', slides: 'Summary slide' },
        { do: 'Board the 2–3 most useful errors from your notes and let the student correct them. Check the can-do aims together, give stars, and set homework.', student: 'Self-corrects, says what they can now do.', slides: 'Summary' }
      ]
    };
  },
  render(params, query) {
    const { esc, icon } = FL.ui;
    const lesson = FL.course.lesson(params.id);
    if (!lesson) return FL.pages.notFound.render();
    const lv = FL.course.levelOf(lesson);
    const minutes = query.m === '50' ? 50 : 25;
    const p = this.build(lesson, minutes);
    const T = FL.teaching;
    return `
    <section class="page-head"><div class="container">
      <div class="crumbs"><a href="#/teacher?tab=plans">Teacher area</a><span>/</span><span>Lesson plan</span></div>
      <div class="row between wrap"><div><span class="tag">${esc(FL.course.title(lv))} · Lesson ${lesson.n}</span>
        <h1 class="mt-1 mb-1">${esc(lesson.title)}</h1><p class="muted mb-0">${esc(lesson.focus)}</p></div>
        <div class="row wrap no-print">
          <div class="seg" role="radiogroup" aria-label="Lesson length">
            <a role="radio" class="${minutes === 25 ? 'on' : ''}" aria-checked="${minutes === 25}" href="#/teacher/plan/${lesson.id}">25 min</a>
            <a role="radio" class="${minutes === 50 ? 'on' : ''}" aria-checked="${minutes === 50}" href="#/teacher/plan/${lesson.id}?m=50">50 min</a></div>
          <a class="btn" href="#/lesson/${lesson.id}">${icon('play')} Open the slides</a>
          <button class="btn" data-print>${icon('download')} Print</button></div></div>
    </div></section>
    <section class="section-tight"><div class="container t-plan">
      <div class="t-plan-main stack">
        <div class="card"><h2 class="h4">Aims: by the end of the lesson the student can…</h2>
          <ul class="list-check">${lesson.goals.map(g => `<li>${icon('check')}<span>${esc(g)}</span></li>`).join('')}</ul>
          <p class="small mb-0"><strong>Target language:</strong> ${esc(lesson.focus)}. <strong>Key words:</strong> ${esc(lesson.vocab.slice(0, 8).map(v => v[0]).join(', '))}.</p></div>

        <div class="card"><h2 class="h4">Stages (${minutes} minutes)</h2>
          <ol class="t-stages">${T.stages.map((s, i) => `<li data-stage="${i}"><div class="t-stage-head"><strong>${esc(s.name)}</strong><span class="tag">${p.mins[i]} min</span></div>
            <p class="small mb-1"><strong>Teacher:</strong> ${esc(p.stages[i].do)}</p>
            <p class="small mb-1"><strong>Student:</strong> ${esc(p.stages[i].student)}</p>
            <p class="tiny muted mb-0">Material: ${esc(p.stages[i].slides)}</p></li>`).join('')}</ol></div>

        <div class="card"><h2 class="h4">Concept-checking questions</h2>
          <p class="small muted">Ask these instead of “Do you understand?”. The expected answer is in brackets.</p>
          ${p.notes.ccq ? `<ol class="small">${p.notes.ccq.map(([q, a]) => `<li>${esc(q)} <span class="muted">(${esc(a)})</span></li>`).join('')}</ol>` : '<p class="muted small">Write 2–3 quick questions that check meaning.</p>'}</div>

        <div class="card"><h2 class="h4">Instruction checks for the exercises</h2>
          <ul class="small">${p.types.map(t => `<li><strong>${esc({ choice: 'Multiple choice', gap: 'Gap fill', match: 'Matching', order: 'Sentence building', listen: 'Dictation' }[t] || t)}:</strong> ${(T.icq[t] || []).map(esc).join(' · ')}</li>`).join('')}</ul></div>

        <div class="card"><h2 class="h4">Likely mistakes and how to correct them</h2>
          ${p.mistakes.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>The student may say</th><th>Prompt them towards</th><th>Why</th></tr></thead><tbody>
            ${p.mistakes.map(([w, r, why]) => `<tr><td>${FL.ui.fmt(w)}</td><td>${FL.ui.fmt(r)}</td><td class="small muted">${FL.ui.fmt(why || '')}</td></tr>`).join('')}</tbody></table></div>`
            : '<p class="small muted">Listen for errors with the target form during practice and correct them in the wrap-up.</p>'}
          <p class="small mt-1 mb-0"><strong>Correction order:</strong> 1. Prompt (“Again?”, a gesture, repeat up to the error) · 2. Give a choice (“went or goed?”) · 3. Recast the correct form and have the student repeat. Leave fluency mistakes for the wrap-up.</p></div>

        <div class="card"><h2 class="h4">Homework</h2>
          <p class="small mb-0">Finish the lesson practice on Fluentia to at least ${FL.learn.PASS}%, review the new words in <a href="#/review">Review</a> (spaced repetition), and record a 30-second voice message using today’s language.</p></div>
      </div>

      <aside class="t-cockpit no-print" aria-label="Live teaching panel">
        <div class="card">
          <h2 class="h4">Live teaching panel</h2>
          <div class="t-timer"><span id="t-elapsed" aria-live="off">0:00</span><span class="muted small">of ${minutes}:00</span></div>
          <p class="small mb-1" id="t-now" aria-live="polite">Press start when the lesson begins.</p>
          <div class="progress mb-1"><span id="t-bar"></span></div>
          <div class="row wrap"><button class="btn btn-primary btn-sm" data-timer>${icon('play')} Start</button><button class="btn btn-sm" data-next>Next stage</button><button class="btn btn-sm btn-quiet" data-reset>Reset</button></div>
        </div>
        <div class="card">
          <h2 class="h4">Correction log</h2>
          <form data-log-form><label class="sr-only" for="t-err">What the student said</label>
            <input id="t-err" class="input" maxlength="160" placeholder="What the student said, e.g. “I goed”">
            <div class="row wrap mt-1" role="group" aria-label="How you corrected it">
              <button class="btn btn-sm" name="how" value="prompt" title="You prompted and the student self-corrected">Prompted</button>
              <button class="btn btn-sm" name="how" value="recast" title="You said the correct form">Recast</button>
              <button class="btn btn-sm" name="how" value="later" title="Correct it in the wrap-up">For later</button></div></form>
          <ul class="t-log small" id="t-log"></ul>
          <a class="btn btn-dark btn-block btn-sm mt-1" href="#/teacher/report?lesson=${lesson.id}&from=log">Finish and write the report</a>
        </div>
      </aside>
    </div></section>`;
  },
  mount(root, params, query) {
    const lesson = FL.course.lesson(params.id);
    if (!lesson) return;
    const minutes = query.m === '50' ? 50 : 25;
    const p = this.build(lesson, minutes);
    const starts = []; p.mins.reduce((acc, m, i) => { starts[i] = acc; return acc + m; }, 0);
    const key = FL.teacher.LOG;
    let log = (FL.store.get(key, null) || {}).lessonId === lesson.id ? FL.store.get(key).items : [];
    const saveLog = () => FL.store.set(key, { lessonId: lesson.id, items: log });
    const ul = root.querySelector('#t-log');
    const LBL = { prompt: ['good', 'Self-corrected'], recast: ['', 'Recast'], later: ['warn', 'For wrap-up'] };
    const paintLog = () => { ul.innerHTML = log.map((x, i) => `<li><span class="tag ${LBL[x.how][0]}">${LBL[x.how][1]}</span> ${FL.ui.esc(x.text)} <button class="icon-btn" data-rm="${i}" aria-label="Remove">${FL.ui.icon('x')}</button></li>`).join(''); };
    paintLog();
    const form = root.querySelector('[data-log-form]');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const input = form.querySelector('#t-err');
      const how = (e.submitter && e.submitter.value) || 'later';
      if (!input.value.trim()) { input.focus(); return; }
      log.unshift({ text: input.value.trim(), how, at: Date.now() }); saveLog(); paintLog(); input.value = ''; input.focus();
    });
    ul.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { log.splice(+b.dataset.rm, 1); saveLog(); paintLog(); } });

    // Stage timer
    let elapsed = 0, running = false, int = null, stage = 0;
    const el = root.querySelector('#t-elapsed'), now = root.querySelector('#t-now'), bar = root.querySelector('#t-bar'), tb = root.querySelector('[data-timer]');
    const items = root.querySelectorAll('[data-stage]');
    const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    function paint() {
      const auto = starts.reduce((acc, st, i) => (elapsed >= st * 60 ? i : acc), 0);
      if (auto > stage) stage = auto;
      el.textContent = fmt(elapsed);
      bar.style.width = Math.min(100, elapsed / (minutes * 60) * 100) + '%';
      const left = (starts[stage] + p.mins[stage]) * 60 - elapsed;
      now.textContent = `${FL.teaching.stages[stage].name}: ${left >= 0 ? fmt(left) + ' left' : fmt(-left) + ' over, move on'}`;
      now.classList.toggle('t-over', left < 0);
      items.forEach((li, i) => li.classList.toggle('t-current', i === stage && (running || elapsed > 0)));
    }
    function toggle() {
      running = !running;
      tb.innerHTML = running ? `${FL.ui.icon('pause')} Pause` : `${FL.ui.icon('play')} Resume`;
      if (running) int = setInterval(() => { elapsed++; paint(); }, 1000); else clearInterval(int);
      paint();
    }
    tb.addEventListener('click', toggle);
    root.querySelector('[data-next]').addEventListener('click', () => { stage = Math.min(stage + 1, p.mins.length - 1); if (elapsed < starts[stage] * 60 && !running) elapsed = starts[stage] * 60; paint(); });
    root.querySelector('[data-reset]').addEventListener('click', () => { clearInterval(int); running = false; elapsed = 0; stage = 0; tb.innerHTML = `${FL.ui.icon('play')} Start`; paint(); now.textContent = 'Press start when the lesson begins.'; });
    root.querySelector('[data-print]').addEventListener('click', () => window.print());
    return () => clearInterval(int);
  }
};

/* -------------------------------------------------------- Lesson report */
FL.pages.teacherReport = {
  title: 'Lesson report',
  initial(query) {
    if (query.id) { const r = FL.teacher.reports().find(x => x.id === query.id); if (r) return r; }
    const today = new Date().toISOString().slice(0, 10);
    if (query.sample) {
      const l = FL.course.lesson('en-a2-1');
      return { id: FL.util.uid('rp_'), student: 'Sample student', lessonId: l.id, date: today, stars: 4,
        cando: l.goals.map((g, i) => ({ text: g, ok: i < 2 })), words: l.vocab.slice(0, 5).map(v => v[0]),
        strengths: 'You told me about your weekend in full sentences and corrected yourself twice when I asked “again?”. Great pronunciation of “watched” and “played”.',
        next: 'Irregular verbs: we heard “goed” and “buyed”. Practise the 10 most common irregular verbs before next class.',
        homework: 'Finish the Lesson 1 practice to 80% and review your new words in Fluentia’s Review page.',
        comment: 'A really good lesson. You are much more confident than last week.' };
    }
    const lesson = FL.course.lesson(query.lesson) || FL.course.allLessons()[0];
    const log = FL.store.get(FL.teacher.LOG, null);
    const items = query.from === 'log' && log && log.lessonId === lesson.id ? log.items : [];
    const self = items.filter(x => x.how === 'prompt').length;
    return {
      id: FL.util.uid('rp_'), student: query.student || '', lessonId: lesson.id, date: today, stars: 4,
      cando: lesson.goals.map(g => ({ text: g, ok: true })), words: lesson.vocab.slice(0, 6).map(v => v[0]),
      strengths: self ? `You corrected yourself ${self === 1 ? 'once' : self + ' times'} when I prompted you. That is how real progress happens.` : '',
      next: items.filter(x => x.how !== 'prompt').slice(0, 4).map(x => `• “${x.text}”`).join('\n'),
      homework: `Finish the “${lesson.title}” practice to at least ${FL.learn.PASS}% and review your new words in Fluentia’s Review page.`,
      comment: ''
    };
  },
  render(params, query) {
    const { esc, icon } = FL.ui;
    const r = this.initial(query);
    const lessons = FL.course.allLessons();
    return `
    <section class="page-head no-print"><div class="container">
      <div class="crumbs"><a href="#/teacher?tab=reports">Teacher area</a><span>/</span><span>Lesson report</span></div>
      <h1>Lesson report</h1><p class="muted mb-0">Fill it in right after class. The preview is what the student or parent receives.</p>
    </div></section>
    <section class="section-tight"><div class="container t-report">
      <form class="card stack no-print" id="rp-form" novalidate>
        <div class="grid g-2" style="gap:12px">
          <div class="field mb-0"><label for="rp-student">Student</label><input id="rp-student" name="student" class="input" maxlength="60" value="${esc(r.student)}" required></div>
          <div class="field mb-0"><label for="rp-date">Date</label><input id="rp-date" name="date" type="date" class="input" value="${esc(r.date)}"></div></div>
        <div class="field mb-0"><label for="rp-lesson">Lesson</label><select id="rp-lesson" name="lesson" class="select">
          ${lessons.map(l => `<option value="${l.id}" ${l.id === r.lessonId ? 'selected' : ''}>${esc(FL.teacher.lessonLabel(l))}</option>`).join('')}</select></div>
        <fieldset class="field mb-0"><legend class="label">Can-do aims (untick what still needs practice)</legend><div id="rp-cando">${this.candoHtml(r)}</div></fieldset>
        <fieldset class="field mb-0"><legend class="label">New words practised</legend><div class="row wrap" id="rp-words">${this.wordsHtml(r)}</div></fieldset>
        <div class="field mb-0"><label for="rp-strengths">What went well</label><textarea id="rp-strengths" name="strengths" class="textarea" maxlength="600">${esc(r.strengths)}</textarea></div>
        <div class="field mb-0"><label for="rp-next">Next steps</label><textarea id="rp-next" name="next" class="textarea" maxlength="600">${esc(r.next)}</textarea><span class="field-hint">Errors you logged during the lesson appear here.</span></div>
        <div class="field mb-0"><label for="rp-homework">Homework</label><textarea id="rp-homework" name="homework" class="textarea" maxlength="400" style="min-height:60px">${esc(r.homework)}</textarea></div>
        <div class="field mb-0"><span class="label" id="rp-stars-l">Participation</span><div class="t-stars" role="radiogroup" aria-labelledby="rp-stars-l">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="${n === r.stars}" aria-label="${n} star${n > 1 ? 's' : ''}" data-star="${n}" class="${n <= r.stars ? 'on' : ''}">★</button>`).join('')}</div></div>
        <div class="field mb-0"><label for="rp-comment">Teacher’s comment</label><textarea id="rp-comment" name="comment" class="textarea" maxlength="600">${esc(r.comment)}</textarea></div>
        <div class="row wrap"><button class="btn btn-primary" type="submit">${icon('check')} Save report</button>
          <button class="btn" type="button" data-copy>${icon('copy')} Copy as text</button>
          <button class="btn" type="button" data-print>${icon('download')} Print / PDF</button>
          <a class="btn btn-quiet" data-mail href="#">${icon('mail')} Email</a></div>
      </form>
      <article class="card t-report-card" id="rp-preview" aria-label="Report preview"></article>
    </div></section>`;
  },
  candoHtml(r) { return r.cando.map((c, i) => `<label class="checkbox"><input type="checkbox" data-cando="${i}" ${c.ok ? 'checked' : ''}><span>${FL.ui.esc(c.text)}</span></label>`).join(''); },
  wordsHtml(r) {
    const l = FL.course.lesson(r.lessonId);
    const all = l ? l.vocab.map(v => v[0]) : r.words;
    return all.map(w => `<button type="button" class="t-chip" aria-pressed="${r.words.includes(w)}" data-word="${FL.ui.esc(w)}">${FL.ui.esc(w)}</button>`).join('');
  },
  preview(r) {
    const { esc } = FL.ui;
    const l = FL.course.lesson(r.lessonId);
    const lv = l ? FL.course.levelOf(l) : null;
    const para = s => esc(s).replace(/\n/g, '<br>');
    return `<div class="t-rc-head"><div><span class="tiny muted">Lesson report · ${esc(r.date)}</span><h2 class="h3 mb-0">${esc(r.student || 'Student name')}</h2>
        <p class="small muted mb-0">${l ? esc(`${FL.course.title(lv)} · ${l.title}`) : ''}</p></div><div class="t-rc-stars" aria-label="${r.stars} out of 5 stars">${'★'.repeat(r.stars)}<span>${'★'.repeat(5 - r.stars)}</span></div></div>
      <h3 class="h5">Today you can…</h3>
      <ul class="t-rc-list">${r.cando.map(c => `<li class="${c.ok ? 'ok' : ''}">${c.ok ? '✓' : '…'} ${esc(c.text)}${c.ok ? '' : ' <span class="muted">(still practising)</span>'}</li>`).join('')}</ul>
      ${r.words.length ? `<h3 class="h5">New words</h3><p>${r.words.map(w => `<span class="tag">${esc(w)}</span>`).join(' ')}</p>` : ''}
      ${r.strengths ? `<h3 class="h5">What went well</h3><p>${para(r.strengths)}</p>` : ''}
      ${r.next ? `<h3 class="h5">Next steps</h3><p>${para(r.next)}</p>` : ''}
      ${r.homework ? `<h3 class="h5">Homework</h3><p>${para(r.homework)}</p>` : ''}
      ${r.comment ? `<blockquote class="t-rc-quote">${para(r.comment)}</blockquote>` : ''}
      <p class="small muted mb-0">${esc(FL.config.teacher.name)} · ${esc(FL.config.teacher.title)}</p>`;
  },
  mount(root, params, query) {
    const form = root.querySelector('#rp-form');
    const pv = root.querySelector('#rp-preview');
    const r = this.initial(query);
    const read = () => {
      r.student = form.student.value.trim(); r.date = form.date.value; r.strengths = form.strengths.value.trim();
      r.next = form.next.value.trim(); r.homework = form.homework.value.trim(); r.comment = form.comment.value.trim();
    };
    const paint = () => { read(); pv.innerHTML = this.preview(r); };
    paint();
    form.addEventListener('input', paint);
    form.lesson.addEventListener('change', () => {
      const l = FL.course.lesson(form.lesson.value);
      r.lessonId = l.id; r.cando = l.goals.map(g => ({ text: g, ok: true })); r.words = l.vocab.slice(0, 6).map(v => v[0]);
      root.querySelector('#rp-cando').innerHTML = this.candoHtml(r);
      root.querySelector('#rp-words').innerHTML = this.wordsHtml(r);
      paint();
    });
    form.addEventListener('change', e => { const c = e.target.closest('[data-cando]'); if (c) { r.cando[+c.dataset.cando].ok = c.checked; paint(); } });
    form.addEventListener('click', e => {
      const w = e.target.closest('[data-word]');
      if (w) { const on = w.getAttribute('aria-pressed') !== 'true'; w.setAttribute('aria-pressed', String(on)); r.words = on ? r.words.concat(w.dataset.word) : r.words.filter(x => x !== w.dataset.word); paint(); }
      const s = e.target.closest('[data-star]');
      if (s) { r.stars = +s.dataset.star; form.querySelectorAll('[data-star]').forEach(b => { b.classList.toggle('on', +b.dataset.star <= r.stars); b.setAttribute('aria-checked', String(+b.dataset.star === r.stars)); }); paint(); }
    });
    form.addEventListener('submit', e => {
      e.preventDefault(); read();
      if (!r.student) { form.student.focus(); FL.ui.toast('Add the student’s name first.', 'warn'); return; }
      FL.teacher.saveReport(Object.assign({}, r, { savedAt: Date.now() }));
      if (query.from === 'log') FL.store.remove(FL.teacher.LOG);
      FL.ui.toast('Report saved.', 'success');
      FL.router.go('/teacher?tab=reports');
    });
    root.querySelector('[data-copy]').addEventListener('click', async () => {
      read();
      try { await navigator.clipboard.writeText(FL.teacher.reportText(r)); FL.ui.toast('Copied. Paste it into WhatsApp, Zalo or an email.', 'success'); }
      catch (err) { FL.ui.download(`report-${r.date}.txt`, FL.teacher.reportText(r)); }
    });
    root.querySelector('[data-print]').addEventListener('click', () => window.print());
    root.querySelector('[data-mail]').addEventListener('click', e => {
      e.preventDefault(); read();
      location.href = `mailto:?subject=${encodeURIComponent('Lesson report: ' + (r.student || ''))}&body=${encodeURIComponent(FL.teacher.reportText(r))}`;
    });
  }
};
