/* ==========================================================================
   Fluentia — course cards, catalogue, course landing page, level test
   ========================================================================== */
window.FL = window.FL || {};
FL.pages = FL.pages || {};
FL.views = FL.views || {};

/* ------------------------------------------------------------ Helpers */
FL.courseInfo = function (level) {
  const lessons = level.lessons;
  const minutes = lessons.reduce((s, l) => s + l.minutes, 0);
  const exercises = lessons.reduce((s, l) => s + l.practice.length, 0);
  const words = lessons.reduce((s, l) => s + l.vocab.length, 0);
  const slides = lessons.reduce((s, l) => s + l.slides.length + 3, 0);
  const hours = minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60 ? (minutes % 60) + 'm' : ''}`.trim() : `${minutes}m`;
  return { minutes, hours, exercises, words, slides, items: lessons.length * 3 };
};
FL.lessonParts = function (lesson) {
  const sm = Math.max(5, Math.round(lesson.minutes * 0.5));
  const pm = Math.max(4, Math.round(lesson.minutes * 0.4));
  return [
    { step: 'slides', label: `Slides: ${lesson.focus}`, short: 'Slides', min: sm, count: `${lesson.slides.length + 3} slides` },
    { step: 'practice', label: `Practice: ${lesson.practice.length} exercises`, short: 'Practice', min: pm, count: `${lesson.practice.length} exercises` },
    { step: 'summary', label: 'Summary and vocabulary', short: 'Summary', min: Math.max(2, lesson.minutes - sm - pm), count: `${lesson.vocab.length} words` }
  ];
};
FL.partDone = function (lesson, step, d) {
  const p = d.progress[lesson.id];
  if (!p) return false;
  return step === 'slides' ? !!p.slidesDone : step === 'practice' ? !!p.completed : !!p.summaryDone;
};
FL.courseProgress = function (level, d) {
  let done = 0;
  level.lessons.forEach(l => ['slides', 'practice', 'summary'].forEach(s => { if (FL.partDone(l, s, d)) done++; }));
  const total = level.lessons.length * 3;
  return { done, total, pct: Math.round(done / total * 100) };
};

/* Vertical course card (home, My learning). */
FL.views.courseCard = function (level, d, opts = {}) {
  const { esc } = FL.ui;
  const info = FL.courseInfo(level);
  const enrolled = FL.study.isEnrolled(level.key, d);
  const pr = FL.courseProgress(level, d);
  const st = FL.learn.levelStats(level, d);
  const next = FL.learn.nextLesson(level, d);
  const href = opts.learn && enrolled ? (next ? `#/lesson/${next.id}` : `#/course/${level.lang}/${level.id}`) : `#/course/${level.lang}/${level.id}`;
  return `<a class="ccard" href="${href}">
    <div class="ccard-img"><img src="assets/img/${level.key}.jpg" alt="" loading="lazy"></div>
    <div class="ccard-body">
      <h3>${esc(FL.course.title(level))}: ${esc(level.name)}${level.lang === 'fr' ? ' (explained in English)' : ''}</h3>
      <div class="ccard-by">${esc(FL.config.teacher.name)}</div>
      ${opts.learn && enrolled ? `<div class="progress mt-1"><span style="width:${pr.pct}%"></span></div>
        <div class="ccard-meta">${pr.pct === 100 ? (st.test && st.test.passed ? 'Completed · certificate earned' : 'All lessons done · take the level test') : pr.pct ? `${pr.pct}% complete${next ? ` · next: lesson ${next.n}` : ''}` : 'Start course'}</div>`
      : `<div class="ccard-meta">${info.hours} total · ${level.lessons.length} lessons · ${info.exercises} exercises</div>
        <div class="ccard-foot"><strong>Free</strong>${enrolled ? '<span class="tag">Enrolled</span>' : level.code === 'A1' ? '<span class="tag green">Start here</span>' : ''}</div>`}
    </div></a>`;
};

/* Horizontal course row (catalogue). */
FL.views.courseRow = function (level, d) {
  const { esc } = FL.ui;
  const info = FL.courseInfo(level);
  const enrolled = FL.study.isEnrolled(level.key, d);
  const pr = FL.courseProgress(level, d);
  return `<a class="crow" href="#/course/${level.lang}/${level.id}">
    <img src="assets/img/${level.key}.jpg" alt="" loading="lazy">
    <div class="crow-body">
      <h2>${esc(FL.course.title(level))}: ${esc(level.name)}</h2>
      <p>${esc(level.summary)}</p>
      <div class="ccard-by">${esc(FL.config.teacher.name)}</div>
      <div class="ccard-meta">${info.hours} total · ${level.lessons.length} lessons · ${info.exercises} exercises · ${info.words} words with audio · Level ${level.code}</div>
      ${enrolled ? `<div class="row mt-1" style="gap:10px"><div class="progress" style="width:160px"><span style="width:${pr.pct}%"></span></div><span class="tiny muted">${pr.pct}% complete</span></div>` : ''}
    </div>
    <div class="crow-price"><strong>Free</strong>${enrolled ? '<span class="tag">Enrolled</span>' : ''}</div>
  </a>`;
};

/* ----------------------------------------------------------- Catalogue */
FL.pages.courses = {
  title: 'All courses',
  render(p, q) {
    const opt = (name, value, label, checked) => `<label class="check"><input type="checkbox" name="${name}" value="${value}" ${checked ? 'checked' : ''}><span>${label}</span></label>`;
    return `
    <section class="container section-sm">
      <h1 class="h2">All English and French courses</h1>
      <p class="muted">Every course is free. Pick your level, or <a href="#/placement">take the placement test</a> if you’re not sure where to start.</p>
      <div class="catalog mt-3">
        <aside class="filters" aria-label="Filters"><details id="filter-box" open><summary>Filter courses ${FL.ui.icon('chevron-down')}</summary>
          <form id="filters">
            <fieldset><legend>Language</legend>${opt('lang', 'en', 'English', q.lang === 'en')}${opt('lang', 'fr', 'French', q.lang === 'fr')}</fieldset>
            <fieldset><legend>Level</legend>${['A1', 'A2', 'B1', 'B2'].map(c => opt('level', c, `${c} — ${FL.data.LEVEL_INFO[c].name}`, false)).join('')}</fieldset>
            <fieldset><legend>Progress</legend>${opt('st', 'new', 'Not started', false)}${opt('st', 'progress', 'In progress', false)}${opt('st', 'done', 'Completed', false)}</fieldset>
            <button type="reset" class="btn btn-quiet btn-sm">Clear filters</button>
          </form></details>
        </aside>
        <div>
          <div class="row between wrap mb-2"><strong id="count"></strong>
            <label class="row small" style="gap:8px">Sort by <select class="select select-sm" id="sort"><option value="level">Level</option><option value="recent">Recently studied</option><option value="progress">My progress</option></select></label></div>
          <div id="list" class="crow-list"></div>
        </div>
      </div>
    </section>`;
  },
  mount(root) {
    const form = root.querySelector('#filters');
    const list = root.querySelector('#list');
    const count = root.querySelector('#count');
    const sort = root.querySelector('#sort');
    if (window.innerWidth <= 820) root.querySelector('#filter-box').open = false;
    function draw() {
      const d = FL.db.load();
      const fd = new FormData(form);
      const langs = fd.getAll('lang'), levels = fd.getAll('level'), sts = fd.getAll('st');
      let items = FL.course.allLevels().filter(l => {
        if (langs.length && !langs.includes(l.lang)) return false;
        if (levels.length && !levels.includes(l.code)) return false;
        if (sts.length) {
          const pr = FL.courseProgress(l, d);
          const s = pr.done === 0 ? 'new' : pr.pct === 100 ? 'done' : 'progress';
          if (!sts.includes(s)) return false;
        }
        return true;
      });
      const touch = l => Math.max(0, ...l.lessons.map(x => (d.progress[x.id] && d.progress[x.id].last) || 0));
      if (sort.value === 'recent') items.sort((a, b) => touch(b) - touch(a));
      else if (sort.value === 'progress') items.sort((a, b) => FL.courseProgress(b, d).pct - FL.courseProgress(a, d).pct);
      count.textContent = `${items.length} ${items.length === 1 ? 'course' : 'courses'}`;
      list.innerHTML = items.length ? items.map(l => FL.views.courseRow(l, d)).join('') : '<div class="empty">No courses match these filters. <button type="button" class="btn-link" data-clear>Clear filters</button></div>';
    }
    form.addEventListener('change', draw);
    form.addEventListener('reset', () => setTimeout(draw, 0));
    sort.addEventListener('change', draw);
    list.addEventListener('click', e => { if (e.target.closest('[data-clear]')) { form.reset(); } });
    draw();
  }
};

/* ------------------------------------------------------- Course landing */
FL.pages.level = {
  title(p) { const l = FL.course.level(p.lang, p.level); return l ? `${FL.course.title(l)}: ${l.name}` : 'Course'; },
  render(p) {
    const { icon, esc } = FL.ui;
    const level = FL.course.level(p.lang, p.level);
    if (!level) return FL.pages.notFound.render();
    const d = FL.db.load();
    const t = FL.config.teacher;
    const c = FL.content[level.lang];
    const info = FL.courseInfo(level);
    const enrolled = FL.study.isEnrolled(level.key, d);
    const pr = FL.courseProgress(level, d);
    const st = FL.learn.levelStats(level, d);
    const next = FL.learn.nextLesson(level, d);
    const idx = c.levels.indexOf(level);
    const prev = c.levels[idx - 1], after = c.levels[idx + 1];
    const learn = [];
    level.lessons.forEach(l => l.goals.slice(0, 2).forEach(g => learn.push(g)));
    const other = FL.course.level(level.lang === 'en' ? 'fr' : 'en', level.id);
    const related = [after, prev, other].filter(Boolean);
    return `
    <section class="course-band"><div class="container course-band-in">
      <div class="crumbs dark"><a href="#/courses">Courses</a>${icon('chevron-right')}<a href="#/courses?lang=${level.lang}">${c.name}</a>${icon('chevron-right')}<span>${level.code}</span></div>
      <h1>${esc(FL.course.title(level))}: ${esc(level.name)}</h1>
      <p class="lead">${esc(level.summary)} ${esc(level.outcome.replace(/^By the end of \w+ /, 'By the end, '))}</p>
      ${level.code === 'A1' ? '<span class="tag yellow">Start here</span> ' : ''}<span class="band-meta">${info.hours} total · ${level.lessons.length} lessons · ${info.exercises} exercises · CEFR ${level.code}</span>
      <p class="band-meta mt-1">Created by <a href="#/about">${esc(t.name)}</a></p>
      <p class="band-meta">${icon('clock')} Last updated ${esc(FL.config.updated)} · ${icon('globe')} ${level.lang === 'fr' ? 'French, explained in English' : 'English'}</p>
    </div></section>
    <div class="container course-layout">
      <div class="course-main">
        <div class="box learn-box"><h2 class="h3">What you’ll learn</h2>
          <ul class="two-col">${learn.map(g => `<li>${icon('check')}<span>${esc(g)}</span></li>`).join('')}</ul></div>

        <h2 class="h3 mt-4">Course content</h2>
        <div class="row between wrap small mb-1"><span>${level.lessons.length} sections · ${info.items} lectures · ${info.hours} total length</span><button type="button" class="btn-link" data-expand>Expand all sections</button></div>
        <div class="curriculum">${level.lessons.map((l, i) => {
          const parts = FL.lessonParts(l);
          const done = parts.filter(x => FL.partDone(l, x.step, d)).length;
          return `<details ${i === 0 || (next && next.id === l.id) ? 'open' : ''}><summary>${icon('chevron-down')}<strong>Lesson ${l.n}: ${esc(l.title)}</strong><span class="small muted">${done ? `${done}/3 · ` : ''}3 lectures · ${l.minutes}min</span></summary>
            <ul>${parts.map(x => `<li>${icon(x.step === 'slides' ? 'layers' : x.step === 'practice' ? 'check-circle' : 'book')}<a href="#/lesson/${l.id}?step=${x.step}">${esc(x.label)}</a>
              ${FL.partDone(l, x.step, d) ? `<span class="done-tick" title="Completed">${icon('check')}</span>` : ''}<span class="muted small">${x.min}min</span></li>`).join('')}</ul></details>`;
        }).join('')}
          <details><summary>${icon('chevron-down')}<strong>Final: Level test and certificate</strong><span class="small muted">1 test · 10min</span></summary>
            <ul><li>${icon('award')}<a href="#/test/${level.lang}/${level.id}">Level test (15 questions, pass mark 70%)</a>${st.test && st.test.passed ? `<span class="done-tick">${icon('check')}</span>` : ''}<span class="muted small">10min</span></li></ul></details>
        </div>

        <h2 class="h3 mt-4">Requirements</h2>
        <ul class="bullets">${level.code === 'A1' ? '<li>No previous knowledge needed — we start from zero.</li>' : `<li>You should be comfortable with the ${esc(FL.course.title(prev))} topics. Not sure? <a href="#/placement">Take the placement test</a>.</li>`}
          <li>A phone, tablet or computer. Headphones help for the listening exercises.</li>
          ${level.lang === 'fr' ? '<li>Basic English, as explanations are given in English.</li>' : ''}</ul>

        <h2 class="h3 mt-4">Description</h2>
        <div class="prose">
          <p>${esc(level.summary)} This course is made of ${level.lessons.length} short lessons. Each one teaches a single point of grammar together with the vocabulary you need to use it, then lets you practise straight away.</p>
          <p><strong>How every lesson works:</strong> you go through the slides (with audio for every example), then do ${Math.round(info.exercises / level.lessons.length)} exercises that correct you instantly and explain your mistakes, and finish with a one-page summary. New words go into your review deck automatically, and the questions you get wrong are kept in your mistakes notebook so you can fix them later.</p>
          <p>${esc(level.outcome)} When you finish, take the level test to earn your certificate.</p>
          <p><strong>Topics covered:</strong> ${level.lessons.map(l => esc(l.focus)).join('; ')}.</p>
        </div>

        <h2 class="h3 mt-4">Who this course is for</h2>
        <ul class="bullets">${(level.code === 'A1' ? ['Complete beginners and false beginners', 'Learners who want a clear, structured start'] : [`Learners who have finished ${FL.course.title(prev)} or have a similar level`, `Students who want to reach CEFR ${level.code} for study, work or exams`])
          .concat(['Anyone who prefers short lessons they can fit into a busy day']).map(x => `<li>${esc(x)}</li>`).join('')}</ul>

        <h2 class="h3 mt-4">Instructor</h2>
        <div class="instructor">
          <a href="#/about" class="instr-name">${esc(t.name)}</a>
          <div class="muted">${esc(t.title)}</div>
          <div class="row mt-2" style="align-items:flex-start;gap:20px">
            <img class="instr-photo" src="${esc(t.photo)}" alt="${esc(t.name)}">
            <ul class="instr-facts"><li>${icon('book')} ${FL.course.allLevels().length} courses</li><li>${icon('layers')} ${FL.course.allLessons().length} lessons</li><li>${icon('globe')} English, French, Arabic</li><li>${icon('award')} IELTS certified</li></ul>
          </div>
          <p class="mt-2">${esc(t.intro)}</p>
          <p class="mb-0">${esc(t.bio[0])}</p>
        </div>

        ${related.length ? `<h2 class="h3 mt-4">Students who take this course also take</h2><div class="grid-cards g3">${related.map(l => FL.views.courseCard(l, d)).join('')}</div>` : ''}
      </div>

      <aside class="buy-card">
        <img src="assets/img/${level.key}.jpg" alt="">
        <div class="buy-in">
          <div class="price">Free</div>
          ${enrolled ? `<div class="progress mb-1"><span style="width:${pr.pct}%"></span></div><p class="small muted">${pr.done} of ${pr.total} lectures completed</p>
            <a class="btn btn-dark btn-block btn-lg" href="${next ? `#/lesson/${next.id}` : `#/test/${level.lang}/${level.id}`}">${next ? (pr.done ? 'Continue course' : 'Start course') : 'Take the level test'}</a>`
            : `<button type="button" class="btn btn-dark btn-block btn-lg" data-enroll>Enroll for free</button>`}
          <a class="btn btn-outline btn-block mt-1" href="#/book?topic=${encodeURIComponent(level.lang === 'fr' ? 'General French' : 'General English')}">Book a live lesson</a>
          <h4 class="mt-3">This course includes:</h4>
          <ul class="includes">
            <li>${icon('layers')} ${info.slides} slides with audio</li>
            <li>${icon('check-circle')} ${info.exercises} interactive exercises</li>
            <li>${icon('type')} ${info.words} words for your review deck</li>
            <li>${icon('pen')} Notes and questions for the teacher</li>
            <li>${icon('video')} Works on phone, tablet and computer</li>
            <li>${icon('award')} Certificate after the level test</li>
          </ul>
        </div>
      </aside>
    </div>`;
  },
  mount(root, p) {
    const level = FL.course.level(p.lang, p.level);
    if (!level) return;
    const en = root.querySelector('[data-enroll]');
    if (en) en.addEventListener('click', () => {
      FL.study.enroll(level.key);
      FL.ui.toast(`You’re enrolled in ${FL.course.title(level)}. Let’s start with lesson 1.`, 'success');
      FL.router.go('/lesson/' + level.lessons[0].id);
    });
    const ex = root.querySelector('[data-expand]');
    ex.addEventListener('click', () => {
      const all = root.querySelectorAll('.curriculum details');
      const open = [...all].some(x => !x.open);
      all.forEach(x => { x.open = open; });
      ex.textContent = open ? 'Collapse all sections' : 'Expand all sections';
    });
  }
};
FL.pages.test = {
  title(p) { const l = FL.course.level(p.lang, p.level); return l ? `Level test — ${FL.course.title(l)}` : 'Level test'; },
  COUNT: 15,
  PASS: 70,
  render(p) {
    const level = FL.course.level(p.lang, p.level);
    if (!level) return FL.pages.notFound.render();
    const { esc } = FL.ui;
    return `
    <section class="page-head"><div class="container narrow">
      <div class="crumbs"><a href="#/courses">Courses</a><span>/</span><a href="#/course/${level.lang}/${level.id}">${esc(FL.course.title(level))}</a><span>/</span><span>Level test</span></div>
      <h1>Level test — ${esc(FL.course.title(level))}</h1>
      <p>${this.COUNT} questions from all five lessons. Score ${this.PASS}% or more to pass and receive your certificate.</p>
    </div></section>
    <section class="section-tight"><div class="container narrow" id="test"></div></section>`;
  },
  mount(root, p) {
    const level = FL.course.level(p.lang, p.level);
    if (!level) return;
    const { icon, esc } = FL.ui;
    const el = root.querySelector('#test');
    const self = this;
    let runner = null;

    function intro() {
      const t = FL.db.load().levelTests[level.key];
      el.innerHTML = `<div class="card">
        <h2 class="mb-1">Before you start</h2>
        <ul class="list-check mb-3"><li>${icon('check')}<span>${self.COUNT} questions, mixed types — about 10 minutes.</span></li>
          <li>${icon('check')}<span>No feedback until the end, just like a real test.</span></li>
          <li>${icon('check')}<span>You can retake it as many times as you like. Your best score is saved.</span></li></ul>
        ${t ? `<div class="notice mb-3">${icon('info')}<div>Your best score so far: <strong>${t.best}%</strong>${t.passed ? ' — passed.' : '.'}</div></div>` : ''}
        <div class="row wrap"><button class="btn btn-primary btn-lg" data-start>Start the test ${icon('arrow-right')}</button>
          ${t && t.passed ? `<button class="btn btn-lg" data-cert>${icon('download')} My certificate</button>` : ''}</div></div>`;
      el.querySelector('[data-start]').addEventListener('click', start);
      const cb = el.querySelector('[data-cert]'); if (cb) cb.addEventListener('click', () => FL.pages.test.cert(level, t.best));
    }
    function pool() {
      const out = [];
      level.lessons.forEach(l => {
        const usable = l.practice.filter(x => x[0] !== 'listen');
        FL.util.shuffle(usable).slice(0, 3).forEach(x => out.push(FL.ex.normalize(x, level.lang)));
      });
      return FL.util.shuffle(out).slice(0, self.COUNT);
    }
    function start() {
      runner = FL.ex.run(el, { items: pool(), mode: 'test', title: `${FL.course.title(level)} test`, onFinish: finish });
    }
    function finish(res) {
      const passed = res.pct >= self.PASS;
      FL.db.mutate(d => {
        const prev = d.levelTests[level.key] || { best: 0, attempts: 0, passed: false };
        d.levelTests[level.key] = { best: Math.max(prev.best, res.pct), attempts: prev.attempts + 1, passed: prev.passed || passed, last: res.pct, date: Date.now() };
      });
      FL.game.award(5);
      FL.study.recordResults(res.results);
      el.innerHTML = `<div class="card">
        <div class="row between wrap mb-2"><div><div class="kicker mb-0">Your score</div><div class="result-score" style="color:${passed ? 'var(--good)' : 'var(--text)'}">${res.pct}%</div></div>
          <span class="tag ${passed ? 'good' : 'warn'}" style="font-size:.9rem">${passed ? 'Passed' : `Pass mark ${self.PASS}%`}</span></div>
        <p>${passed ? `Congratulations — you have completed <strong>${esc(FL.course.title(level))} (${esc(level.name)})</strong>.` : `You answered ${res.correct} of ${res.total} correctly. Review the lessons where you made mistakes and try again.`}</p>
        <div class="row wrap mb-3">
          ${passed ? `<button class="btn btn-primary" data-cert>${icon('download')} Get my certificate</button>` : ''}
          <button class="btn ${passed ? '' : 'btn-primary'}" data-again>${icon('repeat')} Take it again</button>
          <a class="btn btn-quiet" href="#/course/${level.lang}/${level.id}">Back to the course</a>
        </div>
        <h3>Review your answers</h3>${FL.ex.resultList(res.results)}</div>`;
      el.querySelector('[data-again]').addEventListener('click', start);
      const cb = el.querySelector('[data-cert]'); if (cb) cb.addEventListener('click', () => FL.pages.test.cert(level, res.pct));
    }
    intro();
    return () => { if (runner) runner.stop(); };
  },
  cert(level, score) {
    const { esc, icon } = FL.ui;
    const make = name => {
      const url = FL.ui.certificate({ name, title: `${FL.course.title(level)} — ${level.name}`, detail: `has completed the course and passed the level test with ${score}%`, level: level.code, date: FL.time.fmt(Date.now(), { day: 'numeric', month: 'long', year: 'numeric' }) });
      FL.ui.modal({ title: 'Your certificate', wide: true, body: `<img class="cert-preview" src="${url}" alt="Certificate for ${esc(name)}">`,
        actions: [{ label: 'Close', className: 'btn-quiet' }, { html: `${icon('download')} Download PNG`, className: 'btn-primary', onClick() { FL.ui.download(`${FL.config.brand}-${level.key}-certificate.png`, url); return false; } }] });
    };
    const user = FL.auth.current();
    if (user) return make(user.name);
    FL.ui.modal({
      title: 'Name on the certificate',
      body: `<div class="field mb-0"><label for="cn">Full name</label><input id="cn" class="input" maxlength="50"><span class="field-error" id="cn-err"></span></div>`,
      actions: [{ label: 'Cancel', className: 'btn-quiet' }, { label: 'Create certificate', className: 'btn-primary', onClick({ el }) {
        const v = el.querySelector('#cn').value.trim();
        if (v.length < 2) { el.querySelector('#cn-err').textContent = 'Please enter your name.'; return false; }
        setTimeout(() => make(v), 30);
      } }]
    });
  }
};
