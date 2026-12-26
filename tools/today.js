const { chromium, devices } = require('playwright'), out = process.argv[2];
(async () => { const br = await chromium.launch(), cx = await br.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }), pg = await cx.newPage(), er = [];
  pg.on('pageerror', e => er.push(e.message)); pg.on('console', m => /error|warning/.test(m.type()) && er.push(m.text()));
  await pg.goto('http://127.0.0.1:8123/'); await pg.waitForTimeout(400);
  const rows = async t => { await pg.evaluate(() => route()); await pg.waitForTimeout(200); console.log(t, '|', (await pg.locator('.list').first().innerText()).replace(/\n+/g, ' / ')); };
  await rows('new'); await pg.evaluate(() => { S.lessons.board = 1; logDay(0); }); await rows('lesson');
  await pg.evaluate(() => { for (let i = 0; i < 5; i++) logDay(1); logDay(2); }); await rows('all'); await pg.screenshot({ path: out + '/t1.png' });
  await pg.evaluate(() => { LESSONS.forEach(l => S.lessons[l.id] = 1); logDay(2); Store.current = newGame({ rival: 'ruth', me: 'w', moves: ['e2e4'] }); }); await rows('course over, game open');
  console.log(er.join('\n') || 'no errors'); await br.close(); })();
