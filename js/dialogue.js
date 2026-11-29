/* Cyber Quests dialogue scenes: animated portraits, environments, choices, log, auto and skip. */

window.CQ = window.CQ || {};

CQ.dialogue = (() => {
    const scene = $("dialogue-scene");
    const bg = $("scene-bg");
    const box = $("dialogue-box");
    const nameEl = $("character-name");
    const textEl = $("dialogue-text");
    const choicesEl = $("dialogue-choices");
    const promptEl = $("dialogue-prompt");
    const left = $("actor-left");
    const right = $("actor-right");
    const logPanel = $("dialogue-log");
    const logLines = $("log-lines");

    /* ---------- characters ---------- */
    const CHARS = {
        aegis: { name: "A.E.G.I.S.", color: "#00ff88", side: "right" },
        n07:   { name: "AGENT N-07", color: "#4de1ff", side: "left" },
        null:  { name: "NULL", color: "#ff2d6f", side: "right" },
        voss:  { name: "DIRECTOR VOSS", color: "#ffd16c", side: "right" },
        sys:   { name: "SYSTEM", color: "#9aa7b2", side: "right" }
    };

    /* Simple vector portraits; CSS animates rings, blinking and glitching. */
    const PORTRAITS = {
        aegis: `<svg viewBox="0 0 200 240"><g class="sv-aegis">
            <circle class="sv-rot" cx="100" cy="110" r="78" fill="none" stroke="#00ff88" stroke-width="2" stroke-dasharray="14 8"/>
            <circle class="sv-rot rev" cx="100" cy="110" r="60" fill="none" stroke="#65ffc2" stroke-width="1.5" stroke-dasharray="4 10"/>
            <circle cx="100" cy="110" r="42" fill="#06251c" stroke="#00ff88" stroke-width="2"/>
            <circle class="sv-eye" cx="100" cy="110" r="20" fill="#00ff88"/>
            <circle cx="100" cy="110" r="8" fill="#021510"/>
            <path d="M30 230c8-40 38-52 70-52s62 12 70 52z" fill="#082a20" stroke="#00ff88" stroke-width="1.5"/></g></svg>`,
        n07: `<svg viewBox="0 0 200 240"><g class="sv-n07">
            <path d="M18 238c6-52 40-70 82-70s76 18 82 70z" fill="#0b2231" stroke="#4de1ff" stroke-width="2"/>
            <path d="M60 170l40 26 40-26" fill="none" stroke="#4de1ff" stroke-width="2"/>
            <path d="M58 100c0-38 18-62 42-62s42 24 42 62c0 34-18 62-42 62s-42-28-42-62z" fill="#0a1a26" stroke="#4de1ff" stroke-width="2"/>
            <path class="sv-visor" d="M64 96h72v22H64z" fill="#4de1ff" opacity=".9"/>
            <path d="M64 96h72" stroke="#fff" stroke-width="1" opacity=".5"/></g></svg>`,
        null: `<svg viewBox="0 0 200 240"><g class="sv-null">
            <g class="sv-ghost"><path d="M52 40h96l12 110-24 80H64l-24-80z" fill="none" stroke="#4de1ff" stroke-width="2" opacity=".55"/></g>
            <path d="M52 40h96l12 110-24 80H64l-24-80z" fill="#14070d" stroke="#ff2d6f" stroke-width="2.5"/>
            <path d="M52 40l30 60 18-24 22 30 26-66" fill="none" stroke="#ff2d6f" stroke-width="1.2" opacity=".6"/>
            <path class="sv-slit" d="M70 112h60l-8 14H78z" fill="#ff2d6f"/>
            <rect x="88" y="150" width="24" height="3" fill="#ff2d6f" opacity=".7"/>
            <rect x="80" y="162" width="40" height="3" fill="#ff2d6f" opacity=".4"/></g></svg>`,
        voss: `<svg viewBox="0 0 200 240"><g class="sv-voss">
            <path d="M10 238c6-60 48-76 90-76s84 16 90 76z" fill="#1d1a12" stroke="#ffd16c" stroke-width="2"/>
            <path d="M72 168l28 40 28-40" fill="#0c0a06" stroke="#ffd16c" stroke-width="1.5"/>
            <ellipse cx="100" cy="100" rx="40" ry="52" fill="#171309" stroke="#ffd16c" stroke-width="2"/>
            <path d="M70 94h60" stroke="#ffd16c" stroke-width="3" opacity=".9"/>
            <circle cx="84" cy="96" r="9" fill="none" stroke="#ffd16c" stroke-width="2"/>
            <circle cx="116" cy="96" r="9" fill="none" stroke="#ffd16c" stroke-width="2"/></g></svg>`,
        sys: `<svg viewBox="0 0 200 240"><g class="sv-aegis"><rect x="50" y="60" width="100" height="100" fill="none" stroke="#9aa7b2" stroke-width="2" stroke-dasharray="10 6"/><text x="100" y="125" text-anchor="middle" fill="#9aa7b2" font-family="monospace" font-size="22">SYS</text></g></svg>`
    };

    /* ---------- state ---------- */
    let active = false;
    let typing = false;
    let finishTyping = null;
    let advance = null;
    let auto = false;
    let skipping = false;
    const history = [];
    let currentRight = null;
    let onChoiceKeys = null;

    function actor(el, who) {
        el.innerHTML = `<div class="actor-art" style="--ac:${CHARS[who].color}">${PORTRAITS[who]}</div><div class="actor-label">${CHARS[who].name}</div>`;
        el.dataset.who = who;
    }

    function setEnv(env) {
        if (env && bg.dataset.env !== env) {
            bg.dataset.env = env;
            CQ.fx.flash("#ffffff", 90);
            if (CQ.music) CQ.music.sync();
        }
    }

    function setSpeaker(who) {
        const char = CHARS[who];
        box.style.setProperty("--ac", char.color);
        box.dataset.who = who;
        nameEl.textContent = char.name;

        if (char.side === "left") {
            if (left.dataset.who !== "n07") actor(left, "n07");
        } else if (currentRight !== who) {
            currentRight = who;
            actor(right, who);
            right.classList.remove("actor-enter");
            void right.offsetWidth;
            right.classList.add("actor-enter");
        }
        left.classList.toggle("speaking", char.side === "left");
        right.classList.toggle("speaking", char.side !== "left");
        scene.dataset.speaker = who;
    }

    const delay = () => (CQ.settings.fastText ? 9 : 26);

    /* Types a line; resolves when done (or instantly when the player presses a key). */
    function typeLine(text, who) {
        return new Promise((resolve) => {
            let i = 0;
            let timer = null;
            typing = true;
            textEl.textContent = "";

            const done = () => {
                clearTimeout(timer);
                textEl.textContent = text;
                textEl.classList.remove("glitching");
                typing = false;
                finishTyping = null;
                resolve();
            };
            finishTyping = done;

            if (skipping) return done();

            const step = () => {
                if (i >= text.length) return done();
                const glitchy = who === "null" && !CQ.settings.reducedFx && Math.random() < 0.05;
                textEl.textContent = text.slice(0, ++i) + (glitchy ? "#%&@"[Math.floor(Math.random() * 4)] : "");
                textEl.classList.toggle("glitching", glitchy);
                if (i % 3 === 0 && text[i - 1] !== " ") playBlip(who);
                timer = setTimeout(step, delay() + (/[.,!?]/.test(text[i - 1]) ? 140 : 0));
            };
            step();
        });
    }

    function waitAdvance() {
        return new Promise((resolve) => {
            advance = resolve;
            promptEl.classList.add("show");
            if (skipping) return setTimeout(() => { if (advance === resolve) { advance = null; resolve(); } }, 40);
            if (auto) setTimeout(() => { if (advance === resolve) { advance = null; resolve(); } }, 1700 + 30 * textEl.textContent.length);
        });
    }

    function renderChoices(choices) {
        skipping = false;
        return new Promise((resolve) => {
            choicesEl.replaceChildren();
            choicesEl.classList.add("show");
            promptEl.classList.remove("show");

            const pick = (choice, index) => {
                choicesEl.classList.remove("show");
                choicesEl.replaceChildren();
                onChoiceKeys = null;
                resolve({ choice, index });
            };

            choices.forEach((choice, index) => {
                const button = document.createElement("button");
                button.type = "button";
                button.innerHTML = `<i>${index + 1}</i><span>${CQ.util.esc(choice.label)}</span>`;
                button.disabled = !!choice.disabled;
                button.addEventListener("click", (e) => { e.stopPropagation(); pick(choice, index); });
                choicesEl.appendChild(button);
            });
            onChoiceKeys = (n) => { if (choices[n] && !choices[n].disabled) pick(choices[n], n); };
        });
    }

    function addLog(who, text) {
        history.push({ who, text });
        const row = document.createElement("p");
        row.innerHTML = `<b style="color:${CHARS[who].color}">${CHARS[who].name}</b> ${CQ.util.esc(text)}`;
        logLines.appendChild(row);
    }

    /* ---------- playing lines ---------- */
    async function playLine(line, results) {
        const who = line.who in CHARS ? line.who : "sys";
        if (line.env) setEnv(line.env);
        setSpeaker(who);
        promptEl.classList.remove("show");
        choicesEl.classList.remove("show");

        if (line.fx === "glitch") CQ.fx.glitch(500);
        if (line.fx === "shake") CQ.fx.shake(500);
        if (line.fx === "flash") CQ.fx.flash(CHARS[who].color, 160);
        if (who === "null") box.classList.add("null-speaking"); else box.classList.remove("null-speaking");

        await typeLine(line.text, who);

        if (line.rewrite) {                       // NULL edits what it just said
            await CQ.util.sleep(skipping ? 0 : 900);
            CQ.fx.glitch(350);
            await typeLine(line.rewrite, who);
            addLog(who, line.text + " -> " + line.rewrite);
        } else {
            addLog(who, line.text);
        }

        if (typeof line.call === "function") await line.call();

        if (line.choices) {
            const { choice, index } = await renderChoices(line.choices);
            results.push({ id: line.id || null, index, value: choice.value ?? index });
            if (choice.trust) CQ.state.addTrust(choice.trust);
            addLog("n07", choice.label);
            if (choice.reply) for (const reply of choice.reply) await playLine(reply, results);
        } else {
            await waitAdvance();
        }
    }

    /* Plays an array of lines. Resolves with the choices the player made. */
    async function play(lines, { env = "server", location = "NEXUS NODE 07", chapter = "A.E.G.I.S. NETWORK // 2087", overlay = false } = {}) {
        active = true;
        auto = false;
        skipping = false;
        $("dlg-auto").setAttribute("aria-pressed", "false");
        $("dlg-auto").classList.remove("on");
        currentRight = null;
        right.innerHTML = "";
        right.dataset.who = "";
        $("scene-location").textContent = location;
        $("scene-chapter").textContent = chapter;
        bg.dataset.env = env;
        if (overlay) { scene.style.display = "block"; if (CQ.music) CQ.music.sync(); } else CQ.screens.show("dialogue");
        logPanel.hidden = true;

        const results = [];
        for (const line of lines) await playLine(line, results);

        active = false;
        skipping = false;
        scene.style.display = "none";
        if (CQ.music) CQ.music.sync();          // back to the screen's own music (matters for overlay scenes)
        return results;
    }

    /* ---------- input ---------- */
    function onAdvance() {
        if (!active || !logPanel.hidden) return;
        if (typing && finishTyping) return finishTyping();
        if (advance) { const fn = advance; advance = null; promptEl.classList.remove("show"); fn(); }
    }

    scene.addEventListener("click", (e) => {
        if (e.target.closest(".dialogue-tools, .dialogue-choices, .dialogue-log")) return;
        onAdvance();
    });

    document.addEventListener("keydown", (e) => {
        if (!active || CQ.util.inField(e)) return;
        if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); if (!e.repeat) onAdvance(); }
        if (/^[1-9]$/.test(e.key) && onChoiceKeys) onChoiceKeys(Number(e.key) - 1);
    });

    $("dlg-auto").addEventListener("click", (e) => {
        auto = !auto;
        e.currentTarget.setAttribute("aria-pressed", String(auto));
        e.currentTarget.classList.toggle("on", auto);
        if (auto) onAdvance();
    });

    $("dlg-skip").addEventListener("click", () => { skipping = true; if (finishTyping) finishTyping(); onAdvance(); });
    $("dlg-log").addEventListener("click", () => { logPanel.hidden = false; logLines.scrollTop = logLines.scrollHeight; });
    $("log-close").addEventListener("click", () => { logPanel.hidden = true; });

    return {
        play,
        get active() { return active; },
        clearLog() { history.length = 0; logLines.replaceChildren(); }
    };
})();
