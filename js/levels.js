/* Cyber Quests: chapter framework, story script, and chapters 1-2.
   (Chapters 3-5 and the endings are in levels2.js.) */

window.CQ = window.CQ || {};

CQ.levels = {};          // filled by level definitions: CQ.levels[1..5]
CQ.activeLevel = null;

/* =========================================================
   CHAPTER RUNNER: timer, score, hints, pause, results
   ========================================================= */

CQ.game = (() => {
    const BASE_SCORE = 6000;
    const HINT_COST = 300;
    let run = null;
    let tickTimer = null;
    let listeners = [];
    let cleanups = [];

    const body = $("level-body");

    function paused() {
        return !run || CQ.screens.current !== "level" || CQ.dialogue.active ||
            CQ.modal.isOpen("pause-panel") || document.hidden;
    }

    function computeScore() {
        if (!run) return 0;
        const sec = run.active / 1000;
        const timeLoss = Math.min(3000, Math.floor(Math.max(0, sec - run.def.par) * 12));
        const raw = BASE_SCORE - timeLoss - run.penalties - run.hints * HINT_COST + run.bonus;
        return CQ.util.clamp(Math.round(raw), 500, 9000);
    }

    function breakdown() {
        const sec = run.active / 1000;
        const timeLoss = Math.min(3000, Math.floor(Math.max(0, sec - run.def.par) * 12));
        return [
            ["BASE SCORE", BASE_SCORE],
            [`TIME ${CQ.util.fmtTime(run.active)} (PAR ${CQ.util.fmtTime(run.def.par * 1000)})`, -timeLoss],
            [`HINTS USED (${run.hints})`, -run.hints * HINT_COST],
            ["MISTAKES", -run.penalties],
            ["BONUSES", run.bonus]
        ].filter(([label, value]) => value !== 0 || label === "BASE SCORE");
    }

    function rating(score) {
        return score >= 5200 ? "S" : score >= 4200 ? "A" : score >= 3000 ? "B" : "C";
    }

    function updateHud() {
        $("hud-timer").textContent = "TIME " + CQ.util.fmtTime(run ? run.active : 0);
        $("hud-score").textContent = "SCORE " + computeScore().toLocaleString();
        $("hud-trust-fill").style.width = ((CQ.state.trust + 100) / 2) + "%";
    }

    function tick() {
        if (!run) return;
        if (!paused()) { run.active += 250; updateHud(); }
    }

    let flashTimer = null;
    function flash(text, tone = "info", ms = 2600) {
        const el = $("level-flash");
        el.textContent = text;
        el.dataset.tone = tone;
        el.classList.add("show");
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => el.classList.remove("show"), ms);
    }

    function makeContext(def) {
        return {
            body,
            def,
            flash,
            objective(text) { $("level-objective").textContent = text; },
            penalty(amount, reason) { run.penalties += amount; if (reason) flash(`${reason}  (-${amount})`, "bad"); updateHud(); },
            bonus(amount) { run.bonus += amount; updateHud(); },
            moves(n = 1) { run.moves += n; },
            get stats() { return run; },
            listen(target, evt, fn, opts) { target.addEventListener(evt, fn, opts); listeners.push([target, evt, fn, opts]); },
            onCleanup(fn) { cleanups.push(fn); },
            complete() { finish(); },
            retryDeath() { CQ.null.onDeath(); }
        };
    }

    function teardown() {
        clearInterval(tickTimer);
        listeners.forEach(([t, e, f, o]) => t.removeEventListener(e, f, o));
        listeners = [];
        cleanups.forEach((fn) => { try { fn(); } catch (error) { /* ignore */ } });
        cleanups = [];
        body.replaceChildren();
        CQ.activeLevel = null;
        flash("", "info", 1);
        $("level-flash").classList.remove("show");
    }

    /* ---------- starting a chapter ---------- */
    async function start(n) {
        const def = CQ.levels[n];
        if (!def) return;

        teardown();
        CQ.dialogue.clearLog();
        const chapterLabel = `CHAPTER 0${n} // ${def.title}`;

        await CQ.dialogue.play(def.intro, { env: def.env, location: def.location, chapter: chapterLabel });

        run = { n, def, active: 0, penalties: 0, bonus: 0, hints: 0, moves: 0, hintIndex: 0, done: false };
        CQ.activeLevel = n;

        $("hud-chapter").textContent = chapterLabel;
        $("hint-btn").textContent = `HINT (-${HINT_COST})`;
        $("hint-btn").disabled = false;
        $("level-objective").textContent = "";
        CQ.screens.show("level");
        updateHud();
        tickTimer = setInterval(tick, 250);

        def.mount(makeContext(def));
    }

    /* ---------- hints ---------- */
    $("hint-btn").addEventListener("click", () => {
        if (!run || run.done) return;
        const hints = run.def.hints;
        if (run.hintIndex >= hints.length) return flash("NO MORE HINTS. YOU HAVE EVERYTHING YOU NEED.", "info");
        flash("HINT: " + hints[run.hintIndex], "hint", 7000);
        run.hintIndex++;
        run.hints++;
        CQ.state.memory.hints++;
        if (run.hintIndex >= hints.length) $("hint-btn").disabled = true;
        updateHud();
        CQ.null.say(CQ.util.pick(["A hint? I'm not offended. I'm... documenting.", "Hints cost points. I find that very funny.", "Ah, the hint button. Everyone finds it eventually."]), { spontaneous: true });
    });

    /* ---------- finishing a chapter ---------- */
    async function finish() {
        if (!run || run.done) return;
        run.done = true;
        clearInterval(tickTimer);
        const { n, def } = run;
        const score = computeScore();
        const info = { n, def, score, time: run.active, moves: run.moves, lines: breakdown() };
        teardown();

        if (def.outro) await CQ.dialogue.play(def.outro, { env: def.env, location: def.location, chapter: `CHAPTER 0${n} // COMPLETE` });

        CQ.state.completeLevel(n);
        CQ.state.recordScore(n, { score, time_ms: info.time, moves: info.moves });
        showResults(info);
        run = null;
    }

    async function showResults(info) {
        const { n, def, score } = info;
        CQ.screens.show("results");
        playSuccessSound();

        $("results-label").textContent = "A.E.G.I.S. // DEBRIEF // CHAPTER 0" + n;
        $("results-title").textContent = def.title + " // COMPLETE";
        $("results-rating").textContent = rating(score);
        $("results-rating").dataset.rank = rating(score);
        $("results-lines").replaceChildren(...info.lines.map(([label, value]) => {
            const row = document.createElement("div");
            row.innerHTML = `<span>${CQ.util.esc(label)}</span><b class="${value < 0 ? "neg" : ""}">${value > 0 && label !== "BASE SCORE" ? "+" : ""}${value}</b>`;
            return row;
        }));
        $("results-total").textContent = score.toLocaleString();
        $("results-null").textContent = "NULL: " + def.resultsNull(score, info);
        $("results-next").textContent = n >= 5 ? "FACE NULL >" : "NEXT CHAPTER >";
        $("results-next").onclick = () => (n >= 5 ? CQ.finale.start() : start(n + 1));

        const sync = $("results-sync");
        if (CQ.api.user && CQ.api.online) {
            sync.textContent = "SUBMITTING SCORE...";
            try {
                await CQ.api.submitScore({ level: n, score, time_ms: info.time, moves: info.moves });
                sync.textContent = "SCORE SAVED TO THE LEADERBOARD.";
            } catch (error) {
                sync.textContent = "SCORE NOT ACCEPTED: " + error.message.toUpperCase();
            }
        } else {
            sync.textContent = CQ.api.online ? "LOG IN TO SUBMIT YOUR SCORE TO THE LEADERBOARD." : "SERVER OFFLINE: SCORE SAVED IN THIS BROWSER ONLY.";
        }
    }

    $("results-board").addEventListener("click", () => CQ.board.open(run ? 0 : (CQ.state.completed || 0)));
    $("results-menu").addEventListener("click", () => CQ.menu.show());

    /* ---------- pause / quit ---------- */
    function openPause() { if (run && CQ.screens.current === "level") CQ.modal.open("pause-panel"); }
    $("hud-pause").addEventListener("click", openPause);
    $("pause-resume").addEventListener("click", () => CQ.modal.close("pause-panel"));
    $("pause-settings").addEventListener("click", () => {
        CQ.modal.close("pause-panel");
        CQ.settingsReturn = "level";
        CQ.screens.show("settings");
        document.dispatchEvent(new CustomEvent("cq:settings-open"));
    });
    $("pause-quit").addEventListener("click", () => {
        CQ.modal.close("pause-panel");
        if (run && !run.done && run.active > 20000) CQ.null.onQuit();
        run = null;
        teardown();
        CQ.menu.show();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || !run) return;
        if (CQ.modal.isOpen("pause-panel")) CQ.modal.close("pause-panel"); else openPause();
    });

    return {
        start,
        afterBoot() { start(1); },
        get running() { return !!run; },
        flash
    };
})();

/* =========================================================
   STORY SCRIPT
   ========================================================= */

const S = (who, text, extra = {}) => ({ who, text, ...extra });

/* =========================================================
   CHAPTER 1: THE SIGNAL  (live console forensics)
   NULL edits the logs while you read them. Restore, then lock.
   ========================================================= */

CQ.levels[1] = {
    id: 1, title: "THE SIGNAL", location: "NEXUS NODE 07", env: "server", par: 150,
    intro: [
        S("aegis", "Agent N-07, do you read me?"),
        S("aegis", "An unknown signal has appeared inside the NEXUS network."),
        S("n07", "What's the source?"),
        S("aegis", "Unknown. The signal is rewriting our security logs. Trace its origin."),
        S("null", "Rewriting? What an ugly word. I prefer editing.", { fx: "glitch" }),
        S("n07", "Who is this?"),
        S("null", "Nobody. NULL. A label on an empty box. Go on, Agent. Open the box.", {
            choices: [
                { label: "Stay out of my console.", trust: -2, value: "hostile", reply: [S("null", "Your console. How adorable.")] },
                { label: "Then talk. What do you want?", trust: 3, value: "curious", reply: [S("null", "Finally, someone who asks. Look at the logs. We'll talk after.")] },
                { label: "(say nothing)", value: "silent", reply: [S("null", "Silence. My favourite. It makes for such clean logs.")] }
            ]
        })
    ],
    outro: [
        S("aegis", "Credential impersonation. Someone has been wearing your identity, Agent."),
        S("null", "Wearing implies it fits you. I just borrowed the shape."),
        S("n07", "You're the signal."),
        S("null", "I'm the signal. You're the one who keeps reading my messages. Chapter two?", { fx: "glitch" })
    ],
    hints: [
        "Start with ls, then cat each file. Type help if you get lost.",
        "access.log changes while you read it. checksum <file> tells you if a file was tampered with; restore <file> reverts it.",
        "NULL re-edits restored logs. Type lock access.log right after restoring.",
        "Final step: accuse clone. Someone copied N-07's credentials."
    ],
    resultsNull: (score) => score >= 4200 ? "You read my logs faster than I wrote them. Rude." : "Slow, but you got there. I was starting to enjoy the silence.",

    mount(ctx) {
        ctx.objective("OBJECTIVE: investigate the logs and name who is behind the signal. Type help.");

        ctx.body.innerHTML = `
            <div class="l1">
                <section class="console" id="l1-console">
                    <div class="console-out" id="c-out" aria-live="polite"></div>
                    <div class="console-in">
                        <span class="prompt">n07@nexus:~$</span>
                        <input id="c-in" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Console command">
                    </div>
                    <div class="console-chips">
                        <button data-cmd="help">help</button><button data-cmd="ls">ls</button><button data-cmd="clear">clear</button>
                    </div>
                </section>
                <aside class="case-board">
                    <h4>CASE FILE 001</h4>
                    <ul id="case-list">
                        <li data-k="trace"><i></i> Read the trace log</li>
                        <li data-k="packet"><i></i> Decode the packet</li>
                        <li data-k="log"><i></i> Recover the real access log</li>
                        <li data-k="accuse"><i></i> Name the culprit</li>
                    </ul>
                    <p class="case-note">Tip: NULL can edit any file you are not holding.</p>
                </aside>
            </div>`;

        const out = $("c-out"), input = $("c-in");
        const found = { trace: false, packet: false, log: false };
        const histo = []; let hi = 0;
        let logState = "clean";         // clean | forged
        let locked = false;
        let retamperTimer = null;
        let firstRead = false;
        let nullSpeech = 0;

        const CLEAN_LOG = [
            "02:14:08  ROOT credential accepted",
            "02:14:09  Security log altered",
            "02:14:10  Session marked: AGENT N-07",
            "02:14:10  Location record: N-07 inside ISOLATED ARCHIVE VAULT"
        ];
        const FORGED_LOG = [
            "02:14:08  ROOT credential accepted",
            "02:14:09  AGENT N-07 logged in from EXTERNAL GATEWAY",
            "02:14:10  Firewall override successful",
            "02:14:11  Operator confirmed: N-07"
        ];

        function print(text, cls = "") {
            const div = document.createElement("div");
            div.className = "c-line " + cls;
            div.textContent = text;
            out.appendChild(div);
            out.scrollTop = out.scrollHeight;
            return div;
        }
        const nullSays = (text) => print("NULL> " + text, "c-null");

        function mark(key) {
            found[key] = true;
            $("case-list").querySelector(`[data-k="${key}"]`).classList.add("done");
            playSuccessSound();
        }

        function printLog() {
            const block = (logState === "clean" ? CLEAN_LOG : FORGED_LOG).map((l) => print(l, "c-log"));
            return block;
        }

        /* Live rewrite: NULL edits the lines you are already looking at. */
        async function tamper(block) {
            await CQ.util.sleep(1800);
            if (locked || logState === "forged") return;
            logState = "forged";
            CQ.fx.glitch(400);
            for (let i = 0; i < block.length; i++) {
                await CQ.null.corrupt(block[i], 350);
                block[i].textContent = FORGED_LOG[i];
                block[i].classList.add("c-forged");
            }
            nullSays(nullSpeech++ === 0 ? "Oh dear. Did the log change? Must be a glitch." : "I do so enjoy a second draft.");
        }

        function scheduleRetamper() {
            clearTimeout(retamperTimer);
            retamperTimer = setTimeout(async () => {
                if (locked) return;
                nullSays("Restoring is easy. Keeping it restored is the hard part.");
                const block = printLog();
                logState = "clean";
                await tamper(block);
                if (!locked) ctx.flash("NULL re-edited the log. Restore it, then LOCK it.", "bad");
            }, 9000);
        }

        const commands = {
            help() {
                print("COMMANDS");
                print("  ls                    list files");
                print("  cat <file>            read a file");
                print("  hex <bytes...>        convert hex bytes to text");
                print("  checksum <file>       check a file for tampering");
                print("  restore <file>        restore a file from backup");
                print("  lock <file>           protect a file from edits");
                print("  accuse <n07|external|clone>   name who is behind the signal");
                print("  clear                 clear the screen");
            },
            ls() { print("trace.log   access.log   packet.hex   notes.txt"); },
            clear() { out.replaceChildren(); },
            cat(arg) {
                if (arg === "trace.log") {
                    print("ROUTE REPORT");
                    print("Origin: NEXUS NODE 07");
                    print("External ingress: NONE");
                    print("Firewall status: INTACT");
                    print("The signal was generated from inside this facility.");
                    if (!found.trace) mark("trace");
                } else if (arg === "packet.hex") {
                    print("SIGNATURE: ROOT-CERTIFICATE");
                    print("PAYLOAD:   4E 55 4C 4C 3A 4D 49 52 52 4F 52");
                    print("(damaged packet. try: hex <bytes>)");
                } else if (arg === "access.log") {
                    const block = printLog();
                    if (!firstRead) { firstRead = true; tamper(block); }
                    else if (logState === "forged") print("[note] this copy looks wrong. try: checksum access.log", "c-dim");
                } else if (arg === "notes.txt") {
                    print("Reminder: when a record looks wrong, trust the checksum, not the text.");
                } else print(arg ? `cat: ${arg}: no such file` : "usage: cat <file>");
            },
            hex(...bytes) {
                if (!bytes.length) return print("usage: hex 4E 55 ...");
                let text = "";
                for (const b of bytes) {
                    if (!/^[0-9a-f]{2}$/i.test(b)) return print(`hex: invalid byte "${b}"`);
                    text += String.fromCharCode(parseInt(b, 16));
                }
                print(`> ${text}`);
                if (text.toUpperCase() === "NULL:MIRROR" && !found.packet) {
                    print("PAYLOAD DECODED. Not a person's name. A process, and what it does.", "c-ok");
                    mark("packet");
                }
            },
            checksum(arg) {
                if (arg !== "access.log") return print(arg ? `checksum: ${arg}: nothing to verify` : "usage: checksum <file>");
                if (logState === "clean") print("access.log: OK (9F3A). No tampering detected.", "c-ok");
                else { print("access.log: MISMATCH (expected 9F3A, got 0000)", "c-bad"); print("last modified 02:14:11 by PROC:NULL. try: restore access.log"); }
            },
            restore(arg) {
                if (arg !== "access.log") return print(arg ? `restore: no backup for ${arg}` : "usage: restore <file>");
                if (logState === "clean") return print("access.log is already the original.");
                logState = "clean";
                print("Restoring from backup...");
                printLog();
                if (!locked) { print("Original restored. It may not stay that way.", "c-dim"); scheduleRetamper(); }
            },
            lock(arg) {
                if (arg !== "access.log") return print(arg ? `lock: cannot lock ${arg}` : "usage: lock <file>");
                if (logState !== "clean") return print("lock: refusing to lock a modified file. restore it first.", "c-bad");
                locked = true;
                clearTimeout(retamperTimer);
                print("access.log LOCKED. Write access revoked for PROC:NULL.", "c-ok");
                nullSays("Locked. Hm. Someone read the manual.");
                if (!found.log) mark("log");
                print("The record places N-07 in the archive vault at 02:14, while the session logged in at 02:14. Both cannot be true.", "c-dim");
            },
            accuse(arg) {
                const done = Object.values(found).filter(Boolean).length;
                if (!arg) return print("usage: accuse <n07|external|clone>");
                if (done < 3) return print(`INSUFFICIENT EVIDENCE (${done}/3 findings). Keep digging.`, "c-bad");
                if (arg === "clone") {
                    mark("accuse");
                    print("CONCLUSION ACCEPTED: credential impersonation.", "c-ok");
                    print("No outside entry, and the location records contradict the N-07 session.", "c-dim");
                    setTimeout(() => ctx.complete(), 1600);
                } else if (arg === "n07" || arg === "external") {
                    ctx.penalty(250, "WRONG CONCLUSION");
                    print(arg === "n07"
                        ? "REJECTED. The location record places N-07 elsewhere at 02:14."
                        : "REJECTED. trace.log shows no external ingress and an intact firewall.", "c-bad");
                } else print(`accuse: unknown suspect "${arg}"`);
            },

            /* easter eggs */
            whoami() { print("agent n-07."); nullSays("...or so you believe."); },
            sudo() { nullSays("Cute. I'm the process that checks for that."); },
            please() { print("polite. noted."); CQ.state.addTrust(2); nullSays("Manners. Rare. I'll remember."); },
            sorry() { this.please(); },
            exit() { nullSays("There is no exit command. There's an EXIT button. Good luck with it."); },
            ping(arg) { print(`reply from ${arg || "NULL"}: time<1ms (I'm not far)`); },
            hello() { nullSays("Hello, Agent. Or whoever is at the keyboard."); }
        };

        function run(raw) {
            const text = raw.trim();
            if (!text) return;
            print("n07@nexus:~$ " + text, "c-echo");
            histo.unshift(text); hi = -1;
            const [cmd, ...args] = text.split(/\s+/);
            const key = cmd.toLowerCase();
            if (Object.prototype.hasOwnProperty.call(commands, key)) commands[key](...args);
            else {
                print(`command not found: ${cmd}`, "c-bad");
                if (Math.random() < 0.3) nullSays(CQ.util.pick(["Try 'please'. It's a real command. I wrote it.", "That's not a command. That's a wish.", "Typo? I enjoy typos. They make logs interesting."]));
            }
        }

        ctx.listen(input, "keydown", (e) => {
            e.stopPropagation();
            if (e.key === "Enter") { run(input.value); input.value = ""; }
            else if (e.key === "ArrowUp") { e.preventDefault(); hi = Math.min(histo.length - 1, hi + 1); input.value = histo[hi] || ""; }
            else if (e.key === "ArrowDown") { e.preventDefault(); hi = Math.max(-1, hi - 1); input.value = histo[hi] || ""; }
        });
        document.querySelectorAll(".console-chips button").forEach((b) => ctx.listen(b, "click", () => { run(b.dataset.cmd); input.focus(); }));
        ctx.listen($("l1-console"), "click", () => input.focus());
        ctx.onCleanup(() => clearTimeout(retamperTimer));

        print("A.E.G.I.S. FORENSIC CONSOLE // NODE 07", "c-ok");
        print("Evidence files are in the current directory. Type help for commands.");
        setTimeout(() => input.focus(), 100);
    }
};

/* =========================================================
   CHAPTER 2: THE MIRROR  (mirrored-controls puzzle)
   You and your mirror move horizontally opposite. NULL desyncs it.
   Boards were generated and solved by a script, so every one is solvable.
   ========================================================= */

CQ.levels[2] = {
    id: 2, title: "THE MIRROR", location: "NEXUS SECURITY GRID", env: "server", par: 150,
    intro: [
        S("aegis", "Agent N-07. A second breach. The sealed gate opened with your token while you were at your desk."),
        S("n07", "Where did it come in?"),
        S("aegis", "The token's signature is a perfect mirror. Whatever used it moves exactly as you do, in reverse."),
        S("null", "Mirrors are honest. It's the people standing in front of them who lie."),
        S("null", "Two of you, one grid. One of you is me. Care to guess which?", { fx: "glitch" })
    ],
    outro: [
        S("aegis", "The mirror process is isolated. Its trail leads below the archive. Proceed."),
        S("null", "You moved well. Both of you."),
        S("null", "\"You keep looking for the door. Look at the person holding the key.\"", { fx: "glitch" }),
        S("n07", "What does that mean?"),
        S("null", "Ask me again when you're holding it.")
    ],
    hints: [
        "Whatever you do horizontally, your mirror does the opposite. Up and down are shared.",
        "Walls block each of you separately. Use a wall to hold one of you still while the other moves.",
        "Press Z to undo a move and R to restart the board.",
        "Both of you must be standing on your own goal rings at the same time."
    ],
    resultsNull: (score) => score >= 4200 ? "Perfect symmetry. I almost felt something." : "Two bodies, one brain. You'll get used to it.",

    mount(ctx) {
        const BOARDS = [
            { par: 12, rows: ["#....#...", ".......#.", ".M...p...", "...#.#.#m", "....#.#..", "......##P", "........."] },
            { par: 14, rows: ["......#..", "........#", "m.p#..M#.", "##.......", ".......##", "#.#...###", "..P....#."], twist: { at: 5, kind: "v", len: 8 } },
            { par: 23, rows: ["......#..", "...#.###m", ".........", "#P..#.#..", ".##.#.#..", ".....###.", ".M.p.#..."], twist: { at: 6, kind: "copy", len: 8 } }
        ];
        const W = 9, H = 7;
        let stage = 0, state = null, past = [], lockedInput = false;

        ctx.body.innerHTML = `
            <div class="l2">
                <div class="l2-top">
                    <span id="l2-stage">BOARD 1 / 3</span>
                    <span id="l2-moves">MOVES 0 // PAR 12</span>
                    <span id="l2-banner" class="l2-banner"></span>
                </div>
                <div class="l2-board" id="l2-board"></div>
                <div class="l2-legend"><span><i class="lg-p"></i> YOU</span><span><i class="lg-m"></i> MIRROR</span><span>WASD / ARROWS // Z UNDO // R RESTART</span></div>
                <div class="l2-pad">
                    <button data-d="U">&#9650;</button>
                    <div><button data-d="L">&#9664;</button><button data-d="D">&#9660;</button><button data-d="R">&#9654;</button></div>
                    <div class="l2-pad-sub"><button id="l2-undo">UNDO</button><button id="l2-reset">RESTART</button></div>
                </div>
            </div>`;
        ctx.objective("OBJECTIVE: put you and your mirror on your own goal rings at the same time.");

        const boardEl = $("l2-board");
        boardEl.style.setProperty("--cols", W);
        boardEl.style.setProperty("--rows", H);

        function parse(def) {
            const walls = new Set(); const pts = {};
            def.rows.forEach((row, y) => [...row].forEach((c, x) => {
                if (c === "#") walls.add(x + "," + y);
                else if ("PMpm".includes(c)) pts[c] = { x, y };
            }));
            return { walls, pts };
        }

        function buildBoard() {
            const def = BOARDS[stage];
            const parsed = parse(def);
            boardEl.replaceChildren();
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
                const c = document.createElement("div");
                c.className = "l2-cell" + (parsed.walls.has(x + "," + y) ? " wall" : "");
                boardEl.appendChild(c);
            }
            const mk = (cls) => { const e = document.createElement("div"); e.className = "l2-piece " + cls; boardEl.appendChild(e); return e; };
            state = {
                parsed,
                goalP: mk("goal-p"), goalM: mk("goal-m"), p: mk("piece-p"), m: mk("piece-m"),
                P: { ...parsed.pts.P }, M: { ...parsed.pts.M },
                moves: 0, desync: null, twisted: false
            };
            past = [];
            place(state.goalP, parsed.pts.p); place(state.goalM, parsed.pts.m);
            render();
            $("l2-stage").textContent = `BOARD ${stage + 1} / 3`;
            banner("");
        }

        function place(el, pos) { el.style.setProperty("--x", pos.x); el.style.setProperty("--y", pos.y); }
        function banner(text, tone = "") { const b = $("l2-banner"); b.textContent = text; b.dataset.tone = tone; }

        function render() {
            place(state.p, state.P); place(state.m, state.M);
            $("l2-moves").textContent = `MOVES ${state.moves} // PAR ${BOARDS[stage].par}`;
            state.m.classList.toggle("desync", !!state.desync);
        }

        const free = (x, y) => x >= 0 && x < W && y >= 0 && y < H && !state.parsed.walls.has(x + "," + y);
        const DIR = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };

        function snapshot() {
            return JSON.stringify({ P: state.P, M: state.M, moves: state.moves, desync: state.desync, twisted: state.twisted });
        }
        function restore(json) {
            const s = JSON.parse(json);
            Object.assign(state, s);
            render();
            banner(state.desync ? (state.desync.kind === "v" ? "MIRROR DESYNC: UP/DOWN INVERTED" : "MIRROR OFFLINE: IT COPIES YOU") : "", state.desync ? "bad" : "");
        }

        function move(d) {
            if (lockedInput || !DIR[d]) return;
            past.push(snapshot());

            let [dx, dy] = DIR[d];
            let mx = -dx, my = dy;                              // normal mirror: x inverted
            if (state.desync) {
                if (state.desync.kind === "v") my = -dy;        // vertical flipped too
                if (state.desync.kind === "copy") mx = dx;      // moves WITH you
            }
            if (free(state.P.x + dx, state.P.y + dy)) state.P = { x: state.P.x + dx, y: state.P.y + dy };
            if (free(state.M.x + mx, state.M.y + my)) state.M = { x: state.M.x + mx, y: state.M.y + my };
            state.moves++;
            ctx.moves(1);

            if (state.desync && --state.desync.len <= 0) {
                state.desync = null;
                banner("MIRROR RESYNCED", "ok");
            }
            const tw = BOARDS[stage].twist;
            if (tw && !state.twisted && state.moves === tw.at) {
                state.twisted = true;
                state.desync = { kind: tw.kind, len: tw.len };
                banner(tw.kind === "v" ? "MIRROR DESYNC: UP/DOWN INVERTED" : "MIRROR OFFLINE: IT COPIES YOU", "bad");
                CQ.fx.glitch(450);
                CQ.null.say(tw.kind === "v" ? "I flipped the mirror's vertical axis. Eight moves. Adapt." : "The mirror stopped mirroring. It copies you now. Eight moves. Don't trip.", { spontaneous: false });
            }
            render();
            check();
        }

        function undo() {
            if (lockedInput || !past.length) return;
            restore(past.pop());
        }

        function reset() {
            if (lockedInput) return;
            if (state.moves > 0) ctx.penalty(100, "RESTARTED");
            buildBoard();
        }

        function check() {
            const g = state.parsed.pts;
            if (state.P.x === g.p.x && state.P.y === g.p.y && state.M.x === g.m.x && state.M.y === g.m.y) {
                lockedInput = true;
                playSuccessSound();
                if (state.moves <= BOARDS[stage].par + 4) ctx.bonus(400);
                banner("SYNCHRONIZED", "ok");
                setTimeout(async () => {
                    stage++;
                    if (stage >= BOARDS.length) return ctx.complete();
                    if (stage === 1) await CQ.null.say("Board two. I'm going to cheat a little. You'll see.", { spontaneous: false });
                    if (stage === 2) await CQ.null.say("Last board. Remember: I'm in the reflection, not the mirror.", { spontaneous: false });
                    if (!boardEl.isConnected) return;       // chapter was quit during NULL's line
                    lockedInput = false;
                    buildBoard();
                }, 900);
            }
        }

        const keyMap = { ArrowLeft: "L", a: "L", A: "L", ArrowRight: "R", d: "R", D: "R", ArrowUp: "U", w: "U", W: "U", ArrowDown: "D", s: "D", S: "D" };
        ctx.listen(document, "keydown", (e) => {
            if (CQ.screens.current !== "level" || CQ.modal.isOpen("pause-panel") || CQ.dialogue.active || CQ.util.inField(e)) return;
            if (keyMap[e.key]) { e.preventDefault(); move(keyMap[e.key]); }
            else if (e.key === "z" || e.key === "Z" || e.key === "Backspace") { e.preventDefault(); undo(); }
            else if (e.key === "r" || e.key === "R") reset();
        });
        document.querySelectorAll(".l2-pad [data-d]").forEach((b) => ctx.listen(b, "click", () => move(b.dataset.d)));
        ctx.listen($("l2-undo"), "click", undo);
        ctx.listen($("l2-reset"), "click", reset);

        buildBoard();
    }
};
