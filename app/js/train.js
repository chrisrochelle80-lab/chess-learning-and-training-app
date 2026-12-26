// Train: rated puzzles, themes, missed puzzles, rush, endgames, openings, board vision.
const THEME_TIP = { mateIn1: 'Look at every check first.', mateIn2: 'First move forces, second move mates.', mateIn3: 'Start with the most forcing checks.', hangingPiece: 'Something is attacked and not protected.', fork: 'One piece attacked two things.', pin: 'A piece could not move without exposing what stood behind it.', skewer: 'The valuable piece had to step aside and exposed another.', discoveredAttack: 'Moving one piece opened the line of another.', doubleCheck: 'Two checks at once: only the king can move.', backRankMate: 'The king had no escape square off the back rank.', smotheredMate: 'The king was boxed in by its own pieces.', trappedPiece: 'A piece ran out of safe squares.', deflection: 'A defender was dragged away from its job.', attraction: 'A piece was lured onto a bad square.', capturingDefender: 'The guard was removed first.', intermezzo: 'An in-between move came before the obvious one.', sacrifice: 'Something was given up to get more back.', promotion: 'A pawn made it to the end.', defensiveMove: 'The point was to hold everything together.', quietMove: 'No check, no capture, still decisive.', kingsideAttack: 'The pieces ganged up on the king.', rookEndgame: 'Rook endgame technique.', pawnEndgame: 'Kings and pawns only: count the moves.' };

view('train', el => {
  const due = dueNow().length, weak = Object.entries(S.themes).filter(([k, v]) => THEMES[k] && v[1] >= 4).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0], cell = (h, t, s) => `<a class="tile" href="#${h}" style="text-decoration:none;color:inherit"><b>${esc(t)}</b><span>${esc(s)}</span></a>`;
  el.innerHTML = `<section class="band deep"><h1>Train</h1><p>Your puzzle rating is ${S.rating}${S.rn < 10 ? '. It moves fast at first, then settles.' : '.'}</p><p style="margin-top:16px"><a class="btn wide" href="#puzzles">Solve puzzles</a></p>
    <div class="row" style="margin-top:10px"><a class="btn alt" href="#rush">3-minute rush</a><a class="btn alt" href="#puzzles--due">Missed ones: ${due} due</a></div></section>
    <section class="band"><div class="head"><h2>One idea at a time</h2></div>${weak ? `<p class="soft" style="margin-bottom:10px">Weakest so far: ${THEMES[weak[0]].toLowerCase()}, ${weak[1][0]} of ${weak[1][1]} solved.</p>` : ''}<div class="tiles">${Object.entries(THEMES).map(([k, n]) => cell('puzzles--' + k, n, S.themes[k] ? `${S.themes[k][0]} of ${S.themes[k][1]}` : 'New')).join('')}</div></section>
    <section class="band tint"><h2>Openings</h2><p class="soft">Learn a line move by move, then play it from memory.</p><ul class="list cols" style="margin-top:6px">${OPENINGS.map(o => { const d = o.lines.filter((_, i) => S.open[o.id + i]).length; return `<li><a class="item" href="#opening--${o.id}">${disc(o.me + 'p')}<span><b>${esc(o.name)}</b><span>${o.me === 'w' ? 'For White' : 'For Black'}</span></span><em>${d}/${o.lines.length}</em></a></li>`; }).join('')}</ul></section>
    <section class="band"><h2>Endgames</h2><p class="soft">Play them out against the full-strength engine.</p><ul class="list cols" style="margin-top:6px">${ENDGAMES.map(e => `<li><a class="item plain" href="#endgame--${e.id}"><span><b>${esc(e.name)}</b><span>${e.goal === 'win' ? 'Win it' : 'Hold the draw'}</span></span>${tick(S.eg[e.id])}</a></li>`).join('')}</ul></section>
    <section class="band tint"><h2>See the board</h2><div class="tiles" style="margin-top:12px">${cell('squares', 'Name that square', S.vis ? `Best: ${S.vis} in 30 seconds` : '30 seconds')}${cell('hops', 'Knight routes', 'Fewest jumps to the star')}</div></section>`;
});

// ---------- Puzzles
view('puzzles', (el, mode) => {
  const due = mode === 'due', theme = THEMES[mode] ? mode : null; let all, p, g, i, alive = true, lock = true, clean = true, scored, n = 0, solvedN = 0, delta = 0;
  titlebar(due ? 'Missed puzzles' : theme ? THEMES[theme] : 'Puzzles', 'train', String(S.rating));
  el.innerHTML = `<div class="desk"><div class="stagewrap" id="bd"></div><div class="panel"><div id="txt" class="task" aria-live="polite">Loading puzzles…</div><div id="fb" aria-live="polite"></div><div class="foot" id="ft"></div></div></div>`;
  const b = new Board($('#bd'), { targets: s => lock ? [] : targetsOf(g)(s), onMove: (x, y, k) => played(x + y + (k || '')) });
  const note = (h, bad) => { $('#fb').innerHTML = h ? `<div class="note ${bad ? 'bad' : ''}">${h}</div>` : ''; };
  const show = (x = {}) => b.set(g.fen(), { last: lastOf(g), check: checkSq(g), ...x });
  loadPuzzles().then(l => { all = l; if (alive) next(); }).catch(() => { if (alive) { $('#txt').textContent = 'The puzzles could not be loaded. Check your connection.'; $('#ft').innerHTML = '<button class="btn wide" id="rt">Try again</button>'; $('#rt').onclick = route; } });
  function choose() {
    if (due) { const d = dueNow(); return all.find(q => d.includes(q.id)); }
    const seen = new Set(S.seen), pool = all.filter(q => !seen.has(q.id) && (!theme || q.th.includes(theme))); const src = pool.length ? pool : all.filter(q => !theme || q.th.includes(theme));
    const goal = S.rating - 60 + (Math.random() - .5) * 160; return src.map(q => [Math.abs(q.r - goal) + Math.random() * 40, q]).sort((a, c) => a[0] - c[0]).slice(0, 8)[Math.floor(Math.random() * Math.min(8, src.length))][1];
  }
  async function next() {
    p = choose(); note(''); $('#ft').innerHTML = '';
    if (!p) { lock = true; b.set('8/8/8/8/8/8/8/8'); $('#txt').innerHTML = `<h2>${n ? 'All caught up' : 'Nothing due'}</h2><p style="margin-top:6px">Puzzles you miss come back here after a day, then at longer gaps until they stick.</p>`; $('#ft').innerHTML = '<a class="btn wide" href="#puzzles">Solve new puzzles</a>'; return; }
    g = new Chess(p.fen); i = 0; clean = true; scored = false; lock = true; delta = 0; const me = g.turn() === 'w' ? 'b' : 'w', id = p.id; b.setFlip(me === 'b');
    b.set(g.fen(), { still: true }); $('#txt').innerHTML = `<b>${side(me)} to move.</b> ${theme?.startsWith('mateIn') ? `Find ${THEMES[theme].toLowerCase()}.` : 'Find the best move.'}`; help();
    await wait(650); if (!alive || p.id !== id) return; const m = g.move(toMove(p.moves[i++])); Sound.forMove(m); lock = false; show();
  }
  function score(won) {
    if (scored) return; scored = true; n++; if (won) solvedN++;
    if (!due) delta = rate(p.r, won); S.seen.push(p.id); if (S.seen.length > 2500) S.seen.shift(); reviewed(p.id, won); setSide(String(S.rating));
    for (const t of p.th) if (THEMES[t]) { const c = S.themes[t] ||= [0, 0]; c[1]++; if (won) c[0]++; } logDay(1); Store.save();
  }
  let hinted = 0; function help() { hinted = 0; $('#ft').innerHTML = `<div class="tools"><button id="hi">${icon('bulb')}Hint</button><button id="an">${icon('eye')}Show the move</button></div>`; $('#hi').onclick = () => { if (lock) return; clean = false; score(false); const u = p.moves[i]; b.decorate({ marks: { [u.slice(0, 2)]: 'hint' } }); note('<p>This piece moves.</p>'); }; $('#an').onclick = async () => { if (lock) return; clean = false; score(false); const u = p.moves[i]; lock = true; b.decorate({ arrows: [[u.slice(0, 2), u.slice(2, 4), 'hint']] }); await wait(900); if (alive) { lock = false; advance(u); } }; }
  function played(u) {
    const want = p.moves[i], h = new Chess(g.fen()), m = h.move(toMove(u)); if (!m) return false;
    if (u === want || h.in_checkmate()) return advance(u);
    clean = false; score(false); lock = true; b.set(h.fen(), { last: [m.from, m.to] }); Sound.bad(); note(`<p><b>${esc(m.san)} is not it.</b> Try again, or take a hint.</p>`, true); const id = p.id;
    setTimeout(() => { if (alive && p.id === id) { lock = false; show(); } }, 700);
  }
  async function advance(u) {
    const m = g.move(toMove(u)), id = p.id; i++; Sound.forMove(m); show(); note('');
    if (i >= p.moves.length || g.in_checkmate()) return done();
    lock = true; await wait(450); if (!alive || p.id !== id) return; const r = g.move(toMove(p.moves[i++])); Sound.forMove(r); lock = false; show(); note('<p>Good. Keep going.</p>');
  }
  function done() {
    lock = true; score(clean); clean ? Sound.good() : 0; const t = p.th.filter(k => THEMES[k]), k = theme || t.find(x => THEME_TIP[x] && !/^mateIn/.test(x) && x !== 'kingsideAttack') || t[0];
    note(`<p><b>${clean ? 'Solved.' : 'Got there. This one will come back tomorrow.'}</b>${delta ? ` ${delta > 0 ? '+' : '−'}${Math.abs(delta)}` : ''}</p><p>${esc(k ? `${THEMES[k]}: ${THEME_TIP[k]}` : '')}</p><p class="soft">Puzzle rating ${p.r}. ${solvedN} of ${n} right this session.</p>`);
    $('#ft').innerHTML = `<button class="btn wide" id="nx">Next puzzle</button><button class="btn alt wide" id="xp">Explore this position</button>`; $('#nx').onclick = next; $('#nx').focus({ preventScroll: true });
    $('#xp').onclick = () => { exploreFrom = { fen: p.fen, moves: [p.moves[0]], flip: b.flip }; go('explore'); };
  }
  return () => { alive = false; };
});

view('rush', el => {
  let all, p, g, i, alive = true, lock = true, score = 0, miss = 0, end = 0, tick, last = new Set();
  titlebar('3-minute rush', 'train', '3:00');
  el.innerHTML = `<div class="desk"><div class="stagewrap" id="bd"></div><div class="panel"><div id="txt" class="task"></div><div class="foot" id="ft"></div></div></div>`;
  const b = new Board($('#bd'), { targets: s => lock ? [] : targetsOf(g)(s), onMove: (x, y, k) => played(x + y + (k || '')) });
  b.set(START); $('#txt').innerHTML = `<h2>As many as you can</h2><p style="margin-top:6px">Puzzles get harder as you go. Three misses and it is over.${S.rush ? ` Your best is ${S.rush}.` : ''}</p>`; $('#ft').innerHTML = '<button class="btn wide" id="st" disabled>Loading…</button>';
  loadPuzzles().then(l => { all = l; if (!alive) return; $('#st').disabled = false; $('#st').textContent = 'Start'; $('#st').onclick = start; }).catch(() => { if (alive) $('#st').textContent = 'Could not load the puzzles'; });
  const status = () => { $('#txt').innerHTML = `<div class="stats"><div><b>${score}</b><span class="soft">solved</span></div><div><b>${miss}/3</b><span class="soft">misses</span></div><div><b>${side(b.flip ? 'b' : 'w')}</b><span class="soft">to move</span></div></div>`; };
  function start() { score = miss = 0; end = Date.now() + 180000; $('#ft').innerHTML = ''; tick = setInterval(() => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setSide(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); if (!s) stop(); }, 250); next(); }
  function next() { const r = Math.min(2200, 420 + score * 45), near = all.filter(q => Math.abs(q.r - r) < 70 && !last.has(q.id)); p = near[Math.floor(Math.random() * near.length)] || all[0]; last.add(p.id); g = new Chess(p.fen); b.setFlip(g.turn() === 'w'); b.set(p.fen, { still: true }); status(); lock = true; const id = p.id; setTimeout(() => { if (!alive || !end || p.id !== id) return; g.move(toMove(p.moves[0])); i = 1; lock = false; b.set(g.fen(), { last: lastOf(g), check: checkSq(g) }); }, 260); }
  function played(u) {
    const h = new Chess(g.fen()), m = h.move(toMove(u)); if (!m) return false;
    if (u !== p.moves[i] && !h.in_checkmate()) { miss++; Sound.bad(); flash(b); reviewed(p.id, false); lock = true; b.set(h.fen(), { last: [m.from, m.to] }); status(); return miss >= 3 ? stop() : setTimeout(() => alive && end && next(), 450); }
    g.move(toMove(u)); i++; Sound.forMove(m); b.set(g.fen(), { last: lastOf(g), check: checkSq(g) });
    if (i >= p.moves.length || g.in_checkmate()) { score++; status(); lock = true; return setTimeout(() => alive && end && next(), 260); }
    lock = true; const id = p.id; setTimeout(() => { if (!alive || !end || p.id !== id) return; g.move(toMove(p.moves[i++])); lock = false; b.set(g.fen(), { last: lastOf(g), check: checkSq(g) }); }, 260);
  }
  function stop() { if (!end) return; end = 0; clearInterval(tick); lock = true; const best = score > S.rush; if (best) S.rush = score; if (score + miss) logDay(1); Store.save(); if (score) Sound.good(); $('#txt').innerHTML = `<p class="big">${score}</p><p style="margin-top:6px">${best ? 'A new best.' : `Your best is ${S.rush}.`} ${miss ? 'The ones you missed will be waiting under Missed ones tomorrow.' : ''}</p>`; $('#ft').innerHTML = '<button class="btn wide" id="st">Go again</button><a class="btn alt wide" href="#train">Done</a>'; $('#st').onclick = start; }
  return () => { alive = false; end = 0; clearInterval(tick); };
});

// ---------- Openings
view('opening', (el, id) => {
  const [oid, li, md] = id.split('--'), O = OPENINGS.find(o => o.id === oid); if (!O) return go('train');
  if (li == null) {
    titlebar(O.name, 'train');
    el.innerHTML = `<div class="desk"><div class="stagewrap" id="bd"></div><div class="panel"><p class="task">${esc(O.about)}</p><ul class="list">${O.lines.map((l, i) => `<li style="padding:12px 0"><div class="head" style="margin-bottom:8px"><h3>${esc(l.name)}</h3><span class="soft">${S.open[O.id + i] ? `Recalled ${S.open[O.id + i]}×` : 'New'}</span></div><div class="row"><a class="btn" href="#opening--${O.id}--${i}--learn">Learn it</a><a class="btn alt" href="#opening--${O.id}--${i}--test">From memory</a></div></li>`).join('')}</ul></div></div>`;
    const b = new Board($('#bd'), {}), g = new Chess(); b.el.classList.add('still'); O.lines[0].m.split(' ').forEach(m => g.move(m)); b.setFlip(O.me === 'b'); b.set(g.fen(), { last: lastOf(g) }); return;
  }
  const line = O.lines[+li], M = line?.m.split(' '); if (!line) return go('opening--' + oid);
  const learn = md === 'learn', g = new Chess(); let alive = true, lock = true, slips = 0;
  titlebar(line.name, 'opening--' + oid);
  el.innerHTML = `<div class="desk"><div class="stagewrap" id="bd"></div><div class="panel"><div class="moves one" id="mv"></div><div id="txt" class="task" aria-live="polite"></div><div id="fb"></div><div class="foot" id="ft"></div></div></div>`;
  const b = new Board($('#bd'), { targets: s => lock ? [] : targetsOf(g, O.me)(s), onMove: (x, y, k) => played({ from: x, to: y, promotion: k || 'q' }) }); b.setFlip(O.me === 'b');
  const want = () => { const h = new Chess(g.fen()); return h.move(M[g.history().length]); }, arrow = () => { const m = want(); return [[m.from, m.to, 'hint']]; };
  const show = (x = {}) => { b.set(g.fen(), { last: lastOf(g), check: checkSq(g), ...x }); const h = g.history(); $('#mv').innerHTML = h.length ? movesHTML(h, h.length - 1) : ''; $$('#mv button').forEach(q => q.disabled = true); showCurrent($('#mv')); setSide(`${Math.ceil(h.length / 2)}/${Math.ceil(M.length / 2)}`); };
  const note = (t, bad) => { $('#fb').innerHTML = t ? `<div class="note ${bad ? 'bad' : ''}"><p>${esc(t)}</p></div>` : ''; };
  async function turn() {
    const n = g.history().length; if (n >= M.length) return done();
    if (g.turn() !== O.me) { lock = true; await wait(n ? 500 : 350); if (!alive) return; const m = g.move(M[n]); Sound.forMove(m); show(); return turn(); }
    lock = false; show(learn ? { arrows: arrow() } : {}); if (learn) { $('#txt').innerHTML = `<b>${esc(want().san)}.</b> ${esc(line.n[n] || '')}`; } else $('#txt').textContent = 'Your move.';
    $('#ft').innerHTML = learn ? '' : `<button class="btn alt wide" id="hp">Show the move</button>`; const h = $('#hp'); if (h) h.onclick = () => { slips++; b.decorate({ arrows: arrow() }); note(line.n[n] || ''); };
  }
  function played(mv) {
    const w = want(); if (mv.from !== w.from || mv.to !== w.to) { slips++; Sound.bad(); flash(b); const h = new Chess(g.fen()), m = h.move(mv); if (!learn) b.decorate({ arrows: arrow() }); note(learn ? `Follow the arrow: ${w.san}.` : `${m ? m.san : 'That'} is not this line. Here it is ${w.san}. ${line.n[g.history().length] || ''}`, true); return false; }
    const m = g.move(mv); Sound.forMove(m); note(''); lock = true; show(); turn();
  }
  function done() {
    lock = true; show(); Sound.good(); const key = O.id + li; if (!learn && !slips) S.open[key] = (S.open[key] || 0) + 1; logDay(0); Store.save();
    $('#txt').innerHTML = learn ? `<h2>That is the line</h2><p style="margin-top:6px">Now see how much stuck.</p>` : slips ? `<h2>${slips} to fix</h2><p style="margin-top:6px">Go again until it is clean. It gets quicker every time.</p>` : '<h2>Clean run</h2><p style="margin-top:6px">In a real game your opponent will leave the line sooner or later. Then use the ideas: develop, castle, watch the centre.</p>';
    $('#ft').innerHTML = `<a class="btn wide" href="#opening--${oid}--${li}--test" id="ag">${learn ? 'Play it from memory' : 'Again'}</a><button class="btn alt wide" id="pf">Play on from here against ${suggested().name}</button><a class="btn alt wide" href="#opening--${oid}">Done</a>`;
    if (!learn) $('#ag').onclick = e => { e.preventDefault(); route(); };
    $('#pf').onclick = () => { Store.current = newGame({ rival: suggested().id, me: O.me, moves: g.history({ verbose: true }).map(uciOf) }); go('game'); };
  }
  show(); turn(); return () => { alive = false; };
});

// ---------- Endgames
view('endgame', (el, id) => {
  const E = ENDGAMES.find(e => e.id === id); if (!E) return go('train');
  const me = E.f.split(' ')[1]; let g = new Chess(E.f), alive = true, lock = false, n = 0, turnId = 0;
  titlebar(E.name, 'train');
  el.innerHTML = `<div class="desk"><div class="stagewrap" id="bd"></div><div class="panel"><p class="task"><b>${E.goal === 'win' ? 'Win this' : 'Hold the draw'} as ${side(me)}.</b> ${esc(E.tip)}</p><div id="fb" aria-live="polite"></div><div class="foot" id="ft"></div></div></div>`;
  const b = new Board($('#bd'), { targets: s => lock ? [] : targetsOf(g, me)(s), onMove: (x, y, k) => play(x + y + (k || '')) }); b.setFlip(me === 'b');
  const show = (x = {}) => { b.set(g.fen(), { last: lastOf(g), check: checkSq(g), ...x }); setSide(E.goal === 'draw' ? `${n}/${E.hold}` : `Move ${n + 1}`); };
  const note = (h, bad) => { $('#fb').innerHTML = h ? `<div class="note ${bad ? 'bad' : ''}"><p>${h}</p></div>` : ''; };
  const tools = () => { $('#ft').innerHTML = `<div class="tools"><button id="hi">${icon('bulb')}Hint</button><button id="un">${icon('undo')}Take back</button><button id="rs">${icon('again')}Restart</button></div>`; $('#rs').onclick = restart; $('#un').onclick = () => { if (lock || !n) return; g.undo(); g.undo(); n--; note(''); show(); }; $('#hi').onclick = async () => { if (lock) return; const f = g.fen(), L = (await Engine.analyse(f, { depth: 18, ms: 900 }))[0]; if (alive && L && g.fen() === f) b.decorate({ arrows: [[L.pv[0].slice(0, 2), L.pv[0].slice(2, 4), 'hint']] }); }; };
  const restart = () => { turnId++; Engine.clear(); g = new Chess(E.f); n = 0; lock = false; note(''); show(); tools(); };
  function finish(ok, t) { lock = true; ok ? Sound.good() : Sound.bad(); if (ok) { S.eg[E.id] = 1; logDay(1); Store.save(); } note(`<b>${t}</b>`, !ok); const i = ENDGAMES.indexOf(E), x = ENDGAMES[i + 1]; $('#ft').innerHTML = `<button class="btn wide" id="rs">${ok ? 'Do it again' : 'Try again'}</button>${ok && x ? `<a class="btn alt wide" href="#endgame--${x.id}">Next: ${esc(x.name)}</a>` : ''}<a class="btn alt wide" href="#train">Done</a>`; $('#rs').onclick = restart; }
  function state() { // null while the exercise goes on
    if (g.in_checkmate()) return g.turn() !== me ? finish(true, 'Checkmate. Well done.') || 1 : finish(false, 'You were checkmated.') || 1;
    if (g.game_over()) return E.goal === 'draw' ? finish(true, 'Draw. You held it.') || 1 : finish(false, g.in_stalemate() ? 'Stalemate: the win slipped into a draw.' : 'It ended in a draw. The win was there.') || 1;
    if (E.goal === 'draw' && n >= E.hold) return finish(true, `You held for ${n} moves. That is a draw.`) || 1;
    if (E.goal === 'win' && n >= E.max) return finish(false, `More than ${E.max} moves. Use the tip and try a more direct route.`) || 1;
    return null;
  }
  async function play(u) {
    const m = g.move(toMove(u)); if (!m) return false; Sound.forMove(m); n++; lock = true; note(''); show(); if (state()) return; const k = ++turnId;
    const L = (await Engine.analyse(g.fen(), { depth: 18, ms: 700 }))[0]; if (!alive || k !== turnId || !L) return;
    const v = -scoreOf(L), lost = E.goal === 'draw' ? v < -250 : v < 60; await wait(300); if (!alive || k !== turnId) return;
    const r = g.move(toMove(L.pv[0])); Sound.forMove(r); lock = false; show(); if (state()) return;
    if (lost) note(E.goal === 'draw' ? `${esc(m.san)} lets the win in. Take back and look for another square.` : `${esc(m.san)} throws the win away. Take back and try again.`, true);
  }
  Engine.start(); show(); tools(); return () => { alive = false; Engine.clear(); };
});

// ---------- Seeing the board
view('squares', el => {
  let alive = true, end = 0, tick, want, score = 0, black = false; titlebar('Name that square', 'train', '0:30');
  el.innerHTML = `<div class="desk"><div class="stagewrap" id="bd"></div><div class="panel"><div id="txt" class="task" aria-live="assertive"><h2>Tap the square you are told</h2><p style="margin-top:6px">Thirty seconds. Knowing squares by name makes every lesson and book easier.${S.vis ? ` Your best is ${S.vis}.` : ''}</p></div><div class="foot" id="ft"></div></div></div>`;
  const b = new Board($('#bd'), { onTap: s => { if (!end) return; if (s === want) { score++; Sound.move(); b.decorate({ marks: { [s]: 'good' } }); next(); } else { Sound.bad(); b.decorate({ marks: { [s]: 'bad' } }); $('#say').textContent = `That was ${s}.`; } } }); b.set('8/8/8/8/8/8/8/8');
  const ready = () => { $('#ft').innerHTML = `<div class="seg" role="radiogroup" aria-label="Side"><button role="radio" data-k="w" aria-checked="${!black}">White's side</button><button role="radio" data-k="b" aria-checked="${black}">Black's side</button></div><button class="btn wide" id="st">Start</button>`; $('#ft .seg').onclick = e => { const x = e.target.closest('button'); if (x) { black = x.dataset.k === 'b'; b.setFlip(black); ready(); } }; $('#st').onclick = start; };
  const next = () => { let q; do q = xySq(Math.floor(Math.random() * 8), Math.floor(Math.random() * 8)); while (q === want); want = q; $('#txt').innerHTML = `<p class="big">${q}</p><p class="soft" id="say">${score} so far</p>`; };
  function start() { score = 0; end = Date.now() + 30000; $('#ft').innerHTML = ''; b.el.classList.add('nolabels'); $('.b-coords', b.el).style.display = 'none'; next(); tick = setInterval(() => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setSide('0:' + String(s).padStart(2, '0')); if (!s) { clearInterval(tick); end = 0; $('.b-coords', b.el).style.display = ''; b.decorate({ marks: {} }); const best = score > S.vis; if (best) S.vis = score; logDay(1); Store.save(); Sound.good(); $('#txt').innerHTML = `<p class="big">${score}</p><p>${best ? 'A new best.' : `Your best is ${S.vis}.`}</p>`; ready(); } }, 200); }
  ready(); return () => { alive = false; end = 0; clearInterval(tick); };
});
view('hops', el => {
  let at, goal, par, n, run = 0; titlebar('Knight routes', 'train');
  el.innerHTML = `<div class="desk"><div class="stagewrap" id="bd"></div><div class="panel"><div id="txt" class="task" aria-live="polite"></div><div class="foot" id="ft"></div></div></div>`;
  const b = new Board($('#bd'), { targets: s => s === at && n >= 0 ? starReach(b.pos, s) : [], onMove: (x, y) => { at = y; n++; Sound.move(); draw([x, y]); if (y === goal) win(); } });
  const draw = l => b.set(placement({ [at]: 'wn' }), { last: l || [], stars: at === goal ? [] : [goal] });
  function fresh() { const r = () => xySq(Math.floor(Math.random() * 8), Math.floor(Math.random() * 8)); do { at = r(); goal = r(); } while (at === goal); par = starPar({ f: placement({ [at]: 'wn' }), stars: [goal] }); n = 0; const from = at; draw(); $('#txt').innerHTML = `<b>Reach the star in ${par} ${par === 1 ? 'jump' : 'jumps'}.</b> ${run ? `${run} in a row.` : ''}`; $('#ft').innerHTML = '<button class="btn alt wide" id="rs">Start over</button>'; $('#rs').onclick = () => { at = from; n = 0; draw(); }; }
  function win() { const ok = n <= par; ok ? run++ : run = 0; Sound.good(); $('#txt').innerHTML = `<b>${ok ? 'Fewest possible.' : `${n} jumps. ${par} would do.`}</b> ${run > 1 ? `${run} in a row.` : ''}`; n = -99; $('#ft').innerHTML = '<button class="btn wide" id="nx">Another</button>'; $('#nx').onclick = fresh; if (run % 5 === 0 && run) { logDay(1); Store.save(); } }
  fresh();
});
