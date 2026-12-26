// Shared pieces of interface: header, tabs, router, sounds, small helpers.
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IC = {
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', first: 'M18 5l-7 7 7 7M6 5v14', last: 'M6 5l7 7-7 7M18 5v14', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', flip: 'M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4', bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  flag: 'M5 21V4M5 4h13l-2.5 4L18 12H5', eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', again: 'M4 12a8 8 0 1 1 2.5 5.8M4 20v-5h5', check: 'M5 13l4.5 4.5L19 7', board: 'M4 4h16v16H4zM4 12h16M12 4v16', play: 'M7 4l13 8-13 8z', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const disc = (pc, cls = '') => `<span class="disc ${pc[0]} ${cls}">${pieceSVG(pc)}</span>`;
const tick = on => `<span class="tick ${on ? 'on' : ''}" ${on ? 'aria-label="done"' : ''}><svg viewBox="0 0 24 24"><path d="${IC.check}"/></svg></span>`;
const EYES = { p: [22.5, 13.2, 1.9, 1.35], n: [0, 0], b: [22.5, 20.5, 2.8, 1.8], r: [22.5, 21, 3.2, 1.9], q: [22.5, 30, 3.4, 1.9], k: [22.5, 28.5, 3, 1.8] };
function face(pc) { // a piece with eyes, for the opponents
  const [x, y, g, r] = EYES[pc[1]], ink = pc[0] === 'w' ? '#14172b' : '#fff', pupil = pc[0] === 'w' ? '#fff' : '#14172b';
  return `<svg viewBox="0 0 45 45" aria-hidden="true">${PIECES[pc]}${(g ? [-g, g] : []).map(d => `<circle cx="${x + d}" cy="${y}" r="${r}" fill="${ink}"/><circle cx="${x + d + r * .3}" cy="${y - r * .3}" r="${r * .42}" fill="${pupil}"/>`).join('')}</svg>`;
}
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }

const Sound = (() => { // short wooden knocks, made on the spot
  let ac;
  const knock = (f, v = .25, t = .07, at = 0) => {
    if (!S.set.sound) return;
    try {
      ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = 'triangle';
      o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * .55, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t);
      o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t + .02);
    } catch {}
  };
  return { move: () => knock(260), take: () => { knock(200, .3); knock(340, .2, .05, .05); }, good: () => { knock(520, .16, .12); knock(780, .16, .16, .1); }, bad: () => knock(130, .3, .18), forMove: m => m.captured ? Sound.take() : Sound.move() };
})();

const TABS = [['today', 'Today', 'wk'], ['learn', 'Learn', 'wp'], ['play', 'Play', 'wn'], ['train', 'Train', 'wr'], ['progress', 'Progress', 'wq']];
const VIEWS = {}; let leave = null, here = '';
const view = (name, fn) => VIEWS[name] = fn;
function go(name) { if (location.hash.slice(1) === name) route(); else location.hash = name; }
function route() {
  const name = location.hash.slice(1) || 'today', [head, ...rest] = name.split('--');
  const fn = VIEWS[head] || VIEWS.today;
  leave?.(); leave = null; here = VIEWS[head] ? name : 'today';
  const v = $('#view'); v.scrollTop = 0; titlebar(null); $('#tabs').hidden = !TABS.some(t => t[0] === head) && !!VIEWS[head];
  $$('#tabs a').forEach(a => a.getAttribute('href') === '#' + (VIEWS[head] ? head : 'today') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  v.innerHTML = ''; leave = fn(v, rest.join('--')) || null;
}
// Header for full-screen views: back arrow, title, optional text on the right.
function titlebar(title, to, side = '') {
  $('#top').innerHTML = title == null ? '' : `<div class="bar"><button class="ic" id="back" aria-label="Back">${icon('back')}</button><h1>${esc(title)}</h1><span class="side" id="side">${side}</span></div>`;
  if (title != null) $('#back').onclick = () => go(to);
}
const setSide = t => { const e = $('#side'); if (e) e.textContent = t; };
function boardStyle() { const r = document.documentElement; S.set.board === 'cobalt' ? r.removeAttribute('data-board') : r.dataset.board = S.set.board; r.classList.toggle('nocoords', !S.set.coords); }

// Legal targets for a chess.js game
const targetsOf = (g, who) => s => { const p = g.get(s); return !p || p.color !== g.turn() || (who && who !== p.color) ? [] : [...new Set(g.moves({ square: s, verbose: true }).map(m => m.to))]; };
const checkSq = g => g.in_check() ? kingSq(g.fen(), g.turn()) : null;
const lastOf = g => { const m = g.history({ verbose: true }).at(-1); return m ? [m.from, m.to] : []; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const flash = b => { b.el.classList.remove('shake'); b.el.offsetWidth; b.el.classList.add('shake'); };

// Data files, loaded when first needed
let puzzleP, bookP;
function parseCSV(t) { return t.trim().split('\n').slice(1); }
const loadPuzzles = () => puzzleP ||= fetch('data/puzzles.csv').then(r => { if (!r.ok) throw Error(r.status); return r.text(); }).then(t => parseCSV(t).map(l => { const [id, fen, moves, r, th] = l.split(','); return { id, fen: fen + ' 0 1', moves: moves.split(' '), r: +r, th: th.split(' ') }; })).catch(e => { puzzleP = null; throw e; });
const loadBook = () => bookP ||= fetch('data/openings.csv').then(r => r.text()).then(t => new Map(parseCSV(t).map(l => { const [k, eco] = l.split(',', 2); return [k, { eco, name: l.slice(k.length + eco.length + 3, -1) }]; }))).catch(() => { bookP = null; return new Map(); });
function bookKey(fen) { const s = fen.split(' ').slice(0, 2).join(' '); let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619) >>> 0; return x.toString(16).padStart(8, '0'); }
function movesHTML(hist, cur, marks = []) {
  return hist.map((m, i) => (i % 2 ? '' : `<i>${i / 2 + 1}.</i>`) + `<button data-i="${i}" ${i === cur ? 'aria-current="true"' : ''}>${m}${marks[i] ? `<sup> ${marks[i]}</sup>` : ''}</button>`).join('');
}
const showCurrent = box => { const c = $('[aria-current]', box); if (c) box.scrollLeft = c.offsetLeft - box.clientWidth / 2; };
