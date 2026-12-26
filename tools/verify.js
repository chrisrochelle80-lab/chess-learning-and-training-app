// Checks every lesson, opening and endgame position against the rules and against Stockfish.
const fs = require('fs'), path = __dirname + '/../app/', cp = require('child_process');
const src = ['lib/chess.js', 'js/pieces.js', 'js/board.js', 'js/engine.js', 'js/coach.js', 'js/lessons.js', 'js/drills.js', 'js/solve.js'].map(f => fs.readFileSync(path + f, 'utf8')).join('\n');
const A = eval(src + ';({Chess,LESSONS,CHAPTERS,OPENINGS,ENDGAMES,THEMES,scoreOf,winPct,sanOf,readPlacement,starReach,starPar,mateIn})');
const p = cp.spawn('node', [path + 'lib/stockfish.js']); let buf = '', wait = null, lines = [];
p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (l.startsWith('info') && l.includes(' pv ') && !l.includes('bound')) { const n = k => { const m = l.match(new RegExp(' ' + k + ' (-?\\d+)')); return m && +m[1]; }; lines[(n('multipv') || 1) - 1] = { cp: n('cp'), mate: n('mate'), pv: l.split(' pv ')[1].split(' bmc')[0].trim().split(' ') }; } if (l.startsWith('bestmove')) { const w = wait; wait = null; w(lines.filter(Boolean)); } } });
p.stdin.write('setoption name Contempt value 0\nsetoption name Hash value 32\n');
const PART = process.argv[2] || 'all', [K, N] = (process.argv[3] || '0/1').split('/').map(Number);
const go = (fen, mpv = 6, depth = 14) => new Promise(r => { lines = []; wait = r; p.stdin.write(`setoption name MultiPV value ${mpv}\nposition fen ${fen}\ngo depth ${depth}\n`); });
const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' });
let bad = 0; const say = (...a) => { bad++; console.log(...a); };
(async () => {
  if (PART !== 'openings' && PART !== 'endgames') for (const [li, l] of A.LESSONS.entries()) if (li % N === K) for (const [i, s] of l.steps.entries()) {
    const at = `${l.id}#${i + 1}`;
    if (!A.CHAPTERS.some(c => c.id === l.ch)) say(at, 'chapter');
    if (s.f) for (const row of s.f.split(' ')[0].split('/')) { const n = [...row].reduce((a, c) => a + (/\d/.test(c) ? +c : 1), 0); if (n !== 8) say(at, 'bad row', row); }
    if (s.f && s.f.split(' ')[0].split('/').length !== 8) say(at, 'rows');
    if (s.real && !A.THEMES[s.real]) say(at, 'theme', s.real);
    if (s.opts && !(s.a in s.opts)) say(at, 'answer');
    if (s.stars) { const par = A.starPar(s); if (par !== s.par) say(at, 'par is', par, 'not', s.par); }
    if (s.mate) { const g = new A.Chess(s.f); let k = 1; while (k <= s.mate && !A.mateIn(g, k)) k++; if (k !== s.mate) say(at, 'mate in', k > s.mate ? 'none' : k, 'expected', s.mate); }
    if (s.L) {
      const g = new A.Chess(s.f), ply = s.L.split(' ');
      for (let j = 0; j < ply.length; j++) {
        const opts = ply[j].split('|'), fen = g.fen();
        if (j % 2 === 0) {
          const L = await go(fen, 8), top = A.winPct(A.scoreOf(L[0])), all = [...opts, ...(j ? [] : (s.alt || '').split(' ').filter(Boolean))];
          for (const o of all) { const h = new A.Chess(fen); if (!h.move(mv(o))) { say(at, 'illegal', o); continue; } const e = await go(h.fen(), 1, 14); const v = h.in_checkmate() ? 1e5 : h.game_over() ? 0 : -A.scoreOf(e[0]); if (top - A.winPct(v) > 4 || (A.scoreOf(L[0]) - v > 150 && Math.abs(v) < 500)) say(at, 'weak', h.history()[0], v, 'best', A.sanOf(fen, L[0].pv[0]), A.scoreOf(L[0]), opts.includes(o) ? '' : '(alt)'); }
          if (!j) { const eq = L.filter(x => !all.includes(x.pv[0]) && A.scoreOf(L[0]) - A.scoreOf(x) < 40 && !(L[0].mate > 0 && x.mate == null)).map(x => A.sanOf(fen, x.pv[0]) + ':' + A.scoreOf(x)); if (eq.length) console.log('  note', at, 'also good', eq.join(' ')); }
        } else for (const o of ply[0].split('|').slice(1)) if (j === 1) { const h = new A.Chess(s.f); h.move(mv(o)); if (!h.move(mv(ply[1]))) say(at, 'reply illegal after', o); }
        if (!g.move(mv(opts[0]))) { say(at, 'illegal line', opts[0]); break; }
      }
    }
  }
  console.log('lessons', A.LESSONS.length, 'steps', A.LESSONS.reduce((n, l) => n + l.steps.length, 0));
  if (PART === 'openings' || PART === 'all') for (const [oi, o] of A.OPENINGS.entries()) if (oi % N === K) for (const l of o.lines) {
    const g = new A.Chess(), m = l.m.split(' '); 
    for (let i = 0; i < m.length; i++) {
      const before = g.fen(), mine = (i % 2 === 0) === (o.me === 'w');
      const L = mine ? await go(before, 1, 14) : null;
      if (!g.move(m[i], { sloppy: false })) { say(o.id, l.name, 'illegal', m[i]); break; }
      if (mine) { const e = await go(g.fen(), 1, 14), v = -A.scoreOf(e[0]); if (A.scoreOf(L[0]) - v > 70) say(o.id, l.name, i, m[i], v, 'best', A.sanOf(before, L[0].pv[0]), A.scoreOf(L[0])); if (!l.n[i]) say(o.id, l.name, i, m[i], 'no note'); }
      else if (l.n[i]) say(o.id, l.name, i, 'note on wrong side');
    }
    if (((m.length - 1) % 2 === 0) !== (o.me === 'w')) {} const e = await go(g.fen(), 1, 16); console.log('  ', o.id, l.name, 'end eval (white)', A.scoreOf(e[0]) * (g.turn() === 'w' ? 1 : -1));
  }
  if (PART === 'endgames' || PART === 'all') for (const e of A.ENDGAMES) { const L = await go(e.f, 3, 20); console.log('  endgame', e.id, e.goal, L.map(x => A.sanOf(e.f, x.pv[0]) + ':' + A.scoreOf(x)).join(' ')); }
  console.log('problems:', bad); p.kill(); process.exit();
})();
