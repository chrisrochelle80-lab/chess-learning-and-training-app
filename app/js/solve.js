// Small solvers: forced mates for lessons, and shortest routes for the star exercises.
const uciOf = m => m.from + m.to + (m.promotion || '');
function mateIn(g, n) { // returns the first move of a forced mate in at most n, or null
  const mv = g.moves({ verbose: true });
  for (const m of mv) { if (n === 1 && !m.san.includes('#')) continue; g.move(m); const ok = g.in_checkmate() || (n > 1 && !g.game_over() && allLose(g, n - 1)); g.undo(); if (ok) return m; }
  return null;
}
function allLose(g, n) { for (const m of g.moves({ verbose: true })) { g.move(m); const lost = !g.game_over() && mateIn(g, n); g.undo(); if (!lost) return false; } return true; }
function toughest(g, n) { // the defence that lasts longest
  const mv = g.moves({ verbose: true }); let best = mv[0], len = -1;
  for (const m of mv) { g.move(m); let k = 1; while (k <= n && !mateIn(g, k)) k++; g.undo(); if (k > len) { len = k; best = m; } }
  return best;
}
const RAYS = { r: [[1, 0], [-1, 0], [0, 1], [0, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] };
RAYS.q = RAYS.k = [...RAYS.r, ...RAYS.b];
function starReach(map, from) { // squares one white piece can go to, ignoring turns and checks
  const t = map[from][1], out = [], [x0, y0] = sqXY(from);
  for (const [dx, dy] of RAYS[t] || []) for (let x = x0 + dx, y = y0 + dy; x >= 0 && y >= 0 && x < 8 && y < 8; x += dx, y += dy) {
    const s = xySq(x, y); if (map[s]?.[0] === 'w') break; out.push(s); if (map[s] || t === 'n' || t === 'k') break;
  }
  return out;
}
const starPiece = s => { const m = readPlacement(s.f); return s.only || Object.keys(m).find(q => m[q][0] === 'w' && m[q][1] !== 'p'); };
function starPar(s) {
  const seen = new Set(), start = readPlacement(s.f); let q = [[start, starPiece(s), s.stars, 0]];
  while (q.length) {
    const nx = [];
    for (const [m, at, left, n] of q) for (const to of starReach(m, at)) {
      const rest = left.filter(x => x !== to); if (!rest.length) return n + 1;
      const k = to + rest.join(); if (seen.has(k)) continue; seen.add(k);
      const m2 = { ...m }; m2[to] = m2[at]; delete m2[at]; nx.push([m2, to, rest, n + 1]);
    }
    if ((q = nx)[0]?.[3] > 9) return 0;
  }
  return 0;
}
