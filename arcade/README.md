# Micro Arcade

Three standalone browser games, linked from the homepage's desktop and mobile navigation.

- `/arcade/`: game selector.
- `/arcade/chess/`: Pocket Gambit. Original chess rules, bounded computer search in a Web Worker, promotion picker, undo, board flip, and replay-based local saves. White is human; black is the computer. Search levels target 1–3 plies within a 1.6-second budget; this is a casual opponent, not a tournament engine. Draw handling includes stalemate, threefold repetition, the 50-move rule, and common insufficient-material positions, not exhaustive dead-position analysis.
- `/arcade/reload/`: Cache Money. Actual document reloads award bytes. Four upgrade tracks, capped offline production, opt-in visible-tab auto refresh, milestones, and a megabyte completion target. Blocked storage falls back to clearly labeled, in-memory simulated reloads.

- `/arcade/dunes/` is Byte Dunes. Collect 100 dunes of 10,000 bytes each. Hold the mouse, touch or Space to dig. Every 100 hand scoops doubles the next 12 scoops. Tool spending never reduces lifetime progress. Wind catchers work for up to four hours offline. The active sand surface and progress are stored in `m190.byte-dunes.v1`.

No external scripts, dependencies, account system, database changes, or game API calls. Visuals use CSS, canvas and system fonts.

## Local preview

From the repository root:

```powershell
php -S 127.0.0.1:8765 -t .
```

Open `http://127.0.0.1:8765/arcade/`. Serve over HTTP(S) so the chess worker can load. Deploy the `arcade/` directory alongside the updated root `index.html` using the site's existing deployment process.

## Validation

```powershell
node tests/arcade-test.cjs
node --test tests/dunes-test.cjs
```

The tests cover opening position move-tree counts (20 / 400 / 8,902), castling, en passant and pins, promotion, terminal positions, repetition, computer move legality, and clicker economy / save validation.

Browser smoke checks: make a chess move and wait for the reply, reload to restore, take back, flip, and test keyboard navigation. For the clicker, reload to earn, buy an upgrade, verify the increased reward survives refresh, and check mobile layout. Auto refresh pauses in hidden tabs and during the reset dialog; a fresh visit starts with auto refresh paused.

Saves use `m190.pocket-gambit.v1` and `m190.cache-money.v1` in localStorage. They are local, user-editable game data and are not suitable for trusted scores or shared currency. Multiple chess tabs keep independent in-memory matches; use one tab per match. Clearing browser storage clears progress.
