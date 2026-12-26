// The course. Each step is one of:
//   say   : text beside a position                      { t, f, hl:[squares], ar:[from+to] }
//   tap   : find squares                                { t, f, tap:[squares], ok }
//   stars : move one white piece alone to every star    { t, f, stars:[squares], par }
//   line  : play the moves; replies are automatic       { t, f, L:'e2e4|d2d4 e7e5 g1f3', alt:'also fine', ok }
//   mate  : force checkmate in n                        { t, f, mate:n, ok }
//   ask   : pick an answer                              { t, f, opts:[..], a:index, ok }
//   real  : n easy puzzles from real games on a theme   { real:'fork', n:3 }
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const CHAPTERS = [
  { id: 'rules', name: 'The pieces', pc: 'wp', about: 'The board, and how everything moves.' },
  { id: 'mate', name: 'Check, checkmate and special moves', pc: 'wk', about: 'How games end, and the three odd moves.' },
  { id: 'first', name: 'Playing a good first game', pc: 'wn', about: 'What to do when nobody tells you what to do.' },
  { id: 'mates', name: 'Checkmates everyone should know', pc: 'wq', about: 'The finishing patterns.' },
  { id: 'tactics', name: 'Tactics', pc: 'bn', about: 'The tricks that win most games.' },
  { id: 'endings', name: 'Endgames', pc: 'wr', about: 'Turning a small lead into a win.' },
  { id: 'plans', name: 'Making a plan', pc: 'wb', about: 'What strong players look for between tactics.' },
];
const LESSONS = [
  // ---------- The pieces
  { id: 'board', ch: 'rules', name: 'The board', steps: [
    { t: 'Two players, 16 pieces each, 64 squares. White always moves first, then you take turns. You must move when it is your turn.', f: START },
    { t: 'Every square has a name. Columns are files, a to h. Rows are ranks, 1 to 8. Say the letter first, then the number: this is e4.', f: '8/8/8/8/8/8/8/8', hl: ['e4'] },
    { t: 'Tap e4.', f: '8/8/8/8/8/8/8/8', tap: ['e4'], ok: 'Right. File e, rank 4.' },
    { t: 'Tap b7.', f: '8/8/8/8/8/8/8/8', tap: ['b7'], ok: 'That is b7.' },
    { t: 'Tap g1.', f: '8/8/8/8/8/8/8/8', tap: ['g1'], ok: 'Yes, near the bottom right corner.' },
    { t: 'Two checks when you set up a real board: the corner at your right hand is a light square, and each queen starts on a square of its own colour.', f: START, hl: ['h1', 'd1', 'd8'] },
    { t: 'Tap the square where the white queen starts.', f: '8/8/8/8/8/8/8/8', tap: ['d1'], ok: 'd1, a light square for the white queen.' },
  ] },
  { id: 'rook', ch: 'rules', name: 'The rook', steps: [
    { t: 'A rook moves in straight lines along files and ranks, as far as the way is clear.', f: '8/8/8/3R4/8/8/8/8', hl: ['d6', 'd7', 'd8', 'd4', 'd3', 'd2', 'd1', 'a5', 'b5', 'c5', 'e5', 'f5', 'g5', 'h5'] },
    { t: 'Collect both stars in 2 moves.', f: '8/8/8/8/8/8/8/R7', stars: ['a6', 'g6'], par: 2 },
    { t: 'You capture by landing on an enemy piece, and it leaves the board. Your own pieces are in your way. Take both black pawns.', f: '8/8/3p4/8/8/3R2p1/8/8', stars: ['d6', 'g3'], par: 3 },
    { t: 'Rooks cannot jump. Reach the star in 2 moves, going round the pawn.', f: '8/8/8/8/1P6/8/8/1R6', stars: ['b6'], par: 3 },
  ] },
  { id: 'bishop', ch: 'rules', name: 'The bishop', steps: [
    { t: 'A bishop moves diagonally, as far as the way is clear.', f: '8/8/8/3B4/8/8/8/8', hl: ['c6', 'b7', 'a8', 'e4', 'f3', 'g2', 'h1', 'e6', 'f7', 'g8', 'c4', 'b3', 'a2'] },
    { t: 'Collect the stars in 2 moves.', f: '8/8/8/8/8/8/8/2B5', stars: ['f4', 'd6'], par: 2 },
    { t: 'A bishop never leaves the colour it starts on. You have one for light squares and one for dark. Take all three pawns.', f: '8/8/1p6/8/3p4/8/5p2/B7', stars: ['d4', 'b6', 'f2'], par: 3 },
    { t: 'Can this bishop ever reach the marked square?', f: '8/8/8/8/8/8/8/2B5', hl: ['e4'], opts: ['Yes, in two moves', 'No, never'], a: 1, ok: 'c1 is dark and e4 is light. This bishop only ever sees dark squares.' },
  ] },
  { id: 'queen', ch: 'rules', name: 'The queen', steps: [
    { t: 'The queen moves like a rook and a bishop together. It is your strongest piece.', f: '8/8/8/3Q4/8/8/8/8', hl: ['d6', 'd7', 'd8', 'd4', 'd3', 'd2', 'd1', 'a5', 'b5', 'c5', 'e5', 'f5', 'g5', 'h5', 'c6', 'b7', 'a8', 'e4', 'f3', 'g2', 'h1', 'e6', 'f7', 'g8', 'c4', 'b3', 'a2'] },
    { t: 'Collect the stars in 3 moves.', f: '8/8/8/8/8/8/8/3Q4', stars: ['d7', 'h3', 'c8'], par: 3 },
    { t: 'Take all four pawns in 4 moves.', f: '8/2p5/8/8/2p2pp1/8/8/2Q5', stars: ['g4', 'c4', 'f4', 'c7'], par: 4 },
  ] },
  { id: 'king', ch: 'rules', name: 'The king', steps: [
    { t: 'The king moves one square in any direction. Lose it and you lose the game, so it may never step onto an attacked square.', f: '8/8/8/3K4/8/8/8/8', hl: ['c6', 'd6', 'e6', 'c5', 'e5', 'c4', 'd4', 'e4'] },
    { t: 'Walk to the star in 3 moves.', f: '8/8/8/8/8/8/8/4K3', stars: ['g4'], par: 3 },
    { t: 'The black rook controls the whole marked file. Tap every square the white king can move to.', f: '3r3k/8/8/8/8/8/8/4K3', hl: ['d1', 'd2'], tap: ['e2', 'f1', 'f2'], ok: 'Three safe squares. d1 and d2 are covered by the rook.' },
  ] },
  { id: 'knight', ch: 'rules', name: 'The knight', steps: [
    { t: 'The knight moves in an L: two squares one way, then one to the side. It always lands on the opposite colour.', f: '8/8/8/3N4/8/8/8/8', hl: ['b6', 'c7', 'e7', 'f6', 'f4', 'e3', 'c3', 'b4'] },
    { t: 'Collect the stars in 2 moves.', f: '8/8/8/8/8/8/8/1N6', stars: ['c3', 'e4'], par: 2 },
    { t: 'The knight is the only piece that can jump over others. Jump out and take the pawn in 2 moves.', f: '8/8/8/8/3p4/8/4PPPP/4KBNR', stars: ['d4'], par: 2, only: 'g1' },
    { t: 'Moving one square over takes a knight several hops. Reach the star in 3 moves.', f: '8/8/8/8/3N4/8/8/8', stars: ['e4'], par: 3 },
    { t: 'Take all three pawns in 3 moves.', f: '8/8/8/2p5/8/3p4/8/2N1p3', stars: ['d3', 'e1', 'c5'], par: 4 },
  ] },
  { id: 'pawn', ch: 'rules', name: 'The pawn', steps: [
    { t: 'Pawns walk straight ahead, one square at a time. From its starting square a pawn may go two.', f: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', L: 'e2e4', alt: 'e2e3', ok: 'Two squares, but only on its first move.' },
    { t: 'Pawns are the only piece that captures differently: one square diagonally forward. Take the black pawn.', f: '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', L: 'e4d5', ok: 'Diagonal to capture, straight to move.' },
    { t: 'A pawn cannot capture what is directly in front of it, so these two are stuck. Tap the squares the white pawn attacks.', f: '8/8/8/4p3/4P3/8/8/8', tap: ['d5', 'f5'], ok: 'Those are the squares it guards, even while it is blocked.' },
    { t: 'A pawn that reaches the far side becomes a new piece at once. Nearly always choose a queen. Promote this one.', f: '8/P6k/8/8/8/8/8/K7 w - - 0 1', L: 'a7a8q', ok: 'This is why extra pawns win games.' },
  ] },
  { id: 'values', ch: 'rules', name: 'What pieces are worth', steps: [
    { t: 'Rough values help you judge a trade: pawn 1, knight 3, bishop 3, rook 5, queen 9. The king has no price.', f: '8/8/8/8/8/8/8/PNBRQK2' },
    { t: 'Your bishop could take a rook, and your bishop would then be recaptured. Good trade?', opts: ['Yes, you gain 2 points', 'No, you lose 2 points', 'It is even'], a: 0, ok: 'You give 3 and get 5. Players call this winning the exchange.' },
    { t: 'You can give a knight and a bishop for a rook and a pawn. On points, that is…', opts: ['Good for you', 'Even', 'Bad for you'], a: 1, ok: '6 for 6. In practice the two minor pieces are usually more useful in the middlegame.' },
    { t: 'Your rook attacks two pieces. One is protected, the other is not. Take the free one.', f: '4k3/1p3pp1/2n5/8/2R4b/8/5PPP/4K3 w - - 0 1', L: 'c4h4', ok: 'Nothing guards the bishop. The knight is guarded by the b7 pawn, so taking it would cost you a rook.' },
  ] },
  // ---------- Check, mate, special moves
  { id: 'check', ch: 'mate', name: 'Check', steps: [
    { t: 'When a king is attacked, that is check. You must deal with it immediately. There are only three ways.', f: '4r2k/8/8/8/8/8/8/4K3', ar: ['e8e1'] },
    { t: 'First way: capture the attacker.', f: '4r2k/8/8/1B6/8/8/8/4K3 w - - 0 1', L: 'b5e8', ok: 'Problem gone, and you won a rook.' },
    { t: 'Second way: block the line. Put your bishop in between, on a square where it is protected.', f: '4r2k/8/8/8/8/3B4/5PPP/4K3 w - - 0 1', L: 'd3e2', ok: 'Blocked, and your king guards the bishop. On e4 the rook would simply have taken it. You cannot block a knight, because it jumps.' },
    { t: 'Third way: move the king out of the line of fire.', f: '4r2k/8/8/8/8/8/8/4K3 w - - 0 1', L: 'e1d1|e1d2|e1f1|e1f2', ok: 'Safe. In a real game, look at captures first, then blocks, then king moves.' },
    { t: 'Give check to the black king with your rook, on a square where it cannot be taken.', f: '4k3/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', L: 'a1a8|a1e1', ok: 'Check. Checks force your opponent to respond, which is why they are powerful.' },
  ] },
  { id: 'checkmate', ch: 'mate', name: 'Checkmate', steps: [
    { t: 'If a king is in check and none of the three ways works, that is checkmate and the game is over. Here the rook checks along the back rank and the king is boxed in by its own pawns.', f: '4R1k1/5ppp/8/8/8/8/8/6K1', ar: ['e8g8'] },
    { t: 'Your turn. Give checkmate in one move.', f: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', mate: 1, ok: 'The most common checkmate in beginner games.' },
    { t: 'A queen protected by its king is deadly up close. Checkmate in one.', f: '4k3/8/4K3/8/8/8/8/1Q6 w - - 0 1', mate: 1, ok: 'The white king covers the escape squares, the queen does the rest.' },
    { t: 'White is thinking about Bxh7. Would that be checkmate?', f: 'r4rk1/pppb1ppp/8/8/8/3B4/PPP2PPP/3Q2K1 w - - 0 1', opts: ['Yes, checkmate', 'No, only check'], a: 1, ok: 'The king simply takes the bishop or steps to h8. Before you celebrate, test all three ways out.' },
    { t: 'Now with the queen lined up on the same square. Checkmate in one.', f: 'r4rk1/pppb1ppp/8/7Q/8/3B4/PPP2PPP/6K1 w - - 0 1', mate: 1, ok: 'The bishop protects the queen, so the king cannot take it.' },
  ] },
  { id: 'stalemate', ch: 'mate', name: 'Stalemate and draws', steps: [
    { t: 'If the side to move has no legal move and is not in check, it is stalemate: a draw. Black to move here has nowhere to go.', f: '7k/8/5KQ1/8/8/8/8/8' },
    { t: 'You are winning easily, but Qg6 would be stalemate. Give checkmate instead.', f: '7k/8/5K2/8/8/8/6Q1/8 w - - 0 1', mate: 1, ok: 'When you are far ahead, check that your opponent still has a move.' },
    { t: 'Black to move. What is this?', f: '7k/5Q2/8/8/8/8/8/6K1', opts: ['Checkmate', 'Stalemate', 'Just check'], a: 1, ok: 'The king is not attacked but g8, g7 and h7 all are. Draw.' },
    { t: 'Black to move. What is this?', f: '3R2k1/5ppp/8/8/8/8/8/6K1', opts: ['Checkmate', 'Stalemate', 'Just check'], a: 0, ok: 'In check, no capture, no block, no escape.' },
    { t: 'Games are also drawn by agreement, when the same position comes up three times, after 50 moves each without a capture or pawn move, or when nobody has enough pieces left to give mate.', f: '8/8/4k3/8/8/3KB3/8/8' },
  ] },
  { id: 'castling', ch: 'mate', name: 'Castling', steps: [
    { t: 'Once per game you may castle: the king moves two squares toward a rook, and the rook hops to its other side. Move the king from e1 to g1.', f: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', L: 'e1g1', ok: 'Castled short, written O-O. It is the only move that uses two pieces.' },
    { t: 'You can castle on the other side as well. Move the king to c1.', f: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', L: 'e1c1', ok: 'Castled long, written O-O-O.' },
    { t: 'The rules: neither the king nor that rook has moved, nothing stands between them, and the king is not in check, does not pass through an attacked square and does not land on one.', f: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R' },
    { t: 'Can White castle here?', f: '4k3/pp4pp/8/2b5/8/8/PPPP2PP/4K2R', ar: ['c5g1'], opts: ['Yes', 'No'], a: 1, ok: 'The bishop attacks g1, where the king would land.' },
    { t: 'Castle early. A king in the middle gets attacked, and the rook in the corner does nothing.', f: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', L: 'e1g1', ok: 'King safe, rook closer to the centre.' },
  ] },
  { id: 'enpassant', ch: 'mate', name: 'En passant and promotion', steps: [
    { t: 'Black has just pushed a pawn two squares, from d7 to d5, landing beside yours. You may capture it as if it had moved only one. Take it: move your pawn to d6.', f: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', L: 'e5d6', ok: 'En passant, French for "in passing". You may only do it on the very next move.' },
    { t: 'Is en passant possible if the pawn arrived with two single steps?', opts: ['Yes', 'No'], a: 1, ok: 'Only straight after a two-square jump.' },
    { t: 'You almost always promote to a queen, but not always. Here a new knight attacks king and queen together. Promote and choose the knight.', f: '8/3q1P1k/8/8/8/8/PP6/K7 w - - 0 1', L: 'f7f8n h7g8 f8d7', ok: 'Promoting to something other than a queen is called underpromotion.' },
  ] },
  { id: 'notation', ch: 'mate', name: 'Reading chess moves', steps: [
    { t: 'Moves are written as piece letter plus square: K king, Q queen, R rook, B bishop, N knight. Pawns get no letter. Play Nf3.', f: START, L: 'g1f3', ok: 'Knight to f3.' },
    { t: 'An x means a capture. For a pawn, the file it came from goes first. Play exd5.', f: 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', L: 'e4d5', ok: 'The e-pawn takes on d5.' },
    { t: 'Play Bb5.', f: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', L: 'f1b5', ok: 'This opening is the Ruy Lopez.' },
    { t: 'A plus sign means check, # means checkmate. Play Qxf7#.', f: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', mate: 1, ok: 'Queen takes on f7, checkmate.' },
    { t: 'What does O-O mean?', opts: ['A draw offer', 'Castling on the king\'s side', 'Castling on the queen\'s side'], a: 1, ok: 'Two Os for the short side, three for the long side.' },
  ] },
  // ---------- First game
  { id: 'opening', ch: 'first', name: 'The first ten moves', steps: [
    { t: 'Three jobs in the opening: take space in the centre, bring out knights and bishops, castle. Start with a centre pawn, two squares.', f: START, L: 'e2e4|d2d4', ok: 'It claims the centre and opens lines for your bishop and queen.' },
    { t: 'Now bring out a knight or bishop toward the centre. Best of all, do it with a threat: attack the e5 pawn.', f: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', L: 'g1f3', alt: 'f1c4 b1c3', ok: 'A new piece out, and Black already has something to defend.' },
    { t: 'Which of these is a waste of time in the opening?', f: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R', opts: ['Moving the same piece again and again', 'Bringing out a new bishop', 'Castling'], a: 0, ok: 'Each move should wake up another piece. Early queen trips are costly too, because the queen gets chased.' },
    { t: 'White has a knight and bishop out. Finish the job.', f: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 1', L: 'e1g1', alt: 'b1c3 c2c3', ok: 'From here connect your rooks: clear the back rank between them.' },
  ] },
  { id: 'loose', ch: 'first', name: 'Do not hang pieces', steps: [
    { t: 'Most beginner games are decided by pieces left where they can be taken for nothing. Spot one and take it.', f: '4k3/ppp2ppp/8/3r4/8/1B6/PPP2PPP/4K3 w - - 0 1', L: 'b3d5', ok: 'A free rook.' },
    { t: 'Now your side. Tap the white piece that Black could take for nothing.', f: '4k3/ppp2ppp/5n2/8/2N3B1/3P4/PPP2PPP/4K3', tap: ['g4'], ok: 'The f6 knight attacks the bishop and nothing protects it. The c4 knight is fine: the d3 pawn guards it.' },
    { t: 'Black just played …g5 and attacks your knight. Save it. Any safe square will do.', f: '4k3/ppp2p2/7p/6p1/7N/8/PPP2PPP/4K3 w - - 0 1', L: 'h4f3|h4f5', ok: 'Whenever your opponent moves, ask what that move attacks.' },
    { t: 'The queen could take the pawn on d5. Should she?', f: '4k3/pp3ppp/4p3/3p4/8/8/PPP2PPP/3QK3', opts: ['Yes, free pawn', 'No'], a: 1, ok: 'The e6 pawn would take the queen. You would pay 9 for 1.' },
    { real: 'hangingPiece', n: 3 },
  ] },
  { id: 'counting', ch: 'first', name: 'Counting attackers', steps: [
    { t: 'To see if you can win a protected piece, count. You attack d5 twice, Black defends it once: more attackers than defenders means you come out ahead. Start with your least valuable attacker.', f: '6k1/ppp2ppp/5n2/3p4/8/2N5/PPP2PPP/3R2K1 w - - 0 1', L: 'c3d5 f6d5 d1d5', ok: 'You gave a knight and took a knight and a pawn.' },
    { t: 'Now Black defends twice. Is taking on d5 with the knight a good idea?', f: '6k1/pp3ppp/2p2n2/3p4/8/2N5/PPP2PPP/3R2K1', opts: ['Yes', 'No'], a: 1, ok: 'Two attackers against two defenders. You would give a knight and get one pawn.' },
    { t: 'Before every move, run this check: what does their last move threaten? What checks and captures do I have? Is my move safe?', f: START },
  ] },
  { id: 'ahead', ch: 'first', name: 'When you are ahead, or behind', steps: [
    { t: 'You are a rook ahead. What usually helps most?', f: '3r2k1/5pp1/7p/8/8/7P/R4PP1/3R2K1', opts: ['Trade pieces', 'Trade pawns', 'Attack at any cost'], a: 0, ok: 'Fewer pieces means less counterplay, and your extra rook matters more. Keep pawns: one of them will become a queen.' },
    { t: 'You are behind. What helps most?', opts: ['Trade queens', 'Keep pieces on and make threats', 'Resign'], a: 1, ok: 'Keep it complicated. Below master level, very few lost positions are truly lost.' },
    { t: 'Winning by a lot? Slow down. Play it safe: what is the simplest move here?', f: '6k1/5ppp/8/8/8/2q5/5PPP/2QR2K1 w - - 0 1', L: 'd1d8', alt: 'c1c3', ok: 'Checkmate beats winning a queen. Always look at checks first.' },
  ] },
  // ---------- Mates
  { id: 'ladder', ch: 'mates', name: 'The ladder', steps: [
    { t: 'Two rooks mate without help. One fences the king in, the other gives check, and they climb the board like a ladder. Finish it.', f: '6k1/1R6/8/8/8/8/8/R5K1 w - - 0 1', mate: 1, ok: 'One rook on the seventh, one on the eighth.' },
    { t: 'One step earlier. Checkmate in two.', f: '4k3/8/8/8/8/1R6/R7/6K1 w - - 0 1', mate: 2, ok: 'If the king comes close to a rook, swing it to the far side and carry on.' },
    { t: 'Three moves this time.', f: '8/5k2/8/1R6/R7/8/8/6K1 w - - 0 1', mate: 3, ok: 'You can practise the whole ladder from the middle of the board in Train, Endgames.' },
  ] },
  { id: 'queenmate', ch: 'mates', name: 'King and queen', steps: [
    { t: 'The queen alone cannot mate. Drive the king to the edge, then walk your king over to help. Finish it.', f: '3k4/8/3K4/8/8/8/7Q/8 w - - 0 1', mate: 1, ok: 'Kings facing each other, queen on the back rank.' },
    { t: 'Bring your king closer first. Checkmate in two. Beware of Qg6, which is stalemate.', f: '7k/8/4K3/8/8/8/6Q1/8 w - - 0 1', mate: 2, ok: 'King first, then mate.' },
    { t: 'To push a king back, place the queen a knight\'s move away from it and copy its steps. Tap the squares on this board a knight\'s move from the black king that the queen can reach.', f: '8/8/8/4k3/8/8/8/3Q2K1', tap: ['d3', 'f3', 'g4', 'd7'], ok: 'Any of these takes squares away without giving a check to run from.' },
  ] },
  { id: 'rookmate', ch: 'mates', name: 'King and rook', steps: [
    { t: 'With a rook you need the kings face to face. Then a check from the side is mate.', f: '4k3/8/4K3/8/8/8/8/7R w - - 0 1', mate: 1, ok: 'The white king guards d7, e7 and f7.' },
    { t: 'Checkmate in two. Let the king walk into it.', f: '7k/8/5K2/8/8/8/8/6R1 w - - 0 1', mate: 2, ok: 'A quiet king move first, then the rook.' },
    { t: 'The method: cut the king off with the rook, bring your own king opposite, check to push it back a row, repeat. It takes patience. Practise it in Train, Endgames.', f: '8/8/8/4k3/7R/4K3/8/8', ar: ['h4a4'] },
  ] },
  { id: 'backrank', ch: 'mates', name: 'The back rank', steps: [
    { t: 'A king behind three unmoved pawns has no air. Checkmate in two: remove the guard.', f: 'r2r2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1', mate: 2, ok: 'The queen gave itself up because the rook finishes the job.' },
    { t: 'Your own king has the same problem. Which quiet move cures it?', f: '3r2k1/5ppp/8/8/8/8/5PPP/1R4K1', opts: ['h3, giving the king a way out', 'Kh1', 'a waiting rook move'], a: 0, ok: 'Players call it making luft, German for air.' },
    { real: 'backRankMate', n: 3 },
  ] },
  { id: 'scholars', ch: 'mates', name: 'The four-move mate', steps: [
    { t: 'You will meet this one often. Queen and bishop both aim at f7, guarded only by the king. Finish it.', f: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', mate: 1, ok: 'Scholar\'s mate. Do not rely on it: against a prepared opponent your queen just gets chased.' },
    { t: 'Now defend as Black. White threatens Qxf7 mate and also takes on e5. Push the queen away.', f: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', L: 'g7g6 h5f3 g8f6', alt: 'd8e7 d8f6', ok: 'Threat stopped twice, and you brought out a knight while White moved the queen again.' },
  ] },
  { id: 'smothered', ch: 'mates', name: 'Smothered mate', steps: [
    { t: 'A king surrounded by its own pieces can be mated by a lone knight.', f: '6rk/6pp/8/4N3/8/8/8/6K1 w - - 0 1', mate: 1, ok: 'You cannot block a knight and there is no air.' },
    { t: 'The famous version. Checkmate in two, with a surprise.', f: 'r6k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1', mate: 2, ok: 'The queen forces the rook to smother its own king.' },
    { real: 'smotheredMate', n: 2 },
  ] },
  // ---------- Tactics
  { id: 'fork', ch: 'tactics', name: 'Forks', steps: [
    { t: 'A fork attacks two things at once. Your opponent can only save one. Fork the king and rook.', f: 'r3k3/pp3ppp/8/3N4/8/8/PP3PPP/4K3 w - - 0 1', L: 'd5c7 e8d7 c7a8', ok: 'The king had to move, so the rook fell.' },
    { t: 'Any piece can fork, even a pawn. Attack two pieces.', f: '4k3/ppp2ppp/2n1b3/8/3PP3/8/PPP2PPP/4K1N1 w - - 0 1', L: 'd4d5', ok: 'A pawn attacking two pieces is the cheapest fork there is.' },
    { t: 'Queens fork with check. Find it.', f: '6k1/5pp1/7p/r7/8/8/5PPP/3Q2K1 w - - 0 1', L: 'd1d8 g8h7 d8a5', ok: 'Check first, then collect the rook.' },
    { real: 'fork', n: 4 },
  ] },
  { id: 'pin', ch: 'tactics', name: 'Pins', steps: [
    { t: 'A pinned piece cannot move because something more valuable stands behind it. Pin the queen to its king.', f: '4k3/8/4q3/8/8/8/5PPP/R4K2 w - - 0 1', L: 'a1e1', ok: 'The queen can take the rook, but then your king takes back. Queen for rook.' },
    { t: 'A pinned piece is a sitting target. This knight is pinned to the king. Attack it with something cheap.', f: '4k3/ppp3pp/5p2/4n3/8/8/PPP2PPP/4R1K1 w - - 0 1', L: 'f2f4', ok: 'It cannot run, so you win it for a pawn.' },
    { t: 'A pinned piece is a poor guard. The g7 pawn seems to protect the knight, but it is pinned to the king by your rook. Take advantage.', f: '6k1/5pp1/5n2/8/8/8/1B3P1P/6RK w - - 0 1', L: 'b2f6', ok: 'The pawn may not take back: that would open the file to its own king.' },
    { real: 'pin', n: 4 },
  ] },
  { id: 'skewer', ch: 'tactics', name: 'Skewers', steps: [
    { t: 'A skewer is a pin turned round: the valuable piece is in front, must move, and leaves the one behind.', f: '4q3/8/8/4k3/8/8/6PP/R6K w - - 0 1', L: 'a1e1 e5d6 e1e8', ok: 'King out of the way, queen gone.' },
    { t: 'Bishops skewer along diagonals.', f: '7r/8/8/4k3/8/8/P5PP/2B4K w - - 0 1', L: 'c1b2 e5f5 b2h8', ok: 'Watch for kings and queens on the same line as loose pieces.' },
    { real: 'skewer', n: 3 },
  ] },
  { id: 'discovered', ch: 'tactics', name: 'Discovered attacks', steps: [
    { t: 'Move one piece and a second attacks from behind it. The knight blocks your own rook. Use that.', f: '4k3/pp3ppp/2q5/4N3/8/8/PP3PPP/4R1K1 w - - 0 1', L: 'e5c6', ok: 'Check from the rook, so nobody has time to take the knight.' },
    { t: 'If both pieces give check, that is double check, and only a king move helps. Checkmate in three, from a famous 1910 game: Réti against Tartakower.', f: 'rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9', mate: 3, ok: 'Qd8+ pulls the king out, then the double check leaves it no choice.' },
    { real: 'discoveredAttack', n: 3 },
  ] },
  { id: 'defender', ch: 'tactics', name: 'Removing the defender', steps: [
    { t: 'The d5 bishop is held up by one knight. Remove the knight and the bishop falls.', f: '6k1/pp3ppp/5n2/3b2B1/8/8/PP3PPP/3R2K1 w - - 0 1', L: 'g5f6 g7f6 d1d5', ok: 'Ask what is protecting the piece you want, and whether you can take that first.' },
    { t: 'Instead of capturing a defender you can lure it away. That is deflection. These come from real games.', real: 'deflection', n: 3 },
    { real: 'capturingDefender', n: 2 },
  ] },
  { id: 'trapped', ch: 'tactics', name: 'Trapped pieces', steps: [
    { t: 'Black grabbed a pawn on a2 with the bishop. One pawn move locks it in.', f: '4k3/ppp2ppp/8/8/8/8/bPP2PPP/2KR4 w - - 0 1', L: 'b2b3', ok: 'The bishop has no way out and your king will collect it.' },
    { real: 'trappedPiece', n: 3 },
  ] },
  { id: 'sacrifice', ch: 'tactics', name: 'Sacrifices', steps: [
    { t: 'Giving something up on purpose is only good if you can see what you get back. Look for forcing moves: checks, captures, threats. Start with these.', real: 'attraction', n: 3 },
    { t: 'Now with less help.', real: 'sacrifice', n: 3 },
  ] },
  // ---------- Endgames
  { id: 'kingpawn', ch: 'endings', name: 'King and pawn', steps: [
    { t: 'In the endgame the king fights. First question: can the pawn queen on its own? Draw a square from the pawn to the far side. If the black king cannot step into it, the pawn gets there. White to move.', f: '8/8/8/P4k2/8/8/8/7K w - - 0 1', hl: ['a5', 'b5', 'c5', 'd5', 'a6', 'd6', 'a7', 'd7', 'a8', 'b8', 'c8', 'd8'], opts: ['The pawn gets there', 'The king catches it'], a: 0, ok: 'After a6 the square is smaller still and Black is one step late.' },
    { t: 'If the pawn needs help, the king goes in front of it. Kings facing each other with one square between is called the opposition. Step aside and forward to escort the pawn.', f: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', L: 'e6d6 e8d8 e5e6 d8e8 e6e7 e8f7 d6d7', alt: 'e6f6', ok: 'The king covers e8 and the pawn will queen.' },
    { t: 'Now save a draw as Black. The pawn attacks you. Which way back?', f: '8/4k3/4P3/3K4/8/8/8/8 b - - 0 1', L: 'e7e8 d5d6 e8d8 e6e7 d8e8 d6e6', ok: 'Straight back, then face the king. The game ends in stalemate.' },
  ] },
  { id: 'passed', ch: 'endings', name: 'Passed pawns', steps: [
    { t: 'A passed pawn has no enemy pawn in front of it or on the files beside it. Tap the passed pawn.', f: '6k1/1p3pp1/p6p/3P4/1P6/P6P/5PP1/6K1', tap: ['d5'], ok: 'No black pawn on the c, d or e file can stop it. Passed pawns must be pushed, but supported.' },
    { t: 'Three pawns against three. Break through. You will have to give two away.', f: '8/ppp5/8/PPP5/6k1/8/8/6K1 w - - 0 1', L: 'b5b6 a7b6 c5c6 b7c6 a5a6', ok: 'One pawn runs free and no king is near.' },
    { t: 'Where does a rook belong when there is a passed pawn, yours or theirs?', f: '6k1/5pp1/7p/8/P7/7P/5PP1/R5K1', ar: ['a1a4'], opts: ['In front of it', 'Behind it', 'Beside it'], a: 1, ok: 'From behind, every step the pawn takes gives the rook more room.' },
  ] },
  { id: 'rookend', ch: 'endings', name: 'Rook endings: two positions to know', steps: [
    { t: 'The Lucena position: your king is stuck in front of its pawn. Build a bridge. First drive the black king away.', f: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', L: 'c1d1 d8e7 d1d4 a2a1 b8c7 a1c1 c7b6 c1b1 b6c6 b1c1 c6b5 c1b1 d4b4', ok: 'The rook on the fourth rank blocks the last check, and the pawn queens.' },
    { t: 'The Philidor position: you are Black, a pawn down, and it is a draw. Keep your rook on the sixth rank so the white king cannot come forward.', f: '4k3/R7/7r/3KP3/8/8/8/8 b - - 0 1', L: 'h6b6|h6g6', ok: 'Shuffle along the sixth rank and wait.' },
    { t: 'White has pushed to e6 to threaten Kd6. The sixth rank no longer helps. Send the rook far away to check from behind.', f: '4k3/R7/1r2P3/3K4/8/8/8/8 b - - 0 1', L: 'b6b1', alt: 'b6b2 b6b3', ok: 'Now the white king has no shelter from checks.' },
  ] },
  // ---------- Plans
  { id: 'files', ch: 'plans', name: 'Open files and active pieces', steps: [
    { t: 'No tactic to find? Improve your worst piece. Rooks want files without pawns. Put a rook on the open file.', f: 'r4rk1/pp3ppp/2n1p3/8/8/2N1P3/PP3PPP/R4RK1 w - - 0 1', L: 'f1d1|a1d1', ok: 'From there it can invade on d7, right in among the pawns.' },
    { t: 'The seventh rank is where rooks do the most damage. Invade.', f: '2r3k1/p4ppp/1p2p3/8/8/1P2P2P/P4PP1/3R2K1 w - - 0 1', L: 'd1d7', ok: 'It attacks a7 and ties Black down.' },
    { t: 'Knights love a square that no enemy pawn can attack: an outpost. Tap the best outpost for the white knight.', f: 'r2q1rk1/pp3ppp/3p4/4p3/4P3/2N5/PPP2PPP/R2Q1RK1', tap: ['d5'], ok: 'No black pawn can ever chase a knight from d5.' },
  ] },
  { id: 'pawns', ch: 'plans', name: 'Pawn structure', steps: [
    { t: 'Pawns cannot go back, so their weaknesses last. An isolated pawn has no friends on the files beside it. Tap Black\'s isolated pawn.', f: '6k1/pp3ppp/8/3p4/8/4P3/PP3PPP/6K1', tap: ['d5'], ok: 'Only pieces can protect it. Put a knight in front of it and attack it.' },
    { t: 'Doubled pawns stand on the same file and cannot protect each other. Tap both.', f: '6k1/ppp2pp1/2p4p/8/8/7P/PPPP1PP1/6K1', tap: ['c7', 'c6'], ok: 'Not always bad: they opened a file for a rook.' },
    { t: 'Your pawns stand on dark squares. Which bishop would you rather keep?', f: '6k1/8/8/8/1P1P1P2/P1P1P1P1/8/2B2BK1', opts: ['The dark-squared one, c1', 'The light-squared one, f1'], a: 1, ok: 'It moves freely between your pawns and guards the squares they cannot. The other one is stuck behind its own pawns: a bad bishop.' },
  ] },
  { id: 'attack', ch: 'plans', name: 'Attacking the king', steps: [
    { t: 'An attack needs more attackers than defenders near the king. White\'s queen and bishop are already there; Black\'s pieces are far away. Checkmate in one.', f: 'r1b2rk1/ppq2p1p/2n1pQpB/8/8/2P5/PP3PPP/R4RK1 w - - 0 1', mate: 1, ok: 'The bishop protects g7, so the queen can step right in beside the king.' },
    { t: 'Opposite-side castling means both sides throw pawns at the other king. What matters most then?', opts: ['Winning a pawn', 'Being faster', 'Trading queens at once'], a: 1, ok: 'It is a race. Every move that does not attack or stop an attack costs you.' },
    { real: 'kingsideAttack', n: 3 },
  ] },
  { id: 'thinking', ch: 'plans', name: 'How to think on each move', steps: [
    { t: 'One: what did their last move change? Two: look at every check, capture and threat, for both sides. Three: if nothing is forced, improve your worst piece. Four: before you let go, check the move is safe.', f: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1' },
    { t: 'Try it. White to move: is there anything forcing?', f: 'r1b2rk1/pppp1ppp/2n5/2b5/2B1n2q/2N2N2/PPPPQPPP/R1B2RK1 w - - 0 1', L: 'f3h4', ok: 'A whole queen. Captures come before clever plans.' },
    { t: 'What gets you better fastest at the start?', opts: ['Memorising openings', 'Puzzles every day and looking over your own games', 'Playing only very fast games'], a: 1, ok: 'Which is what the Train and Play tabs are for. Review every game you lose.' },
  ] },
];
