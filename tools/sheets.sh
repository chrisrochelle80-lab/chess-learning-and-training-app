T="$(cd "$(dirname "$0")" && pwd)/sheet.py"; cd "$1"
python3 "$T" a.png s_today.png s_learn.png s_lesson-rook.png s_play.png; python3 "$T" b.png s_game.png s_train.png s_puzzles.png s_opening-italian.png; python3 "$T" c.png s_endgame-e-ladder.png s_progress.png s_explore.png s_games.png
