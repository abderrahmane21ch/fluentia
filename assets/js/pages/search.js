/* ==========================================================================
   Fluentia — search across courses, lessons and vocabulary
   ========================================================================== */
window.FL = window.FL || {};
FL.pages = FL.pages || {};

FL.search = (function () {
  let index = null;
  function build() {
    const items = [];
    FL.course.allLevels().forEach(l => {
      items.push({ type: 'course', title: `${FL.course.title(l)} — ${l.name}`, sub: `${l.lessons.length} lessons · ${l.summary}`, href: `#/course/${l.lang}/${l.id}`, img: `assets/img/${l.key}.jpg`,
        text: `${FL.content[l.lang].name} ${l.code} ${l.name} ${l.summary} ${l.outcome}` });
      l.lessons.forEach(x => {
        items.push({ type: 'lesson', title: x.title, sub: `${FL.course.title(l)} · Lesson ${x.n} · ${x.focus}`, href: `#/lesson/${x.id}`,
          text: `${x.title} ${x.focus} ${x.goals.join(' ')} ${x.slides.map(s => s.title).join(' ')}` });
        x.vocab.forEach(v => items.push({ type: 'word', title: v[0], sub: `${v[1]} · ${FL.course.title(l)}, lesson ${x.n}`, href: `#/lesson/${x.id}?tab=glossary`, text: `${v[0]} ${v[1]}`, lang: l.lang }));
      });
    });
    items.forEach(it => { it.nt = FL.util.normalizeText(it.title); it.nx = FL.util.normalizeText(it.text); });
    return items;
  }
  function query(q, limit = 50, type = null) {
    if (!index) index = build();
    const n = FL.util.normalizeText(q);
    if (!n) return [];
    const terms = n.split(' ');
    const out = [];
    index.forEach(it => {
      if (type && it.type !== type) return;
      if (!terms.every(t => it.nx.includes(t) || it.nt.includes(t))) return;
      let score = it.type === 'course' ? 30 : it.type === 'lesson' ? 20 : 0;
      if (it.nt === n) score += 100; else if (it.nt.startsWith(n)) score += 60; else if (it.nt.includes(n)) score += 30;
      out.push({ it, score });
    });
    return out.sort((a, b) => b.score - a.score).slice(0, limit).map(x => x.it);
  }
  function mark(text, q) {
    const esc = FL.ui.esc;
    const n = FL.util.normalizeText(q);
    const t = FL.util.normalizeText(text);
    const i = n ? t.indexOf(n) : -1;
    if (i < 0 || t.length !== text.length) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + n.length)) + '</mark>' + esc(text.slice(i + n.length));
  }
  return { query, mark };
})();

FL.pages.search = {
  title(p, q) { return q.q ? `Search: ${q.q}` : 'Search'; },
  render(p, q) {
    const { icon, esc } = FL.ui;
    const query = (q.q || '').trim();
    const type = ['course', 'lesson', 'word'].includes(q.type) ? q.type : null;
    const all = query ? FL.search.query(query, 400) : [];
    const counts = { course: 0, lesson: 0, word: 0 };
    all.forEach(r => counts[r.type]++);
    const list = type ? all.filter(r => r.type === type) : all;
    const tab = (t, label) => `<a class="chip ${type === t ? 'on' : ''}" href="#/search?q=${encodeURIComponent(query)}${t ? '&type=' + t : ''}">${label}${t ? ` (${counts[t]})` : ` (${all.length})`}</a>`;
    const suggestions = ['present perfect', 'subjonctif', 'passé composé', 'phrasal verbs', 'conditional', 'restaurant', 'famille'];
    return `
    <section class="container section-sm">
      ${query ? `<h1 class="h2">${all.length} ${all.length === 1 ? 'result' : 'results'} for “${esc(query)}”</h1>` : '<h1 class="h2">Search</h1>'}
      <form class="search-big mt-2" data-search>${icon('search')}<input class="input" name="q" value="${esc(query)}" placeholder="Search for lessons, grammar or words" aria-label="Search"><button class="btn btn-dark" type="submit">Search</button></form>
      ${query ? `<div class="row wrap mt-2">${tab(null, 'All')}${tab('course', 'Courses')}${tab('lesson', 'Lessons')}${tab('word', 'Words')}</div>` : ''}
      ${!query ? `<p class="muted mt-3">Popular searches: ${suggestions.map(s => `<a href="#/search?q=${encodeURIComponent(s)}">${esc(s)}</a>`).join(' · ')}</p>`
        : list.length ? `<ul class="results mt-3">${list.slice(0, 120).map(r => `
          <li><a href="${r.href}">
            ${r.img ? `<img src="${r.img}" alt="" loading="lazy">` : `<span class="r-ico">${icon(r.type === 'word' ? 'type' : 'book')}</span>`}
            <span class="r-body"><span class="r-type">${r.type === 'course' ? 'Course' : r.type === 'lesson' ? 'Lesson' : 'Vocabulary'}</span>
              <strong>${FL.search.mark(r.title, query)}</strong><span class="muted small">${esc(r.sub)}</span></span>
            ${r.type === 'word' ? `<button type="button" class="icon-btn sm" data-say="${esc(r.title)}" data-lang="${r.lang}" aria-label="Listen">${icon('volume')}</button>` : ''}
          </a></li>`).join('')}</ul>${list.length > 120 ? '<p class="muted small">Showing the first 120 results. Refine your search to see more.</p>' : ''}`
        : `<div class="empty mt-3"><p class="mb-1"><strong>No results for “${esc(query)}”.</strong></p><p class="mb-0">Check the spelling, or try a grammar topic such as <a href="#/search?q=past%20simple">past simple</a> or <a href="#/search?q=imparfait">imparfait</a>.</p></div>`}
    </section>`;
  },
  mount(root) {
    const f = root.querySelector('[data-search]');
    f.addEventListener('submit', e => { e.preventDefault(); const v = f.q.value.trim(); if (v) FL.router.go('/search?q=' + encodeURIComponent(v)); });
    if (!f.q.value) f.q.focus();
    root.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { e.preventDefault(); FL.speech.speak(b.dataset.say, b.dataset.lang); } });
  }
};
