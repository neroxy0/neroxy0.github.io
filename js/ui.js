/* Cyber Quests UI layer: element refs, screens, settings, auth, menu, leaderboard, effects. */

window.CQ = window.CQ || {};

/* =========================
   ELEMENT REFERENCES (names used by the original intro/boot code)
   ========================= */

const introMusic = document.getElementById("intro-music");
introMusic.volume = 0.17;

const mainMenu = document.getElementById("main-menu");
const startScreen = document.getElementById("start-screen");
const startButton = document.getElementById("start-button");
const cinematicScreen = document.getElementById("cinematic-screen");
const systemTransition = document.getElementById("system-transition");
const transitionStatus = document.getElementById("transition-status");
const transitionMessage = document.getElementById("transition-message");
const transitionProgress = document.getElementById("transition-progress");
let transitionTimer = null;
const backstoryVideo = document.getElementById("backstory-video");
const skipCinematicButton = document.getElementById("skip-cinematic");
let cinematicFinished = false;
const terminal = document.querySelector(".terminal");
const terminalText = document.getElementById("terminal-text");
const skipIntroButton = document.getElementById("skip-intro");
const loginPage = document.getElementById("login-page");
const registerPage = document.getElementById("register-page");
const settingsPage = document.getElementById("settings-page");
const errorPanel = document.getElementById("error-panel");
const errorMessage = document.getElementById("error-message");
const errorDismiss = document.getElementById("error-dismiss");

const $ = (id) => document.getElementById(id);

/* =========================
   SMALL UTILITIES
   ========================= */

CQ.util = {
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    pick: (list) => list[Math.floor(Math.random() * list.length)],
    clamp: (n, lo, hi) => Math.max(lo, Math.min(hi, n)),
    fmtTime(ms) {
        const total = Math.floor(ms / 1000);
        return String(Math.floor(total / 60)).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
    },
    inField(e) { return !!(e.target && e.target.closest && e.target.closest("input, textarea")); },
    esc(text) {
        const div = document.createElement("div");
        div.textContent = text;
        return div.innerHTML;
    }
};

/* =========================
   SETTINGS (saved in the browser)
   ========================= */

CQ.settings = { reducedFx: false, slowText: false, fastText: false, nullLevel: "full", crt: true };
const SETTINGS_KEY = "cyberQuests.settings.v2";
const NULL_LEVELS = ["full", "low", "off"];

function applyVolumes() {
    introMusic.volume = 0.17 * masterVolume;
    backstoryVideo.volume = masterVolume;
    if (musicGain) musicGain.gain.value = musicVolume * masterVolume;
}

function saveSettings() {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({
            volume: Math.round(masterVolume * 100),
            typing: typingSoundEnabled,
            music: musicEnabled,
            reducedFx: CQ.settings.reducedFx,
            fastText: CQ.settings.fastText,
            crt: CQ.settings.crt,
            nullLevel: CQ.settings.nullLevel
        }));
    } catch (error) { /* storage blocked */ }
}

function setSwitch(button, on, onText = "ON", offText = "OFF") {
    button.textContent = on ? onText : offText;
    button.setAttribute("aria-pressed", String(on));
    button.classList.toggle("on", on);
}

function renderSettings() {
    $("volume-slider").value = Math.round(masterVolume * 100);
    $("volume-value").textContent = Math.round(masterVolume * 100) + "%";
    setSwitch($("typing-toggle"), typingSoundEnabled);
    setSwitch($("music-toggle"), musicEnabled);
    setSwitch($("fx-toggle"), CQ.settings.reducedFx);
    setSwitch($("crt-toggle"), CQ.settings.crt);
    document.body.classList.toggle("crt-on", CQ.settings.crt);
    setSwitch($("speed-toggle"), CQ.settings.fastText, "FAST", "NORMAL");
    const level = CQ.settings.nullLevel;
    $("null-level-toggle").textContent = level.toUpperCase();
    $("null-level-toggle").classList.toggle("on", level !== "off");
    document.body.classList.toggle("reduced-fx", CQ.settings.reducedFx);
}

(function loadSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
        if (saved) {
            if (Number.isFinite(saved.volume)) masterVolume = CQ.util.clamp(saved.volume, 0, 100) / 100;
            if (typeof saved.typing === "boolean") typingSoundEnabled = saved.typing;
            if (typeof saved.music === "boolean") musicEnabled = saved.music;
            if (typeof saved.reducedFx === "boolean") CQ.settings.reducedFx = saved.reducedFx;
            if (typeof saved.fastText === "boolean") CQ.settings.fastText = saved.fastText;
            if (typeof saved.crt === "boolean") CQ.settings.crt = saved.crt;
            if (NULL_LEVELS.includes(saved.nullLevel)) CQ.settings.nullLevel = saved.nullLevel;
        }
    } catch (error) { /* corrupt: defaults */ }

    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches && !localStorage.getItem(SETTINGS_KEY)) {
        CQ.settings.reducedFx = true;
    }
    applyVolumes();
    introMusic.muted = !musicEnabled;
    renderSettings();
})();

$("volume-slider").addEventListener("input", () => {
    masterVolume = Number($("volume-slider").value) / 100;
    $("volume-value").textContent = $("volume-slider").value + "%";
    applyVolumes();
    saveSettings();
    document.dispatchEvent(new CustomEvent("cq:volume", { detail: $("volume-slider").value }));
});

$("typing-toggle").addEventListener("click", () => { typingSoundEnabled = !typingSoundEnabled; renderSettings(); saveSettings(); });
$("fx-toggle").addEventListener("click", () => { CQ.settings.reducedFx = !CQ.settings.reducedFx; renderSettings(); saveSettings(); });
$("crt-toggle").addEventListener("click", () => { CQ.settings.crt = !CQ.settings.crt; renderSettings(); saveSettings(); });
$("speed-toggle").addEventListener("click", () => { CQ.settings.fastText = !CQ.settings.fastText; renderSettings(); saveSettings(); });
$("null-level-toggle").addEventListener("click", () => {
    const next = NULL_LEVELS[(NULL_LEVELS.indexOf(CQ.settings.nullLevel) + 1) % NULL_LEVELS.length];
    CQ.settings.nullLevel = next;
    renderSettings();
    saveSettings();
    if (CQ.null) CQ.null.onInterferenceChanged(next);
});

$("music-toggle").addEventListener("click", async () => {
    if (musicEnabled) {
        musicEnabled = false;
        stopMusic();
        introMusic.muted = true;
    } else {
        musicEnabled = true;
        introMusic.muted = false;
        await startMusic();
    }
    renderSettings();
    saveSettings();
});

/* =========================
   SCREENS + MODALS
   ========================= */

CQ.screens = (() => {
    const map = {
        menu: [mainMenu, "flex"], settings: [settingsPage, "flex"], board: [$("leaderboard-page"), "flex"],
        login: [loginPage, "block"], register: [registerPage, "block"], dialogue: [$("dialogue-scene"), "block"],
        level: [$("level-screen"), "flex"], results: [$("results-screen"), "flex"], ending: [$("ending-screen"), "flex"]
    };
    let current = null;
    let previous = null;

    function hideAll() {
        Object.values(map).forEach(([el]) => { el.style.display = "none"; });
        if (terminal) terminal.style.display = "none";
        skipIntroButton.style.display = "none";
    }

    return {
        get current() { return current; },
        get previous() { return previous; },
        show(name) {
            hideAll();
            previous = current;
            current = name;
            if (map[name]) {
                map[name][0].style.display = map[name][1];
                map[name][0].classList.remove("screen-in");
                void map[name][0].offsetWidth;
                map[name][0].classList.add("screen-in");
            }
            document.body.dataset.screen = name;
            if (previous !== null) CQ.fx.sweep();       // little "scan line" wipe whenever the screen changes
            if (CQ.music) CQ.music.sync();        // each screen / chapter has its own soundtrack
        },
        hideAll
    };
})();

CQ.modal = {
    open(id) { $(id).classList.add("open"); },
    close(id) { $(id).classList.remove("open"); },
    isOpen(id) { return $(id).classList.contains("open"); }
};

/* =========================
   SYSTEM ERROR PANEL + BUTTON SOUNDS
   ========================= */

function showSystemError(message) {
    errorMessage.textContent = message;
    errorPanel.style.display = "block";
    playErrorSound();
}

errorDismiss.addEventListener("click", () => { errorPanel.style.display = "none"; });

document.addEventListener("click", (event) => {
    if (event.target.closest("button")) playClickSound();
});

/* =========================
   EFFECTS (all respect "reduced flashing / shake")
   ========================= */

CQ.fx = {
    /* Shakes/glitches every top-level screen using Web Animations on the independent
       `translate` / `filter` properties. Unlike a CSS `animation:` rule this never
       replaces a screen's own entrance animation or its centring `transform`. */
    /* A bright scan line sweeps down the screen (screen-change polish). */
    sweep() {
        const el = document.getElementById("screen-sweep");
        if (!el || !el.animate || CQ.settings.reducedFx) return;
        try {
            el.animate([
                { transform: "translateY(-100px)", opacity: 0 },
                { opacity: 1, offset: .15 },
                { transform: "translateY(" + window.innerHeight + "px)", opacity: 0 }
            ], { duration: 520, easing: "ease-in" });
        } catch (error) { /* ignore */ }
    },
    _jolt(frames, options) {
        if (!document.body.animate) return;
        [...document.body.children].forEach((el) => {
            if (el.id === "null-layer" || el.id === "bg-canvas" || el.id === "crt-overlay" || el.id === "screen-sweep" || /^(SCRIPT|NOSCRIPT|H1)$/.test(el.tagName)) return;
            if (getComputedStyle(el).display === "none") return;
            try { el.animate(frames, options); } catch (error) { /* unsupported property: skip the effect */ }
        });
    },
    glitch(ms = 600) {
        if (CQ.settings.reducedFx) return;
        document.body.classList.add("glitch");
        playGlitchSound();
        this._jolt([
            { translate: "0 0", filter: "none" },
            { translate: "-5px 1px", filter: "hue-rotate(60deg) saturate(2)" },
            { translate: "4px -2px", filter: "none" },
            { translate: "-2px 2px", filter: "hue-rotate(-60deg)" },
            { translate: "0 0", filter: "none" }
        ], { duration: 120, iterations: Math.max(1, Math.round(ms / 120)) });
        setTimeout(() => document.body.classList.remove("glitch"), ms);
    },
    shake(ms = 450) {
        if (CQ.settings.reducedFx) return;
        document.body.classList.add("shake");
        this._jolt([
            { translate: "0 0" }, { translate: "-8px 3px" }, { translate: "7px -4px" },
            { translate: "-5px -2px" }, { translate: "4px 3px" }, { translate: "0 0" }
        ], { duration: ms, easing: "ease-in-out" });
        setTimeout(() => document.body.classList.remove("shake"), ms);
    },
    flash(color = "#ff2d6f", ms = 180) {
        if (CQ.settings.reducedFx) return;
        const el = document.createElement("div");
        el.className = "flash-overlay";
        el.style.background = color;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), ms);
    }
};

/* =========================
   AUTH (PHP backend)
   ========================= */

function refreshAuthUI() {
    const user = CQ.api.user;
    $("login-menu-button").querySelector("span").textContent = user ? "LOGOUT" : "LOGIN";
    $("login-menu-button").querySelector("em").textContent = user ? "SESSION ACTIVE" : "SAVE TO SERVER";
    $("agent-username").textContent = "AGENT: " + (user ? user.username.toUpperCase() : "GUEST");
    $("agent-mode").textContent = user ? "SYNCED" : (CQ.api.online ? "GUEST" : "OFFLINE");
    $("agent-mode").className = user ? "mode-synced" : "";
}

async function afterAuth() {
    const me = await CQ.api.call("me").catch(() => null);
    if (me) CQ.api.token = me.token;
    CQ.state.mergeRemote(me && me.save);
    refreshAuthUI();
    CQ.menu.refresh();
}

$("login-menu-button").addEventListener("click", async () => {
    if (CQ.api.user) {
        try {
            await CQ.api.logout();
            refreshAuthUI();
            CQ.menu.refresh();
            showSystemError("SESSION CLOSED. AGENT LOGGED OUT.");
        } catch (error) {
            showSystemError("LOGOUT FAILED: " + error.message);
        }
        return;
    }
    if (!CQ.api.online) {
        showSystemError("ACCOUNT SERVER OFFLINE. PLAYING LOCALLY - PROGRESS SAVES IN THIS BROWSER.");
        return;
    }
    CQ.screens.show("login");
});

$("register").addEventListener("click", () => { CQ.screens.show("register"); errorPanel.style.display = "none"; });
$("back-login").addEventListener("click", () => { CQ.screens.show("login"); errorPanel.style.display = "none"; });
$("guest").addEventListener("click", () => CQ.menu.show());

$("create-account").addEventListener("click", async (event) => {
    event.preventDefault();
    const username = $("register-username").value.trim();
    const password = $("register-password").value;

    if (!username || !password || !$("confirm-password").value) return showSystemError("COMPLETE ALL REGISTRATION FIELDS.");
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return showSystemError("INVALID AGENT ID. USE 3-20 LETTERS, NUMBERS OR UNDERSCORES.");
    if (password.length < 6) return showSystemError("PASSWORD MUST CONTAIN AT LEAST 6 CHARACTERS.");
    if (password !== $("confirm-password").value) return showSystemError("PASSWORDS DO NOT MATCH.");

    try {
        await CQ.api.register(username, password);
        $("register-password").value = "";
        $("confirm-password").value = "";
        await afterAuth();
        showLoginSuccess(CQ.api.user.username, true);
    } catch (error) {
        showSystemError("REGISTRATION FAILED: " + error.message.toUpperCase());
    }
});

$("login").addEventListener("click", async (event) => {
    event.preventDefault();
    const username = $("login-username").value.trim();
    const password = $("password").value;
    if (!username || !password) return showSystemError("ENTER YOUR AGENT ID AND PASSWORD.");

    try {
        await CQ.api.login(username, password);
        $("password").value = "";
        errorPanel.style.display = "none";
        await afterAuth();
        showLoginSuccess(CQ.api.user.username, false);
    } catch (error) {
        showSystemError("AUTHENTICATION FAILED: " + error.message.toUpperCase());
    }
});

[$("login-username"), $("password")].forEach((input) =>
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("login").click(); } }));
[$("register-username"), $("register-password"), $("confirm-password")].forEach((input) =>
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("create-account").click(); } }));

function showLoginSuccess(username, isNew) {
    const prompt = $("login-success");
    prompt.querySelector(".success-message").textContent = isNew ? `Welcome to A.E.G.I.S., ${username}.` : `Welcome back, ${username}.`;
    prompt.classList.add("show");
}

$("success-continue").addEventListener("click", () => {
    $("login-success").classList.remove("show");
    CQ.menu.show();
});

/* =========================
   LEADERBOARD
   ========================= */

CQ.board = (() => {
    const tabs = $("board-tabs");
    const rowsBox = $("board-rows");
    const NAMES = ["ALL", "01", "02", "03", "04", "05"];
    let activeTab = 0;

    NAMES.forEach((label, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "board-tab";
        button.textContent = index === 0 ? "OVERALL" : "CH " + label;
        button.addEventListener("click", () => load(index));
        tabs.appendChild(button);
    });

    function row(rank, name, score, time, you) {
        const div = document.createElement("div");
        div.className = "board-row" + (you ? " you" : "") + (rank <= 3 ? " top" + rank : "");
        div.innerHTML = `<span>${rank}</span><span>${CQ.util.esc(name)}</span><b>${score.toLocaleString()}</b><span>${CQ.util.fmtTime(time)}</span>`;
        return div;
    }

    function localRows(index) {
        const scores = CQ.state.scores;
        const name = CQ.api.user ? CQ.api.user.username : "YOU (LOCAL)";
        if (index === 0) {
            const total = CQ.state.totalScore();
            const time = Object.values(scores).reduce((sum, s) => sum + (s.time_ms || 0), 0);
            return total ? [[name, total, time]] : [];
        }
        const s = scores[index];
        return s ? [[name, s.score, s.time_ms]] : [];
    }

    async function load(index = 0) {
        activeTab = index;
        [...tabs.children].forEach((b, i) => b.classList.toggle("active", i === index));
        rowsBox.innerHTML = '<div class="board-empty">LOADING...</div>';
        $("board-note").textContent = "";

        if (!CQ.api.online) {
            const local = localRows(index);
            rowsBox.replaceChildren(...(local.length
                ? local.map((r, i) => row(i + 1, r[0], r[1], r[2], true))
                : [Object.assign(document.createElement("div"), { className: "board-empty", textContent: "NO LOCAL SCORES YET." })]));
            $("board-note").textContent = "SERVER OFFLINE: SHOWING SCORES STORED IN THIS BROWSER ONLY.";
            return;
        }

        try {
            const data = await CQ.api.leaderboard(index);
            if (activeTab !== index) return;
            rowsBox.replaceChildren(...(data.rows.length
                ? data.rows.map((r) => row(r.rank, r.username, r.score, r.time_ms, r.you))
                : [Object.assign(document.createElement("div"), { className: "board-empty", textContent: "NO SCORES YET. BE THE FIRST." })]));
            if (!CQ.api.user) $("board-note").textContent = "LOG IN TO SUBMIT YOUR SCORES.";
        } catch (error) {
            rowsBox.innerHTML = '<div class="board-empty">COULD NOT REACH THE SERVER.</div>';
        }
    }

    return {
        open(index = 0) {
            CQ.screens.show("board");
            load(index);
        }
    };
})();

$("leaderboard-button").addEventListener("click", () => CQ.board.open(0));
$("board-back").addEventListener("click", () => CQ.menu.show());
$("settings-button").addEventListener("click", () => { CQ.settingsReturn = "menu"; CQ.screens.show("settings"); document.dispatchEvent(new CustomEvent("cq:settings-open")); });
$("settings-back").addEventListener("click", () => {
    if (CQ.settingsReturn === "level") { CQ.screens.show("level"); CQ.modal.open("pause-panel"); }
    else CQ.menu.show();
});
$("credits-button").addEventListener("click", () => CQ.modal.open("credits-panel"));
$("credits-close").addEventListener("click", () => CQ.modal.close("credits-panel"));
$("classified-close").addEventListener("click", () => CQ.modal.close("classified-panel"));

/* =========================
   MAIN MENU
   ========================= */

CQ.menu = (() => {
    const tickerLines = [
        "A.E.G.I.S. SCAN: 0 THREATS FOUND",
        "NEXUS GRID: ALL NODES NOMINAL",
        "REMINDER: A.E.G.I.S. NEVER LIES",
        "NODE 07 LAST AUDIT: [REDACTED]",
        "SIGNAL STRENGTH: UNKNOWN",
        "SECURITY NOTICE: NOBODY IS WATCHING THIS MENU",
        "UPTIME: 41 DAYS // ANOMALIES: 1"
    ];
    let tickerTimer = null;

    function runTicker() {
        clearInterval(tickerTimer);
        const el = $("ticker-text");
        let i = 0;
        const next = () => {
            el.classList.remove("tick-in");
            void el.offsetWidth;
            el.textContent = tickerLines[i++ % tickerLines.length];
            el.classList.add("tick-in");
        };
        next();
        tickerTimer = setInterval(next, 5200);
    }

    function refresh() {
        const done = CQ.state.completed;
        refreshAuthUI();

        const cont = $("continue-button");
        if (done >= 1 && done < CQ.state.MAX_LEVEL) {
            cont.style.display = "";
            $("continue-sub").textContent = "CHAPTER 0" + (done + 1);
        } else {
            cont.style.display = "none";
        }

        $("stat-chapters").textContent = `${done} / ${CQ.state.MAX_LEVEL}`;
        $("stat-score").textContent = CQ.state.totalScore().toLocaleString();
        const label = CQ.state.trustLabel();
        $("trust-label").textContent = label;
        $("trust-fill").style.width = ((CQ.state.trust + 100) / 2) + "%";
        $("trust-fill").dataset.tone = CQ.state.trust < -20 ? "bad" : CQ.state.trust > 20 ? "good" : "mid";

        if (CQ.api.online && CQ.api.user) {
            CQ.api.leaderboard(0).then((data) => {
                const mine = data.rows.find((r) => r.you);
                $("stat-rank").textContent = mine ? "#" + mine.rank : "--";
            }).catch(() => { });
        } else {
            $("stat-rank").textContent = "--";
        }
    }

    function show() {
        CQ.screens.show("menu");
        mainMenu.classList.remove("menu-entering");
        void mainMenu.offsetWidth;
        mainMenu.classList.add("menu-entering");
        refresh();
        runTicker();
        if (CQ.null) CQ.null.onMenuShown();
    }

    return {
        refresh,
        show,
        /* Called when the intro finishes (see boot.js). */
        onShow() {
            show();
            if (CQ.null) CQ.null.onFirstMenu();
        },
        setTagline(text) { $("menu-tagline").textContent = text; }
    };
})();

document.addEventListener("cq:trust", () => {
    $("hud-trust-fill").style.width = ((CQ.state.trust + 100) / 2) + "%";
    if (CQ.screens.current === "menu") CQ.menu.refresh();
});

/* =========================
   ANIMATED BACKGROUND (light hex-rain + drifting nodes)
   ========================= */

(function backgroundCanvas() {
    const canvas = $("bg-canvas");
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, cols = [], last = 0;
    const GLYPHS = "01ABCDEF<>/\\#%";

    function resize() {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
        cols = Array.from({ length: Math.ceil(w / 22) }, () => Math.random() * h);
    }

    function frame(now) {
        requestAnimationFrame(frame);
        if (document.hidden || now - last < 60) return;
        last = now;
        ctx.fillStyle = "rgba(5,7,10,0.18)";
        ctx.fillRect(0, 0, w, h);

        const danger = document.body.classList.contains("null-alert");
        ctx.fillStyle = danger ? "rgba(255,45,111,.55)" : "rgba(0,255,136,.32)";
        ctx.font = "14px monospace";

        cols.forEach((y, i) => {
            ctx.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], i * 22, y);
            cols[i] = y > h + Math.random() * 6000 ? 0 : y + 16;
        });
    }

    window.addEventListener("resize", resize);
    resize();
    if (!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) requestAnimationFrame(frame);
})();

/* =========================
   ORIGINAL LIVE TELEMETRY (intro terminal sidebar)
   ========================= */

/* ==========================================
   A.E.G.I.S. LIVE TERMINAL TELEMETRY
   Fictional visual data for the game
   ========================================== */

const terminalClock = document.getElementById("terminal-clock");
const cpuValue = document.getElementById("cpu-value");
const cpuBar = document.getElementById("cpu-bar");
const memoryValue = document.getElementById("memory-value");
const memoryBar = document.getElementById("memory-bar");
const networkTraffic = document.getElementById("network-traffic");


function updateTerminalTelemetry() {
    if (document.hidden) return;

    if (terminalClock) {
        terminalClock.textContent =
            new Date().toLocaleTimeString("en-GB", {
                hour12: false
            });
    }

    const cpu = 20 + Math.floor(Math.random() * 65);
    const memory = 40 + Math.floor(Math.random() * 45);
    const traffic = 80 + Math.floor(Math.random() * 900);

    if (cpuValue) {
        cpuValue.textContent = cpu + "%";
    }

    if (cpuBar) {
        cpuBar.style.width = cpu + "%";
    }

    if (memoryValue) {
        memoryValue.textContent = memory + "%";
    }

    if (memoryBar) {
        memoryBar.style.width = memory + "%";
    }

    if (networkTraffic) {
        networkTraffic.textContent =
            "TRAFFIC: " + traffic + " KB/S";
    }
}


updateTerminalTelemetry();
setInterval(updateTerminalTelemetry, 2000);



/* =========================
   TITLE SCREEN: drifting network + boot log
   ========================= */

(function titleScreen() {
    const screenEl = document.getElementById("start-screen");
    const canvas = document.getElementById("start-canvas");
    const log = document.getElementById("start-bootlog");
    if (!screenEl || !canvas) return;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, nodes = [], mx = 0, my = 0, tx = 0, ty = 0, running = true;

    function resize() {
        w = canvas.width = canvas.offsetWidth || window.innerWidth;
        h = canvas.height = canvas.offsetHeight || window.innerHeight;
        const count = Math.max(24, Math.min(70, Math.floor(w * h / 22000)));
        nodes = Array.from({ length: count }, () => ({
            x: Math.random() * w, y: Math.random() * h * .75,
            vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
            r: 1 + Math.random() * 1.8, d: .3 + Math.random() * .7
        }));
    }

    function frame() {
        if (!running) return;
        requestAnimationFrame(frame);
        if (document.hidden || screenEl.style.display === "none" || screenEl.getClientRects().length === 0) return;
        mx += (tx - mx) * .05; my += (ty - my) * .05;
        ctx.clearRect(0, 0, w, h);
        for (const n of nodes) {
            n.x += n.vx; n.y += n.vy;
            if (n.x < -10) n.x = w + 10; if (n.x > w + 10) n.x = -10;
            if (n.y < -10) n.y = h * .75; if (n.y > h * .75) n.y = -10;
        }
        for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i], ax = a.x + mx * a.d * 24, ay = a.y + my * a.d * 24;
            for (let j = i + 1; j < nodes.length; j++) {
                const b = nodes[j], bx = b.x + mx * b.d * 24, by = b.y + my * b.d * 24;
                const dist = Math.hypot(ax - bx, ay - by);
                if (dist < 140) {
                    ctx.strokeStyle = "rgba(0,255,136," + (0.2 * (1 - dist / 140)).toFixed(3) + ")";
                    ctx.lineWidth = 1;
                    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
                }
            }
            ctx.fillStyle = "rgba(120,255,200,.75)";
            ctx.beginPath(); ctx.arc(ax, ay, a.r, 0, 6.2832); ctx.fill();
        }
    }

    window.addEventListener("resize", resize);
    screenEl.addEventListener("pointermove", (e) => { tx = (e.clientX / window.innerWidth - .5); ty = (e.clientY / window.innerHeight - .5); });
    resize();
    if (!reduce) requestAnimationFrame(frame); else frame();

    // Typed-in boot log
    const lines = [
        "<b>[ OK ]</b> AEGIS KERNEL 4.2.087 LOADED",
        "<b>[ OK ]</b> ENCRYPTION LAYER ONLINE",
        "<b>[ OK ]</b> NEURAL FIREWALL ACTIVE",
        "<b>[ !! ]</b> ANOMALY DETECTED: UNKNOWN PROCESS",
        "<b>[ .. ]</b> AWAITING OPERATOR INPUT_"
    ];
    if (log) lines.forEach((html, i) => {
        const row = document.createElement("div");
        row.innerHTML = html;
        row.style.animationDelay = (0.5 + i * 0.55) + "s";
        log.appendChild(row);
    });
})();
