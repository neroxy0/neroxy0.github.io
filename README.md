# Cyber Quests

A cyber-noir investigation game where the villain knows it's in a game. You are Agent N-07, hunting a rogue signal called NULL inside the A.E.G.I.S. network. NULL talks to you, lies in the UI, fakes crashes, remembers you between sessions, and answers when you talk back.

## Run it
You need PHP 8.1+ with the `pdo_sqlite` extension (most hosts have it).

    cd cyber-quests-improved
    php -S localhost:8000

Open http://localhost:8000. Opening `index.html` directly from disk also works, in **local mode**: progress and scores live in the browser and the leaderboard shows only your own scores.

## Chapters
1. **The Signal**: live console forensics. NULL edits the logs while you read them; `checksum`, `restore`, then `lock`.
2. **The Mirror**: you and a mirror move horizontally opposite. NULL desyncs it mid-board. Boards were generated and solved by a script, so all are solvable. Z undoes, R restarts.
3. **The False Trail**: fog-of-war maze with pulsing gates (they flip every 3 actions, SPACE waits). The vault at the end is a decoy.
4. **The Fourth Wall**: the puzzle is *around* the game: the browser tab title, the Settings screen, and what happens when you tab away.
5. **The Last Command**: typing defence against NULL's corruption. Red `//` words are lies; don't type them. Then the finale and three endings (one needs NULL's trust).

## NULL's 4th-wall features
- Remembers visits, time away, quits, core failures, tab-aways and chats (saved locally and to the server).
- Reacts to idling, tabbing away, click spam, resizing, DevTools shortcuts and right-click.
- The EXIT button dodges the mouse, then opens a fake confirm window; "closing" the game fails on purpose.
- Fake crash screen, full-screen takeovers, draggable fake windows, UI relabelling.
- A trust meter (visible in the menu and HUD) changed by your dialogue choices and how you talk to NULL. Press the backtick key (`) anywhere to open the channel.
- Settings: NULL interference FULL / LOW / OFF, plus a reduced flashing/shake option (also auto-enabled by the OS "reduce motion" setting). Everything NULL fakes is harmless: nothing real is ever deleted or changed.

## Backend (PHP + SQLite) in `api/`
`api/index.php?action=...`: `me`, `register`, `login`, `logout`, `save`, `score`, `leaderboard`.
- Passwords use `password_hash`; sessions use an HttpOnly SameSite cookie; every POST needs a per-session CSRF token; login/register are rate limited per IP.
- Progress only moves forward server-side (`completed` never decreases). Scores keep each player's best per chapter.
- Score checks are plausibility checks (range and a minimum completion time per chapter). Because the game runs in the browser they cannot make cheating impossible.
- The database is created on first request at `data/cyberquests.sqlite`.

### Deploy checklist
- **Move the database outside the web root** and set the `CQ_DB_PATH` environment variable to it. `data/.htaccess` blocks access on Apache only; nginx and the PHP built-in server will happily serve `data/cyberquests.sqlite` if you leave it there.
- Serve over HTTPS (the session cookie becomes `Secure` automatically).
- Accounts from the old Supabase version are not migrated; Supabase is no longer used.

## Files
- `index.html`, `style.css`, `css/ui.css`
- `js/api.js` (server client), `state.js` (progress/trust/memory), `audio.js` + `boot.js` (your original audio and intro), `ui.js` (menus, settings, auth, leaderboard), `null-engine.js` (NULL), `dialogue.js` (scenes), `levels.js` + `levels2.js` (chapters, endings), `main.js`
- `api/` PHP backend, `data/` database folder
- `CYBER_QUESTS_Opening_30mb.mp4`, `leberch-dark-sci-fi-262600.mp3`, `sounds/`
