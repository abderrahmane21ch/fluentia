/* ==========================================================================
   Fluentia — sign in, create account and demo student
   ========================================================================== */
window.FL = window.FL || {};
FL.pages = FL.pages || {};

FL.authView = (function () {
  const { icon, esc } = FL.ui;
  function side(title, text) {
    return `<aside class="auth-side">
      <h2>${title}</h2><p style="font-size:1.08rem">${text}</p>
      <ul class="list-check mt-2">
        <li>${icon('check')}<span>${FL.course.allLessons().length} free lessons in English and French</span></li>
        <li>${icon('check')}<span>Progress, grades and certificates saved to your account</span></li>
        <li>${icon('check')}<span>Vocabulary review that adapts to you</span></li>
        <li>${icon('check')}<span>Live 1-on-1 lessons when you want them</span></li>
      </ul>
      <div class="row mt-4"><span class="avatar lg"><img src="${esc(FL.config.teacher.photo)}" alt=""></span>
        <div><strong>${esc(FL.config.teacher.name)}</strong><div class="small muted">${esc(FL.config.teacher.title)}</div></div></div>
    </aside>`;
  }
  function nextPath(query) {
    const n = query.next;
    return n && n.startsWith('/') && !n.startsWith('//') ? n : '/dashboard';
  }
  function setErrors(form, errors) {
    form.querySelectorAll('.field-error').forEach(e => { e.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
    Object.entries(errors).forEach(([k, v]) => {
      const err = form.querySelector(`[data-err="${k}"]`);
      if (err) err.textContent = v;
      const input = form.querySelector(`[name="${k}"]`);
      if (input) input.setAttribute('aria-invalid', 'true');
    });
    const first = form.querySelector('[aria-invalid="true"]');
    if (first) first.focus();
  }
  function bindReveal(form) {
    form.querySelectorAll('[data-reveal]').forEach(b => b.addEventListener('click', () => {
      const input = b.parentElement.querySelector('input');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.innerHTML = icon(show ? 'eye-off' : 'eye');
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    }));
  }
  function pwField(name, label, auto) {
    return `<div class="field"><label for="f-${name}">${label}</label>
      <div class="input-group"><input id="f-${name}" name="${name}" type="password" class="input" autocomplete="${auto}" required>
      <button type="button" class="icon-btn" data-reveal aria-label="Show password">${icon('eye')}</button></div>
      <span class="field-error" data-err="${name}"></span></div>`;
  }
  function forgot(email) {
    FL.ui.modal({
      title: 'Reset your password',
      body: `<form data-forgot-form novalidate><p class="muted small">Enter the email you signed up with. If it has an account, we will send you a link to choose a new password.</p>
        <div class="field"><label for="fp-email">Email</label><input id="fp-email" name="email" type="email" class="input" autocomplete="email" value="${esc(email || '')}" required></div>
        <p class="small mb-0" data-fp-msg role="status"></p></form>`,
      actions: [{ label: 'Cancel' }, { label: 'Send link', className: 'btn-primary', onClick: ({ el }) => {
        const input = el.querySelector('#fp-email'), msg = el.querySelector('[data-fp-msg]');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim())) { msg.textContent = 'Please enter a valid email address.'; input.focus(); return false; }
        msg.textContent = 'Sending…';
        FL.cloud.sendPasswordReset(input.value).then(r => {
          msg.textContent = r.ok ? 'Done. If this email has an account, a reset link is on its way. Check your inbox and spam folder.' : r.error;
        });
        return false;
      } }]
    });
  }
  return { side, nextPath, setErrors, bindReveal, pwField, forgot };
})();

/* ------------------------------------------------------------------ Sign in */
FL.pages.login = {
  title: 'Sign in',
  guestOnly: true,
  render(params, query) {
    const { icon } = FL.ui;
    return `<div class="auth-wrap">
      ${FL.authView.side('Welcome back', 'Pick up exactly where you left off.')}
      <div class="auth-main"><div class="auth-card">
        <h1 style="font-size:2rem">Sign in</h1>
        <p class="muted">New here? <a href="#/register${query.next ? '?next=' + encodeURIComponent(query.next) : ''}">Create a free account</a></p>
        <form id="login-form" novalidate>
          <div class="notice warn mb-2" data-err-box hidden>${icon('alert')}<div data-err="form"></div></div>
          <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" class="input" autocomplete="email" required><span class="field-error" data-err="email"></span></div>
          ${FL.authView.pwField('password', 'Password', 'current-password')}
          ${FL.cloud && FL.cloud.configured ? '<p class="small" style="margin:-6px 0 14px"><button type="button" class="btn-link" data-forgot>Forgot your password?</button></p>' : ''}
          <button class="btn btn-primary btn-block btn-lg" type="submit">Sign in</button>
        </form>
        <div class="or">or</div>
        <button type="button" class="btn btn-block btn-lg" data-demo>Explore with a demo student account</button>
        <p class="tiny muted center mt-1">The demo account already has lessons, grades and live bookings.</p>
      </div></div>
    </div>`;
  },
  mount(root, params, query) {
    const form = root.querySelector('#login-form');
    FL.authView.bindReveal(form);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      const box = form.querySelector('[data-err-box]');
      box.hidden = true;
      FL.ui.setLoading(btn, true, 'Signing in…');
      const res = await FL.auth.login({ email: form.email.value, password: form.password.value });
      FL.ui.setLoading(btn, false);
      if (!res.ok) {
        FL.authView.setErrors(form, res.errors);
        if (res.errors.form) { box.hidden = false; form.password.focus(); }
        return;
      }
      FL.db.processCompletedLessons();
      FL.ui.toast(`Welcome back, ${FL.util.firstName(res.user.name)}.`, 'success');
      FL.router.go(FL.authView.nextPath(query));
    });
    const forgot = root.querySelector('[data-forgot]');
    if (forgot) forgot.addEventListener('click', () => FL.authView.forgot(form.email.value));
    root.querySelector('[data-demo]').addEventListener('click', async e => {
      FL.ui.setLoading(e.currentTarget, true, 'Preparing the demo…');
      await FL.demo.signIn();
      FL.router.go('/dashboard');
    });
  }
};

/* ----------------------------------------------------------- Create account */
FL.pages.register = {
  title: 'Create an account',
  guestOnly: true,
  render(params, query) {
    const { icon } = FL.ui;
    return `<div class="auth-wrap">
      ${FL.authView.side('Learn at your own pace', 'A free account saves your progress, grades and vocabulary on every lesson.')}
      <div class="auth-main"><div class="auth-card">
        <h1 style="font-size:2rem">Create your account</h1>
        <p class="muted">Already registered? <a href="#/login${query.next ? '?next=' + encodeURIComponent(query.next) : ''}">Sign in</a></p>
        <form id="reg-form" novalidate>
          <div class="notice warn mb-2" data-err-box hidden>${icon('alert')}<div data-err="form"></div></div>
          <div class="field"><label for="f-name">Full name</label><input id="f-name" name="name" class="input" autocomplete="name" maxlength="60" required><span class="field-error" data-err="name"></span></div>
          <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" class="input" autocomplete="email" required><span class="field-error" data-err="email"></span></div>
          ${FL.authView.pwField('password', 'Password', 'new-password')}
          <div class="strength" aria-hidden="true" style="margin:-8px 0 6px"><span id="pw-bar"></span></div>
          <div class="field-hint mb-2" id="pw-hint">At least 8 characters.</div>
          <div class="field"><span class="label">I want to learn</span>
            <div class="seg" role="radiogroup" aria-label="Language to learn">
              <button type="button" role="radio" data-lang="en" aria-checked="true">English</button>
              <button type="button" role="radio" data-lang="fr" aria-checked="false">French</button>
            </div></div>
          <label class="checkbox mb-1"><input type="checkbox" name="terms"><span>${FL.cloud && FL.cloud.configured ? 'I agree that my name, email and learning progress are stored securely so I can use my account on any device.' : 'I understand my account and progress are stored in this browser only (this version keeps no data on a server).'}</span></label>
          <span class="field-error" data-err="terms" style="display:block;margin-bottom:12px"></span>
          <button class="btn btn-primary btn-block btn-lg" type="submit">Create account</button>
        </form>
      </div></div>
    </div>`;
  },
  mount(root, params, query) {
    const form = root.querySelector('#reg-form');
    let lang = 'en';
    FL.authView.bindReveal(form);
    const bar = root.querySelector('#pw-bar'), hint = root.querySelector('#pw-hint');
    form.password.addEventListener('input', () => {
      const s = FL.auth.passwordScore(form.password.value);
      const colors = ['var(--bad)', 'var(--bad)', 'var(--warn)', 'var(--good)', 'var(--good)'];
      bar.style.width = form.password.value ? `${(s + 1) * 20}%` : '0';
      bar.style.background = colors[s];
      hint.textContent = form.password.value ? `Password strength: ${['too weak', 'weak', 'fair', 'strong', 'very strong'][s]}` : 'At least 8 characters.';
    });
    form.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
      lang = b.dataset.lang;
      form.querySelectorAll('[data-lang]').forEach(x => { x.setAttribute('aria-checked', String(x === b)); });
    }));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const errors = FL.auth.validate({ name: form.name.value, email: form.email.value, password: form.password.value }, 'register');
      if (!form.terms.checked) errors.terms = 'Please confirm to continue.';
      if (Object.keys(errors).length) { FL.authView.setErrors(form, errors); return; }
      const btn = form.querySelector('[type="submit"]');
      FL.ui.setLoading(btn, true, 'Creating your account…');
      const res = await FL.auth.register({ name: form.name.value, email: form.email.value, password: form.password.value });
      FL.ui.setLoading(btn, false);
      const box = form.querySelector('[data-err-box]');
      box.hidden = !(res.errors && res.errors.form);
      box.classList.toggle('warn', !res.pending); box.classList.toggle('info', !!res.pending);
      if (!res.ok) { FL.authView.setErrors(form, res.errors); return; }
      FL.db.mutate(d => { d.profile.lang = lang; });
      FL.ui.toast(`Welcome, ${FL.util.firstName(res.user.name)}. Your account is ready.`, 'success');
      FL.router.go(FL.authView.nextPath(query));
    });
  }
};

/* ------------------------------------------------- Choose a new password */
FL.pages.resetPassword = {
  title: 'Choose a new password',
  render() {
    const { icon } = FL.ui;
    return `<section class="section"><div class="container" style="max-width:480px">
      <div class="card"><h1 style="font-size:1.8rem">Choose a new password</h1>
        <p class="muted">You opened a password-reset link. Choose a new password for your account.</p>
        <form id="np-form" novalidate>
          <div class="notice warn mb-2" data-err-box hidden>${icon('alert')}<div data-err="form"></div></div>
          ${FL.authView.pwField('password', 'New password', 'new-password')}
          <button class="btn btn-primary btn-block" type="submit">Save new password</button>
        </form></div></div></section>`;
  },
  mount(root) {
    const form = root.querySelector('#np-form');
    FL.authView.bindReveal(form);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const box = form.querySelector('[data-err-box]');
      if (form.password.value.length < 8) { FL.authView.setErrors(form, { form: 'Use at least 8 characters.' }); box.hidden = false; return; }
      const btn = form.querySelector('[type=submit]');
      FL.ui.setLoading(btn, true, 'Saving…');
      const r = FL.cloud ? await FL.cloud.setNewPassword(form.password.value) : { ok: false, error: 'Password reset is not available in this version.' };
      FL.ui.setLoading(btn, false);
      if (!r.ok) { FL.authView.setErrors(form, { form: r.error }); box.hidden = false; return; }
      FL.ui.toast('Your password has been changed.', 'success');
      FL.router.go('/dashboard');
    });
  }
};

/* ------------------------------------------------------------ Demo student */
FL.demo = {
  EMAIL: 'demo.student@fluentia.app',
  PASSWORD: 'demo-fluentia-2026',
  async signIn() {
    let res = await FL.auth.login({ email: this.EMAIL, password: this.PASSWORD });
    if (!res.ok) {
      res = await FL.auth.register({ name: 'Aisyah Rahman', email: this.EMAIL, password: this.PASSWORD });
      if (res.ok) this.seed(res.user);
    }
    if (res.ok) FL.ui.toast('You are using the demo student account. Everything works — explore freely.', 'success', 4500);
    return res;
  },
  seed(user) {
    const DAY = 86400000, now = Date.now();
    const rand = FL.util.rng(7);
    const tz = FL.config.teacher.timezone;
    const lessons = [];
    // Past live lessons
    const all = FL.db.allBookings();
    [24, 17, 10].forEach((ago, i) => {
      const p = FL.time.parts(now - ago * DAY, tz);
      const start = FL.time.zonedToUtc(p.y, p.m, p.d, i % 2 ? 18 : 10, 0, tz);
      const b = { id: FL.util.uid('bk_'), userId: user.id, type: i === 0 ? 'trial' : 'standard', topic: 'IELTS preparation', start, end: start + (i === 0 ? 25 : 50) * 60000, note: '', status: 'upcoming', createdAt: start - 3 * DAY, credits: i === 0 ? 0 : 1 };
      all.push(b); lessons.push(b);
    });
    FL.db.saveBookings(all);
    const slots = FL.schedule.slots('standard');
    const first = slots[0];
    const second = first ? slots.find(s => s.start > first.start + 2 * DAY) : null;
    const list = FL.db.allBookings();
    [first, second].filter(Boolean).forEach((s, i) => list.push({ id: FL.util.uid('bk_'), userId: user.id, type: 'standard', topic: i ? 'Conversation practice' : 'IELTS preparation', start: s.start, end: s.end, note: i ? '' : 'Speaking Part 2, please.', status: 'upcoming', createdAt: now - DAY, credits: 1 }));
    FL.db.saveBookings(list);

    FL.db.mutate(d => {
      d.registered = true;
      d.profile = Object.assign(d.profile, { lang: 'en', levels: { en: 'A2', fr: 'A1' }, goal: 'exam', weeklyLessons: 3, onboarded: true, timezone: FL.time.browserTz() });
      d.credits = 6;
      d.trialUsed = true;
      d.placement = { en: { level: 'A2', correct: 6, total: 10, date: now - 30 * DAY }, fr: { level: 'A1', correct: 4, total: 10, date: now - 12 * DAY } };
      const done = (id, best, agoDays, attempts = 1) => { const l = FL.course.lesson(id); d.progress[id] = { seen: l.slides.length + 3, slidesDone: true, best, attempts, completed: best >= 60, started: now - (agoDays + 1) * DAY, last: now - agoDays * DAY, doneAt: best >= 60 ? now - agoDays * DAY : undefined, lastScore: best }; };
      done('en-a1-1', 100, 28); done('en-a1-2', 89, 26); done('en-a1-3', 78, 23, 2); done('en-a1-4', 89, 21); done('en-a1-5', 100, 19);
      done('en-a2-1', 89, 9); done('en-a2-2', 67, 6, 2); done('en-a2-3', 78, 2);
      d.progress['en-a2-4'] = { seen: 4, slidesDone: false, best: null, attempts: 0, completed: false, started: now - DAY, last: now - 3 * 3600000 };
      done('fr-a1-1', 89, 11); done('fr-a1-2', 56, 4);
      d.last = 'en-a2-4';
      d.levelTests['en-a1'] = { best: 87, attempts: 1, passed: true, last: 87, date: now - 18 * DAY };
      for (let i = 1; i < 84; i++) {
        const k = FL.time.addDaysKey(FL.time.localKey(), -i);
        if (i < 6 || rand() > 0.42) d.activity[k] = Math.round(2 + rand() * 18);
      }
      FL.course.lesson('en-a1-1').vocab.forEach((v, i) => { d.cards[`en-a1-1:${i}`] = { ef: 2.5, interval: 12, reps: 3, due: now + 5 * DAY }; });
      FL.course.lesson('en-a2-1').vocab.forEach((v, i) => { d.cards[`en-a2-1:${i}`] = { ef: 2.3, interval: 1, reps: 1, due: i < 5 ? now - DAY : now + DAY }; });
      d.stats = { reviews: 86, pronAttempts: 14, bestPron: 88, booked: 5, completed: lessons.length };
      d.processed = lessons.map(b => b.id);
      d.myWords = [
        { id: FL.util.uid('w_'), lang: 'en', front: 'to elaborate on', back: 'to explain in more detail', at: now - 12 * DAY },
        { id: FL.util.uid('w_'), lang: 'en', front: 'a significant increase', back: 'a large rise (IELTS Task 1)', at: now - 9 * DAY }
      ];
      d.notes[lessons[2].id] = 'Speaking Part 2 — "Describe a place you visited".\n\nGood: past tenses and linking words.\nWatch: "I have went" → "I went".\n\nUseful: "What struck me most was…", "It was well worth the trip."\n\nHomework: record a 2-minute answer about a memorable meal.';
      d.enrolled = { 'en-a1': now - 30 * DAY, 'en-a2': now - 10 * DAY, 'fr-a1': now - 12 * DAY };
      Object.keys(d.activity).forEach(k => { d.studyTime[k] = Math.round((6 + rand() * 30) * 60); });
      d.profile.weeklyMinutes = 90;
      d.schedule = { days: [1, 3, 5], time: '19:00', minutes: 20 };
      d.mistakes = {
        'en-a2-2#2': { count: 2, at: now - 6 * DAY, given: 'more fast than' },
        'en-a2-2#4': { count: 1, at: now - 6 * DAY, given: 'Rome is most beautiful than Milan.' },
        'en-a2-3#0': { count: 1, at: now - 2 * DAY, given: '\u2019m going to' },
        'fr-a1-2#1': { count: 1, at: now - 4 * DAY, given: 'sa' },
        'fr-a1-2#4': { count: 2, at: now - 4 * DAY, given: 'Ma' },
        'fr-a1-2#5': { count: 1, at: now - 4 * DAY, given: 'Je suis trente ans.' }
      };
      d.lnotes = [
        { id: FL.util.uid('n_'), lessonId: 'en-a2-1', slide: 2, text: 'Irregular verbs to learn: buy \u2192 bought, take \u2192 took, meet \u2192 met.', at: now - 9 * DAY },
        { id: FL.util.uid('n_'), lessonId: 'en-a2-3', slide: 1, text: 'going to = plan decided before\nwill = decision now, offers, promises', at: now - 2 * DAY },
        { id: FL.util.uid('n_'), lessonId: 'fr-a1-2', slide: 3, text: 'mon amie (not ma amie) \u2014 because of the vowel.', at: now - 4 * DAY }
      ];
      d.questions = [{ id: FL.util.uid('q_'), lessonId: 'en-a2-2', slide: 4, title: 'Can I ever say \u201cmore better\u201d?', body: 'I hear it in songs sometimes.', at: now - 5 * DAY }];
      d.homework = [
        { id: FL.util.uid('hw_'), text: 'Finish "Have you ever…?" (English A2, lesson 4)', done: false, link: '#/lesson/en-a2-4' },
        { id: FL.util.uid('hw_'), text: 'Record a 2-minute answer: "Describe a memorable meal"', done: false, link: '#/review?tab=speak' },
        { id: FL.util.uid('hw_'), text: 'Retry the practice of French A1, lesson 2', done: false, link: '#/lesson/fr-a1-2?step=practice' },
        { id: FL.util.uid('hw_'), text: 'Take the placement test to find your level', done: true, link: '#/placement', auto: 'placement' },
        { id: FL.util.uid('hw_'), text: 'Complete your first lesson', done: true, link: '#/courses', auto: 'lesson' }
      ];
      d.transactions = [
        { id: FL.util.uid('tx_'), at: now - 20 * DAY, kind: 'buy', credits: 10, label: '10-lesson pack · $153' },
        { id: FL.util.uid('tx_'), at: now - 17 * DAY, kind: 'use', credits: -1, label: 'Live lesson' }
      ];
    }, user.id);
  }
};
