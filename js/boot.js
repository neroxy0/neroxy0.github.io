/* Intro + boot sequence: your original code (start screen, cinematic, terminal typing, A.E.G.I.S. boot). */

/* =========================
   INTRO VARIABLES
   ========================= */

const lines = [
    "INITIALIZING SECURE TERMINAL...",
    "A.E.G.I.S. NETWORK CONNECTION ESTABLISHED",
    "NEXUS NODE 07 // AUTHENTICATION REQUIRED",
    "AGENT ID: N-07",
    "VERIFYING CREDENTIALS...",
    "IDENTITY CONFIRMED."
];

let currentLine = 0;
let introSkipped = false;
let typingTimer = null;
let nextLineTimer = null;


/* =========================
   BOOT VARIABLES
   ========================= */

let systemHandoffRunning = false;



/* =========================
   START SCREEN + BACKSTORY CINEMATIC
   ========================= */

async function finishCinematic() {
    if (cinematicFinished) return;

    cinematicFinished = true;

    // The story video counts as seen once it ends or is skipped (saved to the account if logged in).
    if (introVideoShown) CQ.state.markIntroSeen();
    introVideoShown = false;

    // Fade the video / credits to black.
    cinematicScreen.classList.add("cinematic-fading");
    creditsScreen.classList.add("cinematic-fading");

    // Fade the music at the same time.
    await fadeOutIntroMusic(1800);

    backstoryVideo.pause();
    backstoryVideo.currentTime = 0;

    // Hide the cinematic after the fade.
    setVisible(cinematicScreen, false);
    setVisible(creditsScreen, false);
    cinematicScreen.classList.remove("cinematic-fading");
    creditsScreen.classList.remove("cinematic-fading");

    // Show the A.E.G.I.S. transition.
    setVisible(systemTransition, true, "flex");

    transitionProgress.style.transition = "none";
    transitionProgress.style.width = "0%";

    transitionStatus.textContent = "[ CONNECTION ESTABLISHED ]";
    transitionMessage.textContent =
        "Initializing secure environment...";

    requestAnimationFrame(() => {
        transitionProgress.style.transition =
            "width 2.4s linear";
        transitionProgress.style.width = "100%";
    });

    transitionTimer = setTimeout(() => {
        transitionStatus.textContent =
            "[ SECURITY VERIFIED ]";

        transitionMessage.textContent =
            "Welcome, Agent N-07.";

        transitionTimer = setTimeout(() => {
            setVisible(systemTransition, false);
            setVisible(mainMenu, true, "flex");

            mainMenu.classList.remove("menu-entering");
            void mainMenu.offsetWidth;
            mainMenu.classList.add("menu-entering");

            if (musicEnabled) {
                startMusic();
            }

            CQ.menu.onShow();
        }, 700);
    }, 2400);
}


/* ---------- opening credits (text comes from js/config.js) ---------- */
const creditsScreen = document.getElementById("credits-screen");
const creditsSlide = document.getElementById("credits-slide");
const creditsFooter = document.getElementById("credits-footer");
const skipCreditsButton = document.getElementById("skip-credits");
let introVideoShown = false;
let creditsWake = null;

function creditsConfig() {
    return (window.CQ_CONFIG && window.CQ_CONFIG.credits) || { enabled: false, slides: [] };
}

/* Fill the menu's CREDITS popup from the same config. */
(function fillCreditsPanel() {
    const cfg = creditsConfig();
    const body = document.getElementById("credits-panel-body");
    if (!body || !cfg.slides || !cfg.slides.length) return;
    body.replaceChildren(...cfg.slides.map((slide) => {
        const p = document.createElement("p");
        p.textContent = [slide.heading, ...(slide.lines || [])].filter(Boolean).join(": ");
        return p;
    }));
})();

function waitCredits(ms) {
    return new Promise((resolve) => {
        const timer = setTimeout(done, ms);
        function done() { clearTimeout(timer); creditsWake = null; resolve(); }
        creditsWake = done;
    });
}

/* Shows every slide in turn; resolves when finished or when the player presses SKIP. */
async function runCredits() {
    const cfg = creditsConfig();
    const slides = cfg.slides || [];
    const ms = Math.max(1200, (cfg.slideSeconds || 3.2) * 1000);
    let skipped = false;

    setVisible(creditsScreen, true, "flex");
    creditsScreen.classList.remove("cinematic-fading");
    creditsFooter.textContent = cfg.footer || "";
    skipCreditsButton.onclick = (event) => { event.stopPropagation(); skipped = true; if (creditsWake) creditsWake(); };
    creditsScreen.onclick = () => { if (creditsWake) creditsWake(); };      // click = next slide

    for (const slide of slides) {
        if (skipped) break;
        const wrap = document.createElement("div");
        wrap.className = "cr-slide" + (slide.big ? " cr-big" : "");
        wrap.style.setProperty("--cr-ms", ms + "ms");
        if (slide.heading) {
            const h = document.createElement("div");
            h.className = "cr-heading";
            h.textContent = slide.heading;
            wrap.appendChild(h);
        }
        (slide.lines || []).forEach((text) => {
            const line = document.createElement("div");
            line.className = "cr-line";
            line.textContent = text;
            wrap.appendChild(line);
        });
        creditsSlide.replaceChildren(wrap);
        await waitCredits(ms);
    }

    creditsScreen.onclick = null;
    skipCreditsButton.onclick = null;
    creditsSlide.replaceChildren();
}

/* ---------- start: credits first, then the story video for NEW players only ---------- */
async function playIntroSequence({ replay = false } = {}) {
    resumeAudio();

    // Wait (briefly) for the account check so we know whether this player is new.
    if (!replay) {
        await Promise.race([
            (CQ.ready || Promise.resolve()).catch(() => null),
            new Promise((resolve) => setTimeout(resolve, 2500))
        ]);
    }

    const cfg = creditsConfig();
    const showCredits = cfg.enabled !== false && (replay || cfg.showEveryLaunch !== false || CQ.state.isNewPlayer());
    const showVideo = replay || CQ.state.isNewPlayer();

    introMusic.currentTime = 0;
    introMusic.play().catch(error => {
        console.log("Intro music could not start:", error);
    });

    // Hide the start screen and main menu.
    setVisible(startScreen, false);
    setVisible(mainMenu, false);
    cinematicFinished = false;

    if (showCredits) await runCredits();

    // Returning players: straight on to the A.E.G.I.S. handoff and the menu.
    if (!showVideo) {
        finishCinematic();
        return;
    }

    introVideoShown = true;
    setVisible(creditsScreen, false);
    setVisible(cinematicScreen, true, "flex");
    backstoryVideo.currentTime = 0;

    try {
        await backstoryVideo.play();
    } catch (error) {
        console.error("Backstory video could not play:", error);

        // If playback fails, let the player continue to the menu.
        finishCinematic();
    }
}

startButton.addEventListener("click", () => playIntroSequence());

/* Settings > OPENING STORY VIDEO > REPLAY. */
(function wireReplay() {
    const button = document.getElementById("replay-intro");
    if (!button) return;
    // Only offered from the main menu, never in the middle of a chapter.
    document.addEventListener("cq:settings-open", () => {
        button.closest(".setting").style.display = CQ.activeLevel ? "none" : "";
    });
    button.addEventListener("click", () => {
        if (CQ.activeLevel) return;
        if (typeof stopMusic === "function") stopMusic();
        CQ.screens.hideAll();
        CQ.modal.close("pause-panel");
        playIntroSequence({ replay: true });
    });
})();

// Automatically continue when the video ends.
backstoryVideo.addEventListener("ended", finishCinematic);

// If the video file is missing or unsupported, carry on to the menu.
const backstorySource = backstoryVideo.querySelector("source");
if (backstorySource) {
    backstorySource.addEventListener("error", () => {
        if (cinematicScreen.style.display !== "none") finishCinematic();
    });
}

// Skip the backstory.
skipCinematicButton.addEventListener("click", finishCinematic);


/* =========================
   TERMINAL INTRO
   ========================= */

function typeLine(text) {
    if (introSkipped) return;

    let index = 0;
    const line = document.createElement("div");

    terminalText.appendChild(line);

    function type() {
        if (introSkipped) return;

        if (index < text.length) {
            line.textContent += text[index];

            if (index % 2 === 0) {
                playTypingSound();
            }

            index++;

            typingTimer = setTimeout(type, 50);
        } else {
            if (currentLine < lines.length) {
                nextLineTimer = setTimeout(nextLine, 1000);
            } else {
                nextLineTimer = setTimeout(showLogin, 1000);
            }
        }
    }

    type();
}


function nextLine() {
    if (introSkipped) return;

    if (currentLine < lines.length) {
        typeLine(lines[currentLine]);
        currentLine++;
    }
}


/* =========================
   A.E.G.I.S. SYSTEM ACTIVATION
   Uses showLogin() directly.
   No transitionToLogin() needed.
   ========================= */

function showLogin() {
    if (systemHandoffRunning) return;

    systemHandoffRunning = true;

    clearTimeout(typingTimer);
    clearTimeout(nextLineTimer);

    terminal.style.display = "none";
    skipIntroButton.style.display = "none";

    // Remove any previous handoff overlay.
    document.querySelectorAll(".system-handoff").forEach((element) => {
        element.remove();
    });

    const handoff = document.createElement("div");
    handoff.className = "system-handoff";

    handoff.innerHTML = `
        <div class="handoff-logo">A.E.G.I.S.</div>

        <div class="handoff-subtitle">
            ADVANCED SECURITY SYSTEM
        </div>

        <div class="handoff-status">
            VERIFYING SYSTEM INTEGRITY...
        </div>

        <div class="handoff-track">
            <div class="handoff-progress"></div>
        </div>

        <div class="handoff-percent">0%</div>

        <div class="handoff-footer">
            NEXUS NODE 07 // SECURE BOOT
        </div>
    `;

    document.body.appendChild(handoff);

    const status = handoff.querySelector(".handoff-status");
    const progress = handoff.querySelector(".handoff-progress");
    const percent = handoff.querySelector(".handoff-percent");

    // Resume audio before playing boot effects.
    resumeAudio();
    playBootHum();

    const bootStages = [
        {
            value: 18,
            message: "VERIFYING SYSTEM INTEGRITY..."
        },
        {
            value: 39,
            message: "ESTABLISHING SECURE CONNECTION..."
        },
        {
            value: 61,
            message: "LOADING NEXUS INTERFACE..."
        },
        {
            value: 84,
            message: "AUTHENTICATING AGENT N-07..."
        },
        {
            value: 100,
            message: "SYSTEM READY. ACCESS GRANTED."
        }
    ];

    let stage = 0;

    function runBootStage() {
        if (!handoff.isConnected) {
            systemHandoffRunning = false;
            return;
        }

        const current = bootStages[stage];

        status.textContent = current.message;
        progress.style.width = current.value + "%";
        percent.textContent = current.value + "%";

        // Synchronize sound effects with the boot progress.
        if (current.value === 18) {
            playBootScan();
        } else if (current.value === 39) {
            playBootBeep(520);
        } else if (current.value === 61) {
            playBootScan();
        } else if (current.value === 84) {
            playBootBeep(780);
        } else if (current.value === 100) {
            playBootSuccess();
        }

        stage++;

        if (stage < bootStages.length) {
            setTimeout(runBootStage, 450);
        } else {
            // Allow the final confirmation sound to play.
            setTimeout(() => {
                handoff.classList.add("fade-out");

                setTimeout(() => {
                    handoff.remove();

                    // Keep every screen hidden after initialization.
                    setVisible(startScreen, false);
                    setVisible(mainMenu, false);
                    setVisible(loginPage, false);
                    setVisible(registerPage, false);
                    setVisible(terminal, false);
                    setVisible(skipIntroButton, false);
                    setVisible(settingsPage, false);

                    systemHandoffRunning = false;

                    // Begin the story after the terminal boot.
                    CQ.game.afterBoot();
                }, 450);
            }, 550);
        }
    }

    setTimeout(runBootStage, 250);
}


/* =========================
   SKIP INTRO
   Skip typing, but retain
   the full activation sequence.
   ========================= */

skipIntroButton.addEventListener("click", () => {
    if (systemHandoffRunning) return;

    introSkipped = true;

    clearTimeout(typingTimer);
    clearTimeout(nextLineTimer);

    terminal.style.display = "none";
    skipIntroButton.style.display = "none";

    // Show the same boot sequence used by the normal intro.
    showLogin();
});

