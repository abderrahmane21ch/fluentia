/* ==========================================================================
   Fluentia: optional cloud database (Supabase)

   The app is local-first: everything is written to localStorage first, so
   it keeps working offline, on file://, or if the Supabase project is
   paused. When assets/js/cloud-config.js has a URL and key, this module:
   - creates real accounts with Supabase Auth (email + password),
   - mirrors each student's progress document to the `progress` table
     (debounced, with a version counter and a merge on conflicts),
   - saves live-lesson bookings to the `bookings` table, where the database
     refuses two lessons at the same time, and reads which times other
     students have taken,
   - gives the teacher account a read-only view of every student.
   Without a config it does nothing and the site behaves exactly as before.
   ========================================================================== */
window.FL = window.FL || {};

FL.cloud = (function () {
  const cfg = FL.cloudConfig || {};
  const configured = !!(cfg.url && cfg.key && /^https:\/\//.test(cfg.url));
  const LIB = 'assets/vendor/supabase-2.119.2.js';
  let client = null, session = null, role = 'student';
  let state = configured ? 'connecting' : 'off', lastSync = null, lastError = '';
  let busyRanges = [];
  let timer = null, inFlight = null;

  /* ------------------------------------------------------------ helpers */
  const metaKey = id => 'cloud.meta.' + id;
  const sentKey = id => 'cloud.bk.' + id;
  function meta(id) { return Object.assign({ version: 0, rev: 1, synced: 0 }, FL.store.get(metaKey(id), {})); }
  function setMeta(id, m) { FL.store.set(metaKey(id), m); }
  function isDemo(email) { return FL.demo && String(email || '').trim().toLowerCase() === FL.demo.EMAIL; }
  function isNetwork(e) {
    if (!e) return false;
    const m = String(e.message || e);
    return e.name === 'TypeError' || /Retryable|fetch|network|Load failed|timed? ?out/i.test(m + ' ' + (e.name || '')) || e.status === 0 || e.status >= 500;
  }
  function message(e) { return String((e && (e.message || e.error_description)) || e || 'Unknown error').slice(0, 200); }
  function siteBase() { return location.origin + location.pathname; }
  function iso(ts) { return new Date(ts).toISOString(); }
  function linked() { const u = FL.auth.current(); return !!(client && session && u && u.cloud && session.user.id === u.id); }

  function status() {
    return { configured, enabled: !!client, state, lastSync, lastError, signedIn: linked(), role };
  }
  function setState(s, err) {
    state = s;
    if (err !== undefined) lastError = err;
    FL.bus.emit('cloud', status());
  }

  /* -------------------------------------------------------------- boot */
  function loadLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = LIB;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Could not load the database library.'));
      document.head.appendChild(s);
    });
  }

  const ready = !configured ? Promise.resolve() : loadLib().then(() => {
    client = window.supabase.createClient(cfg.url, cfg.key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'fluentia.sb.auth' }
    });
    // Synchronous callback (async ones can deadlock); real work is deferred.
    client.auth.onAuthStateChange((event, s) => {
      session = s;
      setTimeout(() => onAuthEvent(event, s), 0);
    });
    return client.auth.getSession().then(r => { session = (r.data && r.data.session) || null; setState(session ? 'syncing' : 'idle', ''); });
  }).catch(e => { client = null; setState('offline', message(e)); });

  function onAuthEvent(event, s) {
    if (event === 'PASSWORD_RECOVERY') { FL.router.go('/reset-password'); return; }
    if (event === 'SIGNED_OUT') { setState('idle'); return; }
    if (!s || (event !== 'INITIAL_SESSION' && event !== 'SIGNED_IN')) return;
    // A session restored from Supabase (e.g. after clicking the email link).
    const cur = FL.auth.current();
    if (!cur || cur.id === s.user.id || cur.email === s.user.email.toLowerCase()) {
      const u = adopt(s.user);
      if (!cur || cur.id !== u.id) { FL.store.set('session', u.id); FL.bus.emit('auth', u); }
      pull();
    }
  }

  /* ---------------------------------------------- local account records */
  // Make sure a local record exists for a Supabase user, so the rest of the
  // app (which reads FL.auth.current()) works unchanged, offline included.
  function adopt(sbUser, name) {
    const all = FL.auth._users();
    const email = sbUser.email.toLowerCase();
    let u = all[email];
    const meta0 = sbUser.user_metadata || {};
    if (u && u.id !== sbUser.id) {
      // A local-only account with this email: move its data to the cloud id.
      const old = FL.store.get('data.' + u.id, null);
      if (old) {
        const cur = FL.store.get('data.' + sbUser.id, null);
        FL.store.set('data.' + sbUser.id, cur ? merge(cur, old) : old);
        FL.store.remove('data.' + u.id);
      }
      const list = FL.db.allBookings();
      list.forEach(b => { if (b.userId === u.id) b.userId = sbUser.id; });
      FL.store.set('bookings', list);
    }
    u = Object.assign(u || { createdAt: Date.parse(sbUser.created_at) || Date.now() }, {
      id: sbUser.id, email, cloud: true,
      name: String(name || (u && u.name) || meta0.display_name || email.split('@')[0]).slice(0, 60)
    });
    all[email] = u;
    FL.auth._saveUsers(all);
    return u;
  }
  async function storeLocalPassword(email, password) {
    const all = FL.auth._users();
    const u = all[email];
    if (!u || !password) return;
    const salt = FL.util.uid();
    Object.assign(u, { salt }, await FL.auth._hash(password, salt));
    FL.auth._saveUsers(all);
  }

  /* -------------------------------------------------------------- merge */
  // Domain merge of two progress documents: never lose a completed lesson,
  // a better score, study time, a note or a mistake. Plain values come from
  // the most recently saved copy.
  const MAX_KEYS = /^(best|seen|attempts|reviews|pronAttempts|bestPron|booked|completed)$/;
  const TRUE_KEYS = /^(completed|slidesDone|summaryDone|registered|onboarded)$/;
  const MAX_MAPS = /^(studyTime|activity|log)$/;
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function mergeVal(o, n, key, maxMode) {
    if (Array.isArray(o) && Array.isArray(n)) {
      const all = o.concat(n);
      if (all.every(x => isObj(x) && 'id' in x)) {
        const m = new Map();
        o.forEach(x => m.set(x.id, x));
        n.forEach(x => m.set(x.id, m.has(x.id) ? mergeVal(m.get(x.id), x, '', false) : x));
        return Array.from(m.values());
      }
      if (all.every(x => x === null || typeof x !== 'object')) return Array.from(new Set(all));
      return n;
    }
    if (isObj(o) && isObj(n)) {
      const out = {};
      new Set(Object.keys(o).concat(Object.keys(n))).forEach(k => {
        if (!(k in n)) out[k] = o[k];
        else if (!(k in o)) out[k] = n[k];
        else out[k] = mergeVal(o[k], n[k], k, maxMode || MAX_MAPS.test(k));
      });
      return out;
    }
    if (typeof o === 'number' && typeof n === 'number' && (maxMode || MAX_KEYS.test(key))) return Math.max(o, n);
    if (o === true && n === false && TRUE_KEYS.test(key)) return true;
    if (n === null && o != null && key === 'best') return o;
    return n === undefined ? o : n;
  }
  function merge(a, b) {
    const aNewer = (a && a._savedAt || 0) > (b && b._savedAt || 0);
    return aNewer ? mergeVal(b || {}, a || {}, '', false) : mergeVal(a || {}, b || {}, '', false);
  }

  /* --------------------------------------------------------------- sync */
  async function pull() {
    if (!linked()) return;
    const u = FL.auth.current();
    setState('syncing');
    try {
      const [p, prof, bk] = await Promise.all([
        client.from('progress').select('data,version').eq('user_id', u.id).maybeSingle(),
        client.from('profiles').select('display_name,role').eq('id', u.id).maybeSingle(),
        client.from('bookings').select('*').eq('student_id', u.id)
      ]);
      if (p.error) throw p.error;
      const m = meta(u.id);
      const local = FL.db.load(u.id);
      const localChanged = m.version === 0 || m.rev !== m.synced;
      let doc = local;
      if (p.data) doc = localChanged ? merge(p.data.data || {}, local) : FL.util.withDefaults(p.data.data || {}, FL.db.DEFAULTS);
      FL.db.save(doc, u.id);
      setMeta(u.id, { version: p.data ? p.data.version : 0, rev: m.rev + 1, synced: localChanged ? m.synced : m.rev + 1 });
      if (prof.data) {
        role = prof.data.role || 'student';
        if (prof.data.display_name && prof.data.display_name !== u.name) {
          const all = FL.auth._users(); all[u.email].name = prof.data.display_name; FL.auth._saveUsers(all);
          FL.bus.emit('auth', all[u.email]);
        }
      }
      if (!bk.error) mergeBookings(u.id, bk.data || []);
      await refreshBusy();
      FL.bus.emit('data', doc);
      await push();
      if (state === 'syncing') setState('synced', '');
    } catch (e) { setState(isNetwork(e) ? 'offline' : 'error', message(e)); }
  }

  function push(user) {
    if (inFlight) return inFlight.then(() => push(user));
    inFlight = doPush(user).finally(() => { inFlight = null; });
    return inFlight;
  }
  async function doPush(user, tries = 0) {
    const u = user || FL.auth.current();
    if (!client || !session || !u || !u.cloud || session.user.id !== u.id) return;
    const m = meta(u.id);
    try {
      if (m.rev !== m.synced) {
        setState('syncing');
        const rev = m.rev;
        const local = FL.db.load(u.id);
        const { data, error } = await client.rpc('save_progress', { p_data: local, p_base_version: m.version });
        if (error) throw error;
        if (data && data.ok) {
          const now = meta(u.id);
          setMeta(u.id, { version: data.version, rev: now.rev, synced: rev });
        } else if (data) {
          // Someone (another device) saved first: merge and try again.
          FL.db.save(merge(data.data || {}, FL.db.load(u.id)), u.id);
          setMeta(u.id, { version: data.version, rev: m.rev + 1, synced: m.synced });
          if (tries < 3) return doPush(u, tries + 1);
        }
      }
      await pushBookings(u);
      lastSync = Date.now();
      setState('synced', '');
    } catch (e) { setState(isNetwork(e) ? 'offline' : 'error', message(e)); }
  }

  function schedule(ms) {
    const u = FL.auth.current();
    if (!u || !u.cloud) return;
    clearTimeout(timer);
    timer = setTimeout(() => push(), ms == null ? 1500 : ms);
  }
  function markDirty() {
    const u = FL.auth.current();
    if (!u || !u.cloud) return;
    const m = meta(u.id); m.rev++; setMeta(u.id, m);
    schedule();
  }

  /* ----------------------------------------------------------- bookings */
  async function pushBookings(u) {
    const sent = FL.store.get(sentKey(u.id), {});
    const mine = FL.db.allBookings().filter(b => b.userId === u.id);
    let changed = false;
    for (const b of mine.filter(x => x.status === 'cancelled' && sent[x.id] === 'upcoming')) {
      const { error } = await client.from('bookings').update({ status: 'cancelled' }).eq('id', b.id);
      if (error) throw error;
      sent[b.id] = 'cancelled'; changed = true;
    }
    for (const b of mine.filter(x => x.status !== 'cancelled' && !sent[x.id] && x.start > Date.now())) {
      const { error } = await client.from('bookings').insert({
        id: b.id, student_id: u.id, starts_at: iso(b.start), ends_at: iso(b.end), lesson_type: b.type,
        topic: String(b.topic || '').slice(0, 80), note: String(b.note || '').slice(0, 500)
      });
      if (!error || error.code === '23505') sent[b.id] = 'upcoming';
      else if (error.code === '23P01') { releaseTaken(b); sent[b.id] = 'cancelled'; }
      else throw error;
      changed = true;
    }
    if (changed) FL.store.set(sentKey(u.id), sent);
  }
  // Another student booked the same time a moment earlier: undo and refund.
  function releaseTaken(b) {
    const list = FL.db.allBookings();
    const x = list.find(y => y.id === b.id);
    if (!x) return;
    x.status = 'cancelled'; x.cancelledAt = Date.now(); x.conflict = true;
    FL.db.saveBookings(list);
    FL.db.mutate(d => {
      if (x.credits) {
        d.credits += x.credits;
        d.transactions.unshift({ id: FL.util.uid('tx_'), at: Date.now(), kind: 'refund', credits: x.credits, label: `Refund · ${FL.time.fmtDate(x.start)} was just taken` });
      }
      if (x.type === 'trial') d.trialUsed = false;
    });
    if (FL.ui) FL.ui.toast(`Sorry, another student booked ${FL.time.fmtDate(x.start)} a moment before you. Your credit is back; please choose another time.`, 'warn');
  }
  function mergeBookings(uid, rows) {
    const list = FL.db.allBookings();
    const sent = FL.store.get(sentKey(uid), {});
    rows.forEach(r => {
      const local = list.find(b => b.id === r.id);
      sent[r.id] = r.status;
      if (local) { if (r.status === 'cancelled' && local.status !== 'cancelled') { local.status = 'cancelled'; local.cancelledAt = Date.now(); } return; }
      const type = FL.schedule.lessonType(r.lesson_type);
      list.push({
        id: r.id, userId: uid, type: type.id, topic: r.topic || 'General English', note: r.note || '',
        start: Date.parse(r.starts_at), end: Date.parse(r.ends_at), status: r.status,
        createdAt: Date.parse(r.created_at) || Date.now(), credits: type.credits
      });
    });
    FL.store.set(sentKey(uid), sent);
    FL.db.saveBookings(list);
  }
  async function refreshBusy() {
    if (!client) return busyRanges;
    const now = Date.now();
    try {
      const { data, error } = await client.rpc('get_booked_slots', { p_from: iso(now), p_to: iso(now + (FL.config.booking.windowDays + 1) * 864e5) });
      if (error) throw error;
      busyRanges = (data || []).map(r => ({ id: 'remote', status: 'upcoming', start: Date.parse(r.starts_at), end: Date.parse(r.ends_at) }));
    } catch (e) { /* keep the last known list */ }
    return busyRanges;
  }
  // Server-side busy times, minus the lesson being rescheduled.
  function busy(excludeId) {
    if (!busyRanges.length) return [];
    if (!excludeId) return busyRanges;
    const ex = FL.db.allBookings().find(b => b.id === excludeId);
    return ex ? busyRanges.filter(r => !(r.start === ex.start && r.end === ex.end)) : busyRanges;
  }

  /* ---------------------------------------------------- auth wrappers */
  const local = {
    register: FL.auth.register, login: FL.auth.login, logout: FL.auth.logout,
    changePassword: FL.auth.changePassword, deleteAccount: FL.auth.deleteAccount, updateName: FL.auth.updateName
  };
  FL.auth.local = local;
  const dupEmail = { ok: false, errors: { email: 'An account with this email already exists. Try signing in.' } };

  FL.auth.register = async function (p) {
    if (!configured || isDemo(p.email)) return local.register(p);
    const errors = FL.auth.validate(p, 'register');
    if (Object.keys(errors).length) return { ok: false, errors };
    await ready;
    if (!client) return local.register(p);
    const email = p.email.trim().toLowerCase(), name = p.name.trim().slice(0, 60);
    let res;
    try { res = await client.auth.signUp({ email, password: p.password, options: { data: { display_name: name }, emailRedirectTo: siteBase() } }); }
    catch (e) { res = { error: e }; }
    if (res.error) {
      if (isNetwork(res.error)) { setState('offline', message(res.error)); return local.register(p); }
      const msg = message(res.error);
      if (/already|exists|registered/i.test(msg)) return dupEmail;
      if (/password/i.test(msg)) return { ok: false, errors: { password: msg } };
      if (/rate|too many/i.test(msg)) return { ok: false, errors: { form: 'Too many attempts. Please wait a minute and try again.' } };
      return { ok: false, errors: { form: msg } };
    }
    const { user, session: s } = res.data || {};
    if (user && Array.isArray(user.identities) && user.identities.length === 0) return dupEmail;
    if (!s) return { ok: false, pending: true, errors: { form: `Almost done: we sent a confirmation link to ${email}. Open it, then sign in here.` } };
    session = s;
    const u = adopt(user, name);
    await storeLocalPassword(email, p.password);
    FL.store.set('session', u.id);
    FL.db.initForNewUser(u);
    FL.bus.emit('auth', u);
    markDirty();
    return { ok: true, user: u };
  };

  FL.auth.login = async function (p) {
    if (!configured || isDemo(p.email)) return local.login(p);
    const errors = FL.auth.validate(p, 'login');
    if (Object.keys(errors).length) return { ok: false, errors };
    await ready;
    if (!client) return local.login(p);
    const email = p.email.trim().toLowerCase();
    const known = FL.auth._users()[email];
    let res;
    try { res = await client.auth.signInWithPassword({ email, password: p.password }); }
    catch (e) { res = { error: e }; }
    if (res.error) {
      if (isNetwork(res.error)) { setState('offline', message(res.error)); return local.login(p); }
      if (/not confirmed/i.test(message(res.error))) return { ok: false, errors: { form: 'Please confirm your email first: open the link we sent you, then sign in.' } };
      // An account created on this device before cloud sync was switched on:
      // sign in locally, then quietly create the matching cloud account.
      if (known && !known.cloud) {
        const r = await local.login(p);
        if (r.ok) upgradeLocal(p, r.user);
        return r;
      }
      return { ok: false, errors: { form: 'Incorrect email or password.' } };
    }
    session = res.data.session;
    const u = adopt(res.data.user);
    await storeLocalPassword(email, p.password);
    FL.store.set('session', u.id);
    await Promise.race([pull(), new Promise(r => setTimeout(r, 4000))]);
    FL.bus.emit('auth', FL.auth.current());
    return { ok: true, user: FL.auth.current() };
  };

  async function upgradeLocal(p, user) {
    try {
      const { data, error } = await client.auth.signUp({ email: user.email, password: p.password, options: { data: { display_name: user.name }, emailRedirectTo: siteBase() } });
      if (error || !data.session) return;
      session = data.session;
      const u = adopt(data.user, user.name);
      FL.store.set('session', u.id);
      FL.bus.emit('auth', u);
      markDirty();
    } catch (e) { /* stays local */ }
  }

  FL.auth.logout = function () {
    const u = FL.auth.current();
    if (client && session && u && u.cloud) {
      clearTimeout(timer);
      const c = client;
      push(u).finally(() => c.auth.signOut({ scope: 'local' }).catch(() => {}));
      session = null;
    }
    local.logout();
  };

  FL.auth.changePassword = async function (oldPw, newPw) {
    const u = FL.auth.current();
    const r = await local.changePassword(oldPw, newPw);
    if (!r.ok || !linked() || !u.cloud) return r;
    const { error } = await client.auth.updateUser({ password: newPw });
    if (error) return { ok: false, error: 'Saved on this device, but the server refused it: ' + message(error) };
    return r;
  };

  FL.auth.updateName = function (name) {
    const ok = local.updateName(name);
    const u = FL.auth.current();
    if (ok && linked()) client.from('profiles').update({ display_name: u.name }).eq('id', u.id).then(() => {}, () => {});
    return ok;
  };

  FL.auth.deleteAccount = function () {
    const u = FL.auth.current();
    if (linked() && u.cloud) {
      const c = client;
      session = null;
      c.rpc('delete_my_account').then(() => c.auth.signOut({ scope: 'local' }), () => {}).catch(() => {});
      FL.store.remove(metaKey(u.id));
      FL.store.remove(sentKey(u.id));
    }
    local.deleteAccount();
  };

  async function sendPasswordReset(email) {
    await ready;
    if (!client) return { ok: false, error: 'The server is not reachable right now.' };
    const { error } = await client.auth.resetPasswordForEmail(String(email).trim().toLowerCase(), { redirectTo: siteBase() });
    if (error && !isNetwork(error) && /rate|seconds/i.test(message(error))) return { ok: false, error: 'Please wait a minute before asking for another link.' };
    if (error && isNetwork(error)) return { ok: false, error: 'The server is not reachable right now.' };
    return { ok: true }; // same answer whether or not the account exists
  }
  async function setNewPassword(pw) {
    if (!client || !session) return { ok: false, error: 'This reset link has expired. Please ask for a new one.' };
    const { data, error } = await client.auth.updateUser({ password: pw });
    if (error) return { ok: false, error: message(error) };
    const u = adopt(data.user);
    await storeLocalPassword(u.email, pw);
    FL.store.set('session', u.id);
    FL.bus.emit('auth', u);
    pull();
    return { ok: true };
  }

  /* ------------------------------------------------------ teacher view */
  async function teacherData() {
    await ready;
    if (!linked() || (role !== 'teacher' && role !== 'admin')) return null;
    const [pr, pg, bk] = await Promise.all([
      client.from('profiles').select('id,email,display_name,role,created_at').order('created_at', { ascending: false }),
      client.from('progress').select('user_id,data,updated_at'),
      client.from('bookings').select('*').neq('status', 'cancelled').gte('ends_at', iso(Date.now() - 7 * 864e5)).order('starts_at')
    ]);
    const err = pr.error || pg.error || bk.error;
    if (err) throw err;
    const docs = new Map((pg.data || []).map(r => [r.user_id, r]));
    return {
      students: (pr.data || []).filter(p => p.role === 'student').map(p => ({
        id: p.id, email: p.email, name: p.display_name || p.email, createdAt: Date.parse(p.created_at),
        data: FL.util.withDefaults((docs.get(p.id) || {}).data || {}, FL.db.DEFAULTS),
        updatedAt: docs.get(p.id) ? Date.parse(docs.get(p.id).updated_at) : null
      })),
      bookings: (bk.data || []).map(r => ({ id: r.id, userId: r.student_id, type: r.lesson_type, topic: r.topic, note: r.note, start: Date.parse(r.starts_at), end: Date.parse(r.ends_at), status: r.status }))
    };
  }

  /* --------------------------------------------------------- wiring */
  if (configured) {
    FL.bus.on('data', markDirty);
    FL.bus.on('bookings', () => schedule(300));
    window.addEventListener('online', () => { if (linked()) pull(); });
    window.addEventListener('offline', () => setState('offline', 'You are offline. Changes are saved on this device.'));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && linked()) push(); });
  }

  return {
    configured, ready, status, busy, refreshBusy, pull, push: () => push(), merge,
    sendPasswordReset, setNewPassword, teacherData,
    isTeacher: () => linked() && (role === 'teacher' || role === 'admin'),
    get client() { return client; }
  };
})();
