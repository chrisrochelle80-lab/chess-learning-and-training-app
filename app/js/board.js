// An interactive chess board: tap or drag to move, arrows, highlights, keyboard control.
const FILES = 'abcdefgh';
const sqXY = s => [FILES.indexOf(s[0]), 8 - +s[1]];
const xySq = (x, y) => FILES[x] + (8 - y);
const PIECE_NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const pieceSVG = code => `<svg viewBox="0 0 45 45" aria-hidden="true">${PIECES[code]}</svg>`;

function readPlacement(fen) {
  const map = {};
  fen.split(' ')[0].split('/').forEach((row, y) => {
    let x = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) x += +ch;
      else map[xySq(x++, y)] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase();
    }
  });
  return map;
}

class Board {
  // opts.targets(square) -> list of squares the piece there may go to (empty when it may not move)
  // opts.onMove(from, to, promotion) and opts.onTap(square)
  constructor(host, opts = {}) {
    this.o = opts; this.flip = false; this.pos = {}; this.els = {}; this.sel = null; this.marks = {}; this.arrows = []; this.last = [];
    this.stars = []; this.cur = 'e2';
    host.innerHTML = `<div class="board" tabindex="0" role="application" aria-roledescription="chess board">
      <svg class="b-sq" viewBox="0 0 8 8" aria-hidden="true"><rect width="8" height="8"/><path d="${[...Array(32)].map((_, i) => `M${(i % 4) * 2 + (i >> 2 & 1 ? 0 : 1)} ${i >> 2}h1v1h-1z`).join('')}"/></svg><div class="b-marks"></div><div class="b-coords" aria-hidden="true"></div><div class="b-pieces"></div><div class="b-dots"></div>
      <svg class="b-arrows" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="b-over"></div><span class="sr" aria-live="polite"></span></div>`;
    this.el = host.firstElementChild;
    const q = c => this.el.querySelector(c);
    this.mEl = q('.b-marks'); this.pEl = q('.b-pieces'); this.dEl = q('.b-dots'); this.aEl = q('.b-arrows'); this.oEl = q('.b-over'); this.cEl = q('.b-coords'); this.live = q('.sr');
    this.el.addEventListener('pointerdown', e => this.down(e));
    this.el.addEventListener('pointermove', e => this.moveDrag(e));
    this.el.addEventListener('pointerup', e => this.up(e));
    this.el.addEventListener('pointercancel', () => this.dropBack());
    this.el.addEventListener('keydown', e => this.key(e));
    this.coords();
  }
  coords() {
    let h = '';
    for (let i = 0; i < 8; i++) {
      const f = this.flip ? FILES[7 - i] : FILES[i], r = this.flip ? i + 1 : 8 - i;
      h += `<i class="${i % 2 ? 'on-l' : 'on-d'}" style="left:${i * 12.5}%;bottom:0">${f}</i><i class="rk ${i % 2 ? 'on-d' : 'on-l'}" style="top:${i * 12.5}%;left:0">${r}</i>`;
    }
    this.cEl.innerHTML = h;
  }
  xy(s) { const [x, y] = sqXY(s); return this.flip ? [7 - x, 7 - y] : [x, y]; }
  place(el, s) { const [x, y] = this.xy(s); el.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
  setFlip(f) { if (f !== this.flip) { this.flip = f; this.coords(); for (const s in this.els) this.place(this.els[s], s); this.paint(); } }
  // Show a position. x: { last:[from,to], marks:{sq:kind}, arrows:[[from,to,kind]], stars:[sq], check:sq, still:true }
  set(fen, x = {}) {
    const next = readPlacement(fen), els = {}, gone = [];
    for (const s in this.els) if (next[s] === this.pos[s] && s !== x.moved) els[s] = this.els[s]; else gone.push(s);
    for (const s in next) {
      if (els[s]) continue;
      const near = gone.filter(g => this.pos[g] === next[s]);
      const from = near.includes(x.last?.[0]) && x.last[1] === s ? x.last[0] : near[0];
      let el;
      if (from) { el = this.els[from]; gone.splice(gone.indexOf(from), 1); }
      else { el = document.createElement('div'); el.className = 'pc'; el.innerHTML = pieceSVG(next[s]); this.pEl.append(el); }
      if (x.still || !from || this.dropped === s) { el.style.transition = 'none'; this.place(el, s); el.offsetWidth; el.style.transition = ''; }
      else this.place(el, s);
      els[s] = el;
    }
    gone.forEach(s => this.els[s].remove());
    this.dropped = null; this.els = els; this.pos = next; this.sel = null; this.closeOver();
    this.last = x.last || []; this.marks = x.marks || {}; this.arrows = x.arrows || []; this.stars = x.stars || []; this.check = x.check || null;
    this.paint();
  }
  decorate(x) { Object.assign(this, x); this.paint(); }
  paint() {
    const at = (s, c, inner = '') => { const [x, y] = this.xy(s); return `<b class="${c}" style="left:${x * 12.5}%;top:${y * 12.5}%">${inner}</b>`; };
    this.mEl.innerHTML = this.last.map(s => at(s, 'last')).join('') + (this.check ? at(this.check, 'check') : '') +
      Object.entries(this.marks).map(([s, k]) => at(s, 'm-' + k)).join('') + (this.sel ? at(this.sel, 'sel') : '');
    this.dEl.innerHTML = this.stars.map(s => at(s, 'star', '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7.1.8-5.3 4.8 1.5 7L12 17.6l-6.3 3.6 1.5-7L1.9 9.4 9 8.6z"/></svg>')).join('') +
      (this.sel && !this.o.hideDots ? this.tg.map(s => at(s, this.pos[s] || this.stars.includes(s) ? 'ring' : 'dot')).join('') : '') +
      (this.kb ? at(this.cur, 'cursor') : '');
    this.aEl.innerHTML = this.arrows.map(([a, b, k = 'hint']) => {
      const [x1, y1] = this.xy(a), [x2, y2] = this.xy(b), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      const sx = x1 + .5 + ux * .3, sy = y1 + .5 + uy * .3, tx = x2 + .5 - ux * .08, ty = y2 + .5 - uy * .08, bx = tx - ux * .42, by = ty - uy * .42;
      return `<g class="ar-${k}"><line x1="${sx}" y1="${sy}" x2="${bx}" y2="${by}"/><path d="M${tx} ${ty}L${bx - uy * .27} ${by + ux * .27}L${bx + uy * .27} ${by - ux * .27}z"/></g>`;
    }).join('');
  }
  at(e) {
    const r = this.el.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
    if (x < 0 || y < 0 || x > 7 || y > 7) return null;
    return this.flip ? xySq(7 - x, 7 - y) : xySq(x, y);
  }
  pick(s) { this.sel = s; this.tg = this.o.targets?.(s) || []; if (!this.tg.length) this.sel = null; this.paint(); }
  down(e) {
    if (e.button || this.oEl.firstChild) return;
    const s = this.at(e); if (!s) return;
    if (this.kb) { this.kb = false; this.paint(); }
    if (this.o.onTap && this.o.onTap(s) !== false) return;
    if (this.sel && this.sel !== s && this.tg.includes(s)) { e.preventDefault(); return this.go(this.sel, s); }
    const again = this.sel === s;
    this.pick(s);
    if (this.sel) {
      e.preventDefault(); try { this.el.setPointerCapture(e.pointerId); } catch {}
      this.drag = { s, again, el: this.els[s], x: e.clientX, y: e.clientY, on: false };
    }
  }
  moveDrag(e) {
    const d = this.drag; if (!d) return;
    if (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    d.on = true;
    const r = this.el.getBoundingClientRect(), w = r.width / 8;
    d.el.classList.add('drag'); d.el.style.transition = 'none';
    d.el.style.transform = `translate(${e.clientX - r.left - w / 2}px,${e.clientY - r.top - w * (e.pointerType === 'touch' ? .95 : .5)}px) scale(${e.pointerType === 'touch' ? 1.5 : 1.08})`;
  }
  dropBack() { const d = this.drag; this.drag = null; if (d) { d.el.classList.remove('drag'); d.el.style.transition = ''; this.place(d.el, d.s); } }
  up(e) {
    const d = this.drag; if (!d) return;
    const s = this.at(e);
    if (d.on && s && s !== d.s && this.tg.includes(s)) {
      this.drag = null; d.el.classList.remove('drag'); this.place(d.el, s); d.el.offsetWidth; d.el.style.transition = ''; this.dropped = s;
      return this.go(d.s, s, true);
    }
    this.dropBack();
    if (!d.on && d.again) { this.sel = null; this.paint(); }
  }
  go(a, b, dropped) {
    const p = this.pos[a]; this.sel = null; this.paint();
    if (p?.[1] === 'p' && /[18]/.test(b[1]) && !this.o.noPromo) {
      const done = k => { this.closeOver(); if (k) this.o.onMove(a, b, k); else if (this.els[a]) { this.dropped = null; this.place(this.els[a], a); } };
      const [x, y] = this.xy(b);
      this.oEl.innerHTML = `<button class="veil" data-k="" aria-label="Cancel promotion"></button><div class="promo" style="left:${x * 12.5}%;${y ? 'bottom:0' : 'top:0'}">` +
        ['q', 'n', 'r', 'b'].map(k => `<button data-k="${k}" aria-label="Promote to ${PIECE_NAME[k]}">${pieceSVG(p[0] + k)}</button>`).join('') + '</div>';
      let armed = false; // the tap that opened this menu must not also choose from it
      this.oEl.onpointerdown = ev => { armed = true; ev.stopPropagation(); };
      this.oEl.onclick = ev => { const t = ev.target.closest('button'); if (t && (armed || !ev.detail)) done(t.dataset.k); };
      this.oEl.querySelector('.promo button').focus();
      return;
    }
    if (this.o.onMove(a, b) === false && this.els[a]) { this.dropped = null; this.place(this.els[a], a); }
  }
  closeOver() { this.oEl.innerHTML = ''; }
  say(t) { this.live.textContent = t; }
  key(e) {
    if (this.oEl.firstChild) { if (e.key === 'Escape') this.oEl.querySelector('.veil').click(); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d && this.o.arrowKeys?.(e.key)) return e.preventDefault();
    if (d) {
      const [x, y] = this.xy(this.cur), nx = Math.min(7, Math.max(0, x + d[0])), ny = Math.min(7, Math.max(0, y + d[1]));
      this.cur = this.flip ? xySq(7 - nx, 7 - ny) : xySq(nx, ny);
      const p = this.pos[this.cur]; this.say(this.cur + (p ? `, ${p[0] === 'w' ? 'white' : 'black'} ${PIECE_NAME[p[1]]}` : ', empty'));
    } else if (e.key === 'Enter' || e.key === ' ') {
      const s = this.cur;
      if (this.o.onTap && this.o.onTap(s) !== false) { /* handled */ }
      else if (this.sel && this.tg.includes(s)) { this.kb = true; e.preventDefault(); return this.go(this.sel, s); }
      else this.pick(this.sel === s ? '' : s);
    } else return;
    e.preventDefault(); this.kb = true; this.paint();
  }
}
