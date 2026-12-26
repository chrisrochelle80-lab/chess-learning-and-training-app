// Play: choose an opponent, play with a coach, two players on one phone.
const rivalOf = id => RIVALS.find(r => r.id === id);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const newGame = o => ({ id: uid(), t: Date.now(), rival: 'pip', me: 'w', fen: START, moves: [], result: null, coach: S.set.coach, grades: {}, ...o });
function replay(rec, n = rec.moves.length) { const g = new Chess(rec.fen); for (const u of rec.moves.slice(0, n)) if (!g.move(toMove(u))) break; return g; }
const outcome = rec => rec.result == null ? 'Unfinished' : rec.rival === 'duo' || rec.rival === 'import' ? { w: 'White won', b: 'Black won', d: 'Draw' }[rec.result] : rec.result === 'd' ? 'Draw' : rec.result === rec.me ? 'You won' : 'You lost';
const foe = rec => rec.rival === 'duo' ? 'Two players' : rec.rival === 'import' ? (rec.title || 'Imported game') : rivalOf(rec.rival)?.name || 'Opponent';
const suggested = () => { const i = RIVALS.findIndex(r => !(S.rec[r.id]?.[0] >= 2)); return RIVALS[i < 0 ? RIVALS.length - 1 : i]; };

view('play', el => {
  const cur = Store.current, open = cur && cur.result == null && cur.moves.length; let who = suggested().id, col = 'w';
  el.innerHTML = `<section class="band deep"><h1>Play</h1><p>Win twice and move up. Swipe to see all eight.</p>
    ${open ? `<p style="margin-top:14px"><a class="btn wide" href="#game">${icon('play').replace('<svg', '<svg fill="currentColor"')} Continue against ${esc(foe(cur))}</a></p>` : ''}
    <div class="rivals" role="radiogroup" aria-label="Opponent" style="margin-top:16px">${RIVALS.map(r => { const c = S.rec[r.id] || [0, 0, 0]; return `<button class="rival" role="radio" data-id="${r.id}" aria-checked="${r.id === who}">${face(r.pc)}<b>${r.name}</b><span>${esc(r.blurb)}</span><em>${c.some(Boolean) ? `${c[0]} won, ${c[1]} drawn, ${c[2]} lost` : 'Not played yet'}</em></button>`; }).join('')}</div>
    <div class="seg" id="col" role="radiogroup" aria-label="Your colour" style="background:#ffffff1f;margin-top:4px">${[['w', 'White'], ['r', 'Random'], ['b', 'Black']].map(([k, t]) => `<button role="radio" data-k="${k}" aria-checked="${k === col}">${t}</button>`).join('')}</div>
    <button class="btn wide" id="go" style="margin-top:14px"></button></section>
    <section class="band"><button class="sw" role="switch" id="co" aria-checked="${S.set.coach}"><span><b>Coach</b><span>Stops you after a serious mistake and tells you why, so you can take it back.</span></span><i></i></button></section>
    <section class="band tint"><h2>More ways to use the board</h2><ul class="list" style="margin-top:6px">
      <li><button class="item" id="duo"><span class="disc sq">${pieceSVG('bk')}</span><span><b>Two players, one phone</b><span>The board turns after each move</span></span>${icon2('next')}</button></li>
      <li><a class="item" href="#explore"><span class="disc sq">${pieceSVG('wq')}</span><span><b>Explore a position</b><span>Try moves with the engine's opinion beside you</span></span>${icon2('next')}</a></li>
      <li><a class="item" href="#games"><span class="disc sq">${pieceSVG('wr')}</span><span><b>Past games</b><span>Review them, or paste one from another site</span></span>${icon2('next')}</a></li></ul></section>`;
  const paint = () => { $$('.rival').forEach(r => r.setAttribute('aria-checked', r.dataset.id === who)); $$('#col button').forEach(r => { r.setAttribute('aria-checked', r.dataset.k === col); r.style.cssText = r.dataset.k === col ? 'background:#fff;color:#14172b' : ''; }); $('#go').textContent = `Play ${rivalOf(who).name}`; };
  paint();
  const rs = $('.rivals'), centre = () => { const c = $('.rival[aria-checked=true]', rs); rs.scrollLeft = c.offsetLeft - rs.offsetLeft - (rs.clientWidth - c.offsetWidth) / 2; }; centre();
  rs.onclick = e => { const r = e.target.closest('.rival'); if (r) { who = r.dataset.id; paint(); } };
  $('#col').onclick = e => { const b = e.target.closest('button'); if (b) { col = b.dataset.k; paint(); } };
  $('#co').onclick = () => { S.set.coach = !S.set.coach; S.setAt = Date.now(); Store.save(); $('#co').setAttribute('aria-checked', S.set.coach); };
  $('#go').onclick = () => { Store.current = newGame({ rival: who, me: col === 'r' ? (Math.random() < .5 ? 'w' : 'b') : col }); go('game'); };
  $('#duo').onclick = () => { Store.current = newGame({ rival: 'duo', coach: false }); go('game'); };
  Engine.start();
});

function takenHTML(g, c) { // pieces that colour c has captured, and the point lead
  const m = Object.values(readPlacement(g.fen())), left = k => m.filter(p => p === k).length, o = c === 'w' ? 'b' : 'w', full = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  let h = ''; for (const t of 'pnbrq') h += pieceSVG(o + t).repeat(Math.max(0, full[t] - left(o + t)));
  const pts = x => m.reduce((n, p) => n + (p[0] === x ? PTS[p[1]] : 0), 0), d = pts(c) - pts(o);
  return `<span class="taken">${h}${d > 0 ? `<small>+${d}</small>` : ''}</span>`;
}

view('game', el => {
  let rec = Store.current; if (!rec) return go('play');
  let g = replay(rec), alive = true, held = null, thinking = false, hint = 0, book = null, turnId = 0;
  const duo = rec.rival === 'duo', R = duo ? null : rivalOf(rec.rival) || RIVALS[0], mine = () => duo || g.turn() === rec.me;
  titlebar(duo ? 'Two players' : R.name, 'play');
  el.innerHTML = `<div class="desk game"><div class="who" id="up"></div><div class="stagewrap" id="bd"></div><div class="who" id="dn"></div><div class="panel"><div class="moves one" id="mv"></div><div id="msg" aria-live="polite"></div><div class="foot" id="ft"></div></div></div>`;
  const b = new Board($('#bd'), { targets: s => rec.result == null && !held && mine() ? targetsOf(g)(s) : [], onMove: (x, y, p) => play(x + y + (p || '')) });
  b.setFlip(duo ? g.turn() === 'b' : rec.me === 'b');
  loadBook().then(m => { book = m; if (alive) opening(); });
  const keep = () => { rec.t2 = Date.now(); Store.current = rec; };
  const show = (x = {}) => {
    b.set(g.fen(), { last: lastOf(g), check: checkSq(g), ...x });
    const bot = duo ? (b.flip ? 'b' : 'w') : rec.me, tp = bot === 'w' ? 'b' : 'w';
    const strip = (c, name, pc) => `<span class="disc ${pc[0]}">${duo || c === rec.me ? pieceSVG(pc) : face(pc)}</span><b class="${thinking && c !== rec.me && !duo ? 'think' : ''}" style="display:flex;gap:8px;align-items:center">${esc(name)}</b>${takenHTML(g, c)}`;
    $('#up').innerHTML = strip(tp, duo ? side(tp) : R.name, duo ? tp + 'k' : R.pc); $('#dn').innerHTML = strip(bot, duo ? side(bot) : 'You', bot + 'k');
    const h = g.history(); $('#mv').innerHTML = h.length ? movesHTML(h, h.length - 1, rec.moves.map((_, i) => ({ slip: '?!', error: '?', blunder: '??' })[rec.grades[i]])) : `<span class="soft">${mine() ? 'Your move.' : ''}</span>`; $('#mv').hidden = false; showCurrent($('#mv')); $$('#mv button').forEach(x => x.disabled = true);
  };
  const tools = () => {
    if (rec.result != null) return;
    $('#ft').innerHTML = `<div class="tools">${duo ? '' : `<button id="hi">${icon('bulb')}Hint</button>`}<button id="un" ${rec.moves.length ? '' : 'disabled'}>${icon('undo')}Take back</button><button id="fl">${icon('flip')}Turn</button><button id="rs">${icon('flag')}${duo ? 'End' : 'Resign'}</button></div>`;
    if (!duo) $('#hi').onclick = help; $('#un').onclick = takeBack; $('#fl').onclick = () => { b.setFlip(!b.flip); show(); };
    $('#rs').onclick = () => { note(`<p><b>${duo ? 'End this game?' : 'Resign this game?'}</b></p><div class="row"><button class="btn" id="ye">${duo ? 'End it' : 'Resign'}</button><button class="btn alt" id="no">Keep playing</button></div>`); $('#ye').onclick = () => end(duo ? 'd' : rec.me === 'w' ? 'b' : 'w', duo ? 'Game ended.' : 'You resigned.'); $('#no').onclick = () => { note(''); opening(); }; };
  };
  const note = (h, bad) => { $('#msg').innerHTML = h ? `<div class="note ${bad ? 'bad' : ''}">${h}</div>` : ''; };
  function opening() { if (!book || held || rec.result != null || rec.fen !== START) return; if (g.history().length > 16 || !g.history().length) return; const h = new Chess(rec.fen); let last = null; for (const u of rec.moves) { h.move(toMove(u)); last = book.get(bookKey(h.fen())) || last; } if (last && !$('#msg').innerHTML) note(`<p>${esc(last.name)}</p>`); }

  async function play(uci) {
    const before = g.fen(), m = g.move(toMove(uci)); if (!m) return false;
    rec.moves.push(uci); hint = 0; Sound.forMove(m); keep(); note(''); const my = ++turnId, i = rec.moves.length - 1;
    if (duo) { show(); tools(); if (over()) return; await wait(350); if (alive && turnId === my) { b.setFlip(g.turn() === 'b'); show(); } return; }
    if (g.game_over()) { show(); return over(); }
    thinking = true; show(); tools();
    if (rec.coach && !(book?.has(bookKey(g.fen())) && i < 16)) {
      const r = await grade(before, uci, g.fen()); if (!alive || turnId !== my) return;
      if (r) { rec.grades[i] = r.grade; keep(); }
      if (r?.grade === 'blunder' || r?.grade === 'error') {
        held = { i }; thinking = false; show({ arrows: r.reply ? [[r.reply.slice(0, 2), r.reply.slice(2, 4), 'hint']] : [] }); Sound.bad(); $('#mv').hidden = true;
        const text = r.text.split(' Better: ')[0];
        note(`<p><span class="badge">${GRADES[r.grade].s}</span>${esc(text)}</p><div class="row"><button class="btn" id="tb">Take it back</button><button class="btn alt" id="on">Play on</button></div>`, true);
        $('#tb').onclick = () => { held = null; takeBack(); note('<p>Before you move again: what were they threatening?</p>'); }; $('#on').onclick = () => { held = null; note(''); reply(); };
        $('#ft').innerHTML = ''; return;
      }
    }
    opening(); reply();
  }
  async function reply() {
    const my = ++turnId; thinking = true; show(); tools();
    const t0 = Date.now(), u = await rivalMove(g.fen(), R); if (!alive || turnId !== my) return;
    await wait(Math.max(0, 550 - (Date.now() - t0))); if (!alive || turnId !== my) return;
    const m = g.move(toMove(u)); if (!m) return; rec.moves.push(u); thinking = false; Sound.forMove(m); keep(); show(); tools(); if (!over()) { opening(); ahead(); }
  }
  // Look at the position while the player thinks, so hints and coaching come quickly.
  const ahead = () => Engine.analyse(g.fen(), { depth: 12, ms: 700 });
  async function help() {
    const f = g.fen(); if (!mine() || held) return; const L = (await Engine.analyse(f, { depth: 12, ms: 700, urgent: true }))[0]; if (!alive || g.fen() !== f || !L) return;
    const u = L.pv[0]; hint++;
    if (hint === 1) { b.decorate({ marks: { [u.slice(0, 2)]: 'hint' }, arrows: [] }); note(`<p>Look at your ${PIECE_NAME[g.get(u.slice(0, 2)).type]} on ${u.slice(0, 2)}. Press Hint again for the move.</p>`); }
    else { b.decorate({ marks: {}, arrows: [[u.slice(0, 2), u.slice(2, 4), 'hint']] }); note(`<p>${esc(whyBest(f, L))}</p>`); }
  }
  function takeBack() {
    if (!rec.moves.length) return; turnId++; held = null; thinking = false; Engine.clear(); note(''); hint = 0;
    const pop = () => { if (!rec.moves.length) return; g.undo(); rec.moves.pop(); delete rec.grades[rec.moves.length]; };
    pop(); if (!duo && g.turn() !== rec.me) pop(); keep(); if (duo) b.setFlip(g.turn() === 'b'); show(); tools(); if (!mine()) reply();
  }
  function over() {
    if (!g.game_over()) return false;
    if (g.in_checkmate()) { const w = g.turn() === 'w' ? 'b' : 'w'; end(w, duo ? `Checkmate. ${side(w)} wins.` : w === rec.me ? 'Checkmate. You won!' : `Checkmate. ${R.name} wins this one.`); }
    else end('d', g.in_stalemate() ? 'Stalemate: a draw.' : g.in_threefold_repetition() ? 'Same position three times: a draw.' : g.insufficient_material() ? 'Not enough pieces left to mate: a draw.' : 'Fifty moves without a capture or pawn move: a draw.');
    return true;
  }
  function end(result, text) {
    turnId++; Engine.clear(); rec.result = result; thinking = false; held = null;
    if (!duo && rec.moves.length > 5) { const c = S.rec[R.id] ||= [0, 0, 0]; c[result === rec.me ? 0 : result === 'd' ? 1 : 2]++; logDay(2); Store.save(); }
    if (rec.moves.length) Store.saveGame({ ...rec, t: Date.now() }); Store.current = null; show(); note('');
    const won = result === rec.me; if (!duo) won ? Sound.good() : Sound.bad();
    note(`<p><b>${esc(text)}</b></p>${duo ? '' : `<p>${won ? 'The review shows where you could have won faster.' : 'The review shows the moment it turned, and lets you try again from there.'}</p>`}`);
    $('#ft').innerHTML = `${rec.moves.length ? `<a class="btn wide" href="#review--${rec.id}">Review this game</a>` : ''}<div class="row"><button class="btn alt" id="ag">Play again</button><a class="btn alt" href="#play">Done</a></div>`;
    $('#ag').onclick = () => { Store.current = newGame({ rival: rec.rival, me: duo ? 'w' : rec.me === 'w' ? 'b' : 'w', fen: rec.fen === START ? START : rec.fen, coach: rec.coach }); if (rec.fen !== START) Store.current = { ...Store.current, me: rec.me }; route(); };
  }
  show(); tools(); if (!over()) { if (mine()) { if (!duo) ahead(); } else reply(); }
  return () => { alive = false; Engine.clear(); };
});

// Judge one move. A bad verdict gets a second, deeper look before anyone is told off.
async function grade(before, uci, after, quick = {}) {
  const o = { depth: 12, ms: 700, ...quick };
  let [x, y] = await Promise.all([Engine.analyse(before, o), Engine.analyse(after, o)]); const done = new Chess(after).game_over();
  if (!x.length || (!y.length && !done)) return null;
  let r = judge(before, uci, x, after, y);
  if (r.drop >= 5) { const d = { depth: 16, ms: 1500 }; const [x2, y2] = await Promise.all([Engine.analyse(before, d), done ? [] : Engine.analyse(after, d)]); if (x2.length && (y2.length || done)) { const r2 = judge(before, uci, x2, after, y2); if (r2.drop <= r.drop) { x = x2; y = y2; r = r2; } } }
  return { ...r, reply: y[0]?.pv[0], x: x[0], y: y[0] };
}
