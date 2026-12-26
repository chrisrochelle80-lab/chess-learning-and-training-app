// Plays neighbouring opponents against each other to confirm that each level is stronger than the one before.
// usage: node ladder.js <seconds> pip-dot dot-nell ...
const fs = require('fs'), R = __dirname + '/../app/', SF = require(R + 'lib/stockfish.js');
globalThis.Worker = class {
  constructor() { this.e = SF(); this.e.onmessage = l => this.onmessage && this.onmessage({ data: typeof l === 'string' ? l : l.data }); }
  postMessage(m) { this.e.postMessage(m); }
  terminate() {}
};
globalThis.fetch = async () => { throw Error('no'); };
const files = ['lib/chess.js', 'js/pieces.js', 'js/board.js', 'js/engine.js', 'js/coach.js'];
const A = eval(files.map(f => fs.readFileSync(R + f, 'utf8')).join('\n') + ';({Chess,RIVALS,rivalMove,toMove,readPlacement,PTS,Engine})');
(async () => {
  const end = Date.now() + +process.argv[2] * 1000;
  const pairs = process.argv.slice(3).map(p => p.split('-').map(id => A.RIVALS.find(r => r.id === id)));
  const tally = pairs.map(() => [0, 0, 0]);
  let k = 0;
  while (Date.now() < end) {
    const j = k % pairs.length, flip = Math.floor(k / pairs.length) % 2, [lo, hi] = pairs[j], g = new A.Chess();
    k++;
    let n = 0;
    for (; n < 160 && !g.game_over() && Date.now() < end + 4000; n++) {
      const who = (g.turn() === 'w') !== !!flip ? lo : hi;
      g.move(A.toMove(await A.rivalMove(g.fen(), who)));
    }
    if (n < 40 && !g.game_over()) break; // ran out of time early: do not count it
    const pts = Object.values(A.readPlacement(g.fen())).reduce((s, p) => s + (p[0] === 'w' ? 1 : -1) * A.PTS[p[1]], 0);
    const w = g.in_checkmate() ? (g.turn() === 'b' ? 1 : -1) : g.game_over() || Math.abs(pts) < 3 ? 0 : Math.sign(pts);
    const lo2 = flip ? -w : w;
    tally[j][lo2 > 0 ? 0 : lo2 ? 2 : 1]++;
  }
  pairs.forEach(([a, b], i) => console.log(a.name + ' vs ' + b.name + ': weaker won ' + tally[i][0] + ', drew ' + tally[i][1] + ', stronger won ' + tally[i][2]));
  process.exit();
})();
