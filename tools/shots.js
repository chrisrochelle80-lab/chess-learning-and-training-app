const { chromium, devices } = require('playwright');
(async () => {
  const br = await chromium.launch(), out = process.argv[2], cx = await br.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, colorScheme: process.argv[3] || 'light' }), pg = await cx.newPage(), errs = [];
  pg.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text().slice(0, 200))); pg.on('pageerror', e => errs.push('PAGE ' + e.stack.slice(0, 300)));
  const views = (process.argv[4] || 'today learn lesson--rook play game train puzzles opening--italian--0--learn endgame--e-ladder progress explore games').split(' ');
  await pg.goto('http://127.0.0.1:8123/');
  for (const v of views) { await pg.evaluate(h => { location.hash = h; }, v); await pg.waitForTimeout(v === 'puzzles' || v === 'explore' ? 2500 : 700); await pg.screenshot({ path: `${out}/s_${v.split('--').slice(0, 2).join('-')}.png` });
    const o = await pg.evaluate(() => { const v = document.querySelector('#view'); return [document.documentElement.scrollWidth, v.scrollWidth, v.clientWidth, v.scrollHeight, v.clientHeight]; }); console.log(v, o.join(' ')); }
  console.log(errs.join('\n') || 'no errors'); await br.close();
})();
