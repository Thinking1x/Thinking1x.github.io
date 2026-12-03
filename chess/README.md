# Chess Terminal game modes

- `index.html`: mode selector; legacy `?match=` links redirect to online.html preserving query and hash.
- `online.html`: original Appwrite multiplayer page; chess.js unchanged. Corrected an existing soundtrack select value to match its existing key.
- `local.html` and `local.js`: account-free single player and same-device multiplayer. Chess.js 0.10.3 (BSD-2-Clause) validates moves; tap/click, promotion, undo, board flip, move history, PGN and terminal status. Single-player undo removes the last human move and its reply. No database writes for local matches.
- `stockfish-worker.js`: imports pinned Stockfish.js 10.0.2 asm.js from cdnjs, GNU GPL v3; no modified engine binary is distributed here. Upstream source and license: https://github.com/niklasf/stockfish.js and https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/Copying.txt . Package: https://www.npmjs.com/package/stockfish.js . Skill values are not calibrated Elo. Uses single-threaded JavaScript rather than modern WASM to avoid asset-loading issues. First load needs network; no claim of offline availability.

Manual smoke test after deployment: start White and Black, make moves, undo while bot thinking, restart, promote, flip, download PGN, play local game, verify legacy online invite and database match synchronization. Check browser console and mobile layout. These checks have not been run against production.
