/* ==========================================================================
   Fluentia — lesson player: slides → practice → summary
   ========================================================================== */
window.FL = window.FL || {};
FL.pages = FL.pages || {};

FL.pages.lesson = {
  title(p) { const l = FL.course.lesson(p.id); return l ? l.title : 'Lesson'; },

  /* Build the full slide list: cover, authored slides, key vocabulary, summary. */
  slides(lesson) {
    return [{ t: 'cover' }, ...lesson.slides, { t: 'keyvocab', title: 'Key vocabulary' }, { t: 'summary', title: 'Summary' }];
  },

  renderSlide(s, lesson, level) {
    const { icon, esc, fmt } = FL.ui;
    const lang = lesson.lang;
    const say = (text, label) => `<button type="button" class="icon-btn sm" data-say="${esc(text)}" data-lang="${lang}" aria-label="Listen${label ? ': ' + esc(label) : ''}">${icon('volume')}</button>`;
    const sayEn = text => `<button type="button" class="icon-btn sm" data-say="${esc(text)}" data-lang="${lang}" aria-label="Listen">${icon('volume')}</button>`;
    switch (s.t) {
      case 'cover':
        return `<div class="slide-cover">
          <span class="tag brand">${esc(FL.course.title(level))} · Lesson ${lesson.n} of ${level.lessons.length}</span>
          <h2>${esc(lesson.title)}</h2>
          <p class="muted" style="font-size:1.1rem">${esc(lesson.focus)} · about ${lesson.minutes} minutes</p>
          <h3 class="h4 mt-2 mb-1">In this lesson you will</h3>
          <ul>${lesson.goals.map(g => `<li>${icon('check')}<span>${esc(g)}</span></li>`).join('')}</ul>
          ${(() => {
            const prev = FL.course.prevAny(lesson);
            if (!prev || prev.vocab.length < 3) return '';
            const start = FL.util.hash(lesson.id) % (prev.vocab.length - 2);
            const words = prev.vocab.slice(start, start + 3);
            return `<div class="recall-box"><h3 class="h4 mb-1">${icon('repeat')} Warm-up: do you remember these from “${esc(prev.title)}”?</h3>
              <p class="small muted mb-1">Say the ${lang === 'fr' ? 'French' : 'English'} word out loud, then tap to check.</p>
              <div class="recall-grid">${words.map(([term, mean]) => `<details class="recall"><summary>${esc(mean)}</summary><strong>${esc(term)}</strong> ${sayEn(term)}</details>`).join('')}</div></div>`;
          })()}
        </div>`;
      case 'text':
        return `<h2>${esc(s.title)}</h2><div class="s-text">${s.body.map(p => `<p>${fmt(p)}</p>`).join('')}</div>`;
      case 'table':
        return `<h2>${esc(s.title)}</h2>${s.intro ? `<p class="s-intro">${fmt(s.intro)}</p>` : ''}
          <div class="table-wrap"><table class="table"><thead><tr>${s.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
          <tbody>${s.rows.map(r => `<tr>${r.map(c => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
          ${s.note ? `<div class="s-note">${fmt(s.note)}</div>` : ''}`;
      case 'dialogue':
        return `<div class="row between wrap mb-2"><h2 class="mb-0">${esc(s.title)}</h2>
            <button type="button" class="btn btn-sm" data-play-all>${icon('play')} Play the dialogue</button></div>
          <div class="lines">${s.lines.map(l => `<div class="line"><span class="who">${esc(l[0])}</span><span class="say">${esc(l[1])}${l[2] ? `<span class="gloss">${esc(l[2])}</span>` : ''}</span>${say(l[1])}</div>`).join('')}</div>`;
      case 'examples':
        return `<h2>${esc(s.title)}</h2><ul class="ex-list">${s.items.map(it => `<li><span class="say">${fmt(it[0])}${it[1] ? `<span class="gloss">${esc(it[1])}</span>` : ''}</span>${say(it[0])}</li>`).join('')}</ul>`;
      case 'vocab':
        return `<h2>${esc(s.title)}</h2><div class="word-grid">${s.words.map(w => `<div class="word"><div><strong>${esc(w[0])}</strong><span>${esc(w[1])}</span></div>${say(w[0])}</div>`).join('')}</div>`;
      case 'keyvocab':
        return `<div class="row between wrap mb-2"><h2 class="mb-0">Key vocabulary</h2><span class="small muted">${icon('layers')} Added to your review deck</span></div>
          <div class="word-grid">${lesson.vocab.map(w => `<div class="word"><div><strong>${esc(w[0])}</strong><span>${esc(w[1])}</span></div>${say(w[0])}</div>`).join('')}</div>`;
      case 'mistakes':
        return `<h2>${esc(s.title)}</h2>${s.items.map(m => `<div class="mistake"><div class="bad"><span class="lbl">Incorrect</span><span class="s-wrong">${esc(m[0])}</span></div>
          <div class="good"><span class="lbl">Correct</span>${esc(m[1])}</div><div class="why">${fmt(m[2])}</div></div>`).join('')}`;
      case 'summary':
        return `<h2>Summary</h2><ol class="summary-list">${lesson.summary.map(p => `<li><span>${fmt(p)}</span></li>`).join('')}</ol>
          <div class="notice mt-3">${icon('check-circle')}<div>That’s the end of the slides. Next: ${lesson.practice.length} exercises. Score ${FL.learn.PASS}% or more to complete the lesson.</div></div>`;
      default:
        return '';
    }
  },

  layout: 'player',

  welcome(lang) {
    const t = FL.config.teacher;
    return lang === 'fr'
      ? `Bienvenue ! I’m ${t.shortName}. These French lessons are explained in English, with real French examples and audio for every sentence. My advice: do one lesson at a time, say every example out loud, and review your words every day. Mistakes are part of learning — the questions you get wrong are saved in your mistakes notebook so you can fix them later. If anything isn’t clear, use the Q&A tab and I’ll answer you by email. Bon courage !`
      : `Welcome! I’m ${t.shortName}. I built these lessons around what worked best with my B1–B2 students at MBI: short explanations, lots of examples, and practice straight away. My advice: do one lesson at a time, read every example out loud, and review your words every day — ten minutes is enough. Don’t worry about mistakes: the questions you get wrong are saved in your mistakes notebook so you can fix them later. If anything isn’t clear, use the Q&A tab and I’ll answer you by email.`;
  },

  render(p, q) {
    const lesson = FL.course.lesson(p.id);
    if (!lesson) return `<div class="container section">${FL.pages.notFound.render()}</div>`;
    const { icon, esc } = FL.ui;
    const level = FL.course.levelOf(lesson);
    return `
    <div class="pl">
      <header class="pl-top">
        <a href="#/" class="logo" aria-label="Home">${FL.app.LOGO}</a>
        <span class="pl-sep" aria-hidden="true"></span>
        <a class="pl-course" href="#/course/${level.lang}/${level.id}">${esc(FL.course.title(level))}: ${esc(level.name)}</a>
        <div class="pl-top-r">
          <div class="pl-prog"><button type="button" data-prog aria-expanded="false"><span class="ring-sm" id="ring"></span><span class="hide-sm">Your progress</span>${icon('chevron-down')}</button>
            <div class="pl-pop" hidden id="prog-pop"></div></div>
          <a class="btn btn-sm btn-ghost-light hide-sm" href="#/my">My learning</a>
          <button type="button" class="icon-btn light" data-side aria-label="Show or hide course content" title="Course content">${icon('menu')}</button>
        </div>
      </header>
      <div class="pl-body">
        <div class="pl-main">
          <div class="pl-stage"><div class="pl-head" id="pl-head"></div><div id="stage"></div></div>
          <div class="pl-tabs" role="tablist">
            <button role="tab" data-tab="content" class="only-sm">Course content</button>
            <button role="tab" data-tab="overview">Overview</button>
            <button role="tab" data-tab="notes">Notes</button>
            <button role="tab" data-tab="qa">Q&amp;A</button>
            <button role="tab" data-tab="glossary">Glossary</button>
            <button role="tab" data-tab="news">Announcements</button>
          </div>
          <div class="pl-panel" id="panel"></div>
        </div>
        <aside class="pl-side" id="side" aria-label="Course content"></aside>
      </div>
    </div>`;
  },

  mount(root, p, q) {
    const lesson = FL.course.lesson(p.id);
    if (!lesson) return;
    const self = this;
    const { icon, esc } = FL.ui;
    const level = FL.course.levelOf(lesson);
    const stage = root.querySelector('#stage');
    const head = root.querySelector('#pl-head');
    const panel = root.querySelector('#panel');
    const slides = this.slides(lesson);
    let step = ['slides', 'practice', 'summary'].includes(q.step) ? q.step : 'slides';
    let idx = 0, runner = null, playing = false;
    let tab = ['overview', 'notes', 'qa', 'glossary', 'news', 'content'].includes(q.tab) ? q.tab : (window.innerWidth < 1000 ? 'content' : 'overview');
    let editing = null;

    FL.study.enroll(level.key);
    FL.learn.touch(lesson.id);
    const stopTimer = FL.study.track();
    const start = FL.learn.get(lesson.id);
    if (step === 'slides' && start && start.seen && !start.slidesDone && q.s === undefined) idx = Math.min(start.seen - 1, slides.length - 1);
    if (q.s !== undefined) idx = FL.util.clamp(parseInt(q.s, 10) || 0, 0, slides.length - 1);

    function setUrl() {
      const qs = new URLSearchParams();
      if (step !== 'slides') qs.set('step', step); else if (idx) qs.set('s', idx);
      if (tab !== 'overview' && tab !== 'content') qs.set('tab', tab);
      const s = qs.toString();
      history.replaceState(null, '', `#/lesson/${lesson.id}${s ? '?' + s : ''}`);
    }

    /* ---------------- Progress (top bar) */
    function progress() {
      const d = FL.db.load();
      const pr = FL.courseProgress(level, d);
      const st = FL.learn.levelStats(level, d);
      const r = 14, c = 2 * Math.PI * r;
      root.querySelector('#ring').innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="${r}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="3"/><circle cx="18" cy="18" r="${r}" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pr.pct / 100)}" transform="rotate(-90 18 18)" stroke-linecap="round"/></svg><span>${pr.pct}%</span>`;
      root.querySelector('#prog-pop').innerHTML = `<strong>${pr.done} of ${pr.total} lectures complete.</strong>
        <p class="small mb-1">${st.test && st.test.passed ? 'You passed the level test — your certificate is ready.' : 'Finish the lessons and pass the level test to get your certificate.'}</p>
        <div class="progress mb-2"><span style="width:${pr.pct}%"></span></div>
        <div class="row wrap"><a class="btn btn-sm btn-outline" href="#/course/${level.lang}/${level.id}">Course page</a><a class="btn btn-sm btn-dark" href="#/test/${level.lang}/${level.id}">Level test</a></div>`;
    }

    /* ---------------- Sidebar (course content) */
    function sideHtml() {
      const d = FL.db.load();
      return `<div class="pl-side-h"><strong>Course content</strong></div>` + level.lessons.map(l => {
        const parts = FL.lessonParts(l);
        const done = parts.filter(x => FL.partDone(l, x.step, d)).length;
        return `<details class="sec" ${l.id === lesson.id ? 'open' : ''}><summary><span><strong>Lesson ${l.n}: ${esc(l.title)}</strong><small>${done} / 3 · ${l.minutes}min</small></span>${icon('chevron-down')}</summary>
          ${parts.map(x => {
            const cur = l.id === lesson.id && x.step === step;
            const ok = FL.partDone(l, x.step, d);
            return `<a class="lec ${cur ? 'current' : ''}" href="#/lesson/${l.id}${x.step === 'slides' ? '' : '?step=' + x.step}" data-go-step="${l.id === lesson.id ? x.step : ''}" ${cur ? 'aria-current="true"' : ''}>
              <span class="cb ${ok ? 'on' : ''}" aria-label="${ok ? 'Completed' : 'Not completed'}">${ok ? icon('check') : ''}</span>
              <span><span class="lec-t">${l.n}.${['slides', 'practice', 'summary'].indexOf(x.step) + 1} ${esc(x.short)}${x.step === 'slides' ? ': ' + esc(l.focus) : ''}</span>
              <small>${icon(x.step === 'slides' ? 'layers' : x.step === 'practice' ? 'check-circle' : 'book')} ${x.count} · ${x.min}min</small></span></a>`;
          }).join('')}</details>`;
      }).join('') + `<details class="sec"><summary><span><strong>Level test</strong><small>15 questions</small></span>${icon('chevron-down')}</summary>
        <a class="lec" href="#/test/${level.lang}/${level.id}"><span class="cb ${FL.learn.levelStats(level, d).test && FL.learn.levelStats(level, d).test.passed ? 'on' : ''}">${FL.learn.levelStats(level, d).test && FL.learn.levelStats(level, d).test.passed ? icon('check') : ''}</span><span><span class="lec-t">Level test and certificate</span><small>${icon('award')} pass mark 70%</small></span></a></details>`;
    }
    function drawSide() {
      root.querySelector('#side').innerHTML = sideHtml();
      if (tab === 'content') drawTab();
      progress();
    }

    /* ---------------- Stage header */
    function drawHead() {
      const parts = FL.lessonParts(lesson);
      const i = parts.findIndex(x => x.step === step);
      const prevL = FL.course.prev(lesson), nextL = FL.course.next(lesson);
      const prevHref = i > 0 ? `#/lesson/${lesson.id}${parts[i - 1].step === 'slides' ? '' : '?step=' + parts[i - 1].step}` : prevL ? `#/lesson/${prevL.id}?step=summary` : '';
      const nextHref = i < 2 ? `#/lesson/${lesson.id}?step=${parts[i + 1].step}` : nextL ? `#/lesson/${nextL.id}` : `#/test/${level.lang}/${level.id}`;
      head.innerHTML = `${prevHref ? `<a class="icon-btn light" href="${prevHref}" aria-label="Previous lecture" title="Previous lecture">${icon('chevron-left')}</a>` : '<span style="width:38px"></span>'}
        <div class="pl-title"><span class="tiny">Lesson ${lesson.n} of ${level.lessons.length} · ${parts[i].short}</span><h1>${esc(lesson.title)}</h1></div>
        <a class="icon-btn light" href="${nextHref}" aria-label="Next lecture" title="Next lecture">${icon('chevron-right')}</a>`;
    }

    /* ---------------- Slides */
    function drawSlides() {
      const total = slides.length;
      stage.innerHTML = `
        <div class="deck" id="deck">
          <div class="slide" id="slide" aria-live="polite">${self.renderSlide(slides[idx], lesson, level)}</div>
          <div class="deck-nav">
            <button type="button" class="btn btn-outline btn-sm" data-prev ${idx === 0 ? 'disabled' : ''}>${icon('arrow-left')}<span class="sl">Previous</span></button>
            <div class="deck-mid"><span class="small muted" id="count">${idx + 1} / ${total}</span>
              <button type="button" class="btn-link small" data-note-here>${icon('plus')} Note at slide ${idx + 1}</button></div>
            <div class="row" style="gap:6px"><button type="button" class="icon-btn sm" data-fs aria-label="Full screen" title="Full screen (F)">${icon('expand')}</button>
            ${idx < total - 1 ? `<button type="button" class="btn btn-dark btn-sm" data-next><span class="sl">Next</span>${icon('arrow-right')}</button>`
              : `<button type="button" class="btn btn-dark btn-sm" data-to="practice">Start practice ${icon('arrow-right')}</button>`}</div>
          </div>
          <div class="deck-progress"><span style="width:${((idx + 1) / total) * 100}%"></span></div>
        </div>`;
      FL.learn.slideSeen(lesson.id, idx, total);
      setUrl();
      bindSwipe(stage.querySelector('#slide'));
      if (idx === total - 1) drawSide();
      if (tab === 'notes') drawTab();
    }
    function go(i) {
      FL.speech.stop(); playing = false;
      const n = FL.util.clamp(i, 0, slides.length - 1);
      if (n === idx && stage.querySelector('#deck')) return;
      idx = n;
      const fs = document.fullscreenElement && document.fullscreenElement.id === 'deck';
      if (fs) {
        const deck = stage.querySelector('#deck');
        deck.querySelector('#slide').innerHTML = self.renderSlide(slides[idx], lesson, level);
        deck.querySelector('#count').textContent = `${idx + 1} / ${slides.length}`;
        deck.querySelector('[data-prev]').disabled = idx === 0;
        deck.querySelector('.deck-progress span').style.width = `${((idx + 1) / slides.length) * 100}%`;
        FL.learn.slideSeen(lesson.id, idx, slides.length);
        setUrl();
        return;
      }
      drawSlides();
    }
    function bindSwipe(el) {
      let x0 = null, y0 = null;
      el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
      el.addEventListener('pointerup', e => {
        if (x0 === null) return;
        const dx = e.clientX - x0, dy = e.clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(idx + (dx < 0 ? 1 : -1));
      });
    }
    function playAll(btn) {
      const s = slides[idx];
      if (!s.lines) return;
      if (playing) { FL.speech.stop(); playing = false; btn.innerHTML = `${icon('play')} Play the dialogue`; return; }
      if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { FL.ui.toast('Audio is not available in this browser.', 'error'); return; }
      playing = true;
      btn.innerHTML = `${icon('pause')} Stop`;
      let i = 0;
      const lines = Array.from(stage.querySelectorAll('.line'));
      const nextLine = () => {
        lines.forEach(l => l.classList.remove('speaking'));
        if (!playing || i >= s.lines.length || !btn.isConnected) { playing = false; if (btn.isConnected) btn.innerHTML = `${icon('play')} Play the dialogue`; return; }
        if (lines[i]) lines[i].classList.add('speaking');
        const u = new SpeechSynthesisUtterance(s.lines[i][1]);
        u.lang = FL.content[lesson.lang].speech;
        u.rate = 0.92;
        u.onend = () => { i++; setTimeout(nextLine, 250); };
        u.onerror = () => { playing = false; };
        speechSynthesis.speak(u);
      };
      speechSynthesis.cancel();
      nextLine();
    }

    /* ---------------- Practice */
    function drawPractice(opt) {
      FL.speech.stop();
      const retry = Array.isArray(opt);
      const pr = FL.learn.get(lesson.id);
      setUrl();
      if (!opt && pr && pr.attempts > 0) {
        stage.innerHTML = `<div class="card pl-card">
          <h2 class="h3">Practice · ${lesson.practice.length} exercises</h2>
          <p>Your best score is <strong>${pr.best}%</strong> after ${FL.util.plural(pr.attempts, 'attempt')}. ${pr.completed ? 'This lesson is complete; practising again keeps it fresh.' : `Reach ${FL.learn.PASS}% to complete it.`}</p>
          <div class="row wrap"><button type="button" class="btn btn-dark" data-start-practice>Practise again</button><button type="button" class="btn btn-outline" data-to="summary">Go to the summary</button></div></div>`;
        return;
      }
      const items = (retry ? opt : lesson.practice).map(x => FL.ex.normalize(x, lesson.lang));
      if (runner) runner.stop();
      runner = FL.ex.run(stage, { items, title: retry ? 'Retry mistakes' : 'Practice', onFinish: res => finishPractice(res, retry) });
    }
    function finishPractice(res, retry) {
      FL.study.recordResults(res.results);
      const { best, completedNow } = retry ? { best: (FL.learn.get(lesson.id) || {}).best, completedNow: false } : FL.learn.saveScore(lesson.id, res.pct);
      const wrong = res.results.filter(r => !r.ok);
      const passed = res.pct >= FL.learn.PASS;
      const next = FL.course.next(lesson);
      const msg = retry ? (wrong.length ? `Still ${FL.util.plural(wrong.length, 'question')} to review. They stay in your mistakes notebook.` : 'All fixed. They have been removed from your mistakes notebook.')
        : res.pct >= 90 ? 'Excellent — you have this lesson under control.' : passed ? 'Lesson complete. Have a look at the questions you missed below.' : `You need ${FL.learn.PASS}% to complete the lesson. Go back over the slides, then try again.`;
      stage.innerHTML = `<div class="card pl-card">
        <div class="row between wrap"><div><div class="result-score ${passed ? 'ok' : ''}">${res.pct}%</div><div class="small muted">${res.correct} of ${res.total} correct${!retry && best != null ? ` · best ${best}%` : ''}</div></div>
          ${completedNow ? `<span class="tag green">${icon('check')} Lesson complete</span>` : ''}</div>
        <p class="mt-2">${msg}</p>
        <div class="row wrap mb-3">
          ${wrong.length ? `<button type="button" class="btn btn-dark" data-retry>Retry ${FL.util.plural(wrong.length, 'mistake')}</button>` : ''}
          <button type="button" class="btn ${wrong.length ? 'btn-outline' : 'btn-dark'}" data-to="summary">Continue to summary</button>
          ${!retry ? '<button type="button" class="btn btn-quiet" data-start-practice>Start again</button>' : ''}
        </div>
        <h3 class="h4">Your answers</h3>${FL.ex.resultList(res.results)}</div>`;
      const rb = stage.querySelector('[data-retry]');
      if (rb) rb.addEventListener('click', () => drawPractice(wrong.map(w => w.item.raw)));
      drawSide();
      if (completedNow) FL.ui.toast(next ? `Lesson complete. Next: ${next.title}` : 'Last lesson complete. The level test is next.', 'success');
    }

    /* ---------------- Summary */
    function drawSummary() {
      FL.speech.stop();
      FL.db.mutate(d => { if (d.progress[lesson.id]) d.progress[lesson.id].summaryDone = true; });
      const pr = FL.learn.get(lesson.id) || {};
      const next = FL.course.next(lesson);
      setUrl();
      stage.innerHTML = `<div class="card pl-card">
        <h2 class="h3">Summary: ${esc(lesson.title)}</h2>
        <ol class="summary-list mb-3">${lesson.summary.map(s => `<li><span>${FL.ui.fmt(s)}</span></li>`).join('')}</ol>
        <h3 class="h4">Words from this lesson</h3>
        <div class="word-grid mb-3">${lesson.vocab.map(w => `<div class="word"><div><strong>${esc(w[0])}</strong><span>${esc(w[1])}</span></div><button type="button" class="icon-btn sm" data-say="${esc(w[0])}" data-lang="${lesson.lang}" aria-label="Listen">${icon('volume')}</button></div>`).join('')}</div>
        <div class="row between wrap pl-next">
          <span class="small">${pr.completed ? `${icon('check')} Lesson complete · best score ${pr.best}%` : 'Do the practice to complete this lesson.'}</span>
          ${pr.completed ? (next ? `<a class="btn btn-dark" href="#/lesson/${next.id}">Next lesson: ${esc(next.title)} ${icon('arrow-right')}</a>` : `<a class="btn btn-dark" href="#/test/${level.lang}/${level.id}">Take the level test ${icon('arrow-right')}</a>`)
            : `<button type="button" class="btn btn-dark" data-to="practice">Go to practice</button>`}
        </div></div>`;
      drawSide();
    }

    /* ---------------- Tabs */
    function noteList(list) {
      if (!list.length) return '<p class="muted">No notes yet.</p>';
      return `<ul class="notes">${list.map(n => {
        const l = FL.course.lesson(n.lessonId);
        return `<li data-note="${n.id}">
          <a class="slide-badge" href="#/lesson/${n.lessonId}?s=${n.slide}" title="Go to slide ${n.slide + 1}">${l && l.id !== lesson.id ? `L${l.n} · ` : ''}Slide ${n.slide + 1}</a>
          <div class="note-body">${editing === n.id ? `<textarea class="textarea" data-edit-text>${esc(n.text)}</textarea><div class="row mt-1"><button type="button" class="btn btn-dark btn-sm" data-save-note>Save</button><button type="button" class="btn btn-quiet btn-sm" data-cancel-edit>Cancel</button></div>`
            : `<div class="note-text">${esc(n.text)}</div><div class="tiny muted">${l ? esc(l.title) + ' · ' : ''}${FL.time.fmtDate(n.at, FL.time.browserTz())}</div>`}</div>
          ${editing === n.id ? '' : `<div class="note-act"><button type="button" class="icon-btn sm" data-edit-note aria-label="Edit note">${icon('pen')}</button><button type="button" class="icon-btn sm" data-del-note aria-label="Delete note">${icon('trash')}</button></div>`}
        </li>`; }).join('')}</ul>`;
    }
    const TABS = {
      content() { return `<div class="side-inline">${sideHtml()}</div>`; },
      overview() {
        const d = FL.db.load();
        const st = FL.learn.levelStats(level, d);
        const sch = d.schedule;
        const nextS = FL.study.nextSession(sch);
        return `<h2 class="h3">${esc(lesson.title)}</h2>
          <p class="muted">${esc(lesson.focus)}</p>
          <div class="ov-grid">
            <div><h3 class="h4">In this lesson you will</h3><ul class="checks">${lesson.goals.map(g => `<li>${icon('check')}<span>${esc(g)}</span></li>`).join('')}</ul></div>
            <dl class="ov-facts"><dt>Length</dt><dd>About ${lesson.minutes} minutes</dd><dt>Slides</dt><dd>${slides.length}</dd><dt>Exercises</dt><dd>${lesson.practice.length}</dd><dt>New words</dt><dd>${lesson.vocab.length}</dd>
              <dt>Course</dt><dd><a href="#/course/${level.lang}/${level.id}">${esc(FL.course.title(level))}</a> · ${st.done}/${st.total} lessons</dd></dl>
          </div>
          <div class="schedule-box">
            <div><strong>${sch ? 'Your study schedule' : 'Schedule learning time'}</strong>
              <p class="small mb-0">${sch && nextS ? `Next session: ${FL.time.fmt(nextS, { weekday: 'long', hour: 'numeric', minute: '2-digit' }, FL.time.browserTz())} · ${sch.minutes} min` : 'Learners who study at a fixed time are much more likely to finish. Pick your days and get a calendar reminder.'}</p></div>
            <button type="button" class="btn btn-outline btn-sm" data-schedule>${sch ? 'Edit' : 'Get started'}</button>
          </div>`;
      },
      notes() {
        const here = step === 'slides' ? idx : 0;
        return `<form class="note-new" data-note-form><label class="small" for="note-text">Create a new note at <strong>slide ${here + 1}</strong></label>
            <textarea id="note-text" class="textarea" maxlength="4000" placeholder="Write a rule, an example or something you want to remember…"></textarea>
            <div class="row end mt-1"><button type="submit" class="btn btn-dark btn-sm">Save note</button></div></form>
          <div class="row between mt-3 mb-1"><h3 class="h4 mb-0">Notes for this lesson</h3><a class="small" href="#/my?tab=notes">All my notes</a></div>
          ${noteList(FL.study.notes(lesson.id))}`;
      },
      qa() {
        const mine = FL.db.load().questions.filter(x => x.lessonId === lesson.id);
        return `<h3 class="h4">Ask the teacher</h3>
          <p class="small muted">Stuck on something in this lesson? Ask here. Your question opens in your email app, ready to send to ${esc(FL.config.teacher.shortName)}, and is saved below so you can find it again.</p>
          <form data-qa-form><div class="field"><label for="qa-t">Question</label><input id="qa-t" class="input" maxlength="140" placeholder="e.g. When do I use “since” and when “for”?" required></div>
            <div class="field"><label for="qa-b">Details <span class="muted">(optional)</span></label><textarea id="qa-b" class="textarea" maxlength="3000" style="min-height:80px"></textarea></div>
            <div class="row between wrap"><span class="tiny muted">Linked to lesson ${lesson.n}, slide ${(step === 'slides' ? idx : 0) + 1}</span><button class="btn btn-dark btn-sm" type="submit">Send question</button></div></form>
          <h3 class="h4 mt-3">My questions (${mine.length})</h3>
          ${mine.length ? `<ul class="qa-list">${mine.map(x => `<li><strong>${esc(x.title)}</strong>${x.body ? `<p class="small mb-1">${esc(x.body)}</p>` : ''}<span class="tiny muted">Sent ${FL.time.fmtDate(x.at, FL.time.browserTz())} · slide ${x.slide + 1} · <a href="${esc(FL.study.mailto(x))}">send again</a></span></li>`).join('')}</ul>` : '<p class="muted small">You haven’t asked anything about this lesson yet.</p>'}`;
      },
      glossary() {
        const words = [];
        level.lessons.forEach(l => l.vocab.forEach(v => words.push([v, l])));
        return `<div class="row between wrap mb-2"><input class="input" id="gl-q" type="search" placeholder="Search ${words.length} words in this course" style="max-width:320px" aria-label="Search words">
            <label class="small row" style="gap:6px"><input type="checkbox" id="gl-this" checked> This lesson only</label></div>
          <div class="table-wrap"><table class="table"><thead><tr><th>${level.lang === 'fr' ? 'French' : 'Word'}</th><th>Meaning</th><th>Lesson</th><th><span class="sr-only">Listen</span></th></tr></thead><tbody id="gl-body"></tbody></table></div>`;
      },
      news() {
        const t = FL.config.teacher;
        return `<article class="announce"><div class="row"><img src="${esc(t.photo)}" alt="" class="av-img"><div><strong>${esc(t.name)}</strong><div class="tiny muted">Posted to all students · ${esc(FL.config.updated)}</div></div></div>
          <h3 class="h4 mt-2">Welcome to ${esc(FL.course.title(level))}</h3><p>${esc(self.welcome(level.lang))}</p></article>`;
      }
    };
    function drawGlossary() {
      const f = FL.util.normalizeText((root.querySelector('#gl-q') || {}).value || '');
      const only = (root.querySelector('#gl-this') || {}).checked;
      const rows = [];
      level.lessons.forEach(l => { if (only && l.id !== lesson.id) return; l.vocab.forEach(v => { if (!f || FL.util.normalizeText(v[0] + ' ' + v[1]).includes(f)) rows.push([v, l]); }); });
      root.querySelector('#gl-body').innerHTML = rows.length ? rows.map(([v, l]) => `<tr><td class="term">${esc(v[0])}</td><td>${esc(v[1])}</td><td class="small"><a href="#/lesson/${l.id}">Lesson ${l.n}</a></td>
        <td><button type="button" class="icon-btn sm" data-say="${esc(v[0])}" data-lang="${level.lang}" aria-label="Listen to ${esc(v[0])}">${icon('volume')}</button></td></tr>`).join('') : '<tr><td colspan="4" class="muted">No words match.</td></tr>';
    }
    function drawTab() {
      root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
      panel.innerHTML = TABS[tab]();
      if (tab === 'glossary') {
        drawGlossary();
        root.querySelector('#gl-q').addEventListener('input', FL.util.debounce(drawGlossary, 100));
        root.querySelector('#gl-this').addEventListener('change', drawGlossary);
      }
      setUrl();
    }

    function show(s) {
      if (runner) { runner.stop(); runner = null; }
      step = s;
      drawHead();
      if (s === 'slides') drawSlides(); else if (s === 'practice') drawPractice(); else drawSummary();
      drawSide();
    }

    /* ---------------- Events */
    root.addEventListener('click', e => {
      const t = e.target;
      const tb = t.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; drawTab(); return; }
      const gs = t.closest('[data-go-step]');
      if (gs && gs.dataset.goStep) { e.preventDefault(); show(gs.dataset.goStep); if (window.innerWidth < 1000) root.querySelector('.pl-stage').scrollIntoView(); return; }
      const to = t.closest('[data-to]'); if (to) { show(to.dataset.to); window.scrollTo({ top: 0 }); return; }
      if (t.closest('[data-next]')) return go(idx + 1);
      if (t.closest('[data-prev]')) return go(idx - 1);
      if (t.closest('[data-start-practice]')) { if (runner) runner.stop(); runner = null; drawPractice('fresh'); return; }
      const pa = t.closest('[data-play-all]'); if (pa) return playAll(pa);
      const s = t.closest('[data-say]'); if (s) { FL.speech.speak(s.dataset.say, s.dataset.lang, 0.92); return; }
      if (t.closest('[data-fs]')) return toggleFs();
      if (t.closest('[data-note-here]')) { tab = 'notes'; drawTab(); const ta = root.querySelector('#note-text'); if (ta) { ta.focus(); panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
      if (t.closest('[data-prog]')) { const pop = root.querySelector('#prog-pop'); pop.hidden = !pop.hidden; t.closest('[data-prog]').setAttribute('aria-expanded', String(!pop.hidden)); return; }
      if (!t.closest('.pl-prog')) { const pop = root.querySelector('#prog-pop'); if (pop) pop.hidden = true; }
      if (t.closest('[data-side]')) { root.querySelector('.pl-body').classList.toggle('side-off'); return; }
      if (t.closest('[data-schedule]')) { FL.views.scheduleModal(() => { if (tab === 'overview') drawTab(); }); return; }
      const li = t.closest('[data-note]');
      if (li) {
        const id = li.dataset.note;
        if (t.closest('[data-edit-note]')) { editing = id; drawTab(); const ta = root.querySelector('[data-edit-text]'); if (ta) ta.focus(); return; }
        if (t.closest('[data-cancel-edit]')) { editing = null; drawTab(); return; }
        if (t.closest('[data-save-note]')) { const v = root.querySelector('[data-edit-text]').value; if (v.trim()) FL.study.updateNote(id, v); editing = null; drawTab(); return; }
        if (t.closest('[data-del-note]')) { FL.study.removeNote(id); drawTab(); FL.ui.toast('Note deleted.', 'success', 1800); return; }
      }
    });
    root.addEventListener('submit', e => {
      const nf = e.target.closest('[data-note-form]');
      if (nf) {
        e.preventDefault();
        const ta = nf.querySelector('textarea');
        if (!ta.value.trim()) { ta.focus(); return; }
        FL.study.addNote(lesson.id, step === 'slides' ? idx : 0, ta.value);
        drawTab();
        FL.ui.toast('Note saved.', 'success', 1800);
        return;
      }
      const qf = e.target.closest('[data-qa-form]');
      if (qf) {
        e.preventDefault();
        const title = qf.querySelector('#qa-t').value.trim();
        if (title.length < 5) { qf.querySelector('#qa-t').focus(); return; }
        const qq = FL.study.ask({ lessonId: lesson.id, slide: step === 'slides' ? idx : 0, title, body: qf.querySelector('#qa-b').value });
        drawTab();
        location.href = FL.study.mailto(qq);
      }
    });
    function toggleFs() {
      const deck = stage.querySelector('#deck');
      if (!deck) return;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (deck.requestFullscreen) deck.requestFullscreen().catch(() => FL.ui.toast('Full screen is not available here.', 'info'));
    }
    const onKey = e => {
      if (e.target.matches('input, textarea, select') || document.querySelector('.modal-backdrop')) return;
      if (step !== 'slides' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); if (idx < slides.length - 1) go(idx + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(idx - 1); }
      else if (e.key.toLowerCase() === 'f') toggleFs();
      else if (e.key.toLowerCase() === 'n') { e.preventDefault(); tab = 'notes'; drawTab(); const ta = root.querySelector('#note-text'); if (ta) ta.focus(); }
    };
    document.addEventListener('keydown', onKey);

    drawTab();
    show(step);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (runner) runner.stop();
      playing = false;
      stopTimer();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }
};
