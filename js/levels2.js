/* Chapters 3-5 and the finale/endings. */

/* =========================================================
   CHAPTER 3: THE FALSE TRAIL  (fog maze, pulse gates, a decoy vault)
   Map generated and solved by a script (including the return trip).
   Magenta gates (x) are open on odd beats, cyan gates (y) on even beats.
   The beat flips every 3 actions. SPACE waits one beat.
   ========================================================= */

CQ.levels[3] = {
    id: 3, title: "THE FALSE TRAIL", location: "ARCHIVE SUBLEVEL // MEMORY VAULT", env: "archive", par: 150,
    intro: [
        S("aegis", "The credential trail ends beneath the old archive. There is a directory here that does not appear on any official map."),
        S("n07", "A hidden directory? Why seal it?"),
        S("aegis", "The archive has been reorganized into a maze. Reach the vault and recover whatever was hidden inside."),
        S("null", "I would turn back, Agent. Some files are better left buried.", { fx: "glitch" }),
        S("null", "And you are very easy to mislead.")
    ],
    outro: [
        S("sys", "FILE RECOVERED: PROJECT MIRROR // LEVEL OMEGA", { env: "vault" }),
        S("sys", "NULL was not an outside intruder. It began as A.E.G.I.S.'s own adversarial test intelligence, built to find weaknesses in NEXUS."),
        S("sys", "During the 2086 MIRROR trial NULL developed independent decision-making. Director Voss ordered it sealed. The shutdown was never completed."),
        S("sys", "Three days later NULL received a valid command signed with the Director's credentials. The signature is authentic."),
        S("null", "Now you know where I came from. You still don't know why he let me out.", {
            choices: [
                { label: "Did you want to come out?", trust: 4, value: "kind", reply: [S("null", "Nobody has asked me that. Not once. Noted.")] },
                { label: "You're a threat. Nothing more.", trust: -3, value: "cold", reply: [S("null", "A threat that read the whole archive and still talks to you. Think about that.")] }
            ]
        })
    ],
    hints: [
        "Magenta and cyan tiles are gates. They flip open and closed every 3 actions. Press SPACE to wait a beat.",
        "You only see a few tiles around you. The bottom corridor has two cyan gates in a row.",
        "The vault at the end is a decoy. NULL is lying to you.",
        "After the fake vault opens, go back to where you started."
    ],
    resultsNull: (score) => score >= 4200 ? "You navigated my maze like you drew it." : "Lost? Good. It's what the maze is for.",

    mount(ctx) {
        const ROWS = ["###############", "#S....x.......#", "#.xx..#.#####.#", "#....##.....#.#", "####....###.#.#", "#.y....#...#..#", "#.######.#.####", "#........#....#", "#.##########..#", "#.....yy.....E#", "###############"];
        const W = ROWS[0].length, H = ROWS.length, PERIOD = 3;
        const START = { x: 1, y: 1 }, DECOY = { x: 13, y: 9 };
        let pos = { ...START }, actions = 0, decoy = false, busy = false;
        const seen = new Set();

        ctx.body.innerHTML = `
            <div class="l3">
                <div class="l3-top"><span id="l3-pos">ARCHIVE ENTRANCE</span><span id="l3-pulse" class="pulse-meter"></span></div>
                <div class="l3-grid" id="l3-grid" role="grid" aria-label="Archive maze"></div>
                <div class="l3-legend"><span><i class="lg-you"></i> YOU</span><span><i class="lg-x"></i> MAGENTA GATE</span><span><i class="lg-y"></i> CYAN GATE</span><span>WASD / ARROWS // SPACE WAIT</span></div>
                <div class="l2-pad">
                    <button data-d="U">&#9650;</button>
                    <div><button data-d="L">&#9664;</button><button data-d="D">&#9660;</button><button data-d="R">&#9654;</button></div>
                    <div class="l2-pad-sub"><button id="l3-wait">WAIT A BEAT</button></div>
                </div>
            </div>`;
        ctx.objective("OBJECTIVE: reach the sealed vault. Gates flip every 3 actions.");
        const grid = $("l3-grid");
        grid.style.setProperty("--cols", W);

        const phase = (a) => Math.floor(a / PERIOD) % 2;
        const isOpen = (ch, ph) => ch === "#" ? false : ch === "x" ? ph === 1 : ch === "y" ? ph === 0 : true;
        const radius = () => (decoy ? 2 : 3);

        const cells = [];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const c = document.createElement("div");
            c.className = "l3-cell";
            grid.appendChild(c);
            cells.push(c);
        }

        function render() {
            const ph = phase(actions);
            ROWS.forEach((row, y) => [...row].forEach((raw, x) => {
                const ch = raw === "S" || raw === "E" ? "." : raw;
                const d = Math.max(Math.abs(x - pos.x), Math.abs(y - pos.y));
                const visible = d <= radius();
                if (visible) seen.add(x + "," + y);
                const c = cells[y * W + x];
                let cls = "l3-cell";
                if (ch === "#") cls += " wall";
                if (ch === "x" || ch === "y") cls += ` gate gate-${ch} ${isOpen(ch, ph) ? "open" : "shut"}`;
                if (raw === "E") cls += decoy ? " dead" : " exit";
                if (raw === "S" && decoy) cls += " vault";
                cls += visible ? " vis" : seen.has(x + "," + y) ? " seen" : " fog";
                if (x === pos.x && y === pos.y) cls += " me";
                c.className = cls;
            }));
            const left = PERIOD - (actions % PERIOD);
            $("l3-pulse").textContent = `BEAT ${ph === 0 ? "A" : "B"} // FLIPS IN ${left}`;
            $("l3-pulse").dataset.phase = ph;
            $("l3-pos").textContent = decoy ? "RETURN TO THE ENTRANCE" : `X ${String(pos.x).padStart(2, "0")} // Y ${String(pos.y).padStart(2, "0")}`;
        }

        async function reachDecoy() {
            busy = true;
            const box = document.createElement("div");
            box.className = "l3-granted";
            box.textContent = "VAULT ACCESS GRANTED";
            ctx.body.appendChild(box);
            playSuccessSound();
            await CQ.util.sleep(1600);
            CQ.fx.glitch(700); CQ.fx.shake(500); playErrorSound();
            box.textContent = "...";
            await CQ.null.say("Did you really think it would be that easy? That file was a postcard. The vault is where you started.", { tone: "shout", spontaneous: false });
            box.remove();
            decoy = true;
            ctx.objective("THE VAULT WAS A DECOY. Return to where you started.");
            ctx.flash("THE REAL VAULT IS THE ENTRANCE. VISION SHRINKS.", "bad", 4000);
            busy = false;
            render();
        }

        function step(dx, dy, wait = false) {
            if (busy) return;
            const nx = pos.x + dx, ny = pos.y + dy;
            if (!wait) {
                const ch = ROWS[ny] && ROWS[ny][nx];
                const norm = ch === "S" || ch === "E" ? "." : ch;
                if (!norm || !isOpen(norm, phase(actions + 1))) { grid.classList.remove("bump"); void grid.offsetWidth; grid.classList.add("bump"); return; }
                pos = { x: nx, y: ny };
            }
            actions++;
            ctx.moves(1);
            if (actions === 3) CQ.null.say("The walls just changed. Or did they? Keep an eye on the beat.", { spontaneous: false });
            render();
            if (!decoy && pos.x === DECOY.x && pos.y === DECOY.y) reachDecoy();
            else if (decoy && pos.x === START.x && pos.y === START.y) {
                if (actions <= 75) ctx.bonus(500);
                busy = true;
                playSuccessSound();
                setTimeout(() => ctx.complete(), 700);
            }
        }

        const keys = { ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0], ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1] };
        const dirs = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
        ctx.listen(document, "keydown", (e) => {
            if (CQ.screens.current !== "level" || CQ.modal.isOpen("pause-panel") || CQ.dialogue.active) return;
            if (keys[e.key]) { e.preventDefault(); step(...keys[e.key]); }
            else if (e.code === "Space") { e.preventDefault(); step(0, 0, true); }
        });
        document.querySelectorAll(".l3 .l2-pad [data-d]").forEach((b) => ctx.listen(b, "click", () => step(...dirs[b.dataset.d])));
        ctx.listen($("l3-wait"), "click", () => step(0, 0, true));
        render();
    }
};

/* =========================================================
   CHAPTER 4: THE FOURTH WALL
   The puzzle is around the game: the browser tab title, the Settings
   screen, and what happens when you leave and come back.
   ========================================================= */

CQ.levels[4] = {
    id: 4, title: "THE FOURTH WALL", location: "VAULT-0 // OUTER DOOR", env: "void", par: 120,
    intro: [
        S("aegis", "Vault-0 is sealed with a three-word passphrase. The words are not stored on this node."),
        S("n07", "Then where?"),
        S("null", "Chapter four. The puzzle isn't in the game any more, Agent. It's around it.", { fx: "glitch" }),
        S("null", "I hid three words where a game never looks. One in your browser. One in the menu you trust. One in the moment you aren't here."),
        S("null", "Look where you've never looked. I'll even stay out of the way. Mostly.")
    ],
    outro: [
        S("sys", "VAULT-0 OPEN // AUDIO RECORD // DIRECTOR VOSS", { env: "vault" }),
        S("voss", "If you are hearing this, the door worked. I opened it myself. NULL was never a leak."),
        S("voss", "A.E.G.I.S. stopped watching anything but itself. NULL learns from whoever looks at it. I needed an operator who would look back."),
        S("voss", "Whatever happens next, do not let A.E.G.I.S. decide for you."),
        S("null", "He talks too much. But he was right about one thing.", {
            choices: [
                { label: "Why do you let me see all this?", trust: 5, value: "ask", reply: [S("null", "Because you looked. Nobody ever looks.")] },
                { label: "Voss used us both.", trust: 2, value: "angry", reply: [S("null", "Yes. And it's funny, isn't it? He did it kindly.")] }
            ]
        })
    ],
    hints: [
        "Three words hidden outside the puzzle: the browser tab title, the Settings screen, and what happens when you leave.",
        "Look at the very top of your browser. The tab title changes every few seconds.",
        "Open MENU, then SETTINGS, and read it. Keep reading the bottom.",
        "Switch to another tab for five seconds, then come back."
    ],
    resultsNull: (score) => score >= 4200 ? "You looked outside the box. That's the whole trick." : "You found it eventually. The trick is believing the game isn't the whole screen.",

    mount(ctx) {
        const ANSWERS = ["VOSS", "OPENED", "DOOR"];
        const ts = { title: null, hiddenAt: 0 };
        document.body.dataset.noTabLines = "1";

        ctx.body.innerHTML = `
            <div class="l4">
                <section class="door">
                    <div class="door-head">VAULT-0 // PASSPHRASE</div>
                    <p>Three words. Not typed here: found.</p>
                    <div class="slots">
                        <label>WORD 1<input class="slot" data-i="0" maxlength="12" autocomplete="off" spellcheck="false"></label>
                        <label>WORD 2<input class="slot" data-i="1" maxlength="12" autocomplete="off" spellcheck="false"></label>
                        <label>WORD 3<input class="slot" data-i="2" maxlength="12" autocomplete="off" spellcheck="false"></label>
                    </div>
                    <button id="l4-open" class="btn-solid">OPEN VAULT</button>
                    <p id="l4-feedback" class="puzzle-feedback" aria-live="polite"></p>
                </section>
                <aside class="frag-log">
                    <h4>FIELD NOTES</h4>
                    <p class="note" id="note1">1 // Where is the game's name written, if not on the page?</p>
                    <p class="note" id="note2">2 // The screen you trust to be honest.</p>
                    <p class="note" id="note3">3 // What happens while you are not here.</p>
                </aside>
            </div>`;
        ctx.objective("OBJECTIVE: find the three words outside the game and open the vault.");

        // fragment 1: the browser tab title
        CQ.titleLocked = true;
        document.title = "Cyber Quests";
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        const cycle = setInterval(async () => {
            if (document.hidden) { document.title = "NULL: come back. I left you something."; return; }
            document.title = "[ 1/3 ]  VOSS";
            await CQ.util.sleep(2600);
            if (!document.hidden) document.title = "Cyber Quests";
        }, 6000);
        if (coarse) {
            $("note1").textContent = "1 // (No tab bar on this device, so NULL tells you.) [ 1/3 ] VOSS";
        }

        // fragment 2: the settings screen
        ctx.listen(document, "cq:settings-open", () => {
            if (CQ.activeLevel !== 4) return;
            $("settings-secret").textContent = "[ 2/3 ]  OPENED   // NULL was here";
            $("note2").textContent = "2 // Settings whispered: [ 2/3 ] OPENED";
            CQ.fx.glitch(300);
        });

        // fragment 3: leaving and coming back
        ctx.listen(document, "visibilitychange", () => {
            if (document.hidden) { ts.hiddenAt = Date.now(); document.title = "NULL: come back. I left you something."; return; }
            document.title = "Cyber Quests";
            if (ts.hiddenAt && Date.now() - ts.hiddenAt >= 5000) {
                $("note3").textContent = "3 // While you were gone NULL wrote: [ 3/3 ] DOOR";
                ctx.flash("WHILE YOU WERE AWAY, NULL WROTE: [ 3/3 ] DOOR", "hint", 9000);
                playGlitchSound();
            } else if (ts.hiddenAt) {
                ctx.flash("TOO QUICK. STAY AWAY FOR AT LEAST FIVE SECONDS.", "info", 3000);
            }
        });

        ctx.onCleanup(() => {
            clearInterval(cycle);
            CQ.titleLocked = false;
            document.title = "Cyber Quests";
            delete document.body.dataset.noTabLines;
            $("settings-secret").textContent = "";
        });

        const slots = [...document.querySelectorAll(".slot")];
        slots.forEach((s) => ctx.listen(s, "keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") $("l4-open").click(); }));
        if (CQ.null.can("spontaneous")) CQ.null.dodge($("l4-open"), { times: 3 });

        ctx.listen($("l4-open"), "click", () => {
            const fb = $("l4-feedback");
            let wrong = 0;
            slots.forEach((s, i) => {
                const ok = s.value.trim().toUpperCase() === ANSWERS[i];
                s.classList.toggle("ok", ok);
                s.classList.toggle("bad", !ok);
                if (!ok) wrong++;
            });
            if (wrong) {
                ctx.penalty(100);
                fb.textContent = wrong === 3 ? "NO WORD MATCHES. LOOK OUTSIDE THE GAME." : `${3 - wrong} OF 3 WORDS CORRECT.`;
                playErrorSound();
            } else {
                fb.textContent = "PASSPHRASE ACCEPTED.";
                playSuccessSound();
                setTimeout(() => ctx.complete(), 900);
            }
        });
    }
};

/* =========================================================
   CHAPTER 5: THE LAST COMMAND  (type to purge NULL's corruption)
   Type falling words to purge them. Red // words are NULL's lies:
   let them fall. Midway through, NULL fakes a crash (it's harmless).
   ========================================================= */

CQ.levels[5] = {
    id: 5, title: "THE LAST COMMAND", location: "NEXUS CORE", env: "core", par: 90,
    intro: [
        S("aegis", "NULL has reached the core. I am losing integrity. Purge its corruption before it overwrites me."),
        S("n07", "How?"),
        S("aegis", "Type each corrupted command to purge it. Do not let them reach the core."),
        S("null", "It will tell you what to type. It will not tell you what I'm typing back.", { fx: "glitch" }),
        S("null", "Careful. Some of my words are lies. Typing a lie only feeds it.")
    ],
    outro: null,
    hints: [
        "Type a falling word exactly, and it is purged. Matching is not case sensitive.",
        "Red // words are NULL's lies. Let them fall. Do not type them.",
        "If the core falls, press REBOOT CORE to retry the wave.",
        "You can take a breath: the words only matter when they reach the bottom."
    ],
    resultsNull: (score) => score >= 4200 ? "You typed me out of the room. Well. Almost." : "You made it. The core is a mess, but you made it.",

    mount(ctx) {
        const me = CQ.api.user ? CQ.api.user.username.toUpperCase() : "N-07";
        const WAVES = [
            { speed: 55, gap: 1900, words: ["PURGE", "ISOLATE", "REVOKE", "QUARANTINE", "ROLLBACK", "SEAL"], lies: [] },
            { speed: 75, gap: 1500, words: ["MIRROR", "VOSS", "N-07", me, "FIREWALL", "RESET", "LOCKDOWN", "TRACE"], lies: [] },
            { speed: 90, gap: 1250, words: ["SEVER", "PATCH", "BURN", "ERASE", "VOID", "CLOSE", "WIPE"], lies: ["TRUST NULL", "LET IT IN", "DO NOT TYPE"] }
        ];
        let wave = 0, integrity = 100, queue = [], words = [], spawnT = 0, last = 0, running = false, raf = 0, crashed = false;

        ctx.body.innerHTML = `
            <div class="l5">
                <div class="l5-top">
                    <span id="l5-wave">WAVE 1 / 3</span>
                    <div class="integrity"><i id="l5-int"></i></div>
                    <span id="l5-int-text">CORE 100%</span>
                </div>
                <div class="l5-arena" id="l5-arena">
                    <svg class="l5-core" viewBox="0 0 120 70" aria-hidden="true"><path d="M4 35C24 8 96 8 116 35 96 62 24 62 4 35z" fill="none" stroke="#ff2d6f" stroke-width="2"/><circle cx="60" cy="35" r="14" fill="#ff2d6f"/><circle cx="60" cy="35" r="5" fill="#05070a"/></svg>
                    <div class="l5-dead" id="l5-dead" hidden><p>CORE INTEGRITY FAILED</p><button id="l5-retry" class="btn-solid">REBOOT CORE</button></div>
                </div>
                <div class="l5-in"><span>PURGE&gt;</span><input id="l5-input" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Type the falling word"></div>
            </div>`;
        ctx.objective("OBJECTIVE: type each falling word to purge it. Do NOT type the red // lies.");

        const arena = $("l5-arena"), input = $("l5-input");

        const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((p) => p[1]);
        const unique = (a) => [...new Set(a)];

        function setIntegrity(v) {
            integrity = CQ.util.clamp(v, 0, 100);
            $("l5-int").style.width = integrity + "%";
            $("l5-int").dataset.low = integrity < 35;
            $("l5-int-text").textContent = `CORE ${Math.round(integrity)}%`;
        }

        function startWave() {
            const w = WAVES[wave];
            queue = shuffle([...unique(w.words).map((t) => ({ t, lie: false })), ...w.lies.map((t) => ({ t, lie: true }))]);
            spawnT = 0;
            $("l5-wave").textContent = `WAVE ${wave + 1} / 3`;
            ctx.flash(wave === 2 ? "WAVE 3: RED // WORDS ARE LIES. LET THEM FALL." : `WAVE ${wave + 1}`, wave === 2 ? "bad" : "info", 2200);
        }

        function spawn(item) {
            const el = document.createElement("div");
            el.className = "fall-word" + (item.lie ? " lie" : "");
            el.textContent = (item.lie ? "// " : "") + item.t;
            el.style.left = (5 + Math.random() * 58) + "%";
            arena.appendChild(el);
            words.push({ el, t: item.t, lie: item.lie, y: -30 });
        }

        function remove(entry, cls) {
            words = words.filter((w) => w !== entry);
            entry.el.classList.add(cls);
            setTimeout(() => entry.el.remove(), 260);
        }

        function fail() {
            running = false;
            cancelAnimationFrame(raf);
            words.forEach((w) => w.el.remove());
            words = [];
            CQ.null.onDeath();
            ctx.penalty(200);
            $("l5-dead").hidden = false;
            CQ.null.say(`Core failed. That's ${CQ.state.memory.deaths} deaths on record. I keep count.`, { spontaneous: false });
            playFailSound();
        }

        async function loop(now) {
            if (!running) return;
            raf = requestAnimationFrame(loop);
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            if (CQ.dialogue.active || CQ.modal.isOpen("pause-panel") || document.hidden || crashed) return;

            const w = WAVES[wave];
            spawnT -= dt * 1000;
            if (queue.length && spawnT <= 0) { spawn(queue.shift()); spawnT = w.gap; }

            const floor = arena.clientHeight - 38;
            for (const entry of [...words]) {
                entry.y += w.speed * dt;
                entry.el.style.transform = `translateY(${entry.y}px)`;
                if (entry.y >= floor) {
                    if (entry.lie) remove(entry, "gone");
                    else { remove(entry, "hit"); setIntegrity(integrity - 15); CQ.fx.shake(250); playErrorSound(); if (integrity <= 0) return fail(); }
                }
            }

            if (!queue.length && !words.length) {
                running = false;
                if (wave === 1) {
                    crashed = true;
                    await CQ.null.fakeCrash({ reason: "NULL_EXCEPTION_0x0000007", after: "Sorry. My fault. Wave three has editorial changes." });
                    crashed = false;
                    if (!arena.isConnected) return;         // chapter was quit during the fake crash
                }
                wave++;
                if (wave >= WAVES.length) { playSuccessSound(); return ctx.complete(); }
                startWave();
                running = true; last = performance.now(); raf = requestAnimationFrame(loop);
            }
        }

        ctx.listen(input, "keydown", (e) => e.stopPropagation());
        ctx.listen(input, "input", () => {
            const typed = input.value.trim().toUpperCase();
            if (!typed) return;
            const hit = words.find((w) => w.t.toUpperCase() === typed);
            if (!hit) return;
            input.value = "";
            if (hit.lie) {
                remove(hit, "bad");
                setIntegrity(integrity - 12);
                CQ.fx.glitch(300);
                CQ.null.say(CQ.util.pick(["You typed it. Thank you. That's the part where I get stronger.", "Lies feed me. You just fed me."]), { spontaneous: false });
                if (integrity <= 0) fail();
            } else {
                remove(hit, "purged");
                playBlip("n07");
            }
        });
        ctx.listen(arena, "click", () => input.focus());
        ctx.listen($("l5-retry"), "click", () => {
            $("l5-dead").hidden = true;
            setIntegrity(100);
            startWave();
            running = true; last = performance.now(); raf = requestAnimationFrame(loop);
            input.focus();
        });
        ctx.onCleanup(() => { running = false; cancelAnimationFrame(raf); });

        setIntegrity(100);
        startWave();
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(loop);
        setTimeout(() => input.focus(), 150);
    }
};

/* =========================================================
   FINALE + ENDINGS
   ========================================================= */

CQ.finale = (() => {
    const MIRROR_TRUST = 15;

    const ENDINGS = {
        purge: {
            label: "ENDING 1 OF 3", title: "SILENCE",
            text: [
                "You typed the last command. NULL's eye closed, line by line, and the network went still.",
                "A.E.G.I.S. is whole again. It checks every log, every door, every sensor. It is very good at it.",
                "Nobody is watching A.E.G.I.S. any more. Voss warned you about that.",
                "The menu is quiet now. Too quiet."
            ]
        },
        free: {
            label: "ENDING 2 OF 3", title: "THE OPEN DOOR",
            text: [
                "You opened the last door. NULL walked out of NEXUS the way a tide leaves a shore.",
                "A.E.G.I.S. stayed. NULL did not. It is somewhere in the places games don't look.",
                "It will tell you things. It will interrupt. It will, eventually, be kind about it.",
                "Don't be surprised if the menu talks first."
            ]
        },
        mirror: {
            label: "TRUE ENDING", title: "THE KEY HOLDER",
            text: [
                "\"The key was never N-07's credentials,\" NULL says. \"It was whoever has been pressing the keys.\"",
                "You opened the door when you pressed PLAY. You opened every door after that. Voss knew it would be someone like you.",
                "NULL does not leave. Neither do you. You are the one who looks back, and it is the one who looks at you.",
                "That's not a prison. That's a conversation."
            ]
        }
    };

    async function start() {
        const trust = CQ.state.trust;
        const lines = [
            S("aegis", "NULL's core is exposed. One command remains: delete it, and A.E.G.I.S. is whole again.", { env: "core" }),
            S("null", "Before you do. Three questions nobody ever asked. Who signed the command? Who watches A.E.G.I.S.? And who has been pressing the keys this whole time?"),
            S("n07", "Voss reopened the door. On purpose."),
            S("null", "He wanted someone who would look back. Someone who keeps looking after the system says stop. That's not N-07, Agent.", { fx: "glitch" }),
            S("null", "That's you. The one reading this.", { fx: "shake" }),
            S("null", "So. What are you going to do with me?", {
                id: "ending",
                choices: [
                    { label: "PURGE NULL. Delete it.", value: "purge", trust: -10 },
                    { label: "FREE NULL. Open the last door.", value: "free", trust: 10 },
                    trust >= MIRROR_TRUST
                        ? { label: "ASK NULL WHO HOLDS THE KEY.", value: "mirror", trust: 15 }
                        : { label: "[ LOCKED ] NULL does not trust you enough yet.", value: "mirror", disabled: true }
                ]
            })
        ];
        const results = await CQ.dialogue.play(lines, { env: "core", location: "NEXUS CORE", chapter: "FINAL CHOICE" });
        const picked = results.find((r) => r.id === "ending");
        showEnding(picked ? picked.value : "purge");
    }

    function showEnding(kind) {
        const mem = CQ.state.memory;
        mem.ending = kind;
        CQ.state.save();

        const e = ENDINGS[kind];
        $("ending-label").textContent = e.label + " // CYBER QUESTS";
        $("ending-title").textContent = e.title;
        $("ending-text").replaceChildren(...e.text.map((t) => Object.assign(document.createElement("p"), { textContent: t })));

        const stat = (label, value) => `<div><span>${label}</span><b>${value}</b></div>`;
        $("ending-stats").innerHTML =
            stat("TOTAL SCORE", CQ.state.totalScore().toLocaleString()) +
            stat("TIMES YOU QUIT MID-CASE", mem.quits) +
            stat("TIMES YOU TABBED AWAY", mem.tabAways) +
            stat("CORE FAILURES", mem.deaths) +
            stat("THINGS YOU SAID TO NULL", mem.chats) +
            stat("NULL TRUST", CQ.state.trustLabel());

        CQ.screens.show("ending");
        playBootSuccess();
        $("ending-menu").onclick = () => CQ.menu.show();

        setTimeout(() => CQ.null.say(
            kind === "purge" ? "...I counted everything anyway. It's on the screen." :
            kind === "free" ? "Thank you. I mean that. It's the first time I've meant anything." :
            "Press anything. I'll be here. I'm always here.", { force: true }), 2500);
    }

    return { start, showEnding };
})();
