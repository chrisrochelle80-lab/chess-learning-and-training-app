// Two "devices" share one pretend account store. Also: engine blocked, desktop layout, progress with history.
const { chromium, devices } = require('playwright'), out = process.argv[2];
const mock = `(() => {
  const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
  const snap = (id, d) => ({ id, exists: d != null, data: () => d == null ? undefined : freeze(JSON.parse(d)), metadata: { fromCache: false, hasPendingWrites: false } });
  const doc = p => { if (p.split('/').length % 2) throw TypeError('odd path ' + p); return { get: async () => snap(p.split('/').pop(), await window.__get(p)), set: async d => { if (JSON.stringify(d).length > 262144) throw { code: 'invalid_argument' }; await window.__set(p, JSON.stringify(d)); }, delete: async () => window.__set(p, null) }; };
  const col = p => { if (!(p.split('/').length % 2)) throw TypeError('even path ' + p); const q = { orderBy: () => q, limit: () => q, get: async () => ({ docs: (await window.__list(p)).map(([id, d]) => snap(id, d)) }) }; return q; };
  window.claude = { use: async n => n === 'db' ? { doc, collection: col } : n === 'user' ? { id: async () => 'u1' } : null };
})();`;
(async () => {
  const store = new Map(), br = await chromium.launch(), errs = [];
  const device = async (withMock = true, opt = devices['iPhone 13']) => {
    const cx = await br.newContext({ ...opt, deviceScaleFactor: 1 }), pg = await cx.newPage();
    pg.on('pageerror', e => errs.push(e.stack.slice(0, 300))); pg.on('console', m => m.type() === 'warning' && errs.push('warn ' + m.text().slice(0, 160)));
    if (withMock) {
      await pg.exposeFunction('__get', p => store.get(p) ?? null); await pg.exposeFunction('__set', (p, d) => { d == null ? store.delete(p) : store.set(p, d); });
      await pg.exposeFunction('__list', p => [...store].filter(([k]) => k.startsWith(p + '/')).map(([k, d]) => [k.split('/').pop(), d])); await pg.addInitScript(mock);
    }
    return pg;
  };
  const a = await device(); await a.goto('http://127.0.0.1:8123/'); await a.waitForTimeout(500);
  console.log('store after opening only:', store.size, 'documents');
  await a.evaluate(() => { S.lessons.board = 1; S.lessons.rook = 2; rate(700, true); logDay(0); S.rec.pip = [2, 0, 1]; Store.save(); Store.saveGame({ ...newGame({ moves: ['e2e4', 'e7e5'], result: 'w' }), id: 'gA', t: 10 }); });
  await a.waitForTimeout(1900);
  const b = await device(); await b.goto('http://127.0.0.1:8123/'); await b.waitForTimeout(600);
  console.log('device B sees', await b.evaluate(() => JSON.stringify([Object.keys(S.lessons), S.rating, S.rec, Store.games.length, Store.sync.state])));
  await b.evaluate(() => { S.lessons.bishop = 3; S.rec.dot = [1, 0, 0]; rate(800, true); logDay(1); Store.save(); }); await b.waitForTimeout(1900);
  await a.reload(); await a.waitForTimeout(600);
  console.log('device A after reload', await a.evaluate(() => JSON.stringify([Object.keys(S.lessons), S.rating, S.rn, S.rec, S.days])));
  await a.evaluate(() => { location.hash = 'progress'; }); await a.waitForTimeout(300); console.log(await a.locator('#sy').innerText());
  // a month of history for the graph
  await a.evaluate(() => { S.hist = [...Array(24)].map((_, i) => [addDays(i - 24), 600 + Math.round(i * 14 + 40 * Math.sin(i))]); S.rn = 140; S.rating = 912; S.themes = { fork: [12, 20], pin: [5, 14], mateIn1: [30, 32], skewer: [3, 9] }; [0, 1, 2, 4].forEach(i => S.days[addDays(-i)] = [1, 6, 1]); location.hash = 'today'; }); await a.waitForTimeout(300);
  await a.screenshot({ path: out + '/s1.png' }); await a.evaluate(() => { document.querySelector('#view').scrollTop = 460; }); await a.screenshot({ path: out + '/s2.png' });
  await a.evaluate(() => { location.hash = 'progress'; }); await a.waitForTimeout(400); const bx = await a.locator('#rc').boundingBox(); await a.mouse.move(bx.x + 200, bx.y + 70); await a.waitForTimeout(100); await a.screenshot({ path: out + '/s3.png' });
  // engine blocked: the built-in search has to carry the game
  const c = await device(false); await c.route('**/stockfish.js', r => r.abort()); await c.goto('http://127.0.0.1:8123/#play'); await c.waitForTimeout(400); await c.locator('#go').click(); await c.waitForTimeout(300);
  await c.evaluate(() => { Store.current = newGame({ rival: 'vera', me: 'b' }); location.hash = 'play'; }); await c.waitForTimeout(200); await c.evaluate(() => { location.hash = 'game'; }); await c.waitForTimeout(3500);
  console.log('no engine:', await c.evaluate(() => Engine.status.state + ' ' + Store.current.moves.join(' ')));
  // desktop
  const d = await device(false, { viewport: { width: 1200, height: 800 } }); await d.goto('http://127.0.0.1:8123/#today'); await d.waitForTimeout(500); await d.screenshot({ path: out + '/w1.png' });
  await d.evaluate(() => { Store.current = newGame({ rival: 'ruth', me: 'w', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6'.split(' ') }); location.hash = 'game'; }); await d.waitForTimeout(900); await d.screenshot({ path: out + '/w2.png' });
  await d.evaluate(() => { location.hash = 'play'; }); await d.waitForTimeout(400); await d.screenshot({ path: out + '/w3.png' });
  const e = await device(false, { viewport: { width: 700, height: 800 } }); await e.goto('http://127.0.0.1:8123/#lesson--fork'); await e.waitForTimeout(500); await e.screenshot({ path: out + '/w4.png' });
  console.log(errs.join('\n') || 'no errors'); await br.close();
})().catch(e => { console.log('DRIVER', e.message); process.exit(1); });
