// Talks to Stockfish in a Web Worker. One job runs at a time; a small built-in search takes over if the worker cannot start.
const Engine = (() => {
  let w = null, ready = null, job = null, failed = false; const queue = [], cache = new Map();
  const status = { state: 'idle' };
  async function start() {
    if (ready) return ready;
    status.state = 'loading';
    return ready = (async () => {
      const boot = url => new Promise((ok, no) => {
        let k; const t = setTimeout(() => { k?.terminate(); no(Error('engine timeout')); }, 25000);
        try { k = new Worker(url); } catch (e) { clearTimeout(t); return no(e); }
        k.onerror = e => { clearTimeout(t); k.terminate(); no(Error(e.message || 'engine error')); };
        k.onmessage = e => { if (String(e.data).startsWith('uciok')) { clearTimeout(t); ok(k); } };
        k.postMessage('uci');
      });
      try {
        try { const r = await fetch('lib/stockfish.js'); if (!r.ok) throw Error(r.status); w = await boot(URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }))); }
        catch { w = await boot('lib/stockfish.js'); }
        w.onmessage = e => line(String(e.data)); w.onerror = () => { failed = true; status.state = 'basic'; const j = job; job = null; if (j) j.done(basic(j.fen, j.multipv)); next(); };
        w.postMessage('setoption name Hash value 16'); w.postMessage('setoption name Contempt value 0'); w.postMessage('isready'); status.state = 'ready';
      } catch (e) { failed = true; status.state = 'basic'; console.warn('Stockfish did not start, using the built-in search:', e.message); }
    })();
  }
  function line(s) {
    if (!job) return;
    if (s.startsWith('info') && s.includes(' pv ') && !/(lower|upper)bound/.test(s)) {
      const n = k => { const m = s.match(new RegExp(' ' + k + ' (-?\\d+)')); return m && +m[1]; };
      const i = (n('multipv') || 1) - 1, L = { depth: n('depth'), cp: n('cp'), mate: n('mate'), pv: s.split(' pv ')[1].split(' bmc')[0].trim().split(' ') };
      job.lines[i] = L; if (i === 0) job.onInfo?.(job.lines);
    } else if (s.startsWith('bestmove')) {
      const j = job; job = null;
      const best = s.split(' ')[1];
      let L = j.lines.filter(Boolean); if (!L.length && best && best !== '(none)') L = [{ cp: 0, mate: null, depth: 0, pv: [best] }];
      if (!j.cut) { if (cache.size > 400) cache.delete(cache.keys().next().value); cache.set(j.key, L); }
      j.done(L); next();
    }
  }
  function next() {
    if (job || !queue.length) return;
    job = queue.shift();
    if (failed) { const j = job; job = null; return setTimeout(() => { j.done(basic(j.fen, j.multipv)); next(); }, 20); }
    w.postMessage('setoption name Skill Level value ' + (job.skill ?? 20));
    w.postMessage('setoption name MultiPV value ' + job.multipv);
    w.postMessage('position fen ' + job.fen);
    w.postMessage('go' + (job.depth ? ' depth ' + job.depth : '') + (job.ms ? ' movetime ' + job.ms : ''));
  }
  // Scores come back from the point of view of the side to move.
  async function analyse(fen, { depth = 12, ms = 900, multipv = 1, skill, urgent, onInfo } = {}) {
    await start();
    const key = [fen, depth, ms, multipv, skill].join('|');
    if (cache.has(key) && skill == null) return cache.get(key);
    return new Promise(done => { const j = { fen, depth, ms, multipv, skill, onInfo, key, lines: [], done }; urgent ? queue.unshift(j) : queue.push(j); next(); });
  }
  // Forget what is waiting and hurry up what is running.
  function clear() { queue.splice(0).forEach(j => j.done([])); if (job && w && !failed) { job.cut = true; w.postMessage('stop'); } }

  // Fallback: a plain two-ply search with captures, good enough to keep a beginner's game going.
  const VAL = { p: 100, n: 310, b: 325, r: 500, q: 900, k: 0 };
  function basic(fen, n = 1) {
    const g = new Chess(fen);
    const score = () => { let t = 0; g.board().forEach((r, y) => r.forEach((p, x) => { if (p) t += (p.color === g.turn() ? 1 : -1) * (VAL[p.type] + (p.type === 'k' ? 0 : 8 - 2 * (Math.abs(x - 3.5) + Math.abs(y - 3.5)))); })); return t; };
    const order = v => v.sort((a, b) => (b.captured ? VAL[b.captured] - VAL[b.piece] / 10 : 0) - (a.captured ? VAL[a.captured] - VAL[a.piece] / 10 : 0));
    const quiet = (a, b, d) => { const s = score(); if (s >= b || !d) return s; a = Math.max(a, s); for (const m of order(g.moves({ verbose: true }).filter(m => m.captured))) { g.move(m); const v = -quiet(-b, -a, d - 1); g.undo(); if (v >= b) return v; a = Math.max(a, v); } return a; };
    const search = (d, a, b) => { const mv = order(g.moves({ verbose: true })); if (!mv.length) return g.in_check() ? -9000 - d : 0; if (!d) return quiet(a, b, 3); for (const m of mv) { g.move(m); const v = -search(d - 1, -b, -a); g.undo(); if (v >= b) return v; a = Math.max(a, v); } return a; };
    return g.moves({ verbose: true }).map(m => { g.move(m); const v = -search(1, -99999, 99999); g.undo(); return { depth: 2, cp: Math.max(-2000, Math.min(2000, v)), mate: v > 8999 ? 1 : null, pv: [m.from + m.to + (m.promotion || '')] }; }).sort((a, b) => b.cp - a.cp).slice(0, n);
  }
  return { start, analyse, clear, status, basic };
})();

const scoreOf = L => !L ? 0 : L.mate != null ? (L.mate > 0 ? 100000 - L.mate * 100 : -100000 - L.mate * 100) : L.cp;
// Chance of winning in percent, the curve Lichess publishes for its game analysis.
const winPct = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, cp)))) - 1);
const evalText = (L, turn) => { if (!L) return ''; const f = turn === 'w' ? 1 : -1; if (L.mate != null) return (L.mate * f < 0 ? '−' : '') + 'M' + Math.abs(L.mate); const v = L.cp * f / 100; return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1); };

// The opponents. wild: share of moves picked at random; heat: how loosely it chooses among the engine's candidate moves.
const RIVALS = [
  { id: 'pip', name: 'Pip', pc: 'wp', depth: 1, wild: 0.6, heat: 260, blurb: 'Learned the rules this morning. Leaves pieces lying around.' },
  { id: 'dot', name: 'Dot', pc: 'bp', depth: 1, wild: 0.46, heat: 200, blurb: 'Grabs whatever is nearest and forgets the rest.' },
  { id: 'nell', name: 'Nell', pc: 'wn', depth: 2, wild: 0.34, heat: 150, blurb: 'Sees simple captures. Falls for forks and pins.' },
  { id: 'bram', name: 'Bram', pc: 'bb', depth: 2, wild: 0.23, heat: 110, blurb: 'Develops sensibly, then drops something a few times a game.' },
  { id: 'ruth', name: 'Ruth', pc: 'wr', depth: 3, wild: 0.14, heat: 80, blurb: 'Takes what you leave loose. You need a plan.' },
  { id: 'otis', name: 'Otis', pc: 'bn', depth: 3, wild: 0.09, heat: 60, blurb: 'Spots most tactics and gets careless now and then.' },
  { id: 'vera', name: 'Vera', pc: 'wq', depth: 5, wild: 0.045, heat: 38, blurb: 'Almost never slips. Expect a long game.' },
  { id: 'fish', name: 'Stockfish', pc: 'bk', depth: 15, wild: 0, heat: 0, blurb: 'The real engine, unweakened. Play it to study, not to win.' },
];
async function rivalMove(fen, r, rnd = Math.random) {
  const g = new Chess(fen), all = g.moves({ verbose: true }), uci = m => m.from + m.to + (m.promotion || '');
  if (all.length < 2) return all[0] && uci(all[0]);
  if (!r.heat) return (await Engine.analyse(fen, { depth: r.depth, ms: 1200, urgent: true }))[0]?.pv[0] || uci(all[0]);
  if (rnd() < r.wild) return uci(all[Math.floor(rnd() * all.length)]);
  const L = await Engine.analyse(fen, { depth: r.depth, ms: 700, multipv: 8, urgent: true });
  if (!L.length) return uci(all[Math.floor(rnd() * all.length)]);
  const top = scoreOf(L[0]), wt = L.map(l => Math.exp(-(top - scoreOf(l)) / r.heat)), sum = wt.reduce((a, b) => a + b, 0);
  let x = rnd() * sum; for (let i = 0; i < L.length; i++) if ((x -= wt[i]) <= 0) return L[i].pv[0];
  return L[0].pv[0];
}
