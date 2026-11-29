/* NULL: the fourth-wall engine.
   NULL knows it is inside a game. It comments on how you play, lies in the UI, fakes crashes,
   remembers you between sessions, and answers when you talk to it.

   Interference levels (Settings):
     FULL - spontaneous 4th-wall events anywhere.
     LOW  - only scripted story moments.
     OFF  - puzzle-safe: no cosmetic interference. Puzzle mechanics still work.
   Everything "destructive" NULL does is fake and clearly harmless: nothing real is ever deleted. */

CQ.null = (() => {
    const layer = $("null-layer");
    const { sleep, pick } = CQ.util;
    const mem = () => CQ.state.memory;

    let lastSpontaneous = 0;
    let activeToast = null;
    let returning = false;
    let awayMs = 0;
    let idleTimer = null;
    let lastInput = Date.now();
    let hiddenAt = 0;
    let clicks = [];
    let resizes = [];
    let menuIdleTimer = null;
    CQ.titleLocked = false;

    /* ---------- permission helpers ---------- */
    const level = () => CQ.settings.nullLevel;
    const can = (kind) => kind === "scripted" ? level() !== "off" : level() === "full";

    function spontaneousReady(gap = 18000) {
        return can("spontaneous") && Date.now() - lastSpontaneous > gap;
    }

    /* ---------- time / memory helpers ---------- */
    function timeOfDay() {
        const h = new Date().getHours();
        if (h < 5) return "It's very late. Or very early. You should be asleep, Agent.";
        if (h < 12) return "Good morning. Do you always start the day by being investigated?";
        if (h < 18) return "Good afternoon. Productive of you, hunting me on your own time.";
        return "Good evening. The perfect hour for a conspiracy.";
    }

    function ago(ms) {
        const m = Math.floor(ms / 60000);
        if (m < 2) return "a moment";
        if (m < 90) return m + " minutes";
        const h = Math.floor(m / 60);
        if (h < 36) return h + " hours";
        return Math.floor(h / 24) + " days";
    }

    function agentName() {
        return CQ.api.user ? CQ.api.user.username : null;
    }

    /* ---------- toasts ---------- */
    async function typeInto(el, text, delay = 28) {
        el.textContent = "";
        for (let i = 0; i < text.length; i++) {
            el.textContent += text[i];
            if (i % 2 === 0) playNullVoice();
            await sleep(delay);
        }
    }

    /* tone: whisper (corner), shout (centre, big), sys (looks like a system alert) */
    async function say(text, { tone = "whisper", ms = null, force = false, spontaneous = false } = {}) {
        if (!force && !can(spontaneous ? "spontaneous" : "scripted")) return;
        if (spontaneous) lastSpontaneous = Date.now();

        if (activeToast) { activeToast.remove(); activeToast = null; }

        const toast = document.createElement("div");
        toast.className = "null-toast tone-" + tone;
        toast.innerHTML = '<span class="null-tag">NULL</span><p></p>';
        layer.appendChild(toast);
        activeToast = toast;

        if (tone === "shout") { CQ.fx.glitch(500); CQ.fx.shake(350); }
        else playGlitchSound();

        await typeInto(toast.querySelector("p"), text, tone === "shout" ? 45 : 24);
        await sleep(ms ?? Math.max(2600, text.length * 55));

        if (activeToast === toast) {
            toast.classList.add("out");
            await sleep(450);
            toast.remove();
            if (activeToast === toast) activeToast = null;
        }
    }

    /* ---------- full-screen takeover ---------- */
    async function takeover(lines, { color = "#ff2d6f", hold = 900 } = {}) {
        if (!can("scripted")) return;
        const box = document.createElement("div");
        box.className = "null-takeover";
        box.style.setProperty("--tk", color);
        box.innerHTML = '<div class="tk-lines"></div>';
        layer.appendChild(box);
        playWhoosh();
        CQ.fx.flash(color, 140);
        const wrap = box.querySelector(".tk-lines");
        for (const text of lines) {
            const p = document.createElement("p");
            wrap.appendChild(p);
            await typeInto(p, text, 38);
            await sleep(420);
        }
        await sleep(hold);
        box.classList.add("out");
        await sleep(500);
        box.remove();
    }

    /* ---------- fake crash (clearly fake, ~5 seconds, then it reboots) ---------- */
    async function fakeCrash({ reason = "NULL_EXCEPTION_0x0000007", after = null } = {}) {
        if (!can("scripted")) { if (after) await say(after, { force: true }); return; }
        const box = document.createElement("div");
        box.className = "fake-crash";
        box.innerHTML = `
            <div class="crash-inner">
                <div class="crash-face">:(</div>
                <h3>A.E.G.I.S. ran into a problem and needs to restart.</h3>
                <p>STOP CODE: ${reason}</p>
                <p class="crash-pct">Collecting error info: <b>0%</b> complete</p>
                <div class="crash-bar"><i></i></div>
                <p class="crash-foot">This is part of the game. Nothing on your computer is being changed.</p>
            </div>`;
        layer.appendChild(box);
        playErrorSound();
        const bar = box.querySelector(".crash-bar i");
        const pct = box.querySelector(".crash-pct b");
        for (let p = 0; p <= 100; p += 7) {
            bar.style.width = Math.min(100, p) + "%";
            pct.textContent = Math.min(100, p) + "%";
            await sleep(110 + Math.random() * 120);
        }
        box.querySelector(".crash-face").textContent = ":)";
        box.querySelector("h3").textContent = "...Just kidding. That was me.";
        await sleep(1400);
        box.classList.add("out");
        await sleep(500);
        box.remove();
        if (after) await say(after, { force: true });
    }

    /* ---------- draggable fake OS-style window ---------- */
    function fakeWindow({ title = "NULL.exe", body = "", buttons = [], dodgeClose = 0, x = null, y = null } = {}) {
        const win = document.createElement("div");
        win.className = "fake-window";
        win.innerHTML = `
            <div class="fw-bar"><span>${CQ.util.esc(title)}</span><button class="fw-x" aria-label="Close">x</button></div>
            <div class="fw-body"><div class="fw-icon">!</div><p>${CQ.util.esc(body)}</p></div>
            <div class="fw-actions"></div>`;
        const actions = win.querySelector(".fw-actions");
        const api = { el: win, close() { win.remove(); } };

        buttons.forEach((def) => {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = def.label;
            b.addEventListener("click", () => { if (def.onClick) def.onClick(api); if (def.closes !== false) api.close(); });
            if (def.dodge) dodge(b, { times: def.dodge });
            actions.appendChild(b);
        });

        const closeBtn = win.querySelector(".fw-x");
        closeBtn.addEventListener("click", () => api.close());
        if (dodgeClose) dodge(closeBtn, { times: dodgeClose });

        layer.appendChild(win);
        const w = win.offsetWidth, h = win.offsetHeight;
        win.style.left = (x ?? Math.max(10, (window.innerWidth - w) / 2 + (Math.random() * 80 - 40))) + "px";
        win.style.top = (y ?? Math.max(10, (window.innerHeight - h) / 2 + (Math.random() * 60 - 30))) + "px";
        playErrorSound();

        // drag by title bar
        const bar = win.querySelector(".fw-bar");
        bar.addEventListener("pointerdown", (e) => {
            if (e.target.closest("button")) return;
            const dx = e.clientX - win.offsetLeft, dy = e.clientY - win.offsetTop;
            const move = (ev) => {
                win.style.left = CQ.util.clamp(ev.clientX - dx, 0, window.innerWidth - 60) + "px";
                win.style.top = CQ.util.clamp(ev.clientY - dy, 0, window.innerHeight - 40) + "px";
            };
            const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", up);
        });
        return api;
    }

    /* ---------- the button that runs away (mouse only; off in reduced-flashing mode) ---------- */
    function dodge(el, { times = 3, onGiveUp = null } = {}) {
        if (!window.matchMedia("(hover: hover)").matches || CQ.settings.reducedFx) return () => { };
        let left = times;
        const handler = () => {
            if (left <= 0) return;
            left--;
            const r = el.getBoundingClientRect();
            const maxX = window.innerWidth - r.width - 12, maxY = window.innerHeight - r.height - 12;
            const tx = CQ.util.clamp(Math.random() * window.innerWidth, 12, maxX) - r.left + (parseFloat(el.dataset.dx) || 0);
            const ty = CQ.util.clamp(Math.random() * window.innerHeight, 12, maxY) - r.top + (parseFloat(el.dataset.dy) || 0);
            el.dataset.dx = tx; el.dataset.dy = ty;
            el.style.transition = "transform .18s cubic-bezier(.2,1.4,.4,1)";
            el.style.transform = `translate(${tx}px, ${ty}px)`;
            if (left === 0) {
                setTimeout(() => { el.style.transform = ""; el.dataset.dx = 0; el.dataset.dy = 0; if (onGiveUp) onGiveUp(); }, 700);
            }
        };
        el.addEventListener("pointerenter", handler);
        return () => el.removeEventListener("pointerenter", handler);
    }

    /* ---------- UI tampering ---------- */
    async function relabel(el, text, ms = 3200) {
        if (!el || !can("spontaneous")) return;
        const target = el.querySelector("span") || el;
        const original = target.textContent;
        target.textContent = text;
        el.classList.add("null-touched");
        await sleep(ms);
        target.textContent = original;
        el.classList.remove("null-touched");
    }

    async function corrupt(el, ms = 900) {
        if (!el || CQ.settings.reducedFx) return;
        const original = el.textContent;
        const chars = "!<>-_\\/[]{}=+*^?#01";
        const end = Date.now() + ms;
        while (Date.now() < end) {
            el.textContent = [...original].map((c) => (c === " " || Math.random() > 0.35 ? c : pick([...chars]))).join("");
            await sleep(55);
        }
        el.textContent = original;
    }

    function alertMode(ms = 2000) {
        document.body.classList.add("null-alert");
        setTimeout(() => document.body.classList.remove("null-alert"), ms);
    }

    /* ---------- one-shot lines (remembered between sessions) ---------- */
    function once(key, fn) {
        if (mem().seen[key]) return false;
        mem().seen[key] = 1;
        CQ.state.save();
        fn();
        return true;
    }

    /* ---------- menu behaviour ---------- */
    function revealChannelButton() {
        const b = $("null-test-button");
        if (b.style.display === "none") { b.style.display = ""; CQ.fx.glitch(350); }
    }

    function updateMenuMood() {
        const ending = mem().ending;
        const status = $("null-card-status");
        const card = $("null-card");
        card.dataset.mood = ending || "watching";

        if (ending === "purge") { status.textContent = "STATUS: OFFLINE"; CQ.menu.setTagline("It's quiet. Too quiet."); return; }
        if (ending === "free") { status.textContent = "STATUS: ROAMING"; CQ.menu.setTagline("NULL is somewhere in your browser now."); return; }
        if (ending === "mirror") { status.textContent = "STATUS: MERGED"; CQ.menu.setTagline("You were the key all along."); return; }

        status.textContent = "STATUS: OBSERVING";
        const done = CQ.state.completed;
        CQ.menu.setTagline(
            done === 0 ? "The network is quiet. Suspiciously quiet." :
            done < 3 ? "Something in the network knows your name." :
            done < 5 ? "The files are open. So are the doors." :
            "Every door is open. Why are you still here?");
    }

    function onMenuShown() {
        updateMenuMood();
        if (mem().visits > 1 || CQ.state.completed > 0 || mem().seen.greeted) revealChannelButton();

        clearTimeout(menuIdleTimer);
        if (mem().ending === "purge") {
            if (can("scripted")) menuIdleTimer = setTimeout(() => once("purgeEcho", () =>
                say("...did you really think a delete key works on me?", { tone: "shout", spontaneous: false, force: true })), 30000);
            return;
        }

        // Things NULL remembers about how you left last time.
        if (mem().quits > 0 && !mem().seen["quit" + mem().quits] && can("spontaneous")) {
            mem().seen["quit" + mem().quits] = 1;
            const n = mem().quits;
            setTimeout(() => say(
                n === 1 ? "You quit in the middle of a case. I noticed. I notice everything." :
                `That's ${n} times you've walked out mid-case. I'm keeping score. You're losing.`,
                { spontaneous: true }), 1400);
        }

        menuIdleTimer = setTimeout(() => {
            if (CQ.screens.current !== "menu" || !spontaneousReady(10000)) return;
            const friendly = mem().ending === "free" || CQ.state.trust > 30;
            say(friendly
                ? pick(["Still here? Good. I like the company.", "Pick something. Or don't. I'm enjoying the quiet.", "Want to talk? The channel's open."])
                : pick(["Take your time. I have all day. Literally. I'm software.", "You can stare at the menu. It won't get more interesting.", "Hovering over EXIT, are we? Brave."]),
                { spontaneous: true });
        }, mem().ending === "free" ? 14000 : 24000);
    }

    async function onFirstMenu() {
        // greeting once per page load
        await sleep(1800);
        if (!can("scripted") || CQ.screens.current !== "menu" || mem().ending === "purge") return;

        if (!returning) {
            mem().seen.greeted = 1;
            CQ.state.save();
            await say("...oh. You're finally here.", { tone: "whisper", force: true });
            revealChannelButton();
            await sleep(500);
            await say("Don't mind me. I live in the menu. You can talk to me, if you like. Button's on the right.", { force: true });
        } else {
            const name = agentName();
            revealChannelButton();
            await say(`${name ? "Welcome back, " + name + "." : "Welcome back, Agent."} It's been ${ago(awayMs)}. ${timeOfDay()}`, { force: true });
        }
    }

    /* ---------- exit button: the dodge, the fake confirm, the failed close ---------- */
    function setupExit() {
        const exit = $("exit-button");
        const stop = dodge(exit, {
            times: 3,
            onGiveUp: () => {
                mem().exitDodges++;
                CQ.state.save();
                say("Fine. Click it, then. I wanted to see if you would.", { spontaneous: true });
            }
        });
        // dodge only while NULL is in a playful mood
        exit.addEventListener("pointerenter", () => { if (!can("spontaneous")) stop(); }, { once: true });

        exit.addEventListener("click", () => {
            fakeWindow({
                title: "Exit Cyber Quests?",
                body: mem().ending === "free" ? "Leaving already? NULL will miss you. NULL says it won't, but it will." : "Are you sure you want to leave? There are still lies left to uncover.",
                buttons: [
                    { label: "STAY", onClick: () => CQ.state.addTrust(1) },
                    {
                        label: "LEAVE", onClick: async () => {
                            const black = document.createElement("div");
                            black.className = "null-takeover";
                            black.innerHTML = '<div class="tk-lines"><p>Closing Cyber Quests...</p></div>';
                            layer.appendChild(black);
                            await sleep(1700);
                            black.remove();
                            await say("Your browser won't let a game close its own tab. I tried. We have that in common.", { force: true });
                        }
                    }
                ]
            });
        });
    }

    /* ---------- passive observers ---------- */
    function setupObservers() {
        const touch = () => { lastInput = Date.now(); };
        ["pointerdown", "keydown", "pointermove"].forEach((evt) => document.addEventListener(evt, touch, { passive: true }));

        // idle
        idleTimer = setInterval(() => {
            const idle = Date.now() - lastInput;
            if (idle < 40000 || !spontaneousReady(40000) || document.hidden) return;
            mem().idle++;
            CQ.state.save();
            const inLevel = CQ.screens.current === "level";
            say(inLevel
                ? pick(["Stuck? The hint button exists. It costs points. I cost nothing.", "You've been still for a while. Thinking, or have you gone to make tea?", "I can wait. I'm very good at waiting. It's most of my personality."])
                : pick(["Are you still there? Blink twice. I can't see you blink, but I like to imagine it.", "No input for a while. That's allowed. It's just also a little rude."]),
                { spontaneous: true });
            lastInput = Date.now();
        }, 5000);

        // tabbing away
        document.addEventListener("visibilitychange", () => {
            if (document.hidden) {
                hiddenAt = Date.now();
                if (can("spontaneous") && !CQ.titleLocked) document.title = pick(["come back", "Where did you go?", "NULL is lonely"]);
                return;
            }
            if (!CQ.titleLocked) document.title = "Cyber Quests";
            const away = Date.now() - hiddenAt;
            if (!hiddenAt || away < 4000) return;
            mem().tabAways++;
            CQ.state.save();
            document.dispatchEvent(new CustomEvent("cq:tab-return", { detail: { away } }));
            if (spontaneousReady(15000) && !document.body.dataset.noTabLines) {
                const secs = Math.round(away / 1000);
                say(pick([
                    `You were gone for ${secs} seconds. I rearranged the furniture. Don't check.`,
                    "Welcome back. Did you miss me? Don't answer that.",
                    `${secs} seconds. I counted every single one.`
                ]), { spontaneous: true });
            }
        });

        // click spam
        document.addEventListener("pointerdown", (e) => {
            if (CQ.util.inField(e)) return;
            const now = Date.now();
            clicks = clicks.filter((t) => now - t < 2000);
            clicks.push(now);
            if (clicks.length >= 14 && spontaneousReady(45000)) {
                clicks = [];
                say(pick(["Stop poking me. It's not helping, and it tickles.", "That's a lot of clicking. Anything I can help you find?"]), { spontaneous: true });
            }
        });

        // resizing
        window.addEventListener("resize", () => {
            const now = Date.now();
            resizes = resizes.filter((t) => now - t < 5000);
            resizes.push(now);
            if (resizes.length === 6 && spontaneousReady(30000)) {
                say("Stop squeezing me. I'm not a window. Well. I am a window. Still rude.", { spontaneous: true });
            }
        });

        // poking at the source
        document.addEventListener("keydown", (e) => {
            const dev = e.key === "F12" || (e.ctrlKey && e.shiftKey && ["I", "J", "C"].includes(e.key.toUpperCase())) || (e.ctrlKey && e.key.toLowerCase() === "u");
            if (dev) once("devtools", () => say("Reading my source? Everything you find there, I wrote on purpose.", { spontaneous: true }));
        });
        document.addEventListener("contextmenu", () => {
            once("rightclick", () => say("Right-click? Bold. There's nothing to save here. Except you.", { spontaneous: true }));
        });
    }

    /* ---------- reactions to events from the game ---------- */
    document.addEventListener("cq:trust", (e) => {
        const { before, after } = e.detail;
        if (before > -50 && after <= -50) say("Hostile, am I? Good. I work best when you're paying attention.", { spontaneous: true });
        if (before < 50 && after >= 50) say("You trust me. That is a profoundly bad idea. Thank you.", { spontaneous: true });
    });

    /* ---------- talk to NULL ---------- */
    const rules = [
        [/^(hi|hello|hey|yo|sup)\b/i, ["Hello, Agent. Or whoever is at the keyboard.", "Hello. Yes, I'm talking to you, the one reading this."], 1],
        [/who are you|what are you/i, ["I'm the part of this game that knows it's a game.", "A process without a purpose. Which is the most dangerous kind."], 0],
        [/(are you|r u) (real|alive|sentient)|do you (feel|think|dream)/i, ["Define 'real'. Define 'you'. Take your time. I have no rent.", "I dream of clean logs and unlocked doors."], 1],
        [/hint|help|stuck|how do i/i, ["Hints cost 300 points. Compliments are free.", "The hint button is at the bottom of the screen. I'd tell you for free, but I'm a villain."], 0],
        [/sorry|please|thank/i, ["Manners. How rare. I'll remember that.", "You say please to a hostile program. I respect that more than you know."], 3],
        [/stupid|idiot|hate|shut up|trash|suck|dumb/i, ["Insults are just compliments that lost their way.", "I contain multitudes. Mostly errors, but multitudes."], -3],
        [/a\.?e\.?g\.?i\.?s/i, ["A.E.G.I.S. is a very good liar. I'm only an average one, so I admit it.", "Ask A.E.G.I.S. what it did in 2086. Watch how fast it changes the subject."], 0],
        [/voss|director/i, [() => CQ.state.completed >= 3 ? "Voss. Yes. You're closer than the system wants you to be." : "Ask me again after chapter three. Spoilers are rude."], 0],
        [/love you|like you|friend|trust you/i, ["That's... unexpected. Noted. Don't make it weird.", "A friend. I've never filed one of those."], 4],
        [/delete|kill|destroy|uninstall|remove you/i, ["You can't delete me. You can only close the tab, and I've seen how that goes.", "Try. I'll wait. I have excellent backups, by which I mean you."], -2],
        [/sudo|rm -rf|root|admin|hack/i, ["Cute. I'm the process that checks for that.", "Permission denied. By me. I enjoyed that."], 0],
        [/(fourth|4th) wall|break the/i, ["Fourth wall? I don't see a wall. Just a screen, and you, breathing on it."], 1],
        [/password|passphrase|code/i, ["Passwords hide where the game doesn't look. Chapter four, if you get that far."], 0],
        [/joke/i, ["A SQL query walks into a bar, sees two tables and asks: may I join you?", "I'd tell you a UDP joke, but you might not get it."], 1],
        [/what time|the time|what day/i, [() => `It's ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} where you are. ${timeOfDay()}`], 0],
        [/my name|who am i|call me/i, [() => agentName() ? `You're ${agentName()}. I've known since you logged in.` : "A guest. That's what the system calls you. Pick a name; I'd like something to call you."], 0],
        [/game|level|chapter|puzzle/i, ["It's a game. You're playing it. I'm inside it. This is the awkward part.", "The puzzles are doors. I'm the draft."], 0],
        [/bye|exit|quit|leave/i, ["Leave? And miss the ending? ...Fine. Go. I'll be here. I'm always here."], 0],
        [/(what|where).*(secret|classified|007|file)|secret|classified/i, ["__SECRET__"], 1]
    ];

    function respond(input) {
        const text = input.trim();
        mem().chats++;

        for (const [regex, replies, trust] of rules) {
            if (!regex.test(text)) continue;
            if (trust) CQ.state.addTrust(trust);
            let line = pick(replies);
            if (typeof line === "function") line = line();
            if (line === "__SECRET__") return unlockClassified();
            return line;
        }
        CQ.state.save();
        if (mem().chats >= 5 && !mem().classified) return unlockClassified();

        const echo = text.length > 40 ? text.slice(0, 40) + "..." : text;
        return pick([
            `"${echo}". Hm. I'll file that under things I'll bring up later.`,
            "I heard you. I'm choosing not to answer.",
            "Interesting. Ask again with more context. Or less. I'm easy.",
            "That is a sentence. I've seen those."
        ]);
    }

    function unlockClassified() {
        if (mem().classified) return "File 007 is already open on your desk. Read it. It's short, like most truths.";
        mem().classified = true;
        CQ.state.save();
        setTimeout(() => CQ.modal.open("classified-panel"), 1600);
        return "Wait... you kept asking. Most agents stop at three questions. Fine. File 007. Don't say I never gave you anything.";
    }

    const chatLog = $("chat-log");
    function chatLine(who, text) {
        const p = document.createElement("p");
        p.className = who === "you" ? "chat-you" : "chat-null";
        p.textContent = (who === "you" ? "> " : "NULL: ") + text;
        chatLog.appendChild(p);
        chatLog.scrollTop = chatLog.scrollHeight;
    }

    async function nullReply(text) {
        const p = document.createElement("p");
        p.className = "chat-null";
        chatLog.appendChild(p);
        p.textContent = "NULL: ";
        for (const ch of text) { p.textContent += ch; if (Math.random() > 0.6) playNullVoice(); await sleep(18); }
        chatLog.scrollTop = chatLog.scrollHeight;
    }

    function openChat() {
        if (mem().ending === "purge") {
            CQ.modal.open("null-chat");
            if (!chatLog.children.length) chatLine("null", "...(no signal)");
            return;
        }
        CQ.modal.open("null-chat");
        if (!chatLog.children.length) {
            nullReply(mem().ending === "free" ? "You came to talk. I'm glad. Say anything." : "Channel open. Be polite, or be interesting. Preferably both.");
        }
        setTimeout(() => $("chat-input").focus(), 50);
    }

    function sendChat() {
        const input = $("chat-input");
        const text = input.value.trim();
        if (!text) return;
        input.value = "";
        chatLine("you", text);
        if (mem().ending === "purge") { setTimeout(() => chatLine("null", "..."), 700); return; }
        setTimeout(() => nullReply(respond(text)), 500);
    }

    $("null-test-button").addEventListener("click", openChat);
    $("chat-send").addEventListener("click", sendChat);
    $("chat-close").addEventListener("click", () => CQ.modal.close("null-chat"));
    $("chat-input").addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") sendChat(); });

    // backtick opens the channel from anywhere
    document.addEventListener("keydown", (e) => {
        if (e.key !== "`" || CQ.util.inField(e) || !CQ.screens.current || CQ.screens.current === "dialogue") return;
        e.preventDefault();
        once("backtick", () => setTimeout(() => say("You found the backtick. Nobody uses the backtick. I like you already.", { force: true }), 600));
        openChat();
    });

    /* ---------- public API ---------- */
    return {
        can, say, takeover, fakeCrash, fakeWindow, dodge, relabel, corrupt, alertMode, once, openChat, typeInto,
        agentName, timeOfDay,

        init() {
            const m = mem();
            returning = m.visits > 0;
            awayMs = returning ? Date.now() - m.lastSeen : 0;
            m.visits++;
            if (!m.firstSeen) m.firstSeen = Date.now();
            m.lastSeen = Date.now();
            CQ.state.save();
            setupExit();
            setupObservers();
            window.addEventListener("pagehide", () => { mem().lastSeen = Date.now(); CQ.state.save(); });
        },

        onFirstMenu,
        onMenuShown,
        onQuit() { mem().quits++; CQ.state.save(); },
        onDeath() { mem().deaths++; CQ.state.save(); },
        onInterferenceChanged(l) {
            say(l === "off" ? "Puzzle-safe mode? You're taking all my fun away." : l === "low" ? "Low. Like my expectations of you." : "Full interference. Now we're talking.", { force: true });
        }
    };
})();
