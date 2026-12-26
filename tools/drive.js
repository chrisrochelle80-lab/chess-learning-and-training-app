// Plays through the app like a person would. usage: node drive.js <part> <out dir>
const { chromium, devices } = require('playwright'), [part, out] = process.argv.slice(2);
(async () => {
  const br = await chromium.launch(), cx = await br.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }), pg = await cx.newPage(), errs = [];
  pg.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text().slice(0, 300))); pg.on('pageerror', e => errs.push('PAGE ' + e.stack.slice(0, 400)));
  const go = h => pg.evaluate(h => { location.hash = h; }, h), txt = q => pg.locator(q).innerText().catch(() => ''), shot = n => pg.screenshot({ path: `${out}/d_${n}.png` });
  const tap = async s => { const bx = await pg.locator('.board').boundingBox(), fl = await pg.evaluate(() => document.querySelector('.b-coords .rk').textContent === '1'); let x = 'abcdefgh'.indexOf(s[0]), y = 8 - +s[1]; if (fl) { x = 7 - x; y = 7 - y; } await pg.touchscreen.tap(bx.x + (x + .5) * bx.width / 8, bx.y + (y + .5) * bx.height / 8); };
  const mv = async u => { await tap(u.slice(0, 2)); await tap(u.slice(2, 4)); if (u[4]) { await pg.locator(`.promo button[data-k=${u[4]}]`).click({ timeout: 2000 }); } };
  await pg.goto('http://127.0.0.1:8123/'); await pg.waitForTimeout(300);
  if (part.startsWith('lessons')) { // solve every lesson with the taught answers
    const [k, n] = part.split(':')[1].split('/').map(Number);
    const ids = process.argv[4] ? process.argv[4].split(',') : (await pg.evaluate(() => LESSONS.map(l => l.id))).filter((_, i) => i % n === k); let bad = 0;
    await pg.evaluate(() => { const w = window.setTimeout; window.setTimeout = (f, t, ...a) => w(f, t > 100 && t < 2000 ? 30 : t, ...a); });
    for (const id of ids) {
      await go('lesson--' + id); await pg.waitForTimeout(60);
      for (let guard = 0; guard < 60; guard++) {
        const at = await txt('#side'); if (await pg.locator('#txt h2').count()) break;
        const nx = pg.locator('#nx'); if (await nx.count()) { await nx.click(); await pg.waitForTimeout(20); continue; }
        const right = pg.locator('.opt'); if (await right.count()) { const t = await txt('#txt'), a = await pg.evaluate(([id, t, k]) => { const st = LESSONS.find(l => l.id === id).steps; return (st[k]?.t === t ? st[k] : st.find(s => s.t === t))?.a; }, [id, t, parseInt(at) - 1]); await right.nth(a).click(); await pg.locator('#ft .btn').first().click(); continue; }
        const step = await pg.evaluate(([id, t]) => { const s = LESSONS.find(l => l.id === id).steps.find(s => s.t === t); return s && JSON.parse(JSON.stringify(s)); }, [id, await txt('#txt')]);
        if (step?.tap) { for (const s of step.tap) await tap(s); await pg.waitForTimeout(20); continue; }
        if (step?.stars) { // walk the shortest route
          const path = await pg.evaluate(s => { const start = readPlacement(s.f); let q = [[start, starPiece(s), s.stars, []]]; const seen = new Set(); while (q.length) { const nx = []; for (const [m, at, left, p] of q) for (const to of starReach(m, at)) { const rest = left.filter(x => x !== to), pp = [...p, at + to]; if (!rest.length) return pp; const k = to + rest.join(); if (seen.has(k)) continue; seen.add(k); const m2 = { ...m }; m2[to] = m2[at]; delete m2[at]; nx.push([m2, to, rest, pp]); } q = nx; } }, step);
          for (const u of path) { await mv(u); await pg.waitForTimeout(20); } continue; }
        const hp = pg.locator('#hp'); if (await hp.count()) { // use "Show me" and follow the arrow
          await hp.click(); await pg.waitForTimeout(30);
          const u = await pg.evaluate(() => { const g = document.querySelector('.b-arrows line'); if (!g) return null; const p = document.querySelector('.b-arrows path').getAttribute('d').match(/M([\d.]+) ([\d.]+)/), f = document.querySelector('.b-coords .rk').textContent === '1', sq = (x, y) => f ? xySq(7 - x, 7 - y) : xySq(x, y), x1 = +g.getAttribute('x1'), y1 = +g.getAttribute('y1'); return sq(Math.floor(x1), Math.floor(y1)) + sq(Math.floor(+p[1]), Math.floor(+p[2])); });
          if (!u) { errs.push(id + ' ' + at + ' no arrow'); break; }
          const wantP = step?.L?.split(' ')[0].split('|')[0][4]; await mv(u); await pg.waitForTimeout(20); const pr = pg.locator(`.promo button[data-k=${wantP || 'q'}]`); if (await pr.count()) await pr.click(); await pg.waitForTimeout(90); continue; }
        await pg.waitForTimeout(120);
      }
      const ok = await pg.locator('#txt h2').count(); if (!ok) { bad++; errs.push(`${id} stuck at ${await txt('#side')}: ${(await txt('#txt')).slice(0, 80)} | ${await txt('#fb')}`); }
    }
    console.log('lessons finished', ids.length - bad, 'of', ids.length, 'saved', await pg.evaluate(() => Object.keys(S.lessons).length)); await shot('lesson_end');
  }
  if (part === 'puzzles') {
    await go('puzzles'); let done = 0, wrongShown = 0;
    for (let i = 0; i < 6; i++) {
      await pg.waitForFunction(() => document.querySelector('.tools') && !document.querySelector('#nx'), null, { timeout: 8000 }); await pg.waitForTimeout(1000);
      if (i === 1) { // make a wrong move on purpose
        const w = await pg.evaluate(async () => { const all = await loadPuzzles(), fen = placement(readPlacement([...document.querySelectorAll('.pc')].length ? 'x' : 'x') || {}); return null; }).catch(() => null);
        await pg.locator('#hi').click(); await pg.waitForTimeout(200); await shot('puzzle_hint'); wrongShown++;
      }
      for (let k = 0; k < 5 && !(await pg.locator('#nx').count()); k++) { await pg.locator('#an').click(); await pg.waitForTimeout(1700); }
      if (await pg.locator('#nx').count()) { done++; if (i === 0) await shot('puzzle_done'); await pg.locator('#nx').click(); }
    }
    console.log('puzzles', done, await pg.evaluate(() => JSON.stringify([S.rating, S.rn, Object.keys(S.due).length, S.hist, S.days])));
    const solved = await pg.evaluate(async () => { const a = await loadPuzzles(); return [a.length, a[0].id, a.at(-1).r]; }); console.log(solved);
    await go('rush'); await pg.waitForTimeout(500); await pg.locator('#st').click(); await pg.waitForTimeout(1200); await shot('rush');
    await go('squares'); await pg.waitForTimeout(200); await pg.locator('#st').click(); for (let i = 0; i < 5; i++) { await tap(await txt('.big')); await pg.waitForTimeout(60); } console.log('squares:', await txt('#say')); await shot('squares');
    await go('hops'); await pg.waitForTimeout(200); await shot('hops');
  }
  if (part === 'game') {
    await go('play'); await pg.waitForTimeout(300); await pg.locator('#go').click(); await pg.waitForTimeout(500);
    const ply = () => pg.evaluate(() => Store.current?.moves.length ?? -1), turn = async n => { for (let i = 0; i < 80 && (await ply()) < n; i++) await pg.waitForTimeout(100); return ply(); };
    await mv('e2e4'); console.log('after e4', await turn(2), await txt('#msg')); await pg.waitForTimeout(900); await shot('game1');
    await pg.locator('#hi').click(); await pg.waitForTimeout(1200); console.log('hint:', await txt('#msg')); await pg.locator('#hi').click(); await pg.waitForTimeout(600); console.log('hint2:', await txt('#msg')); await shot('game_hint');
    await pg.locator('#un').click(); await pg.waitForTimeout(300); console.log('take back ->', await ply());
    // a blunder: walk the queen into danger from a set position
    await pg.evaluate(() => { Store.current = newGame({ rival: 'ruth', me: 'w', moves: 'e2e4 e7e5 d1h5 b8c6'.split(' ') }); location.hash = 'play'; }); await pg.waitForTimeout(200); await go('game'); await pg.waitForTimeout(900);
    await mv('h5h7'); await pg.waitForTimeout(3500); console.log('coach:', await txt('#msg')); await shot('coach'); await pg.locator('#tb').click(); await pg.waitForTimeout(300); console.log('ply after take back', await ply());
    await mv('f1c4'); console.log('reply', await turn(6)); await pg.waitForTimeout(500);
    // finish a game by mate and review it
    await pg.evaluate(() => { Store.current = newGame({ rival: 'pip', me: 'w', moves: 'e2e4 e7e5 f1c4 b8c6 g1h3 a7a6 d1h5 g8f6'.split(' ') }); location.hash = 'play'; }); await pg.waitForTimeout(200); await go('game'); await pg.waitForTimeout(500);
    await mv('h5f7'); await pg.waitForTimeout(600); console.log('end:', await txt('#msg')); await shot('game_end');
    await pg.locator('a[href^="#review"]').click(); await pg.waitForSelector('.grade', { timeout: 60000 }); await pg.waitForTimeout(300); console.log('review:', (await txt('#msg')).slice(0, 300), '|', (await txt('#sum')).replace(/\n+/g, ' / ')); await shot('review');
    await go('games'); await pg.waitForTimeout(200); await pg.locator('#pgn').fill('[Event "x"]\n[White "A"]\n[Black "B"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1'); await pg.locator('#sd button').nth(1).click(); await pg.locator('#im').click(); await pg.waitForSelector('.grade', { timeout: 30000 }); console.log('import:', (await txt('#msg')).slice(0, 200)); 
    const t = pg.locator('#try'); await pg.locator('#nv [data-n=first]').click(); await pg.locator('#nv [data-n=next]').click(); await pg.locator('#nv [data-n=next]').click(); await pg.locator('#nv [data-n=next]').click(); console.log('ply3:', await txt('#msg')); await shot('review2');
  }
  if (part === 'drills') {
    await go('opening--italian--0--learn'); await pg.waitForTimeout(500);
    for (const m of 'e2e4 g1f3 f1c4 c2c3 d2d3 e1g1 f1e1'.split(' ')) { await mv(m); await pg.waitForTimeout(1000); } await pg.waitForTimeout(500); console.log('learn:', await txt('#txt')); await shot('opening_done');
    await pg.locator('#ag').click(); await pg.waitForTimeout(500); await mv('d2d4'); await pg.waitForTimeout(300); console.log('wrong:', await txt('#fb'));
    for (const m of 'e2e4 g1f3 f1c4 c2c3 d2d3 e1g1 f1e1'.split(' ')) { await mv(m); await pg.waitForTimeout(1000); } console.log('test:', (await txt('#txt')).slice(0, 80));
    await go('opening--caro'); await pg.waitForTimeout(400); await shot('opening_list');
    await go('endgame--e-queen'); await pg.waitForTimeout(500);
    for (let i = 0; i < 14; i++) { if (!(await pg.locator('#hi').count())) break; await pg.locator('#hi').click(); await pg.waitForTimeout(1050); const u = await pg.evaluate(() => { const g = document.querySelector('.b-arrows line'); if (!g) return null; const p = document.querySelector('.b-arrows path').getAttribute('d').match(/M([\d.]+) ([\d.]+)/); return xySq(Math.floor(+g.getAttribute('x1')), Math.floor(+g.getAttribute('y1'))) + xySq(Math.floor(+p[1]), Math.floor(+p[2])); }); if (!u) { await pg.waitForTimeout(400); continue; } await mv(u); await pg.waitForTimeout(1250); }
    console.log('queen mate:', await txt('#fb'), await txt('#side')); await shot('endgame');
    await go('explore'); await pg.waitForTimeout(600); await pg.locator('#fen').fill('8/8/8/8/8/8/8/8 w - - 0 1'); await pg.locator('#fen').press('Enter'); await pg.locator('#fen').blur(); console.log('bad fen:', await txt('#er')); await pg.locator('#fen').fill('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'); await pg.locator('#fen').blur(); await pg.waitForTimeout(1200); console.log('explore:', await txt('#ln')); await shot('explore');
    await go('play'); await pg.waitForTimeout(200); await pg.locator('#duo').click(); await pg.waitForTimeout(300); await mv('e2e4'); await pg.waitForTimeout(900); await mv('e7e5'); await pg.waitForTimeout(900); console.log('duo ply', await pg.evaluate(() => Store.current.moves.join(' '))); await shot('duo');
  }
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'no errors'); await br.close();
})().catch(e => { console.log('DRIVER', e.message.slice(0, 600)); process.exit(1); });
