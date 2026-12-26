// Past games, game review, and the free analysis board.
let exploreFrom = null; // { fen, moves } handed over by other screens

view('games', el => {
  titlebar('Past games', 'play');
  const draw = () => {
    el.innerHTML = `<section class="band"><ul class="list">${Store.games.map(x => { const w = x.result === x.me; return `<li><a class="item" href="#review--${esc(x.id)}">${disc(x.rival === 'duo' || x.rival === 'import' ? 'wk' : rivalOf(x.rival)?.pc || 'wk')}<span><b>${esc(foe(x))}</b><span>${esc(outcome(x))}, ${Math.ceil(x.moves.length / 2)} moves, ${new Date(x.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span></span><em>${x.acc?.[x.me] != null ? Math.round(x.acc[x.me]) + '%' : ''}</em></a></li>`; }).join('') || '<li><p class="soft" style="padding:10px 0">Finished games show up here. Play one, then come back to see what decided it.</p></li>'}</ul></section>
    <section class="band tint"><h2>Bring in a game</h2><label class="soft" for="pgn">Paste the PGN text from Lichess, Chess.com or anywhere else</label><textarea id="pgn" style="margin-top:8px" placeholder="1. e4 e5 2. Nf3 Nc6 …" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea><div class="seg" id="sd" role="radiogroup" aria-label="Which side were you?" style="margin:10px 0;background:var(--bg)"><button role="radio" data-k="w" aria-checked="true">I was White</button><button role="radio" data-k="b" aria-checked="false">I was Black</button></div><button class="btn wide" id="im">Review it</button><p id="er" class="soft" role="alert" style="margin-top:8px"></p></section>`;
    let me = 'w'; $('#sd').onclick = e => { const b = e.target.closest('button'); if (b) { me = b.dataset.k; $$('#sd button').forEach(x => x.setAttribute('aria-checked', x === b)); } };
    $('#im').onclick = () => {
      const g = new Chess(), t = $('#pgn').value.trim(); if (!t) return $('#er').textContent = 'Paste a game first.';
      const ok = g.load_pgn(t.replace(/\r/g, ''), { sloppy: true }) || g.load_pgn(t.replace(/^\s*\[.*\]\s*$/gm, '').replace(/\{[^}]*\}/g, ' ').replace(/\s+/g, ' ').trim(), { sloppy: true });
      const h = g.history({ verbose: true }); if (!ok || !h.length) return $('#er').textContent = 'Could not read that game. It should look like: 1. e4 e5 2. Nf3 Nc6';
      if (g.header().FEN) return $('#er').textContent = 'That game starts from a special position, which this import cannot read yet.';
      const H = g.header(), res = { '1-0': 'w', '0-1': 'b', '1/2-1/2': 'd' }[H.Result] ?? (g.in_checkmate() ? (g.turn() === 'w' ? 'b' : 'w') : null);
      const rec = newGame({ rival: 'import', me, moves: h.map(uciOf), result: res, title: H.White && H.Black ? `${H.White} – ${H.Black}`.slice(0, 60) : 'Imported game' }); Store.saveGame(rec); go('review--' + rec.id);
    };
  };
  draw();
});

view('review', (el, id) => {
  const rec = Store.games.find(x => x.id === id); if (!rec) return go('games');
  const g0 = new Chess(rec.fen), fens = [rec.fen], sans = []; for (const u of rec.moves) { const m = g0.move(toMove(u)); if (!m) break; sans.push(m.san); fens.push(g0.fen()); }
  let at = fens.length - 1, alive = true, an = rec.an || null, trying = null, book = new Map();
  titlebar(foe(rec), 'games', esc(outcome(rec)));
  el.innerHTML = `<div class="desk"><div class="stagewrap" id="bd"></div><div class="panel"><div class="chart evalg" id="ev"></div><div class="moves one" id="mv"></div><div id="msg" aria-live="polite"></div><div class="foot"><div class="tools" id="nv"><button data-n="first" aria-label="Start of game">${icon('first')}</button><button data-n="back" aria-label="Previous move">${icon('back')}</button><button data-n="next" aria-label="Next move">${icon('next')}</button><button data-n="last" aria-label="End of game">${icon('last')}</button><button data-n="flip" aria-label="Turn the board">${icon('flip')}</button></div><div id="sum"></div></div></div></div>`;
  const step = k => { if (trying) return; at = Math.max(0, Math.min(fens.length - 1, k)); show(); };
  const b = new Board($('#bd'), { targets: s => trying ? targetsOf(new Chess(fens[trying.i]))(s) : [], onMove: (x, y, p) => attempt(x + y + (p || '')), arrowKeys: k => { if (trying || !/Left|Right/.test(k)) return false; step(at + (k === 'ArrowLeft' ? -1 : 1)); return true; } });
  b.setFlip(rec.me === 'b');
  $('#nv').onclick = e => { const n = e.target.closest('button')?.dataset.n; if (n === 'flip') { b.setFlip(!b.flip); return; } if (n) step({ first: 0, back: at - 1, next: at + 1, last: fens.length - 1 }[n]); };
  $('#mv').onclick = e => { const x = e.target.closest('button'); if (x) step(+x.dataset.i + 1); };
  const note = (h, bad) => { $('#msg').innerHTML = h ? `<div class="note ${bad ? 'bad' : ''}">${h}</div>` : ''; };
  const mineAt = i => fens[i].split(' ')[1] === rec.me || rec.rival === 'duo';

  function show() {
    const i = at - 1, m = i >= 0 ? toMove(rec.moves[i]) : null, a = an?.[i], g = new Chess(fens[at]);
    const arrows = a && a.b && a.b !== rec.moves[i] && !'best good book'.includes(a.g) ? [[a.b.slice(0, 2), a.b.slice(2, 4), 'best']] : [];
    b.set(fens[at], { last: m ? [m.from, m.to] : [], check: checkSq(g), arrows });
    $('#mv').innerHTML = movesHTML(sans, i, an?.map(x => ({ slip: '?!', error: '?', blunder: '??' })[x.g])); showCurrent($('#mv')); chart();
    if (!an) return;
    if (i < 0) return note('<p>The starting position. Step forward with the arrows, or tap a dip in the graph.</p>');
    const bad = 'slip error blunder'.includes(a.g), n = Math.floor(i / 2) + 1;
    note(`<p><span class="badge">${GRADES[a.g].s}</span><b>${n}${i % 2 ? '…' : '.'} ${esc(sans[i])}</b> ${esc(a.t)}</p>${bad && mineAt(i) && a.b ? '<button class="btn alt" id="try">Find a better move</button>' : ''}`, a.g === 'blunder' || a.g === 'error');
    const t = $('#try'); if (t) t.onclick = () => { trying = { i }; b.set(fens[i], { last: i ? [rec.moves[i - 1].slice(0, 2), rec.moves[i - 1].slice(2, 4)] : [], check: checkSq(new Chess(fens[i])) }); note(`<p>You played ${esc(sans[i])}. What is better?</p><div class="row"><button class="btn alt" id="sh">Show me</button><button class="btn alt" id="qt">Back to the game</button></div>`); wire(); };
  }
  const wire = () => { const s = $('#sh'), q = $('#qt'); if (s) s.onclick = () => { trying = null; show(); }; if (q) q.onclick = () => { trying = null; show(); }; };
  async function attempt(uci) {
    const i = trying.i, h = new Chess(fens[i]), m = h.move(toMove(uci)); if (!m) return false; Sound.forMove(m);
    b.set(h.fen(), { last: [m.from, m.to], check: checkSq(h) }); note('<p>Checking…</p>');
    const r = await grade(fens[i], uci, h.fen()); if (!alive || !trying) return;
    const ok = r && (r.grade === 'best' || r.grade === 'good'); ok ? Sound.good() : Sound.bad();
    note(`<p><span class="badge">${r ? GRADES[r.grade].s : ''}</span>${ok ? `Yes. ${esc(r.text)}` : `${esc(m.san)}: ${esc(r?.text.split(' Better: ')[0] || 'not better.')}`}</p><div class="row">${ok ? '' : '<button class="btn" id="ag">Try again</button>'}<button class="btn alt" id="qt">Back to the game</button></div>`, !ok); wire();
    const a = $('#ag'); if (a) a.onclick = () => { b.set(fens[i], {}); note('<p>What is better?</p><div class="row"><button class="btn alt" id="sh">Show me</button><button class="btn alt" id="qt">Back to the game</button></div>'); wire(); };
  }
  function chart() { // White's winning chance after every move; tap to jump there
    const box = $('#ev'); if (!an) return; const W = box.clientWidth || 320, H = 76, n = Math.max(1, an.length), X = i => i / n * W, Y = p => H - p / 100 * H;
    const pts = [50, ...an.map(a => a.w)], d = pts.map((p, i) => `${X(i).toFixed(1)} ${Y(p).toFixed(1)}`).join('L');
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="White's chances over the game"><rect width="${W}" height="${H}" fill="#14172b"/><path d="M0 ${H}L${d}L${W} ${H}z" fill="#e6e9fb"/><line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#7385df" stroke-width="1"/>${an.map((a, i) => a.g === 'blunder' || a.g === 'error' ? `<circle cx="${X(i + 1)}" cy="${Math.max(6, Math.min(H - 6, Y(a.w)))}" r="5" fill="#ff4a2e" stroke="#fff" stroke-width="2"/>` : '').join('')}<line x1="${X(at)}" x2="${X(at)}" y1="0" y2="${H}" stroke="#ff4a2e" stroke-width="2"/></svg>`;
    box.onpointerdown = e => { const r = box.getBoundingClientRect(); step(Math.round((e.clientX - r.left) / r.width * n)); };
  }
  function summary() {
    const by = { w: [], b: [] }; an.forEach((a, i) => by[fens[i].split(' ')[1]].push(a));
    const acc = c => by[c].length ? by[c].reduce((n, a) => n + a.a, 0) / by[c].length : null, cnt = (c, g) => by[c].filter(a => g.includes(a.g)).length, me = rec.me, op = me === 'w' ? 'b' : 'w';
    rec.acc = { w: acc('w'), b: acc('b') };
    const L = c => rec.rival === 'duo' ? side(c) : c === me ? 'You' : 'Them', f = v => v == null ? '–' : Math.round(v) + '%';
    const key = an.map((a, i) => ({ ...a, i })).filter(a => mineAt(a.i) && (a.g === 'blunder' || a.g === 'error')).sort((x, y) => y.d - x.d).slice(0, 3).sort((x, y) => x.i - y.i);
    $('#sum').innerHTML = `${key.length ? `<div style="margin:6px 0 14px"><h3>Moments that mattered</h3><div class="row" style="margin-top:8px">${key.map(k => `<button class="btn alt" data-k="${k.i + 1}">${Math.floor(k.i / 2) + 1}${k.i % 2 ? '…' : '.'} ${esc(sans[k.i])}</button>`).join('')}</div></div>` : ''}
      <div class="grade"><h3>How it was played</h3><b>${L(me)}</b><b>${L(op)}</b><span>Accuracy</span><b>${f(acc(me))}</b><b>${f(acc(op))}</b><span>Best or good moves</span><b>${cnt(me, ['best', 'good', 'book'])}</b><b>${cnt(op, ['best', 'good', 'book'])}</b><span>Inaccuracies</span><b>${cnt(me, ['slip'])}</b><b>${cnt(op, ['slip'])}</b><span>Mistakes</span><b>${cnt(me, ['error'])}</b><b>${cnt(op, ['error'])}</b><span>Blunders</span><b>${cnt(me, ['blunder'])}</b><b>${cnt(op, ['blunder'])}</b></div>
      <div class="row" style="margin-top:12px"><button class="btn alt" id="xp">Explore from here</button><button class="btn alt" id="cp">Copy game text</button></div>
      <button class="link" id="dl" style="margin-top:8px">Delete this game</button>`;
    $('#sum').onclick = e => { const k = e.target.closest('[data-k]'); if (k) { trying = null; step(+k.dataset.k); $('#view').scrollTo({ top: 0, behavior: 'smooth' }); } };
    $('#xp').onclick = () => { exploreFrom = { fen: rec.fen, moves: rec.moves.slice(0, at), flip: b.flip }; go('explore'); };
    $('#cp').onclick = () => navigator.clipboard.writeText(g0.pgn()).then(() => toast('Copied'), () => toast('Copying was blocked'));
    let sure = 0; $('#dl').onclick = e => { if (!sure++) { e.target.textContent = 'Tap again to delete it for good'; return; } Store.dropGame(rec.id); go('games'); };
  }
  async function analyse() {
    book = await loadBook(); const out = []; at = 0; show();
    for (let i = 0; i < sans.length; i++) {
      if (!alive) return; note(`<p>Checking move ${Math.floor(i / 2) + 1} of ${Math.ceil(sans.length / 2)}</p><div class="meter"><i style="width:${i / sans.length * 100}%"></i></div>`);
      const known = i < 18 && rec.fen === START && !sans[i].includes('#') && book.get(bookKey(fens[i + 1])), r = await grade(fens[i], rec.moves[i], fens[i + 1], { ms: 450 }); if (!alive) return;
      const cp = r ? (fens[i].split(' ')[1] === 'w' ? r.now : -r.now) : 0; at = i + 1;
      out.push(known ? { g: 'book', t: `${known.name}.`, w: Math.round(winPct(cp)), a: 100, d: 0, b: r?.best } : { g: r?.grade || 'good', t: r?.text || '', w: Math.round(winPct(cp)), a: Math.round(r?.acc ?? 100), d: r?.drop || 0, b: r?.best });
      b.set(fens[i + 1], { last: [rec.moves[i].slice(0, 2), rec.moves[i].slice(2, 4)], still: true });
    }
    an = rec.an = out; summary(); Store.saveGame(rec);
    const first = an.findIndex((a, i) => mineAt(i) && (a.g === 'blunder' || a.g === 'error')); at = first >= 0 ? first + 1 : fens.length - 1; show();
  }
  const ro = new ResizeObserver(() => chart()); ro.observe($('#ev'));
  if (an && an.length === sans.length) { summary(); at = fens.length - 1; show(); } else { an = null; analyse(); }
  return () => { alive = false; ro.disconnect(); Engine.clear(); };
});

view('explore', el => {
  let from = exploreFrom || { fen: START, moves: [] }, g = new Chess(from.fen), alive = true, on = true, my = 0; exploreFrom = null;
  from.moves.forEach(u => g.move(toMove(u))); let base = from.fen;
  titlebar('Explore', 'play');
  el.innerHTML = `<div class="desk"><div class="stagewrap" id="bd"></div><div class="panel"><div class="evalbar" aria-hidden="true"><i id="eb" style="width:50%"></i></div><div class="moves one" id="mv"></div><div id="ln" aria-live="polite"></div>
    <div class="foot"><div class="tools"><button id="en" aria-pressed="true">${icon('eye')}Engine</button><button id="un">${icon('undo')}Back</button><button id="fl">${icon('flip')}Turn</button><button id="rs">${icon('again')}Reset</button></div>
    <div class="row"><button class="btn alt" id="pl">Play from here</button><button class="btn alt" id="cf">Copy position</button></div><label class="soft" for="fen">Set up a position from its FEN text</label><input id="fen" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste a FEN"><p id="er" role="alert" class="soft"></p></div></div></div>`;
  const b = new Board($('#bd'), { targets: s => targetsOf(g)(s), onMove: (x, y, p) => { const m = g.move({ from: x, to: y, promotion: p || 'q' }); if (!m) return false; Sound.forMove(m); show(); } });
  b.setFlip(!!from.flip);
  async function show() {
    const f = g.fen(), k = ++my; b.set(f, { last: lastOf(g), check: checkSq(g) }); const h = g.history(); $('#mv').innerHTML = h.length ? movesHTML(h, h.length - 1) : '<span class="soft">Move either side\'s pieces.</span>'; showCurrent($('#mv')); $('#un').disabled = !h.length;
    $$('#mv button').forEach(x => x.onclick = () => { while (g.history().length > +x.dataset.i + 1) g.undo(); show(); });
    if (g.game_over()) { $('#ln').innerHTML = `<div class="note"><p><b>${g.in_checkmate() ? 'Checkmate.' : 'Draw.'}</b></p></div>`; return; }
    if (!on) { $('#ln').innerHTML = ''; return; }
    const paint = L => { if (!alive || k !== my || !L[0]) return; const t = g.turn(), v = winPct(scoreOf(L[0])); $('#eb').style.width = (t === 'w' ? v : 100 - v) + '%'; $('#ln').innerHTML = `<div class="note">${L.filter(Boolean).slice(0, 3).map(l => `<p><b>${evalText(l, t)}</b> &nbsp;${esc(numbered(f, sanLine(f, l.pv, 6)))}</p>`).join('')}</div>`; b.decorate({ arrows: [[L[0].pv[0].slice(0, 2), L[0].pv[0].slice(2, 4), 'best']] }); };
    Engine.clear(); paint(await Engine.analyse(f, { depth: 16, ms: 1800, multipv: 3, onInfo: L => L[0].depth > 8 && paint(L) }));
  }
  $('#en').onclick = e => { on = !on; e.currentTarget.setAttribute('aria-pressed', on); show(); };
  $('#un').onclick = () => { g.undo(); show(); }; $('#fl').onclick = () => b.setFlip(!b.flip); $('#rs').onclick = () => { g = new Chess(base); show(); };
  $('#pl').onclick = () => { Store.current = newGame({ rival: suggested().id, fen: g.fen(), me: g.turn() }); go('game'); };
  $('#cf').onclick = () => navigator.clipboard.writeText(g.fen()).then(() => toast('Copied'), () => { $('#fen').value = g.fen(); toast('Copying was blocked. It is in the box below.'); });
  $('#fen').onchange = e => { const t = e.target.value.trim().split(/\s+/); if (!t[0]) return; const f = [t[0], t[1] || 'w', t[2] || '-', t[3] || '-', t[4] || '0', t[5] || '1'].join(' '), v = new Chess().validate_fen(f), one = c => (t[0].match(new RegExp(c, 'g')) || []).length === 1;
    const h = v.valid && one('K') && one('k') && new Chess(f); if (!h || (() => { const o = f.split(' '); o[1] = o[1] === 'w' ? 'b' : 'w'; o[3] = '-'; return new Chess(o.join(' ')).in_check(); })()) return $('#er').textContent = 'That is not a position I can use. Check that each side has one king and the side to move is not already giving check.';
    $('#er').textContent = ''; base = f; g = h; e.target.value = ''; show(); };
  show(); return () => { alive = false; Engine.clear(); };
});
