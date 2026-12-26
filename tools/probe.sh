# usage: probe.sh "<fen>" depth
(echo "setoption name Contempt value 0"; echo "setoption name MultiPV value 3"; echo "position fen $1"; echo "go depth $2"; sleep ${3:-12}; echo quit) | timeout 20 node "$(dirname "$0")/../app/lib/stockfish.js" | grep "depth $2 " | grep multipv | tail -3 | cut -c1-170
