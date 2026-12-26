// Progress lives in the artifact's private per-person store, with a copy in this browser so the app opens instantly and works offline.
const DAY = 864e5;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (n, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return dayKey(x); };
const blank = () => ({ v: 1, upd: 0, lessons: {}, rating: 600, rn: 0, hist: [], seen: [], themes: {}, due: {}, days: {}, rec: {}, rush: 0, vis: 0, open: {}, eg: {}, set: { sound: true, coach: true, coords: true, board: 'cobalt' }, setAt: 0 });

const Store = (() => {
  const K = 'chess-trainer-1', KG = 'chess-trainer-games-1', KC = 'chess-trainer-current-1';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const S = Object.assign(blank(), read(K, {})), games = read(KG, []);
  S.set = { ...blank().set, ...S.set };
  let base = null, db = null, timer = 0, busy = false, dirty = false; const sync = { state: 'local', on: null };
  const mark = s => { sync.state = s; sync.on?.(); };

  // Combine two copies without losing work done on either device.
  function merge(a, b) {
    const m = { ...blank(), ...a };
    const maxed = (x = {}, y = {}, f) => { const o = { ...x }; for (const k in y) o[k] = k in o ? f(o[k], y[k]) : y[k]; return o; };
    const rows = (x, y) => x.map((v, i) => Math.max(v, y[i] ?? 0));
    m.lessons = maxed(a.lessons, b.lessons, Math.min); m.days = maxed(a.days, b.days, rows); m.rec = maxed(a.rec, b.rec, rows); m.themes = maxed(a.themes, b.themes, (x, y) => x[1] >= y[1] ? x : y);
    m.open = maxed(a.open, b.open, Math.max); m.eg = maxed(a.eg, b.eg, Math.max); m.due = maxed(a.due, b.due, (x, y) => (x[2] || 0) >= (y[2] || 0) ? x : y);
    m.rush = Math.max(a.rush || 0, b.rush || 0); m.vis = Math.max(a.vis || 0, b.vis || 0);
    const r = (b.rn || 0) > (a.rn || 0) ? b : a; m.rating = r.rating; m.rn = r.rn; m.hist = r.hist || [];
    m.seen = [...new Set([...(a.seen || []), ...(b.seen || [])])].slice(-2500);
    const s = (b.setAt || 0) > (a.setAt || 0) ? b : a; m.set = { ...blank().set, ...s.set }; m.setAt = s.setAt || 0; m.upd = Math.max(a.upd || 0, b.upd || 0);
    return m;
  }
  async function push() {
    if (!db || busy) { dirty = true; return; }
    busy = true; dirty = false;
    try { await db.doc(base + '/progress').set(JSON.parse(JSON.stringify(S))); mark('synced'); } catch (e) { mark(e?.code === 'unavailable' ? 'waiting' : 'local'); if (e?.code === 'unavailable') setTimeout(push, 15000 + Math.random() * 5000); }
    busy = false; if (dirty) save();
  }
  function save() { S.upd = Date.now(); write(K, S); clearTimeout(timer); timer = setTimeout(push, 1500); }
  async function saveGame(g) {
    const i = games.findIndex(x => x.id === g.id); if (i < 0) games.unshift(g); else games[i] = g;
    games.length = Math.min(games.length, 80); write(KG, games);
    try { await db?.doc(`${base}/lists/games/${g.id}`).set(JSON.parse(JSON.stringify(g))); } catch {}
  }
  async function dropGame(id) { const i = games.findIndex(x => x.id === id); if (i >= 0) games.splice(i, 1); write(KG, games); try { await db?.doc(`${base}/lists/games/${id}`).delete(); } catch {} }
  async function connect(done) {
    try {
      const [d, u] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
      const id = d && u && await u.id(); if (!id) return;
      const at = 'data/users/' + id, snap = await d.doc(at + '/progress').get();
      if (snap.metadata?.fromCache && !snap.exists) return; // no answer from the store yet: do not overwrite anything
      const fresh = !snap.exists;
      if (snap.exists) Object.assign(S, merge(S, JSON.parse(JSON.stringify(snap.data()))));
      write(K, S);
      const list = await d.collection(at + '/lists/games').orderBy('t', 'desc').limit(80).get(), have = new Set(list.docs.map(x => x.id));
      for (const x of list.docs) if (!games.some(g => g.id === x.id)) games.push(JSON.parse(JSON.stringify(x.data())));
      games.sort((a, b) => b.t - a.t); write(KG, games);
      db = d; base = at; mark('synced');
      if (!fresh || S.upd) push();
      for (const g of games.filter(g => !have.has(g.id)).slice(0, 20)) await d.doc(`${at}/lists/games/${g.id}`).set(JSON.parse(JSON.stringify(g))).catch(() => {});
      done?.();
    } catch (e) { console.warn('Progress is kept in this browser only:', e?.code || e?.message); }
  }
  function reset() { const keep = S.set; for (const k in S) delete S[k]; Object.assign(S, blank(), { set: keep, setAt: Date.now() }); games.slice().forEach(g => dropGame(g.id)); write(KC, null); save(); }
  return { S, games, save, saveGame, dropGame, connect, sync, merge, reset, get current() { return read(KC, null); }, set current(g) { write(KC, g); } };
})();
const S = Store.S;

// Daily log: [lessons, puzzles, games]
function logDay(i) { const k = dayKey(); (S.days[k] ||= [0, 0, 0])[i]++; }
const activeOn = k => (S.days[k] || []).some(Boolean);
function streak() { let n = 0, i = activeOn(dayKey()) ? 0 : -1; while (activeOn(addDays(i))) { n++; i--; } return n; }

// Puzzle rating: Elo with bigger steps at the start so it finds your level quickly.
function rate(pr, won) {
  const e = 1 / (1 + 10 ** ((pr - S.rating) / 400)), k = S.rn < 10 ? 70 : S.rn < 30 ? 40 : 22, d = Math.round(k * ((won ? 1 : 0) - e));
  S.rating = Math.max(300, Math.min(2600, S.rating + d)); S.rn++;
  const day = dayKey(), l = S.hist.at(-1); if (l && l[0] === day) l[1] = S.rating; else S.hist.push([day, S.rating]); if (S.hist.length > 400) S.hist.shift();
  return d;
}
// Spaced repetition for missed puzzles: come back after 1, 3, 7, 16 and 35 days.
const GAPS = [1, 3, 7, 16, 35];
function reviewed(id, won) {
  const c = S.due[id]; if (!won) S.due[id] = [0, addDays(1), Date.now()];
  else if (c && c[0] >= 0 && c[1] <= dayKey()) S.due[id] = c[0] + 1 >= GAPS.length ? [-1, '', Date.now()] : [c[0] + 1, addDays(GAPS[c[0] + 1]), Date.now()];
}
const dueNow = () => Object.keys(S.due).filter(k => S.due[k][0] >= 0 && S.due[k][1] <= dayKey());
