// Endgames to play out against the full-strength engine. goal: win, or draw by surviving `hold` moves.
const ENDGAMES = [
  { id: 'e-ladder', name: 'Two rooks: the ladder', goal: 'win', f: '8/8/8/3k4/8/8/8/R6R w - - 0 1', max: 20, tip: 'Fence the king off with one rook, check with the other, repeat. If the king attacks a rook, slide it to the far side.' },
  { id: 'e-queen', name: 'King and queen', goal: 'win', f: '8/8/8/3k4/8/8/8/3QK3 w - - 0 1', max: 25, tip: 'Queen a knight\'s move from the king, follow it to the edge, then bring your king. Watch for stalemate.' },
  { id: 'e-rook', name: 'King and rook', goal: 'win', f: '8/8/8/3k4/8/8/8/3RK3 w - - 0 1', max: 40, tip: 'Cut the king off with the rook. Bring your king opposite, then check to push it back one row.' },
  { id: 'e-pawn', name: 'King and pawn: escort it', goal: 'win', f: '8/3k4/8/3K4/8/3P4/8/8 w - - 0 1', max: 40, tip: 'King in front of the pawn. A quiet pawn step can hand the move to Black, and then Black\'s king has to give way.' },
  { id: 'e-hold', name: 'King against pawn: hold the draw', goal: 'draw', hold: 14, f: '8/8/3k4/8/3PK3/8/8/8 b - - 0 1', tip: 'Stay in front of the pawn. When you must step back, step straight back, then face the king.' },
  { id: 'e-out', name: 'The far-off passed pawn', goal: 'win', f: '8/5ppk/7p/8/P7/7P/5PPK/8 w - - 0 1', max: 60, tip: 'Run with the a-pawn. When their king goes after it, your king eats the other pawns.' },
  { id: 'e-luc', name: 'Lucena: build the bridge', goal: 'win', f: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', max: 40, tip: 'Check the king away, put your rook on the fourth rank, walk out with the king.' },
  { id: 'e-phi', name: 'Philidor: hold with a rook', goal: 'draw', hold: 16, f: '4k3/7R/8/3KP3/8/8/8/r7 b - - 0 1', tip: 'Rook to your sixth rank and wait. When the pawn steps onto that rank, go to the far end and check from behind.' },
  { id: 'e-qp', name: 'Queen against a pawn about to queen', goal: 'win', f: '8/8/8/8/3Q4/4K3/1p6/k7 w - - 0 1', max: 30, tip: 'Pin or check so the enemy king has to block its own pawn, then step closer with your king.' },
  { id: 'e-up', name: 'Convert a rook up', goal: 'win', f: '4r1k1/pp3ppp/8/8/8/8/PP3PPP/2RR2K1 w - - 0 1', max: 70, tip: 'Offer to trade rooks. Then use yours to pick off pawns.' },
];

// Openings: you learn one side. note[i] explains the move at ply i.
const OPENINGS = [
  { id: 'italian', name: 'Italian Game', me: 'w', about: 'The classic first opening: quick development and pressure on f7.', lines: [
    { name: 'Quiet main line', m: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6', n: { 0: 'Take the centre and open lines for queen and bishop.', 2: 'Develop and attack e5 at once.', 4: 'The Italian bishop, aimed at f7, the weakest point in Black\'s camp.', 6: 'Prepares d4 and gives the bishop a retreat.', 8: 'Solid. It guards e4 and frees the other bishop.', 10: 'King safe before anything opens up.', 12: 'The rook backs up e4. Next comes the knight tour Nbd2, f1, g3.' } },
    { name: 'Two Knights: Ng5 attack', m: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Bd3', n: { 0: 'Take the centre.', 2: 'Attack e5.', 4: 'Aim at f7.', 6: 'A second attacker on f7. Black has only one good answer.', 8: 'Take the pawn that blocks your bishop.', 10: 'Check first, so the bishop gets away from the knight with tempo.', 12: 'You are a pawn up for the moment.', 14: 'Keep the bishop and guard e4. Black has activity for the pawn, so develop carefully.' } },
  ] },
  { id: 'london', name: 'London System', me: 'w', about: 'The same sturdy set-up against almost anything. Little to memorise.', lines: [
    { name: 'Main set-up', m: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3', n: { 0: 'Take the centre with a pawn the queen already protects.', 2: 'The London bishop comes out before the pawns shut it in.', 4: 'Support d4 and open the way for the other bishop.', 6: 'The pawn triangle c3, d4, e3 is hard to crack.', 8: 'This knight first, so ...Qb6 can be met calmly.', 10: 'All pieces head for the king\'s side.', 12: 'Keep the bishop. If Black takes, you open the h-file.', 14: 'Points at h7. Ne5 and f4 often follow.' } },
    { name: 'When Black goes ...Qb6', m: 'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6 Qb3 Nf6 Nd2', n: { 0: 'Centre.', 2: 'Bishop out.', 4: 'Hold the centre.', 6: 'The triangle again.', 8: 'Meet the queen head on. If Black takes on b3, axb3 opens the a-file for your rook.', 10: 'Develop and keep b3 covered.' } },
  ] },
  { id: 'qg', name: 'Queen\'s Gambit', me: 'w', about: 'Offer a side pawn to win the centre. You nearly always get it back.', lines: [
    { name: 'Declined', m: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4', n: { 0: 'Centre.', 2: 'The gambit. If the c-pawn is taken you get a big centre.', 4: 'More pressure on d5.', 6: 'Pin the knight that guards d5.', 8: 'Open the way for the last bishop.', 10: 'Develop. Rc1 and Bd3 come next.', 12: 'Keep the pin.' } },
    { name: 'Accepted', m: 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6', n: { 0: 'Centre.', 2: 'The gambit.', 4: 'No hurry to win the pawn back. First stop ...e5.', 6: 'Now the bishop attacks c4.', 8: 'Pawn regained, and the bishop is on a great square.', 10: 'King safe. You will play Qe2 and Rd1.' } },
  ] },
  { id: 'ruy', name: 'Ruy Lopez', me: 'w', about: 'Pressure on the knight that defends e5. The richest of the e4 openings.', lines: [
    { name: 'Closed', m: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3', n: { 0: 'Centre.', 2: 'Attack e5.', 4: 'Question the defender of e5.', 6: 'Keep the pressure.', 8: 'You can leave e4 for a move: if Black takes it, your rook gets the e-file.', 10: 'Now e4 is guarded and e5 is a real threat.', 12: 'The bishop finds its diagonal toward f7.', 14: 'Prepares d4 and gives the bishop c2.', 16: 'Stops ...Bg4 before you play d4.' } },
  ] },
  { id: 'caro', name: 'Caro-Kann', me: 'b', about: 'A solid answer to 1. e4. You keep a healthy pawn structure and your bishop gets out.', lines: [
    { name: 'Classical', m: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7', n: { 1: 'Prepares ...d5 with a pawn ready to take back.', 3: 'Challenge the centre.', 5: 'Give up the centre pawn to free your pieces.', 7: 'The point of the opening: the bishop is out before ...e6, and it attacks the knight.', 9: 'Step back out of danger.', 11: 'Give the bishop a hole on h7. White threatened h5.', 13: 'Stops Ne5 and prepares ...Ngf6.' } },
    { name: 'Advance', m: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 Nd7 O-O Ne7', n: { 1: 'Prepare ...d5.', 3: 'Hit the centre.', 5: 'Bishop outside the pawn chain.', 7: 'Now close it. The bishop is already free.', 9: 'Develop and prepare ...c5.', 11: 'The knight heads for g6 or c8. ...c5 is your main break.' } },
  ] },
  { id: 'e5', name: 'Answering 1. e4 with e5', me: 'b', about: 'The most natural defence. Learn how to meet the Italian and the early attacks.', lines: [
    { name: 'Against the Italian', m: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6', n: { 1: 'Equal share of the centre.', 3: 'Protect e5 and develop.', 5: 'Same good diagonal for you, aimed at f2.', 7: 'Attack e4 while developing.', 9: 'Solid. Opens the other bishop.', 11: 'Makes a retreat on a7 for the bishop.' } },
    { name: 'Against the four-move mate', m: 'e4 e5 Bc4 Nc6 Qh5 g6 Qf3 Nf6 Ne2 Bg7', n: { 1: 'Centre.', 3: 'Develop, and guard e5.', 5: 'Stops Qxf7 mate and kicks the queen.', 7: 'Blocks the queen\'s second try at f7.', 9: 'You are ahead in development. Castle next.' } },
  ] },
  { id: 'sicilian', name: 'Sicilian Defence', me: 'b', about: 'Fight for the win from move one. Sharper than the others here.', lines: [
    { name: 'Dragon', m: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O', n: { 1: 'Fight for d4 with a side pawn.', 3: 'Controls e5 and opens a bishop.', 5: 'Trade a side pawn for a centre pawn. That is the Sicilian bargain.', 7: 'Attack e4 so the c-pawn gets blocked by Nc3.', 9: 'The dragon: the bishop will rule the long diagonal.', 11: 'There it is.', 13: 'King safe. Use the open c-file.' } },
  ] },
  { id: 'french', name: 'French Defence', me: 'b', about: 'Lock the centre, then attack White\'s pawn chain from its base.', lines: [
    { name: 'Advance', m: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Be2 cxd4 cxd4 Nge7', n: { 1: 'Prepares ...d5 with solid support.', 3: 'Challenge e4.', 5: 'Attack the base of the chain, d4. This is always the plan.', 7: 'More pressure on d4.', 9: 'And more. The queen also eyes b2.', 11: 'Trade so that d4 stays a target.', 13: 'The knight goes to f5, hitting d4 yet again.' } },
  ] },
  { id: 'qgd', name: 'Answering 1. d4: Queen\'s Gambit Declined', me: 'b', about: 'Classical and solid. A good single answer to 1. d4.', lines: [
    { name: 'Main line', m: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6', n: { 1: 'Equal share of the centre.', 3: 'Hold d5 with a pawn.', 5: 'Develop and protect d5 again.', 7: 'Break the pin.', 9: 'King safe.', 11: 'Ask the bishop what it wants.', 13: 'Your light bishop gets a home on b7.' } },
    { name: 'Against the London', m: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6', n: { 1: 'Centre.', 3: 'Develop.', 5: 'Hit d4 straight away.', 7: 'More pressure on d4.', 9: 'Open the way for the bishop.', 11: 'Offer to trade White\'s best piece.' } },
  ] },
  { id: 'kid', name: 'King\'s Indian Defence', me: 'b', about: 'Let White build a big centre, then strike at it.', lines: [
    { name: 'Classical', m: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7', n: { 1: 'Stops e4 for now.', 3: 'The bishop goes to the long diagonal.', 5: 'It looks at d4 and beyond.', 7: 'Stop e5. White has the centre, you have a target.', 9: 'King safe before you strike.', 11: 'The strike.', 13: 'Provoke White into closing the centre.', 15: 'With the centre closed, prepare ...f5 and attack the king.' } },
  ] },
];

const GLOSSARY = [
  ['Bad bishop', 'A bishop whose own pawns stand on its colour and block it.'], ['Back rank', 'The row where your king starts. A king trapped there by its own pawns can be mated by a rook or queen.'],
  ['Battery', 'Two pieces lined up behind each other, such as queen and bishop on one diagonal.'], ['Blunder', 'A serious mistake that changes who is winning.'], ['Castling', 'King moves two squares toward a rook, which hops over. Once per game.'],
  ['Centre', 'The squares e4, d4, e5 and d5. Pieces here reach more of the board.'], ['Check', 'An attack on the king. It must be answered at once.'], ['Checkmate', 'Check with no way out. The game ends.'],
  ['Deflection', 'Forcing a defender away from the thing it protects.'], ['Development', 'Getting knights and bishops off the back rank and into play.'], ['Discovered attack', 'Moving one piece so another behind it attacks.'],
  ['Double check', 'Two pieces give check together. Only a king move helps.'], ['Doubled pawns', 'Two pawns of one colour on the same file.'], ['En passant', 'Capturing a pawn that has just jumped two squares, as if it had moved one.'],
  ['En prise', 'A piece left where it can be taken for nothing.'], ['Endgame', 'The phase with few pieces left, when kings join in.'], ['Exchange', 'Winning the exchange means getting a rook for a bishop or knight.'], ['Fianchetto', 'A bishop on b2, g2, b7 or g7, aiming down the long diagonal.'],
  ['File', 'A column, a to h.'], ['Fork', 'One piece attacks two or more at once.'], ['Gambit', 'Offering a pawn in the opening for quick development or space.'], ['Hanging', 'Unprotected and attacked.'],
  ['Isolated pawn', 'A pawn with no friendly pawn on either file beside it.'], ['Luft', 'An escape square for the king, usually made with h3 or h6.'], ['Middlegame', 'After the opening, before the endgame.'], ['Minor piece', 'A knight or bishop.'],
  ['Open file', 'A file with no pawns. Rooks want to be there.'], ['Opposition', 'Kings facing each other with one square between. Whoever does not have to move has it.'], ['Outpost', 'A square in enemy territory that no enemy pawn can attack.'],
  ['Passed pawn', 'No enemy pawn can block or capture it on its way.'], ['Pin', 'A piece that cannot move without exposing something more valuable behind it.'], ['Promotion', 'A pawn reaching the last rank turns into another piece.'], ['Rank', 'A row, 1 to 8.'],
  ['Sacrifice', 'Giving up material on purpose.'], ['Skewer', 'The valuable piece is attacked first and has to move, exposing what is behind it.'], ['Smothered mate', 'A knight mates a king boxed in by its own pieces.'], ['Stalemate', 'No legal moves and not in check. A draw.'],
  ['Tempo', 'One turn. Gaining a tempo means making a threat while improving your position.'], ['Underpromotion', 'Promoting to something other than a queen.'], ['Zugzwang', 'Being forced to move when every move makes things worse.'], ['Zwischenzug', 'An in-between move, played before the reply everyone expects.'],
];

const THEMES = {
  mateIn1: 'Mate in 1', mateIn2: 'Mate in 2', mateIn3: 'Mate in 3', hangingPiece: 'Free pieces', fork: 'Forks', pin: 'Pins', skewer: 'Skewers', discoveredAttack: 'Discovered attacks', doubleCheck: 'Double check',
  backRankMate: 'Back rank', smotheredMate: 'Smothered mate', trappedPiece: 'Trapped pieces', deflection: 'Deflection', attraction: 'Luring', capturingDefender: 'Removing the defender', intermezzo: 'In-between moves', sacrifice: 'Sacrifices',
  promotion: 'Promotion', defensiveMove: 'Defence', quietMove: 'Quiet moves', kingsideAttack: 'King attack', rookEndgame: 'Rook endings', pawnEndgame: 'Pawn endings',
};
