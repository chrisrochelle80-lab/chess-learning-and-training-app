// Turns engine output into plain sentences. Every claim is read off the engine's own line, never guessed.
const PTS = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const side = c => c === 'w' ? 'White' : 'Black';
const toMove = uci => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function sanLine(fen, pv, n = 6) {
  const g = new Chess(fen), out = [];
  for (const u of pv.slice(0, n)) { const m = g.move(toMove(u)); if (!m) break; out.push(m); }
  return out;
}
const sanOf = (fen, uci) => sanLine(fen, [uci], 1)[0]?.san || '';
// Numbered text for a line, e.g. "12. Nf3 Nc6 13. Bb5"
function numbered(fen, moves) {
  let n = +fen.split(' ')[5] || 1, out = '';
  moves.forEach((m, i) => { out += m.color === 'w' ? `${n}. ${m.san} ` : (i ? '' : `${n}... `) + m.san + ' '; if (m.color === 'b') n++; });
  return out.trim();
}
// Material the side to move wins along the line, measured at the first quiet moment.
function gainOf(fen, pv) {
  const mv = sanLine(fen, pv, 9); let bal = 0, at = 0, first = null;
  for (let i = 0; i < mv.length; i++) {
    const m = mv[i], v = (m.captured ? PTS[m.captured] : 0) + (m.promotion ? PTS[m.promotion] - 1 : 0);
    bal += i % 2 ? -v : v; if (v && !(i % 2) && !first) first = m;
    if (!(mv[i + 1]?.captured || mv[i + 1]?.promotion) && !m.san.includes('+')) { at = bal; if (i >= 4 || (first && i % 2)) break; }
  }
  return { pts: at, first, mv };
}
// Pieces the moved piece now attacks that are worth more than it, or undefended.
function attacksFrom(fen, sq) {
  const g = new Chess(fen), p = g.get(sq); if (!p) return [];
  const f = fen.split(' '); f[1] = p.color; f[3] = '-'; const h = new Chess(f.join(' '));
  const out = [];
  for (const m of h.moves({ square: sq, verbose: true })) {
    if (!m.captured) continue;
    h.move(m); const guarded = h.moves({ verbose: true }).some(r => r.to === m.to); h.undo();
    if (PTS[m.captured] > PTS[p.type] || !guarded) out.push({ sq: m.to, type: m.captured });
  }
  if (g.in_check() && g.turn() !== p.color) { const k = kingSq(fen, g.turn()); const t = new Chess(fen); if (k && checkers(t, k, p.color).includes(sq)) out.unshift({ sq: k, type: 'k' }); }
  return out;
}
const kingSq = (fen, c) => { const m = readPlacement(fen); return Object.keys(m).find(s => m[s] === c + 'k'); };
function checkers(g, k, by) { // squares of the pieces giving check, found by removing the king's side to move
  const f = g.fen().split(' '); f[1] = by; f[3] = '-'; const map = readPlacement(f[0]), out = [];
  const [kx, ky] = sqXY(k), line = (dx, dy, ok) => { let x = kx + dx, y = ky + dy, n = 1; while (x >= 0 && y >= 0 && x < 8 && y < 8) { const s = xySq(x, y), p = map[s]; if (p) { if (p[0] === by && ok(p[1], n)) out.push(s); return; } x += dx; y += dy; n++; } };
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(dx, dy, t => t === 'r' || t === 'q');
  const pd = by === 'w' ? 1 : -1;
  for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) line(dx, dy, (t, n) => t === 'b' || t === 'q' || (t === 'p' && n === 1 && dy === pd));
  for (const [dx, dy] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) { const x = kx + dx, y = ky + dy; if (x >= 0 && y >= 0 && x < 8 && y < 8 && map[xySq(x, y)] === by + 'n') out.push(xySq(x, y)); }
  return out;
}
const names = l => { const t = l.map(p => PIECE_NAME[p.type]); return t.length < 2 ? t[0] : t.slice(0, -1).join(', ') + ' and ' + t.at(-1); };

// What the engine's best move is for.
function whyBest(fen, L) {
  const mv = sanLine(fen, L.pv, 5), m = mv[0]; if (!m) return '';
  if (L.mate > 0) return L.mate === 1 ? `${m.san} is checkmate.` : `${m.san} forces checkmate in ${L.mate}.`;
  const g = new Chess(fen); g.move(toMove(L.pv[0])); const hit = attacksFrom(g.fen(), m.to), gain = gainOf(fen, L.pv);
  if (hit.length > 1 && gain.pts > 0) return `${m.san} attacks the ${names(hit)} at the same time: a fork.`;
  if (gain.pts > 0 && m.captured) return `${m.san} wins ${gain.pts >= 1 ? plural(gain.pts, 'point') + ' of material' : 'material'}.`;
  if (gain.pts > 0) return `${m.san} wins material: ${numbered(fen, mv.slice(0, 5))}.`;
  if (/O-O/.test(m.san)) return `${m.san} brings the king to safety and a rook into play.`;
  const n = +fen.split(' ')[5];
  if (n < 12 && 'nb'.includes(m.piece) && /[18]/.test(m.from[1])) return `${m.san} brings out a new piece.`;
  if (n < 6 && m.piece === 'p' && /[de]/.test(m.to[0])) return `${m.san} takes space in the centre.`;
  return `${m.san} was the engine's choice: ${numbered(fen, mv.slice(0, 4))}.`;
}

const GRADES = {
  best: { t: 'Best move', s: '★' }, good: { t: 'Good move', s: '✓' }, book: { t: 'Opening move', s: '≡' },
  slip: { t: 'Inaccuracy', s: '?!' }, error: { t: 'Mistake', s: '?' }, blunder: { t: 'Blunder', s: '??' },
};
// before: engine lines for the position; after: lines for the position the move led to (opponent to move)
function judge(fen, uci, before, afterFen, after) {
  const B = before[0], g = new Chess(afterFen);
  const now = g.in_checkmate() ? 100000 : g.game_over() ? 0 : -scoreOf(after[0]);
  const was = Math.max(scoreOf(B), B?.pv[0] === uci ? now : -1e9), drop = Math.max(0, winPct(was) - winPct(now));
  const best = B?.pv[0] === uci;
  let grade = best || drop < 1 ? 'best' : drop < 5 ? 'good' : drop < 10 ? 'slip' : drop < 15 ? 'error' : 'blunder';
  if (g.in_checkmate()) grade = 'best';
  const missedMate = !best && B?.mate > 0 && B.mate <= 4 && now < 90000;
  if (missedMate && (grade === 'best' || grade === 'good')) grade = 'slip';
  return { grade, drop, now, best: B?.pv[0], acc: Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669)), text: explain(fen, uci, B, afterFen, after[0], grade, missedMate) };
}
function explain(fen, uci, B, afterFen, A, grade, missedMate) {
  const g = new Chess(afterFen), me = fen.split(' ')[1], opp = me === 'w' ? 'b' : 'w', san = sanOf(fen, uci);
  if (g.in_checkmate()) return 'Checkmate.';
  if (g.in_stalemate()) return grade === 'blunder' || grade === 'error' ? `Stalemate. ${side(opp)} has no legal move and is not in check, so the game is a draw.` : 'Stalemate: the game is drawn.';
  if (grade === 'best' || grade === 'good') return grade === 'best' && B ? (B.pv[0] === uci ? whyBest(fen, B) : `${san} is as good as anything here.`) : `${san} is sound. ${B ? whyBest(fen, B) : ''}`;
  let bad = '';
  if (A?.mate > 0) bad = A.mate === 1 ? `This allows checkmate at once with ${sanOf(afterFen, A.pv[0])}.` : `This lets ${side(opp)} force checkmate in ${A.mate}, starting with ${sanOf(afterFen, A.pv[0])}.`;
  else if (A) {
    const r = gainOf(afterFen, A.pv), m = r.mv[0];
    if (r.pts > 0 && m?.captured) bad = `${side(opp)} can answer ${m.san}, taking your ${PIECE_NAME[m.captured]} and coming out ${plural(r.pts, 'point')} ahead.`;
    else if (r.pts > 0 && m) { const h = new Chess(afterFen); h.move(toMove(A.pv[0])); const hit = attacksFrom(h.fen(), m.to); bad = hit.length > 1 ? `${side(opp)} can answer ${m.san}, forking your ${names(hit)}.` : `${side(opp)} can answer ${m.san} and win material: ${numbered(afterFen, r.mv.slice(0, 5))}.`; }
  }
  const good = B ? whyBest(fen, B) : '';
  if (missedMate) return `There was a faster finish. ${good}`;
  return [bad, good && (bad ? 'Better: ' : `This makes your position worse. Better: `) + good].filter(Boolean).join(' ') || 'This makes your position worse.';
}
