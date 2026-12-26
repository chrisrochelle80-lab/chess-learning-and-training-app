# Chess trainer

A chess app for your phone that starts from how the pieces move.

- **Learn:** 38 short lessons you play on the board, and a glossary.
- **Play:** eight computer opponents, from a complete beginner up to Stockfish. A coach stops you after a serious mistake and explains it, and you can review the game afterwards.
- **Train:** 5,978 puzzles that adjust to your level, plus 10 openings and 10 endgames to practise.
- **Progress:** puzzle rating, daily streak and the ideas you miss most.

It is plain HTML, CSS and JavaScript, with nothing to build or install.

## Run it

You need [Node.js](https://nodejs.org).

```sh
node tools/serve.js
```

Then open <http://127.0.0.1:8123> on the same computer. Opening `app/index.html` directly from disk won't work, because the app has to load its puzzles and engine from a web server.

To use it on a phone, put the contents of `app/` on any web host. Run this way, progress is saved in that browser only. When the app runs as a Claude artifact, it is saved to your Claude account.

## What's here

| Folder | Contents |
| --- | --- |
| `app/` | The whole app. `js/lessons.js` holds the lessons, and `js/drills.js` the openings, endgames and glossary. |
| `tools/` | The preview server, the script that built the puzzle and opening data, and the checks below. |

## Checks

`<out>` is any existing folder for results and screenshots.

| Command | What it does |
| --- | --- |
| `bash tools/verify.sh <out>` | Checks every lesson, opening and endgame position against the rules and Stockfish. |
| `node tools/drive.js <part> <out>` | Plays through the app. `<part>` is `lessons:0/1`, `puzzles`, `game` or `drills`. |
| `node tools/shots.js <out> light` | Takes a screenshot of each screen. Use `dark` for dark mode. |
| `node tools/sync.js <out>` | Checks saving between two devices, and playing without the engine. |
| `node tools/ladder.js 30 pip-dot` | Plays two opponents against each other for 30 seconds. |

`drive.js`, `shots.js` and `sync.js` need [Playwright](https://playwright.dev) with Chromium, and the preview server running.

## Licence

Copyright (C) 2026 chrisrochelle80-lab

The app and its tools are free software: you can use, change and share them under the [GNU General Public License, version 3](LICENSE). They come with no warranty.

## Credits

This app includes other people's work, which stays under its own licences:

| What | Made by | Licence |
| --- | --- | --- |
| Chess engine, `app/lib/stockfish.js` | [Stockfish.js](https://github.com/nmrugg/stockfish.js) 10.0.2, from [Stockfish](https://github.com/official-stockfish/Stockfish) | GPL version 3: [full text](app/lib/stockfish-license.txt), [source code](https://github.com/nmrugg/stockfish.js/tree/v10.0.2) |
| Chess rules, `app/lib/chess.js` | [chess.js](https://github.com/jhlywa/chess.js) 0.13.4, by Jeff Hlywa | BSD 2-Clause, included in the file |
| Piece drawings, `app/js/pieces.js` | [Colin M.L. Burnett](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces) | GPL version 2 or later, BSD, or CC BY-SA 3.0 |
| Puzzles and opening names, `app/data/` | [Lichess open database](https://database.lichess.org) | CC0 (public domain) |

The engine file is an unmodified copy of `src/stockfish.asm.js` from that release. The `chess.js` file is wrapped so that it loads as a plain script. The Archivo font is loaded from Google Fonts and isn't included here.
