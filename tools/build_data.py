"""Builds data/puzzles.csv, data/openings.csv and js/pieces.js from downloaded sources."""
import csv, json, sys, glob, random, collections, re, os
import chess
D, OUT = sys.argv[1], sys.argv[2]
random.seed(7)
KEEP = ['mateIn1','mateIn2','mateIn3','hangingPiece','fork','pin','skewer','discoveredAttack','doubleCheck','backRankMate',
        'smotheredMate','trappedPiece','deflection','attraction','capturingDefender','intermezzo','sacrifice','promotion','defensiveMove',
        'quietMove','rookEndgame','pawnEndgame','queenEndgame','bishopEndgame','knightEndgame','exposedKing','kingsideAttack','advancedPawn','xRayAttack','interference','zugzwang']
rows = {}
with open(D+'/repos/cocodedk_chess-puzzles/app/src/main/assets/puzzles.csv') as f:
    for r in csv.DictReader(f): rows[r['PuzzleId']] = (r['PuzzleId'], r['FEN'], r['Moves'], int(r['Rating']), r['Themes'], 0)
n1 = len(rows)
for p in glob.glob(D+'/repos/jupiutrera_open-chess/public/data/puzzles/r*.json'):
    for r in json.load(open(p)): rows.setdefault(r[0], (*r[:5], 1))
print('sources', n1, len(rows))
good, bad = [], 0
for pid, fen, moves, rating, themes, src in rows.values():
    if rating > 2300 or not re.fullmatch(r'\w{5}', pid): continue
    b = chess.Board(fen); ms = moves.split(); ok = b.is_valid() and len(ms) % 2 == 0
    for m in ms:
        mv = chess.Move.from_uci(m)
        if mv not in b.legal_moves: ok = False; break
        b.push(mv)
    th = [t for t in themes.split() if t in KEEP]
    if ok and any(t.startswith('mateIn') for t in themes.split()) and not b.is_checkmate(): ok = False
    if not ok or not th: bad += 1; continue
    # drop en passant/halfmove counters: they are rebuilt as "0 1"
    f = fen.split(' ')
    good.append((pid, ' '.join(f[:4]), moves, rating, ' '.join(th), src))
print('valid', len(good), 'rejected', bad)
band = lambda r: (r[3]//100)*100
by = collections.defaultdict(list)
for g in good: by[band(g)].append(g)
want = lambda b: 380 if b < 1200 else 300 if b < 1700 else 200
pick = []
for b in sorted(by):
    pool = by[b]; random.shuffle(pool); pool.sort(key=lambda r: r[5]); need = want(b); chosen = {}; cnt = collections.Counter()
    for t in KEEP[:18] + ['rookEndgame','pawnEndgame']:         # a floor for each theme first
        for r in pool:
            if cnt[t] >= need//16: break
            if t in r[4].split() and r[0] not in chosen:
                chosen[r[0]] = r; cnt.update(r[4].split())
    for r in pool:
        if len(chosen) >= need: break
        chosen.setdefault(r[0], r)
    pick += chosen.values()
pick.sort(key=lambda r: (r[3], r[0]))
with open(OUT+'/data/puzzles.csv','w') as f:
    f.write('id,fen,moves,rating,themes\n')
    for r in pick: f.write(','.join(map(str, r[:5]))+'\n')
c = collections.Counter(t for r in pick for t in r[4].split()); print(len(pick), dict(c)); print(collections.Counter(band(r) for r in pick))
print(os.path.getsize(OUT+'/data/puzzles.csv'))
# openings
def h(s):
    x = 2166136261
    for ch in s.encode(): x = ((x ^ ch) * 16777619) & 0xffffffff
    return format(x, '08x')
seen = {}
for l in 'abcde':
    for r in csv.DictReader(open(f'{D}/eco_{l}.tsv'), delimiter='\t'):
        b = chess.Board()
        for tok in r['pgn'].split():
            if tok[0].isdigit() and tok.endswith('.'): continue
            b.push_san(tok)
        k = h(b.board_fen()+' '+('w' if b.turn else 'b'))
        assert k not in seen or seen[k][0] == b.board_fen(), k
        if len(b.move_stack) <= 16: seen[k] = (b.board_fen(), r['eco'], r['name'])
with open(OUT+'/data/openings.csv','w') as f:
    f.write('key,eco,name\n')
    for k, v in seen.items(): f.write(f'{k},{v[1]},"{v[2]}"\n')
print('openings', len(seen), os.path.getsize(OUT+'/data/openings.csv'))
# pieces
sym = {}
for c in 'wb':
    for p in 'KQRBNP':
        s = open(f'{D}/cburnett/{c}{p}.svg').read(); inner = re.search(r'<svg[^>]*>(.*)</svg>', s, re.S).group(1)
        sym[c+p.lower()] = inner.strip()
with open(OUT+'/js/pieces.js','w') as f:
    f.write('// Piece drawings by Colin M.L. Burnett (Cburnett), Wikimedia Commons, GPLv2+ / BSD / CC BY-SA 3.0\nconst PIECES = ' + json.dumps(sym, indent=1) + ';\n')
