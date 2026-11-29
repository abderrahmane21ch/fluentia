/* ==========================================================================
   Fluentia: young learners demo lesson (#/kids)

   A 25-minute 1-on-1 lesson for children aged 7–10 at Cambridge Movers
   level (A1): zoo animals and comparatives. It follows the shape of an
   online young-learner class: greeting, flashcards with TPR, a listening
   game, a memory game, a short grammar step, practice, speaking, a picture
   story and a can-do goodbye, with a star for every success.

   "Teacher notes" shows what the teacher says and does at each step and
   how long it should take.
   ========================================================================== */
window.FL = window.FL || {};
FL.pages = FL.pages || {};

FL.kids = {
  lesson: {
    title: 'At the zoo: Who is bigger?',
    summary: 'A 25-minute lesson for children aged 7–10 (Cambridge Movers, A1): zoo animals and comparing them with “bigger than”, with games, a story and a star for every success.',
    cando: ['I can name 8 zoo animals.', 'I can compare two animals: “The elephant is bigger than the monkey.”', 'I can understand a short animal story.']
  },
  animals: [
    ['🐘', 'elephant'], ['🦒', 'giraffe'], ['🐒', 'monkey'], ['🦁', 'lion'],
    ['🐊', 'crocodile'], ['🦜', 'parrot'], ['🦘', 'kangaroo'], ['🐢', 'tortoise']
  ],
  steps: [
    { id: 'hello', name: 'Hello!', min: 2, note: 'Smile, wave and use the student’s name. Ask “How are you today?” and let them tap a face. TPR: “Show me happy! Show me tired!” Keep it fast and fun.' },
    { id: 'words', name: 'New words', min: 4, note: 'Tap each card: say the word, the child repeats 3 times (whisper, normal, BIG voice). Act each animal (elephant trunk with your arm, monkey scratching). CCQ: “Is a giraffe big or small? Can a parrot fly?”' },
    { id: 'listen', name: 'Listen and tap', min: 3, note: 'Say “Listen! Find the…”. Wait 3 seconds before helping. If the child is wrong, point to the right card and say the word again, then let them try the next one.' },
    { id: 'missing', name: 'What’s missing?', min: 3, note: 'Memory game. Ask the child to close their eyes (“Close your eyes! Open!”). One animal disappears: “What’s missing?” Accept one word, then model a sentence: “The lion is missing!”' },
    { id: 'grammar', name: 'Bigger than…', min: 3, note: 'Show the two pictures and gesture big/small with your hands. Model: “The elephant is BIGGER than the monkey.” Child repeats. CCQ: “Is the monkey bigger? No! The monkey is smaller.”' },
    { id: 'practice', name: 'Which one?', min: 3, note: 'Ask the question, the child taps and then says the full sentence. Prompt for the full sentence: “The… is… than…”. Praise the sentence, not just the answer.' },
    { id: 'speak', name: 'Your turn!', min: 3, note: 'Play the model, the child says the sentence. Use their real life: “Is your cat bigger than a mouse?” Note one or two errors for the goodbye, don’t interrupt.' },
    { id: 'story', name: 'Story time', min: 3, note: 'Read each picture with expression, pause for the child to guess the next picture. Then ask the yes/no questions. Recast short answers: “Yes, the tortoise won!”' },
    { id: 'bye', name: 'Goodbye', min: 1, note: 'Count the stars together. Check the can-do sentences: the child says one example for each. Give homework, say goodbye with the same wave as the start.' }
  ],
  compare: [
    ['🐘', 'elephant', '🐒', 'monkey', 'bigger'], ['🦒', 'giraffe', '🦁', 'lion', 'taller'],
    ['🦘', 'kangaroo', '🐢', 'tortoise', 'faster'], ['🦜', 'parrot', '🐊', 'crocodile', 'smaller']
  ],
  practice: [
    ['Which is faster?', ['🦘', 'kangaroo'], ['🐢', 'tortoise'], 'The kangaroo is faster than the tortoise.'],
    ['Which is taller?', ['🦒', 'giraffe'], ['🐒', 'monkey'], 'The giraffe is taller than the monkey.'],
    ['Which is bigger?', ['🐘', 'elephant'], ['🦜', 'parrot'], 'The elephant is bigger than the parrot.'],
    ['Which is slower?', ['🐢', 'tortoise'], ['🦁', 'lion'], 'The tortoise is slower than the lion.']
  ],
  story: [
    ['🦘🐢', 'Kangaroo and Tortoise are friends. “Let’s have a race!” says Kangaroo.'],
    ['🦘💨', 'Kangaroo is faster than Tortoise. Jump, jump, jump! He is very far away.'],
    ['🦘😴🌳', 'Kangaroo is tired. He sleeps under a big tree.'],
    ['🐢🏁', 'Tortoise is slower, but he doesn’t stop. Step, step, step… Tortoise wins!']
  ],
  questions: [['Is Kangaroo faster than Tortoise?', true], ['Does Tortoise sleep under the tree?', false], ['Does Tortoise win the race?', true]]
};

FL.pages.kids = {
  title: 'Kids demo lesson',
  render() {
    const { esc, icon } = FL.ui;
    const K = FL.kids;
    return `
    <section class="page-head"><div class="container">
      <div class="crumbs"><a href="#/teacher?tab=plans">Teacher area</a><span>/</span><span>Kids demo lesson</span></div>
      <div class="row between wrap"><div><span class="tag brand">Young learners · Cambridge Movers (A1) · 25 min</span>
        <h1 class="mt-1 mb-1">${esc(K.lesson.title)}</h1><p class="muted mb-0" style="max-width:680px">${esc(K.lesson.summary)}</p></div>
        <label class="checkbox"><input type="checkbox" id="k-notes"><span>Show teacher notes</span></label></div>
    </div></section>
    <section class="section-tight"><div class="container" style="max-width:980px">
      <div class="k-top"><ol class="k-steps" id="k-steps" aria-label="Lesson steps">${K.steps.map((s, i) => `<li><button type="button" data-go="${i}" aria-label="Step ${i + 1}: ${esc(s.name)}">${i + 1}</button></li>`).join('')}</ol>
        <div class="k-stars" aria-live="polite"><span aria-hidden="true">⭐</span> <strong id="k-star-n">0</strong><span class="sr-only"> stars</span></div></div>
      <div class="k-stage card" id="k-stage"></div>
      <aside class="k-note notice" id="k-note" hidden></aside>
      <div class="row between mt-2"><button class="btn" data-prev>${icon('chevron-left')} Back</button><button class="btn btn-primary" data-next>Next ${icon('arrow-right')}</button></div>
    </div></section>`;
  },
  mount(root) {
    const K = FL.kids, { esc, icon } = FL.ui;
    const stage = root.querySelector('#k-stage'), note = root.querySelector('#k-note');
    const nextBtn = root.querySelector('[data-next]'), prevBtn = root.querySelector('[data-prev]');
    let step = 0, stars = 0;
    const earned = new Set();
    const say = t => FL.speech.speak(t, 'en', 0.85);
    function star(key) {
      if (earned.has(key)) return;
      earned.add(key); stars++;
      root.querySelector('#k-star-n').textContent = stars;
      const s = document.createElement('span'); s.className = 'k-pop'; s.textContent = '⭐'; s.setAttribute('aria-hidden', 'true');
      stage.appendChild(s); setTimeout(() => s.remove(), 900);
    }
    const tile = (e, w, attrs = '') => `<button type="button" class="k-tile" ${attrs}><span class="k-emoji" aria-hidden="true">${e}</span><span class="k-word">${esc(w)}</span></button>`;

    const VIEWS = {
      hello() {
        return `<h2 class="k-h">Hello! How are you today?</h2>
          <div class="k-grid k-3">${[['😀', 'happy'], ['😐', 'OK'], ['😴', 'tired']].map(([e, w]) => tile(e, w, `data-feel="${w}"`)).join('')}</div>
          <p class="k-say" id="k-reply" aria-live="polite"></p>`;
      },
      words() {
        return `<h2 class="k-h">Zoo animals: tap and say!</h2>
          <div class="k-grid k-4">${K.animals.map(([e, w]) => tile(e, w, `data-word="${w}"`)).join('')}</div>`;
      },
      listen() {
        const pool = FL.util.shuffle(K.animals.slice()).slice(0, 4);
        const target = pool[Math.floor(Math.random() * 4)];
        this._target = target[1];
        return `<h2 class="k-h">Listen and tap!</h2>
          <p class="center"><button class="btn btn-primary btn-lg" data-replay>${icon('volume')} Listen again</button></p>
          <div class="k-grid k-4">${pool.map(([e, w]) => `<button type="button" class="k-tile k-pic" data-pick="${w}" aria-label="${w}"><span class="k-emoji" aria-hidden="true">${e}</span></button>`).join('')}</div>
          <p class="k-say" id="k-fb" aria-live="polite"></p>`;
      },
      missing() {
        const set = FL.util.shuffle(K.animals.slice()).slice(0, 6);
        this._set = set; this._gone = set[Math.floor(Math.random() * 6)];
        return `<h2 class="k-h">Look carefully… then close your eyes!</h2>
          <div class="k-grid k-3" id="k-mem">${set.map(([e, w]) => tile(e, w)).join('')}</div>
          <p class="center"><button class="btn btn-primary btn-lg" data-hide>Close your eyes! 🙈</button></p>
          <div id="k-ask"></div>`;
      },
      grammar() {
        return `<h2 class="k-h">The elephant is <em>bigger than</em> the monkey.</h2>
          <div class="k-compare">${K.compare.map(([e1, w1, e2, w2, adj]) => `<button type="button" class="k-cmp" data-say="The ${w1} is ${adj} than the ${w2}.">
            <span class="k-emoji k-big" aria-hidden="true">${e1}</span><span class="k-vs">${adj} than</span><span class="k-emoji k-small" aria-hidden="true">${e2}</span>
            <span class="k-cap">The ${w1} is <strong>${adj}</strong> than the ${w2}.</span></button>`).join('')}</div>
          <p class="small muted center">big → bigger · tall → taller · fast → faster · small → smaller</p>`;
      },
      practice() {
        return `<h2 class="k-h">Which one? Tap and say the sentence.</h2>
          <div class="stack">${K.practice.map(([q, a, b, sent], i) => {
            const opts = FL.util.shuffle([a, b]);
            return `<div class="k-q" data-q="${i}"><p class="k-qt">${esc(q)}</p><div class="k-grid k-2">${opts.map(([e, w]) => tile(e, w, `data-ans="${w}" data-ok="${w === a[1]}"`)).join('')}</div><p class="k-say" aria-live="polite"></p></div>`;
          }).join('')}</div>`;
      },
      speak() {
        const items = ['The giraffe is taller than the lion.', 'The kangaroo is faster than the tortoise.', 'My cat is smaller than an elephant!'];
        return `<h2 class="k-h">Your turn! Listen, then say it.</h2>
          <div class="stack">${items.map((s, i) => `<div class="k-line"><button class="btn" data-say="${esc(s)}">${icon('volume')} Listen</button><span class="k-sent">${esc(s)}</span><button class="btn btn-primary" data-said="${i}">I said it! ⭐</button></div>`).join('')}</div>
          <p class="small muted mt-2">${icon('shield')} No recording: the child speaks to the teacher live. Voice recording for children would only be turned on with a parent’s permission.</p>`;
      },
      story() {
        return `<h2 class="k-h">Story time: The race</h2>
          <div class="k-story">${K.story.map(([e, t], i) => `<button type="button" class="k-frame" data-say="${esc(t)}"><span class="k-n">${i + 1}</span><span class="k-emoji" aria-hidden="true">${e}</span><span class="small">${esc(t)}</span></button>`).join('')}</div>
          <h3 class="h5 mt-2">Yes or no?</h3>
          <div class="stack">${K.questions.map(([q, a], i) => `<div class="k-yn" data-yn="${i}"><span>${esc(q)}</span><span class="row"><button class="btn btn-sm" data-yes="${a === true}">Yes 👍</button><button class="btn btn-sm" data-yes="${a === false}">No 👎</button></span></div>`).join('')}</div>`;
      },
      bye() {
        return `<h2 class="k-h">Great job! You have <strong>${stars}</strong> ⭐</h2>
          <ul class="list-check">${K.lesson.cando.map(c => `<li>${icon('check')}<span>${esc(c)}</span></li>`).join('')}</ul>
          <div class="notice mt-2">${icon('book')}<div><strong>Homework:</strong> draw your favourite animal and say one sentence: “My ___ is bigger than a ___.”</div></div>
          <p class="mt-2"><a class="btn btn-dark" href="#/teacher/report?sample=1">See the report the parent receives</a> <a class="btn" href="#/teacher?tab=plans">All lesson plans</a></p>`;
      }
    };

    function paint() {
      const s = K.steps[step];
      FL.speech.stop();
      stage.innerHTML = VIEWS[s.id].call(VIEWS);
      stage.dataset.step = s.id;
      root.querySelectorAll('#k-steps button').forEach((b, i) => { b.classList.toggle('on', i === step); b.classList.toggle('done', i < step); if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      prevBtn.disabled = step === 0;
      nextBtn.hidden = step === K.steps.length - 1;
      note.innerHTML = `${icon('info')}<div><strong>Teacher · ${esc(s.name)} · ${s.min} min</strong><br><span class="small">${esc(s.note)}</span></div>`;
      if (s.id === 'listen') setTimeout(() => say(`Find the ${VIEWS._target}!`), 300);
    }

    stage.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      const s = K.steps[step].id;
      if (t.dataset.feel) { root.querySelector('#k-reply').textContent = `I’m ${t.dataset.feel}!`; say(`I'm ${t.dataset.feel}!`); star('hello'); }
      if (t.dataset.word) { say(t.dataset.word); t.classList.add('seen'); if (stage.querySelectorAll('.k-tile.seen').length === K.animals.length) star('words'); }
      if (t.dataset.say) { say(t.dataset.say); t.classList.add('seen'); }
      if (t.hasAttribute('data-replay')) say(`Find the ${VIEWS._target}!`);
      if (t.dataset.pick && s === 'listen') {
        const fb = root.querySelector('#k-fb');
        if (t.dataset.pick === VIEWS._target) {
          t.classList.add('right'); fb.textContent = `Yes! The ${VIEWS._target}!`; say(`Yes! The ${VIEWS._target}!`);
          star('listen' + VIEWS._target);
          setTimeout(() => { if (stage.isConnected && K.steps[step].id === 'listen') paint(); }, 1400);
        } else { t.classList.add('wrong'); fb.textContent = 'Try again! Listen…'; say(`Listen. Find the ${VIEWS._target}.`); }
      }
      if (t.hasAttribute('data-hide')) {
        const gone = VIEWS._gone, mem = root.querySelector('#k-mem');
        mem.classList.add('k-hidden'); t.disabled = true;
        setTimeout(() => {
          if (!mem.isConnected) return;
          mem.innerHTML = VIEWS._set.map(([e, w]) => w === gone[1] ? '<div class="k-tile k-empty" aria-label="Missing animal">❓</div>' : tile(e, w)).join('');
          mem.classList.remove('k-hidden');
          const opts = FL.util.shuffle(K.animals.filter(a => a[1] !== gone[1])).slice(0, 2).concat([gone]);
          root.querySelector('#k-ask').innerHTML = `<p class="k-qt center">What’s missing?</p><div class="k-grid k-3">${FL.util.shuffle(opts).map(([e, w]) => tile(e, w, `data-miss="${w}"`)).join('')}</div><p class="k-say" id="k-mfb" aria-live="polite"></p>`;
          say('Open your eyes! What is missing?');
        }, 1600);
      }
      if (t.dataset.miss) {
        const ok = t.dataset.miss === VIEWS._gone[1];
        t.classList.add(ok ? 'right' : 'wrong');
        root.querySelector('#k-mfb').textContent = ok ? `Yes! The ${VIEWS._gone[1]} is missing!` : 'Hmm… look again!';
        say(ok ? `Yes! The ${VIEWS._gone[1]} is missing!` : 'Look again!');
        if (ok) star('missing');
      }
      if (t.dataset.ans) {
        const box = t.closest('.k-q'), i = +box.dataset.q, fb = box.querySelector('.k-say');
        if (t.dataset.ok === 'true') { t.classList.add('right'); fb.textContent = K.practice[i][3]; say(K.practice[i][3]); star('p' + i); box.querySelectorAll('[data-ans]').forEach(b => { b.disabled = true; }); }
        else { t.classList.add('wrong'); fb.textContent = 'Not quite: look again!'; }
      }
      if (t.dataset.said) { t.disabled = true; t.textContent = 'Well done! ⭐'; star('s' + t.dataset.said); }
      if (t.dataset.yes !== undefined) {
        const row = t.closest('[data-yn]');
        if (t.dataset.yes === 'true') { t.classList.add('right'); row.querySelectorAll('button').forEach(b => { b.disabled = true; }); star('q' + row.dataset.yn); say('Yes, well done!'); }
        else { t.classList.add('wrong'); say('Listen to the story again!'); }
      }
    });
    root.querySelector('#k-notes').addEventListener('change', e => { note.hidden = !e.target.checked; });
    nextBtn.addEventListener('click', () => { if (step < K.steps.length - 1) { step++; paint(); stage.focus({ preventScroll: true }); } });
    prevBtn.addEventListener('click', () => { if (step > 0) { step--; paint(); } });
    root.querySelector('#k-steps').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { step = +b.dataset.go; paint(); } });
    stage.tabIndex = -1;
    paint();
    return () => FL.speech.stop();
  }
};
