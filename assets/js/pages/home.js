/* ==========================================================================
   Fluentia — home, about, pricing, 404 and shared views
   ========================================================================== */
window.FL = window.FL || {};
FL.pages = FL.pages || {};
FL.views = FL.views || {};

/* ------------------------------------------------------------ Shared views */
FL.views.pricing = function () {
  const { icon, esc } = FL.ui;
  return `<div class="price-grid">${FL.config.plans.map(p => `
    <div class="card plan ${p.featured ? 'featured' : ''}">
      ${p.ribbon ? `<span class="ribbon">${esc(p.ribbon)}</span>` : ''}
      <h2 class="h3">${esc(p.name)}</h2>
      <div><div class="price">${p.priceUSD === 0 ? 'Free' : FL.money.format(p.priceUSD)}${p.period ? ` <small>${esc(p.period)}</small>` : ''}</div>
        <div class="unit mt-1">${esc(p.unit)}</div></div>
      <ul>${p.perks.map(x => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul>
      <button type="button" class="btn ${p.featured ? 'btn-primary' : ''} btn-block" data-buy="${p.id}">${esc(p.cta)}</button>
    </div>`).join('')}</div>
    <p class="small muted mt-2">All prices in US dollars. The first 25-minute live lesson is a free trial.</p>`;
};
FL.views.bindPricing = function (root) {
  root.addEventListener('click', e => { const b = e.target.closest('[data-buy]'); if (b) FL.views.buy(b.dataset.buy); });
};
FL.views.buy = function (planId) {
  const { icon, esc } = FL.ui;
  const plan = FL.config.plans.find(p => p.id === planId);
  if (!plan) return;
  if (plan.priceUSD === 0) { FL.router.go('/courses'); return; }
  if (!FL.auth.current()) {
    FL.ui.toast('Please create a free account first.', 'info');
    FL.router.go('/register?next=' + encodeURIComponent('/pricing'));
    return;
  }
  FL.ui.modal({
    title: 'Checkout',
    body: `<div class="summary-row"><span>Plan</span><span>${esc(plan.name)}</span></div>
      <div class="summary-row"><span>Lesson credits</span><span>${plan.credits}</span></div>
      <div class="summary-row"><span>Total</span><span>${FL.money.format(plan.priceUSD)}${plan.period ? ' ' + esc(plan.period) : ''}</span></div>
      <div class="notice mt-2">${icon('info')}<div><strong>Demo checkout.</strong> No payment is taken on this portfolio version. In production this step opens a secure Stripe or PayPal checkout and the credits are added after payment.</div></div>`,
    actions: [
      { label: 'Cancel', className: 'btn-quiet' },
      { label: 'Confirm', className: 'btn-primary', onClick() {
        FL.db.mutate(d => {
          d.credits += plan.credits;
          d.transactions.unshift({ id: FL.util.uid('tx_'), at: Date.now(), kind: 'buy', credits: plan.credits, label: `${plan.name} · ${FL.money.format(plan.priceUSD)}` });
        });
        FL.ui.toast(`${FL.util.plural(plan.credits, 'lesson credit')} added to your account.`, 'success');
        setTimeout(() => FL.router.go('/book'), 200);
      } }
    ]
  });
};
FL.views.faq = function (list) {
  const { icon, esc } = FL.ui;
  return `<div class="faq">${list.map(f => `<details><summary>${esc(f.q)}${icon('plus')}</summary><div class="ans">${esc(f.a)}</div></details>`).join('')}</div>`;
};
FL.views.langName = lang => (lang === 'fr' ? 'French' : 'English');

/* --------------------------------------------------------------------- Home */
FL.pages.home = {
  title: '',
  liveBlock(d) {
    const { icon, esc } = FL.ui;
    const t = FL.config.teacher;
    const slots = FL.schedule.slots('standard').slice(0, 4);
    return `<section class="section live-block"><div class="container live-grid">
      <div>
        <h2>Ready to speak? Book a live lesson with me</h2>
        <p class="lead-sm">The courses teach you the language. A live lesson is where you use it: we talk, I correct you as you go, and you leave with notes and homework in your own classroom page.</p>
        <ul class="ticks">
          <li>${icon('check')}<span>50-minute 1-on-1 video lessons, from $15.30</span></li>
          <li>${icon('check')}<span>First 25-minute lesson free — we check your level and plan your goals</span></li>
          <li>${icon('check')}<span>Times shown in your timezone; free cancellation up to 24 hours before</span></li>
        </ul>
        ${slots.length ? `<p class="small muted mt-2 mb-1">Next available times (${esc(FL.time.userTz().replace(/_/g, ' '))}):</p>
          <div class="row wrap">${slots.map(s => `<a class="slot-chip" href="#/book?type=trial">${FL.time.fmt(s.start, { weekday: 'short', day: 'numeric', month: 'short' })} · ${FL.time.fmtTime(s.start)}</a>`).join('')}</div>` : ''}
        <div class="row wrap mt-3"><a class="btn btn-dark btn-lg" href="#/book?type=trial">Book a free trial lesson</a><a class="btn btn-outline btn-lg" href="#/pricing">See prices</a></div>
      </div>
      <figure class="teacher-card">
        <img src="${esc(t.photo)}" alt="${esc(t.name)}">
        <figcaption><strong>${esc(t.name)}</strong><span>English & French teacher · IELTS certified</span><span>${icon('pin')} ${esc(t.location)}</span></figcaption>
      </figure>
    </div></section>`;
  },
  render() {
    const user = FL.auth.current();
    return user ? this.renderMember(user) : this.renderGuest();
  },
  renderGuest() {
    const { icon, esc } = FL.ui;
    const t = FL.config.teacher;
    const d = FL.db.load();
    const all = FL.course.allLessons();
    const ex = all.reduce((s, l) => s + l.practice.length, 0);
    const sample = FL.course.lesson('en-a1-1');
    const sampleLevel = FL.course.levelOf(sample);
    return `
    <section class="billboard"><div class="container bb-in">
      <div class="bb-box">
        <h1>English and French, one lesson at a time</h1>
        <p>${all.length} free lessons with audio and exercises, written by a real teacher. When you want to practise speaking, book a live lesson with me.</p>
        <div class="row wrap mt-2"><a class="btn btn-dark btn-lg" href="#/courses">Browse courses</a><a class="btn btn-outline btn-lg" href="#/placement">Find my level</a></div>
      </div>
      <div class="bb-art" aria-hidden="true"><span class="c1"></span><span class="c2"></span><img src="assets/img/teacher-cutout.png" alt=""></div>
    </div></section>

    <div class="facts-strip"><div class="container">
      <span><strong>${all.length}</strong> lessons</span><span><strong>${ex}</strong> exercises with feedback</span><span><strong>${all.reduce((s, l) => s + l.vocab.length, 0)}</strong> words with audio</span><span><strong>A1–B2</strong> in English & French</span><span>Free to start, no card needed</span>
    </div></div>

    <section class="section"><div class="container">
      <h2>Where would you like to start?</h2>
      <p class="muted">Each course has five lessons and a final test with a certificate. Not sure about your level? <a href="#/placement">Take the 5-minute placement test.</a></p>
      <div class="pill-tabs mt-2" role="tablist">
        <button type="button" role="tab" data-lang="en" aria-selected="true">English</button>
        <button type="button" role="tab" data-lang="fr" aria-selected="false">French</button>
      </div>
      <div class="shelf" id="shelf">${this.shelf('en', d)}</div>
    </div></section>

    <section class="section band"><div class="container inside-grid">
      <div>
        <h2>What a lesson looks like</h2>
        <p class="lead-sm">Every lesson has three parts. First you go through short slides — tables, dialogues and examples you can listen to. Then you practise with ${Math.round(ex / all.length)} or so exercises that correct you straight away. Finally, a one-page summary wraps it up.</p>
        <p>Along the way the platform keeps track of the details for you: new words go into your review deck, wrong answers go into your mistakes notebook, and your notes stay linked to the slide you wrote them on.</p>
        <a class="btn btn-dark mt-1" href="#/lesson/${sample.id}">Try the first lesson</a>
      </div>
      <div class="mock-player" aria-hidden="true">
        <div class="mp-top"><span class="wordmark small">fluentia<span class="dot">.</span></span><span class="mp-title">${esc(FL.course.title(sampleLevel))}: ${esc(sampleLevel.name)}</span></div>
        <div class="mp-body"><div class="mp-stage"><div class="slide">${FL.pages.lesson.renderSlide(sample.slides[1], sample, sampleLevel)}</div></div>
          <div class="mp-side">${sampleLevel.lessons.slice(0, 4).map((l, i) => `<div class="mp-sec ${i === 0 ? 'on' : ''}"><strong>Lesson ${l.n}: ${esc(l.title)}</strong><small>3 lectures · ${l.minutes}min</small></div>`).join('')}</div></div>
      </div>
    </div></section>

    ${this.liveBlock(d)}

    <section class="section band"><div class="container">
      <h2>Your instructor</h2>
      <div class="instructor big">
        <img class="instr-photo" src="${esc(t.photo)}" alt="${esc(t.name)}">
        <div>
          <a href="#/about" class="instr-name">${esc(t.name)}</a>
          <div class="muted">${esc(t.title)}</div>
          <ul class="instr-facts mt-1"><li>${icon('book')} ${FL.course.allLevels().length} courses</li><li>${icon('layers')} ${all.length} lessons</li><li>${icon('globe')} English, French, Arabic</li><li>${icon('award')} IELTS certified</li></ul>
          <p class="mt-2">${esc(t.intro)}</p>
          <p>${esc(t.bio[0])}</p>
          <a href="#/about">More about me</a>
        </div>
      </div>
    </div></section>

    <section class="section"><div class="container narrow">
      <h2>Frequently asked questions</h2>
      ${FL.views.faq(FL.data.faq)}
    </div></section>`;
  },
  shelf(lang, d) {
    return FL.content[lang].levels.map(l => FL.views.courseCard(l, d)).join('');
  },
  renderMember(user) {
    const { icon, esc } = FL.ui;
    const d = FL.db.load();
    const mine = FL.study.enrolledLevels(d);
    const plan = FL.study.todayPlan(d);
    const week = FL.study.week(d).reduce((s, x) => s + x.min, 0);
    const goal = d.profile.weeklyMinutes || 60;
    const recs = FL.course.allLevels().filter(l => !FL.study.isEnrolled(l.key, d) && l.lang === (d.profile.lang || 'en')).slice(0, 4);
    return `
    <section class="container section-sm">
      <div class="welcome"><span class="avatar xl">${esc(FL.util.initials(user.name))}</span>
        <div><h1 class="h2 mb-0">Welcome back, ${esc(FL.util.firstName(user.name))}</h1>
          <a class="small" href="#/my">${week} of ${goal} minutes this week · ${d.schedule ? 'see your schedule' : 'set a study schedule'}</a></div></div>

      ${mine.length ? `<div class="row between mt-4 mb-2"><h2 class="h3 mb-0">Let’s keep learning</h2><a class="small" href="#/my?tab=courses">My learning</a></div>
        <div class="resume-row">${mine.slice(0, 3).map(l => {
          const next = FL.learn.nextLesson(l, d);
          const pr = FL.courseProgress(l, d);
          return `<a class="resume" href="${next ? `#/lesson/${next.id}` : `#/test/${l.lang}/${l.id}`}"><div class="resume-img"><img src="assets/img/${l.key}.jpg" alt=""><span class="play">${icon('play')}</span></div>
            <div class="resume-body"><span class="tiny muted">${esc(FL.course.title(l))}: ${esc(l.name)}</span><strong>${next ? `${next.n}. ${esc(next.title)}` : 'Level test'}</strong>
            <span class="tiny muted">${next ? esc(next.focus) : 'All lessons done'}</span><div class="progress mt-1"><span style="width:${pr.pct}%"></span></div></div></a>`;
        }).join('')}</div>` : `<div class="card mt-3"><h2 class="h3">Start your first course</h2><p class="muted">Choose a course below, or let the placement test choose for you.</p><a class="btn btn-dark" href="#/placement">Take the placement test</a></div>`}

      <div class="home-split mt-4">
        <div class="card"><div class="card-head"><h2 class="h3 mb-0">Today’s plan</h2><a class="small" href="#/my">Open</a></div>
          <ol class="today-list">${plan.map(x => `<li class="${x.done ? 'done' : ''}"><span class="cb ${x.done ? 'on' : ''}">${x.done ? icon('check') : ''}</span>
            <div><a href="${x.href}"><strong>${esc(x.title)}</strong></a><div class="tiny muted">${x.min} min</div></div></li>`).join('')}</ol></div>
        <div class="card"><div class="card-head"><h2 class="h3 mb-0">Quick practice</h2></div>
          <div class="quick col">
            <a href="#/review"><strong>${FL.srs.totalDue(d)}</strong><span>words due for review</span></a>
            <a href="#/review?tab=mistakes"><strong>${Object.keys(d.mistakes).length}</strong><span>mistakes to fix</span></a>
            <a href="#/review?tab=speak"><strong>${icon('mic')}</strong><span>speaking practice</span></a>
          </div></div>
      </div>

      ${recs.length ? `<h2 class="h3 mt-4">Recommended for you</h2><div class="shelf">${recs.map(l => FL.views.courseCard(l, d)).join('')}</div>` : ''}
    </section>
    ${this.liveBlock(d)}`;
  },
  mount(root) {
    root.addEventListener('click', e => {
      const t = e.target.closest('[data-lang]');
      if (t && t.closest('.pill-tabs')) {
        root.querySelectorAll('.pill-tabs [data-lang]').forEach(b => b.setAttribute('aria-selected', String(b === t)));
        root.querySelector('#shelf').innerHTML = this.shelf(t.dataset.lang, FL.db.load());
      }
      const s = e.target.closest('[data-say]'); if (s) FL.speech.speak(s.dataset.say, s.dataset.lang);
    });
  }
};

/* -------------------------------------------------------------------- About */
FL.pages.about = {
  title: 'Your teacher',
  render() {
    const { icon, esc } = FL.ui;
    const t = FL.config.teacher;
    return `
    <section class="page-head"><div class="container">
      <div class="crumbs"><a href="#/">Home</a><span>/</span><span>Your teacher</span></div>
      <h1>${esc(t.name)}</h1><p>${esc(t.title)} · ${esc(t.location)}</p>
    </div></section>
    <section class="section"><div class="container teacher-grid">
      <div>
        <figure class="portrait"><img src="${esc(t.photo)}" alt="Portrait of ${esc(t.name)}"></figure>
        <dl class="facts mt-3 small">
          <dt>Timezone</dt><dd>${esc(t.timezone.replace('_', ' '))} (${FL.time.tzOffsetLabel(t.timezone)})</dd>
          <dt>Lessons on</dt><dd>Google Meet or Zoom</dd>
          <dt>Email</dt><dd><a href="mailto:${esc(t.email)}">${esc(t.email)}</a></dd>
        </dl>
      </div>
      <div>
        <p style="font-size:1.15rem;color:var(--text-2)">${esc(t.intro)}</p>
        ${t.bio.map(p => `<p>${esc(p)}</p>`).join('')}
        <div class="row wrap mt-2 mb-3"><a class="btn btn-primary" href="#/book?type=trial">Book a free trial lesson</a><button type="button" class="btn" data-contact>${icon('mail')} Send a message</button></div>
        <div class="grid g-2 mt-3" style="gap:32px">
          <div><h2 class="h3">Experience and education</h2>
            <ul class="timeline mt-2">${t.experience.map(x => `<li><div class="when">${esc(x.when)}</div><strong>${esc(x.role)}</strong><div class="small muted">${esc(x.org)}</div><p class="small mt-1 mb-0">${esc(x.text)}</p></li>`).join('')}</ul></div>
          <div><h2 class="h3">Languages</h2>
            <table class="table mb-3"><tbody>${t.languages.map(l => `<tr><td><strong>${esc(l.name)}</strong></td><td class="muted">${esc(l.level)}</td></tr>`).join('')}</tbody></table>
            <h2 class="h3">Teaching approach</h2>
            <ul class="list-check small">${t.highlights.map(h => `<li>${icon('check')}<span>${esc(h)}</span></li>`).join('')}</ul></div>
        </div>
        <hr>
        ${this.approach()}
      </div>
    </div></section>`;
  },
  approach() {
    const { icon, esc } = FL.ui;
    const T = FL.teaching, sh = FL.config.schoolHours, tz = FL.config.teacher.timezone;
    const today = FL.time.parts(Date.now(), tz);
    const at = hm => { const [h, m] = hm.split(':').map(Number); return FL.time.zonedToUtc(today.y, today.m, today.d, h, m, tz); };
    const range = z => `${FL.time.fmt(at(sh.from), { hour: 'numeric', minute: '2-digit' }, z)}–${FL.time.fmt(at(sh.to), { hour: 'numeric', minute: '2-digit' }, z)}`;
    const city = z => z.split('/')[1].replace(/_/g, ' ').replace('Ho Chi Minh', 'Vietnam').replace('Bangkok', 'Thailand');
    const mins = T.stages.map(s => Math.max(1, Math.round(s.share * 25)));
    mins[2] += 25 - mins.reduce((a, b) => a + b, 0);
    let t0 = 0;
    return `<h2 class="h3" id="approach">How I teach</h2>
        <p>Every lesson follows a clear plan, whether it is 25 or 50 minutes. Each stage has a time, and I check the plan against the clock during the lesson. Here is a 25-minute 1-on-1 lesson:</p>
        <div class="table-wrap mt-2"><table class="table"><thead><tr><th>Time</th><th>Stage</th><th>What happens</th></tr></thead><tbody>
          ${T.stages.map((s, i) => { const row = `<tr><td class="nowrap">${t0}–${t0 + mins[i]} min</td><td><strong>${esc(s.name)}</strong></td><td class="small">${esc({
            warm: 'A friendly start, then quick recall of last lesson’s words so they move into long-term memory.',
            lead: 'A personal question that gets the student talking about the topic straight away.',
            present: 'The student discovers the rule from examples; I check meaning with short concept questions, not “Do you understand?”.',
            controlled: 'Accuracy practice with clear, checked instructions. Mistakes get a prompt first so the student can fix them.',
            free: 'A real speaking task: role-play, story or opinion. I note errors without interrupting.',
            wrap: 'We fix the most useful errors together, check the can-do aims, and set homework.'
          }[s.id])}</td></tr>`; t0 += mins[i]; return row; }).join('')}
        </tbody></table></div>
        <div class="grid g-2 mt-3" style="gap:24px">
          <div><h3 class="h4">How I correct mistakes</h3>
            <ol class="small"><li><strong>Prompt first:</strong> “Again?”, a gesture or a choice (“go or went?”) so the student corrects themself.</li>
              <li><strong>Then recast:</strong> if they can’t, I say the correct form and they repeat it.</li>
              <li><strong>Fluency first:</strong> during free speaking I keep notes and correct at the end, so the student keeps talking.</li></ol>
            <p class="small muted mb-0">The exercises on this site work the same way: a wrong answer gets a hint and a second try before the answer is shown.</p></div>
          <div><h3 class="h4">Young learners</h3>
            <ul class="small"><li>Short activities that change every 2–3 minutes</li><li>Flashcards with actions (TPR), songs and games</li><li>The same greeting and goodbye routine every class</li><li>Stars for effort and full sentences, not just right answers</li></ul>
            <a class="btn btn-sm" href="#/kids">${icon('play')} Try the kids demo lesson</a></div>
        </div>
        <div class="card mt-3 t-school">
          <h3 class="h4">For schools and parents</h3>
          <dl class="facts small">
            <dt>Evenings</dt><dd>Free every day, ${range(tz)} Malaysia time${sh.compareTz.map(z => ` · ${range(z)} ${city(z)}`).join('')}</dd>
            <dt>Formats</dt><dd>1-on-1 lessons of 25 or 50 minutes, on your platform or on Google Meet / Zoom</dd>
            <dt>Learners</dt><dd>Children, teenagers and adults; general English, school English, IELTS; French A1–B2</dd>
            <dt>After class</dt><dd>A short written report: can-do aims, new words, strengths, next steps and homework</dd>
          </dl>
          <div class="row wrap mt-2"><a class="btn btn-dark btn-sm" href="#/teacher/report?sample=1">${icon('clipboard')} Sample lesson report</a>
            <a class="btn btn-sm" href="#/teacher/plan/en-a2-1">${icon('layers')} Sample lesson plan</a>
            <a class="btn btn-sm" href="#/teacher">${icon('users')} Teacher area</a></div>
        </div>`;
  },
  mount(root) { root.querySelector('[data-contact]').addEventListener('click', () => FL.pages.about.contact()); },
  contact() {
    const { esc } = FL.ui;
    const t = FL.config.teacher;
    const user = FL.auth.current();
    FL.ui.modal({
      title: `Message ${t.shortName}`,
      body: `<div class="field"><label for="c-name">Your name</label><input id="c-name" class="input" value="${esc(user ? user.name : '')}" maxlength="60"></div>
        <div class="field"><label for="c-topic">Topic</label><select id="c-topic" class="select">${['Question about the courses', 'Live English lessons', 'Live French lessons', 'Lessons for my child', 'Exam preparation'].map(o => `<option>${o}</option>`).join('')}</select></div>
        <div class="field mb-0"><label for="c-msg">Message</label><textarea id="c-msg" class="textarea" maxlength="1500" placeholder="Your goals, level and availability…"></textarea><span class="field-error" id="c-err"></span></div>`,
      actions: [{ label: 'Cancel', className: 'btn-quiet' }, { label: 'Open in my email app', className: 'btn-primary', onClick({ el }) {
        const msg = el.querySelector('#c-msg').value.trim();
        if (msg.length < 5) { el.querySelector('#c-err').textContent = 'Please write a short message.'; return false; }
        const name = el.querySelector('#c-name').value.trim();
        location.href = `mailto:${t.email}?subject=${encodeURIComponent(`[${FL.config.brand}] ${el.querySelector('#c-topic').value}`)}&body=${encodeURIComponent(`${msg}\n\n— ${name || 'A student'}`)}`;
      } }]
    });
  }
};

/* ------------------------------------------------------------------ Pricing */
FL.pages.pricing = {
  title: 'Pricing',
  render() {
    const { icon } = FL.ui;
    const d = FL.auth.current() ? FL.db.load() : null;
    return `
    <section class="page-head"><div class="container">
      <div class="crumbs"><a href="#/">Home</a><span>/</span><span>Pricing</span></div>
      <h1>Pricing</h1><p>All self-study courses are free. Live 1-on-1 lessons are paid in US dollars; credits never expire.</p>
      ${d ? `<p class="mt-1"><span class="tag">You have ${FL.util.plural(d.credits, 'lesson credit')}</span></p>` : ''}
    </div></section>
    <section class="section"><div class="container">
      <div data-pricing>${FL.views.pricing()}</div>
      <h2 class="h3 mt-4">Good to know</h2>
      <ul class="bullets">
        <li><strong>Free rescheduling.</strong> Move or cancel a lesson up to 24 hours before it starts and your credit comes back.</li>
        <li><strong>Not happy with a lesson?</strong> Tell me within 24 hours and the credit is returned.</li>
        <li><strong>Your timezone.</strong> Every available time is shown in your local time, with calendar invitations.</li>
        <li><strong>Credits never expire.</strong> Use them at your own pace.</li>
      </ul>
      <div class="narrow mt-4">${FL.views.faq(FL.data.faq.slice(0, 5))}</div>
    </div></section>`;
  },
  mount(root) { FL.views.bindPricing(root.querySelector('[data-pricing]')); }
};

/* ---------------------------------------------------------------------- 404 */
FL.pages.notFound = {
  title: 'Page not found',
  render() {
    return `<section class="section"><div class="container narrow center">
      <div class="big-level">404</div>
      <h1 style="font-size:2rem" class="mt-2">This page doesn’t exist</h1>
      <p class="muted">The link may be broken, or the page may have moved.</p>
      <div class="row wrap" style="justify-content:center"><a class="btn btn-primary" href="#/">Go to the home page</a><a class="btn" href="#/courses">Browse the courses</a></div>
    </div></section>`;
  }
};
