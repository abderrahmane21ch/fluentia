/* ==========================================================================
   Fluentia — app shell: header (courses menu, live search), footer,
   theme, keyboard shortcuts and routes.
   ========================================================================== */
window.FL = window.FL || {};

FL.app = (function () {
  const { icon, esc } = FL.ui;
  const LOGO = `<span class="wordmark">fluentia<span class="dot">.</span></span>`;

  function theme() { return document.documentElement.dataset.theme || 'light'; }
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#16171a' : '#ffffff');
  }
  function toggleTheme() {
    const t = theme() === 'dark' ? 'light' : 'dark';
    applyTheme(t);
    FL.prefs.set({ theme: t });
    renderHeader();
  }

  function coursesMenu() {
    return ['en', 'fr'].map(lang => `<div><div class="mega-h">${FL.content[lang].name}</div>
      ${FL.content[lang].levels.map(l => `<a href="#/course/${lang}/${l.id}"><img src="assets/img/${l.key}.jpg" alt="" loading="lazy"><span><strong>${FL.content[lang].name} ${l.code}</strong><small>${esc(l.name)} · ${l.lessons.length} lessons</small></span></a>`).join('')}</div>`).join('');
  }

  function renderHeader() {
    const user = FL.auth.current();
    const path = FL.router.current.path || '/';
    const q = path === '/search' ? (FL.router.current.query.q || '') : '';
    const due = user ? FL.srs.totalDue() : 0;
    document.getElementById('site-header').innerHTML = `
      <div class="hdr">
        <button type="button" class="icon-btn menu-toggle" data-action="menu" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav">${icon('menu')}</button>
        <a href="#/" class="logo" aria-label="${esc(FL.config.brand)} home">${LOGO}</a>
        <div class="hdr-cat">
          <button type="button" class="hdr-link" data-action="cats" aria-expanded="false" aria-haspopup="true">Courses ${icon('chevron-down')}</button>
          <div class="mega" hidden>${coursesMenu()}<div class="mega-foot"><a href="#/courses">All courses</a><a href="#/placement">Not sure? Take the placement test</a></div></div>
        </div>
        <form class="hdr-search" role="search" autocomplete="off">
          ${icon('search')}
          <input type="search" name="q" value="${esc(q)}" placeholder="${window.innerWidth < 760 ? 'Search' : 'Search for lessons, grammar or words'}" aria-label="Search" aria-autocomplete="list" aria-controls="suggest">
          <span class="kbd hide-sm">/</span>
          <div class="suggest" id="suggest" role="listbox" hidden></div>
        </form>
        <nav class="hdr-links" aria-label="Main">
          <a class="hdr-link ${path.startsWith('/book') ? 'active' : ''}" href="#/book">Live lessons</a>
          <a class="hdr-link ${path.startsWith('/review') ? 'active' : ''}" href="#/review">Review${due ? `<span class="count-badge">${due}</span>` : ''}</a>
          ${user ? `<a class="hdr-link ${path === '/my' || path === '/dashboard' ? 'active' : ''}" href="#/my">My learning</a>` : ''}
        </nav>
        <div class="hdr-actions">
          <button type="button" class="icon-btn hide-sm" data-action="theme" aria-label="Switch to ${theme() === 'dark' ? 'light' : 'dark'} theme" title="Light / dark">${icon(theme() === 'dark' ? 'sun' : 'moon')}</button>
          ${user ? `
            <div class="user-menu">
              <button type="button" data-action="user-menu" aria-haspopup="true" aria-expanded="false" aria-label="Account menu"><span class="avatar">${esc(FL.util.initials(user.name))}</span></button>
              <div class="dropdown" hidden>
                <div class="dd-head row"><span class="avatar lg">${esc(FL.util.initials(user.name))}</span><div style="min-width:0"><strong>${esc(user.name)}</strong><div class="tiny muted" style="overflow:hidden;text-overflow:ellipsis">${esc(user.email)}</div></div></div>
                <hr>
                <a href="#/my">My learning</a>
                <a href="#/my?tab=notes">My notes</a>
                <a href="#/review?tab=mistakes">Mistakes notebook</a>
                <a href="#/my?tab=certificates">Certificates</a>
                <hr>
                <a href="#/book">Book a live lesson</a>
                <a href="#/my?tab=live">My live lessons</a>
                <a href="#/pricing">Lesson credits <span class="muted">(${FL.db.load().credits})</span></a>
                <hr>
                <a href="#/settings">Account settings</a>
                <button type="button" data-action="theme">${theme() === 'dark' ? 'Light' : 'Dark'} theme</button>
                <button type="button" data-action="logout">Log out</button>
              </div>
            </div>` : `
            <a class="btn btn-outline btn-sm hide-sm" href="#/login">Log in</a>
            <a class="btn btn-dark btn-sm" href="#/register">Sign up</a>`}
        </div>
      </div>
      <nav class="mobile-nav" id="mobile-nav" aria-label="Mobile">
        ${user ? `<div class="row mb-2"><span class="avatar lg">${esc(FL.util.initials(user.name))}</span><div><strong>${esc(user.name)}</strong><div class="tiny muted">${esc(user.email)}</div></div></div>` : ''}
        <a href="#/">Home</a>${user ? '<a href="#/my">My learning</a>' : ''}<a href="#/courses">All courses</a>
        ${FL.course.allLevels().map(l => `<a class="sub" href="#/course/${l.lang}/${l.id}">${FL.course.title(l)} — ${esc(l.name)}</a>`).join('')}
        <a href="#/placement">Placement test</a><a href="#/review">Review</a><a href="#/book">Live lessons</a><a href="#/pricing">Pricing</a><a href="#/about">About the teacher</a>
        ${user ? '<a href="#/settings">Settings</a><button type="button" class="btn btn-outline btn-block mt-2" data-action="logout">Log out</button>'
          : '<a class="btn btn-dark btn-block mt-2" href="#/register">Sign up</a><a class="btn btn-outline btn-block mt-1" href="#/login">Log in</a>'}
        <button type="button" class="btn btn-quiet btn-block mt-1" data-action="theme">${theme() === 'dark' ? 'Light' : 'Dark'} theme</button>
      </nav>`;
    bindSearch();
  }

  /* ---------- Live search */
  function bindSearch() {
    const form = document.querySelector('.hdr-search');
    if (!form) return;
    const input = form.querySelector('input');
    const box = form.querySelector('.suggest');
    let active = -1, results = [];
    function draw() {
      const q = input.value.trim();
      if (!q) { box.hidden = true; return; }
      results = FL.search.query(q, 8);
      box.innerHTML = results.length ? results.map((r, i) => `<a role="option" href="${r.href}" class="${i === active ? 'active' : ''}" aria-selected="${i === active}">
          ${r.img ? `<img src="${r.img}" alt="">` : `<span class="s-ico">${icon(r.type === 'word' ? 'type' : 'book')}</span>`}
          <span><strong>${FL.search.mark(r.title, q)}</strong><small>${esc(r.sub)}</small></span></a>`).join('') + `<a class="all" href="#/search?q=${encodeURIComponent(q)}">See all results for “${esc(q)}”</a>`
        : `<div class="none">No results for “${esc(q)}”</div>`;
      box.hidden = false;
    }
    input.addEventListener('input', () => { active = -1; draw(); });
    input.addEventListener('focus', () => { if (input.value.trim()) draw(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(results.length - 1, active + 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(-1, active - 1); draw(); }
      else if (e.key === 'Escape') { box.hidden = true; input.blur(); }
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const q = input.value.trim();
      box.hidden = true;
      if (active >= 0 && results[active]) location.hash = results[active].href;
      else if (q) FL.router.go('/search?q=' + encodeURIComponent(q));
      input.blur();
    });
    box.addEventListener('click', () => { box.hidden = true; });
  }

  function renderFooter() {
    const t = FL.config.teacher;
    const col = lang => FL.content[lang].levels.map(l => `<li><a href="#/course/${lang}/${l.id}">${FL.content[lang].name} ${l.code} — ${esc(l.name)}</a></li>`).join('');
    document.getElementById('site-footer').innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div><a href="#/" class="logo">${LOGO}</a>
            <p class="mt-2">Online English and French courses with live lessons, taught by ${esc(t.name)} from ${esc(t.location)}.</p>
            <p><a href="mailto:${esc(t.email)}">${esc(t.email)}</a></p></div>
          <div><h2>English</h2><ul>${col('en')}</ul></div>
          <div><h2>French</h2><ul>${col('fr')}</ul></div>
          <div><h2>Learn</h2><ul><li><a href="#/placement">Placement test</a></li><li><a href="#/review">Vocabulary review</a></li><li><a href="#/book">Live lessons</a></li>
            <li><a href="#/pricing">Pricing</a></li><li><a href="#/about">About the teacher</a></li><li><a href="#/classroom/demo">Classroom demo</a></li></ul></div>
          <div><h2>Teaching</h2><ul><li><a href="#/teacher">Teacher area</a></li><li><a href="#/teacher?tab=plans">Lesson plans</a></li><li><a href="#/kids">Kids demo lesson</a></li><li><a href="#/teacher/report?sample=1">Sample lesson report</a></li></ul></div>
        </div>
        <div class="footer-bottom"><span>${LOGO}</span><span>© ${new Date().getFullYear()} ${esc(t.name)} · Built with HTML, CSS and JavaScript</span></div>
      </div>`;
  }

  function closeMenus(except) {
    document.querySelectorAll('.user-menu .dropdown, .mega').forEach(d => { if (d !== except) d.hidden = true; });
    document.querySelectorAll('[data-action="user-menu"], [data-action="cats"]').forEach(b => { if (!except || !b.parentElement.contains(except)) b.setAttribute('aria-expanded', 'false'); });
    const mn = document.getElementById('mobile-nav');
    if (mn && mn.classList.contains('open')) {
      mn.classList.remove('open');
      const t = document.querySelector('[data-action="menu"]');
      if (t) { t.setAttribute('aria-expanded', 'false'); t.innerHTML = icon('menu'); }
    }
  }

  function bindGlobal() {
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-action]');
      if (!e.target.closest('.user-menu, .hdr-cat')) document.querySelectorAll('.user-menu .dropdown, .mega').forEach(d => { d.hidden = true; });
      if (!e.target.closest('.hdr-search')) { const s = document.getElementById('suggest'); if (s) s.hidden = true; }
      if (!a) { if (e.target.closest('#mobile-nav a, .mega a, .dropdown a')) closeMenus(); return; }
      const act = a.dataset.action;
      if (act === 'theme') { closeMenus(); toggleTheme(); }
      else if (act === 'logout') { closeMenus(); FL.auth.logout(); FL.router.go('/'); FL.ui.toast('You have logged out.', 'success'); }
      else if (act === 'user-menu' || act === 'cats') {
        const dd = a.parentElement.querySelector(act === 'cats' ? '.mega' : '.dropdown');
        const open = dd.hidden;
        closeMenus(dd);
        dd.hidden = !open;
        a.setAttribute('aria-expanded', String(open));
      } else if (act === 'menu') {
        const mn = document.getElementById('mobile-nav');
        const open = !mn.classList.contains('open');
        mn.classList.toggle('open', open);
        a.setAttribute('aria-expanded', String(open));
        a.innerHTML = icon(open ? 'x' : 'menu');
      } else if (act === 'skip') document.getElementById('main').focus();
    });
    document.addEventListener('keydown', e => {
      const typing = e.target.matches('input, textarea, select, [contenteditable]');
      if (((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) || (e.key === '/' && !typing)) {
        const input = document.querySelector('.hdr-search input');
        if (input && input.offsetParent) { e.preventDefault(); input.focus(); input.select(); }
        else if ((e.metaKey || e.ctrlKey)) { e.preventDefault(); FL.router.go('/search'); }
      }
      if (e.key === 'Escape') closeMenus();
    });
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = ev => { if (!FL.prefs.get().theme) { applyTheme(ev.matches ? 'dark' : 'light'); renderHeader(); } };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
    }
    window.addEventListener('storage', e => {
      if (e.key && e.key.startsWith(FL.config.storagePrefix + 'session')) { renderHeader(); FL.router.render(); }
    });
  }

  function registerRoutes() {
    const r = FL.router;
    r.add('/', 'home');
    r.add('/courses', 'courses');
    r.add('/course/:lang/:level', 'level');
    r.add('/lesson/:id', 'lesson');
    r.add('/test/:lang/:level', 'test');
    r.add('/search', 'search');
    r.add('/placement', 'placement');
    r.add('/review', 'review');
    r.add('/practice', 'review');
    r.add('/my', 'my');
    r.add('/dashboard', 'my');
    r.add('/book', 'book');
    r.add('/pricing', 'pricing');
    r.add('/about', 'about');
    r.add('/login', 'login');
    r.add('/register', 'register');
    r.add('/classroom/:id', 'classroom');
    r.add('/settings', 'settings');
    r.add('/reset-password', 'resetPassword');
    r.add('/teacher', 'teacher');
    r.add('/teacher/plan/:id', 'teacherPlan');
    r.add('/teacher/report', 'teacherReport');
    r.add('/kids', 'kids');
  }

  function init() {
    const p = FL.prefs.get();
    applyTheme(p.theme || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    registerRoutes();
    bindGlobal();
    FL.bus.on('route', () => { closeMenus(); renderHeader(); });
    FL.bus.on('auth', () => renderHeader());
    renderFooter();
    FL.db.processCompletedLessons();
    FL.router.start();
    if (!FL.store.persistent) setTimeout(() => FL.ui.toast('Your browser is blocking local storage, so progress will be lost when you close this tab.', 'error', 7000), 800);
  }

  return { init, toggleTheme, renderHeader, LOGO };
})();

document.addEventListener('DOMContentLoaded', FL.app.init);
