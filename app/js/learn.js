// Lessons: the course list, the lesson player, the glossary.
const nextLesson = () => LESSONS.find(l => !S.lessons[l.id]) || null;
const lessonDone = c => LESSONS.filter(l => l.ch === c && S.lessons[l.id]).length;

view('learn', el => {
  const n = nextLesson(), done = Object.keys(S.lessons).filter(k => LESSONS.some(l => l.id === k)).length;
  el.innerHTML = `<section class="band deep"><h1>Learn</h1><p>${done} of ${LESSONS.length} lessons done. Start at the top, or open anything you like.</p>
    ${n ? `<p style="margin-top:16px"><a class="btn" href="#lesson--${n.id}">${done ? 'Continue' : 'Start'}: ${esc(n.name)}</a></p>` : ''}</section>` +
    CHAPTERS.map((c, i) => { const ls = LESSONS.filter(l => l.ch === c.id), d = lessonDone(c.id); return `<section class="band ${i % 2 ? 'tint' : ''}"><div class="head"><h2>${esc(c.name)}</h2><span class="soft">${d} of ${ls.length}</span></div><p class="soft">${esc(c.about)}</p>
      <ul class="list cols" style="margin-top:8px">${ls.map(l => `<li><a class="item plain" href="#lesson--${l.id}"><b>${esc(l.name)}</b>${tick(S.lessons[l.id])}</a></li>`).join('')}</ul></section>`; }).join('') +
    `<section class="band tint"><h2>Chess words</h2><p class="soft">Luft, zugzwang, fianchetto: ${GLOSSARY.length} terms in plain English.</p><p style="margin-top:12px"><a class="btn alt" href="#words">Open the glossary</a></p></section>`;
});

view('words', el => {
  titlebar('Chess words', 'learn');
  el.innerHTML = `<section class="band"><label class="soft" for="gq">Look up a term you have heard</label><input id="gq" type="search" autocomplete="off" placeholder="fork, luft, zugzwang…" style="margin-top:6px"><dl class="cols" id="gl"></dl></section>`;
  const draw = () => { const q = $('#gq').value.trim().toLowerCase(); const l = GLOSSARY.filter(g => !q || g[0].toLowerCase().includes(q) || (q.length > 2 && g[1].toLowerCase().includes(q))); $('#gl').innerHTML = l.map(g => `<div><dt>${esc(g[0])}</dt><dd>${esc(g[1])}</dd></div>`).join('') || '<p class="soft">No match. Try another spelling.</p>'; };
  $('#gq').oninput = draw; draw();
});

view('lesson', (el, id) => {
  const L = LESSONS.find(l => l.id === id); if (!L) return go('learn');
  let steps = L.steps.slice(), at = 0, alive = true, g = null, lock = false, state = {};
  titlebar(L.name, 'learn');
  el.innerHTML = `<div class="desk"><div class="steps" id="bars"></div><div class="stagewrap" id="bd" style="margin-top:10px"></div><div class="panel"><div id="txt" class="task" aria-live="polite"></div><div id="fb"></div><div class="foot" id="ft"></div></div></div>`;
  const b = new Board($('#bd'), {
    targets: s => lock ? [] : state.kind === 'stars' ? (s === state.at ? starReach(b.pos, s) : []) : (state.kind === 'line' || state.kind === 'mate') && g ? targetsOf(g)(s) : [],
    onMove: (a, c, p) => played(a, c, p), onTap: s => state.kind === 'tap' && !lock ? tapped(s) : false,
  });
  const say = (t, bad) => { $('#fb').innerHTML = t ? `<div class="note ${bad ? 'bad' : ''}"><p>${t}</p></div>` : ''; };
  const foot = h => { $('#ft').innerHTML = h; };
  const progress = () => { $('#bars').innerHTML = steps.map((_, i) => `<i class="${i < at ? 'on' : ''}"></i>`).join(''); setSide(`${Math.min(at + 1, steps.length)}/${steps.length}`); };
  const show = (x = {}) => b.set(g ? g.fen() : state.s.f, { last: g ? lastOf(g) : [], check: g ? checkSq(g) : null, ...x });
  const nextBtn = (t = 'Next') => { foot(`<button class="btn wide" id="nx">${t}</button>`); $('#nx').onclick = () => { at++; step(); }; };
  function solved(ok) { lock = true; Sound.good(); say(`<b>${icon2('check')}</b> ${esc(ok || 'Correct.')}`); nextBtn(at === steps.length - 1 ? 'Finish lesson' : 'Next'); }
  function helpBtn(fn) { foot(`<button class="btn alt wide" id="hp">Show me</button>`); $('#hp').onclick = fn; }

  async function step() {
    if (at >= steps.length) return finish();
    const s = steps[at]; g = null; lock = false; state = { s, kind: s.real ? 'real' : s.tap ? 'tap' : s.stars ? 'stars' : s.L ? 'line' : s.mate ? 'mate' : s.opts ? 'ask' : 'say' };
    progress(); say(''); $('#txt').textContent = s.t || ''; foot('');
    b.setFlip(!!s.f && s.f.split(' ')[1] === 'b' && !!(s.L || s.mate));
    $('#bd').hidden = !s.f && !s.real; b.el.classList.toggle('still', state.kind === 'say' || state.kind === 'ask');
    if (s.real) return real(s);
    const marks = Object.fromEntries((s.hl || []).map(q => [q, 'hl'])), arrows = (s.ar || []).map(a => [a.slice(0, 2), a.slice(2), 'hint']);
    if (state.kind === 'say') { b.set(s.f, { marks, arrows }); nextBtn(at === steps.length - 1 ? 'Finish lesson' : 'Next'); }
    if (state.kind === 'ask') {
      if (s.f) b.set(s.f, { marks, arrows });
      foot(`<div class="opts">${s.opts.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`);
      $$('.opt').forEach(o => o.onclick = () => { if (lock) return; const right = +o.dataset.i === s.a; o.classList.add(right ? 'right' : 'wrong'); if (!right) { Sound.bad(); o.disabled = true; say('Not that one. Look again.', true); return; } lock = true; Sound.good(); say(esc(s.ok)); const n = document.createElement('button'); n.className = 'btn wide'; n.textContent = at === steps.length - 1 ? 'Finish lesson' : 'Next'; n.onclick = () => { at++; step(); }; $('#ft').innerHTML = ''; $('#ft').append(n); });
    }
    if (state.kind === 'tap') { state.got = []; b.set(s.f, { marks }); helpBtn(() => { b.decorate({ marks: { ...b.marks, ...Object.fromEntries(s.tap.map(q => [q, 'good'])) } }); solved(s.ok); }); }
    if (state.kind === 'stars') starStart();
    if (state.kind === 'line') {
      g = new Chess(s.f); state.ply = s.L.split(' '); state.i = 0; show();
      helpBtn(() => { const u = state.ply[state.i].split('|')[0]; b.decorate({ arrows: [[u.slice(0, 2), u.slice(2, 4), 'hint']] }); say('Follow the arrow.'); });
    }
    if (state.kind === 'mate') { g = new Chess(s.f); state.left = s.mate; show(); helpBtn(() => { const m = mateIn(g, state.left); b.decorate({ arrows: [[m.from, m.to, 'hint']] }); say('Follow the arrow.'); }); }
  }
  function tapped(q) {
    const s = state.s;
    if (s.tap.includes(q)) {
      if (!state.got.includes(q)) state.got.push(q); b.decorate({ marks: { ...b.marks, [q]: 'good' } }); Sound.move();
      if (state.got.length === s.tap.length) solved(s.ok); else say(`${state.got.length} of ${s.tap.length} found.`);
    } else { Sound.bad(); const old = b.marks; b.decorate({ marks: { ...old, [q]: 'bad' } }); say(`That is ${q}. ${s.tap.length > 1 ? 'Not one of them.' : 'Try again.'}`, true); setTimeout(() => alive && state.s === s && !lock && b.decorate({ marks: old }), 700); }
  }
  function starStart() { const s = state.s; state.at = starPiece(s); state.left = s.stars.slice(); state.n = 0; b.set(s.f, { stars: state.left }); b.o.noPromo = true; foot(`<button class="btn alt wide" id="rs">Start over</button>`); $('#rs').onclick = () => { lock = false; say(''); starStart(); }; }
  function played(a, c, p) {
    const s = state.s;
    if (state.kind === 'stars') {
      const row = { ...b.pos }; row[c] = row[a]; delete row[a]; state.at = c; state.n++; state.left = state.left.filter(q => q !== c); Sound.move();
      b.set(placement(row), { last: [a, c], stars: state.left });
      if (!state.left.length) { if (state.n <= s.par) solved(`Done in ${state.n}. That is the fewest possible.`); else { solved(`Done in ${state.n} moves. It can be done in ${s.par}.`); const r = document.createElement('button'); r.className = 'btn alt wide'; r.textContent = 'Try for ' + s.par; r.onclick = () => { lock = false; say(''); starStart(); }; $('#ft').prepend(r); } }
      return;
    }
    const uci = a + c + (p || ''), before = g.fen();
    if (state.kind === 'mate') {
      const m = g.move(toMove(uci)); if (!m) return false; Sound.forMove(m);
      if (g.in_checkmate()) { show(); return solved(s.ok); }
      const holds = state.left > 1 && !g.game_over() && allLose(g, state.left - 1);
      if (!holds) { const stale = g.in_stalemate(); show(); lock = true; say(stale ? 'Stalemate! No legal move and no check, so it is a draw.' : state.left === 1 ? 'Not checkmate: the king has a way out. Try again.' : `That lets the king slip away. There is a faster way.`, true); Sound.bad(); return setTimeout(() => { if (!alive || state.s !== s) return; g.undo(); lock = false; show(); }, 1300); }
      state.left--; show(); lock = true;
      return setTimeout(() => { if (!alive || state.s !== s) return; const r = toughest(g, state.left); g.move(r.san); Sound.forMove(r); lock = false; show(); say(state.left === 1 ? 'Good. Now finish it.' : `Good. ${state.left} moves to go.`); }, 550);
    }
    const want = state.ply[state.i].split('|');
    if (!want.includes(uci)) {
      const alt = state.i === 0 && (s.alt || '').split(' ').includes(uci), m = g.move(toMove(uci)); if (!m) return false;
      show(); lock = true; Sound.bad(); say(alt ? `${m.san} is a decent move too. The lesson is after something else here.` : `Not ${m.san}. Try again.`, !alt);
      if (!alt) reason(before, uci, s);
      return setTimeout(() => { if (!alive || state.s !== s) return; g.undo(); lock = false; show(); }, 1100);
    }
    const m = g.move(toMove(uci)); Sound.forMove(m); say(''); state.i++; show();
    if (state.i >= state.ply.length) return solved(s.ok);
    lock = true;
    setTimeout(() => { if (!alive || state.s !== s) return; const r = g.move(toMove(state.ply[state.i++].split('|')[0])); Sound.forMove(r); lock = false; show(); if (state.i >= state.ply.length) solved(s.ok); else say('Good. Keep going.'); }, 550);
  }
  // For a wrong answer, let the engine say what is wrong with it, or admit that it was fine too.
  async function reason(fen, uci, s) {
    const f2 = (() => { const h = new Chess(fen); h.move(toMove(uci)); return h.fen(); })();
    const [x, y] = await Promise.all([Engine.analyse(fen, { depth: 11, ms: 500 }), Engine.analyse(f2, { depth: 11, ms: 500 })]);
    if (!alive || state.s !== s || !x.length || !y.length || state.i !== 0) return;
    const r = judge(fen, uci, x, f2, y), san = sanOf(fen, uci);
    if (r.grade === 'best' || r.grade === 'good') say(`${esc(san)} is playable, but the lesson is after something else here. Try again.`);
    else { const why = r.text.split(' Better: ')[0]; if (why.length < 170) say(`Not ${esc(san)}. ${esc(why)}`, true); }
  }
  async function real(s) { // swap this step for real puzzles
    $('#txt').textContent = 'Finding positions from real games…';
    try {
      const all = await loadPuzzles(); if (!alive) return;
      const easy = all.filter(p => p.th.includes(s.real)).slice(0, 60), pick = [];
      while (pick.length < s.n && easy.length) pick.push(easy.splice(Math.floor(Math.random() * easy.length), 1)[0]);
      pick.sort((x, y) => x.r - y.r);
      steps.splice(at, 1, ...pick.map((p, i) => { const h = new Chess(p.fen), m = h.move(toMove(p.moves[0])); const w = h.turn() === 'w' ? 'White' : 'Black'; return { t: `${i ? '' : (s.t ? s.t + ' ' : 'Now from real games. ')}${w} to move${/^mateIn/.test(p.th.find(t => t.startsWith('mateIn')) || '') ? ': find checkmate' : ''}.`, f: h.fen(), L: p.moves.slice(1).join(' '), ok: `${THEMES[s.real]}. ${w} is winning.`, pz: 1 }; }));
      step();
    } catch { steps.splice(at, 1); toast('Could not load the practice positions'); step(); }
  }
  function finish() {
    const first = !S.lessons[L.id]; S.lessons[L.id] ||= Date.now(); if (first || !activeOn(dayKey())) logDay(0); Store.save(); Sound.good();
    const n = LESSONS[LESSONS.indexOf(L) + 1]; state = { kind: 'end' }; g = null; at = steps.length; progress(); setSide('');
    $('#bd').hidden = false; b.el.classList.add('still'); say(''); $('#txt').innerHTML = `<h2>Lesson done</h2><p style="margin-top:6px">${n ? `Next up: ${esc(n.name)}.` : 'That was the last one. The rest is practice.'}</p>`;
    const drill = { ladder: 'e-ladder', queenmate: 'e-queen', rookmate: 'e-rook', kingpawn: 'e-pawn', rookend: 'e-luc', passed: 'e-out' }[L.id];
    foot(`${n ? `<a class="btn wide" href="#lesson--${n.id}">Next lesson</a>` : '<a class="btn wide" href="#train">Go to Train</a>'}${drill ? `<a class="btn alt wide" href="#endgame--${drill}">Practise this against the engine</a>` : ''}<a class="btn alt wide" href="#learn">All lessons</a>`);
  }
  step();
  return () => { alive = false; Engine.clear(); };
});
const icon2 = n => `<svg viewBox="0 0 24 24" width="20" height="20" style="vertical-align:-4px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
function placement(map) { let o = ''; for (let y = 0; y < 8; y++) { let n = 0; for (let x = 0; x < 8; x++) { const p = map[xySq(x, y)]; if (!p) { n++; continue; } if (n) { o += n; n = 0; } o += p[0] === 'w' ? p[1].toUpperCase() : p[1]; } if (n) o += n; if (y < 7) o += '/'; } return o; }
