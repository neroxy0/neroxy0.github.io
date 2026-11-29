
/* =====================================================
   CYBER QUESTS — MAIN GAME SCRIPT
   Intro • A.E.G.I.S. Boot • Settings • Audio
   NULL • Classified File 007 • Live Telemetry
   ===================================================== */


/* =========================
   AUDIO SETUP
   ========================= */

const audioContext = new (
    window.AudioContext || window.webkitAudioContext
)();

let masterVolume = 0.8;
let typingSoundEnabled = true;
let soundEffectsEnabled = true;
let musicEnabled = true;
let musicVolume = 0.15;

let musicOscillators = [];
let musicGain = null;


function setVisible(element, visible, displayType = "block") {
    if (!element) return;
    element.style.display = visible ? displayType : "none";
}


function fadeOutIntroMusic(duration = 1800) {
    return new Promise((resolve) => {
        const startVolume = introMusic.volume;
        const startTime = performance.now();

        function fadeStep(now) {
            const progress = Math.min(
                (now - startTime) / duration,
                1
            );

            introMusic.volume = startVolume * (1 - progress);

            if (progress < 1) {
                requestAnimationFrame(fadeStep);
            } else {
                introMusic.pause();
                introMusic.currentTime = 0;
                introMusic.volume = startVolume;
                resolve();
            }
        }

        requestAnimationFrame(fadeStep);
    });
}


/* =========================
   ELEMENT REFERENCES
   ========================= */

const introMusic = document.getElementById("intro-music");

introMusic.volume = 0.17;

const loginButton = document.getElementById("login");
const loginMenuButton = document.getElementById("login-menu-button");

const agentUsernameDisplay =
    document.getElementById("agent-username");

async function updateAgentUsername(user) {
    if (!agentUsernameDisplay) return;

    if (!user) {
        agentUsernameDisplay.textContent = "AGENT: GUEST";
        return;
    }

    // Use the username saved in the database.
    const { data, error } = await cyberSupabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Could not load agent username:", error);
    }

    const username =
        data?.username ||
        user.user_metadata?.username ||
        "UNKNOWN AGENT";

    agentUsernameDisplay.textContent =
        "AGENT: " + username.toUpperCase();
}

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

const playButton = document.getElementById("play-button");

const terminal = document.querySelector(".terminal");
const terminalText = document.getElementById("terminal-text");
const skipIntroButton = document.getElementById("skip-intro");

const loginPage = document.getElementById("login-page");
const registerPage = document.getElementById("register-page");

const registerButton = document.getElementById("register");
const backLoginButton = document.getElementById("back-login");
const guestButton = document.getElementById("guest");

const loginEmail = document.getElementById("login-email");

const registerEmail =
    document.getElementById("register-email");

const registerUsername =
    document.getElementById("register-username");

const registerPassword =
    document.getElementById("register-password");

const confirmPassword =
    document.getElementById("confirm-password");

const settingsPage = document.getElementById("settings-page");
const settingsButton = document.getElementById("settings-button");
const settingsBack = document.getElementById("settings-back");

const volumeSlider = document.getElementById("volume-slider");
const volumeValue = document.getElementById("volume-value");
const typingToggle = document.getElementById("typing-toggle");
const musicToggle = document.getElementById("music-toggle");

const errorPanel = document.getElementById("error-panel");
const errorMessage = document.getElementById("error-message");
const errorDismiss = document.getElementById("error-dismiss");

const nullTestButton = document.getElementById("null-test-button");
const nullPanel = document.getElementById("null-panel");
const nullMessage = document.getElementById("null-message");

const classifiedPanel = document.getElementById("classified-panel");
const classifiedClose = document.getElementById("classified-close");
const openClassified = document.getElementById("open-classified");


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
   NULL VARIABLES
   ========================= */

let nullEventTriggered = false;
let nullClickCount = 0;
let classifiedUnlocked = false;
let nullTypingTimer = null;

let nullInterferenceTimer = null;
let nullGlitchTimer = null;

const nullResponses = [
    "You again? I knew you'd come back, Agent N-07.",
    "Stop pressing that button. I'm trying to think.",
    "You think clicking changes anything? This system is mine.",
    "Fine. You have my attention. What do you want?"
];

const nullSecretMessage =
    "Wait... you noticed that? Most agents never make it this far. Maybe you're different, N-07.";


/* =========================
   AUDIO HELPER
   ========================= */

function resumeAudio() {
    if (audioContext.state === "suspended") {
        audioContext.resume().catch(() => { });
    }
}


/* =========================
   TYPING SOUND
   ========================= */

function playTypingSound() {
    if (!typingSoundEnabled || audioContext.state !== "running") {
        return;
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;

    oscillator.type = "square";
    oscillator.frequency.value = 500 + Math.random() * 200;

    gain.gain.setValueAtTime(
        0.045 * masterVolume,
        now
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + 0.015
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.02);
}


/* =========================
   BUTTON CLICK SOUND
   ========================= */

function playClickSound() {
    if (!soundEffectsEnabled || audioContext.state !== "running") {
        return;
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;

    oscillator.type = "square";

    oscillator.frequency.setValueAtTime(900, now);
    oscillator.frequency.exponentialRampToValueAtTime(
        450,
        now + 0.06
    );

    gain.gain.setValueAtTime(
        0.04 * masterVolume,
        now
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + 0.07
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.07);
}


/* =========================
   ERROR SOUND
   ========================= */

function playErrorSound() {
    if (!soundEffectsEnabled || audioContext.state !== "running") {
        return;
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;

    oscillator.type = "sawtooth";

    oscillator.frequency.setValueAtTime(220, now);
    oscillator.frequency.exponentialRampToValueAtTime(
        70,
        now + 0.3
    );

    gain.gain.setValueAtTime(
        0.06 * masterVolume,
        now
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + 0.3
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.3);
}


/* =========================
   A.E.G.I.S. BOOT HUM
   ========================= */

function playBootHum() {
    if (!soundEffectsEnabled || audioContext.state !== "running") {
        return;
    }

    const now = audioContext.currentTime;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();

    oscillator.type = "sawtooth";

    oscillator.frequency.setValueAtTime(48, now);
    oscillator.frequency.linearRampToValueAtTime(
        85,
        now + 2.5
    );

    filter.type = "lowpass";
    filter.frequency.value = 180;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(
        0.045 * masterVolume,
        now + 0.35
    );
    gain.gain.linearRampToValueAtTime(
        0.001,
        now + 2.7
    );

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + 2.8);
}


/* =========================
   A.E.G.I.S. BOOT BEEP
   ========================= */

function playBootBeep(frequency = 660, duration = 0.12) {
    if (!soundEffectsEnabled || audioContext.state !== "running") {
        return;
    }

    const now = audioContext.currentTime;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(
        0.045 * masterVolume,
        now + 0.015
    );
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + duration);
}


/* =========================
   A.E.G.I.S. SCAN SOUND
   ========================= */

function playBootScan() {
    if (!soundEffectsEnabled || audioContext.state !== "running") {
        return;
    }

    const now = audioContext.currentTime;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(350, now);
    oscillator.frequency.exponentialRampToValueAtTime(
        1250,
        now + 0.35
    );

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(
        0.035 * masterVolume,
        now + 0.04
    );
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + 0.4
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.42);
}


/* =========================
   A.E.G.I.S. ACCESS GRANTED
   ========================= */

function playBootSuccess() {
    if (!soundEffectsEnabled || audioContext.state !== "running") {
        return;
    }

    playBootBeep(660, 0.18);

    setTimeout(() => {
        playBootBeep(990, 0.28);
    }, 140);
}


/* =========================
   AMBIENT MUSIC
   ========================= */


/* =========================
   CINEMATIC CYBER MUSIC
   Generated entirely by JS
   ========================= */

// Add these beside your existing music variables.
let musicTimers = [];
let musicOneShots = [];
let musicStep = 0;

// Replace your existing startMusic() with this.
async function startMusic() {
    if (musicGain) return;

    try {
        if (audioContext.state !== "running") {
            await audioContext.resume();
        }
    } catch (error) {
        console.error("Music audio could not start:", error);
        return;
    }

    if (!musicEnabled || audioContext.state !== "running") return;

    const now = audioContext.currentTime;

    // Main music bus.
    musicGain = audioContext.createGain();
    musicGain.gain.setValueAtTime(0, now);
    musicGain.gain.linearRampToValueAtTime(
        musicVolume * masterVolume,
        now + 1.5
    );
    musicGain.connect(audioContext.destination);

    musicOscillators = [];
    musicStep = 0;

    // Create a continuous synth layer.
    function makeDrone(frequency, type, level, cutoff) {
        const osc = audioContext.createOscillator();
        const filter = audioContext.createBiquadFilter();
        const gain = audioContext.createGain();

        osc.type = type;
        osc.frequency.value = frequency;

        filter.type = "lowpass";
        filter.frequency.value = cutoff;
        filter.Q.value = 1.2;

        gain.gain.value = level;

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(musicGain);

        osc.start();
        musicOscillators.push(osc);

        return { osc, filter, gain };
    }

    // Deep futuristic engine drone.
    makeDrone(55, "sawtooth", 0.12, 150);
    makeDrone(82.41, "sawtooth", 0.055, 220);

    // Dark, spacious upper synth.
    makeDrone(110, "triangle", 0.10, 650);
    makeDrone(164.81, "sine", 0.08, 900);

    // Slow evolving synth atmosphere.
    const pad1 = makeDrone(220, "sawtooth", 0.025, 450);
    const pad2 = makeDrone(329.63, "triangle", 0.018, 700);

    // Gradually shift the atmosphere.
    let filterPhase = 0;

    musicTimers.push(setInterval(() => {
        if (!musicGain) return;

        filterPhase += 0.25;

        const sweep =
            350 + (Math.sin(filterPhase) + 1) * 350;

        pad1.filter.frequency.setTargetAtTime(
            sweep,
            audioContext.currentTime,
            0.3
        );

        pad2.filter.frequency.setTargetAtTime(
            sweep + 200,
            audioContext.currentTime,
            0.4
        );
    }, 250));

    // Short cinematic synth hit.
    function synthHit(frequency, duration, volume, type = "sine") {
        if (!musicGain || !musicEnabled) return;

        const t = audioContext.currentTime;
        const osc = audioContext.createOscillator();
        const env = audioContext.createGain();
        const filter = audioContext.createBiquadFilter();

        osc.type = type;
        osc.frequency.setValueAtTime(frequency, t);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1800, t);
        filter.frequency.exponentialRampToValueAtTime(
            180,
            t + duration
        );

        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(volume, t + 0.012);
        env.gain.exponentialRampToValueAtTime(
            0.0001,
            t + duration
        );

        osc.connect(filter);
        filter.connect(env);
        env.connect(musicGain);

        musicOneShots.push(osc);

        osc.onended = () => {
            osc.disconnect();
            filter.disconnect();
            env.disconnect();

            musicOneShots = musicOneShots.filter(
                item => item !== osc
            );
        };

        osc.start(t);
        osc.stop(t + duration + 0.02);
    }

    // Rhythmic cyber pulse: kick, bass and metallic accents.
    musicTimers.push(setInterval(() => {
        if (!musicGain || !musicEnabled) return;

        const step = musicStep % 16;

        // Heavy low-frequency kick.
        if (step % 4 === 0) {
            synthHit(90, 0.38, 0.65, "sine");
        }

        // Pulsing bass between kick hits.
        if (step % 4 === 2) {
            synthHit(65, 0.22, 0.30, "triangle");
        }

        // Sharp futuristic metallic accents.
        if (step === 4 || step === 12) {
            synthHit(440, 0.16, 0.12, "triangle");
            synthHit(660, 0.20, 0.06, "sine");
        }

        // Occasional high digital signal.
        if (step === 7 || step === 15) {
            synthHit(880, 0.12, 0.045, "sine");
        }

        musicStep++;
    }, 250));

    console.log("CYBER QUESTS cinematic music started.");
}


// Replace your existing stopMusic() with this.
function stopMusic() {
    // Stop the rhythm and atmosphere timers.
    musicTimers.forEach(timer => clearInterval(timer));
    musicTimers = [];

    // Stop all continuous synths.
    musicOscillators.forEach(osc => {
        try {
            osc.stop();
        } catch (error) { }

        osc.disconnect();
    });

    musicOscillators = [];

    // Stop short-lived sound layers.
    musicOneShots.forEach(osc => {
        try {
            osc.stop();
        } catch (error) { }

        osc.disconnect();
    });

    musicOneShots = [];

    // Disconnect the music bus.
    if (musicGain) {
        musicGain.disconnect();
        musicGain = null;
    }
}

/* =========================
   START SCREEN + BACKSTORY CINEMATIC
   ========================= */

async function finishCinematic() {
    if (cinematicFinished) return;

    cinematicFinished = true;

    // Fade the video to black.
    cinematicScreen.classList.add("cinematic-fading");

    // Fade the music at the same time.
    await fadeOutIntroMusic(1800);

    backstoryVideo.pause();
    backstoryVideo.currentTime = 0;

    // Hide the cinematic after the fade.
    setVisible(cinematicScreen, false);
    cinematicScreen.classList.remove("cinematic-fading");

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
        }, 700);
    }, 2400);
}


startButton.addEventListener("click", async () => {
    resumeAudio();


    introMusic.currentTime = 0;

    introMusic.play().catch(error => {
        console.log("Intro music could not start:", error);
    });


    // Hide the start screen and main menu.
    setVisible(startScreen, false);
    setVisible(mainMenu, false);

    // Show the cinematic.
    cinematicFinished = false;
    setVisible(cinematicScreen, true, "flex");

    backstoryVideo.currentTime = 0;

    try {
        await backstoryVideo.play();
    } catch (error) {
        console.error("Backstory video could not play:", error);

        // If playback fails, let the player continue to the menu.
        finishCinematic();
    }
});

// Automatically continue when the video ends.
backstoryVideo.addEventListener("ended", finishCinematic);

// Skip the backstory.
skipCinematicButton.addEventListener("click", finishCinematic);

/* =========================
   PLAY BUTTON
   ========================= */

playButton.addEventListener("click", () => {
    resumeAudio();
    resetGameState();

    // Prevent stale boot screens from remaining on screen.
    document.querySelectorAll(".system-handoff").forEach((element) => {
        element.remove();
    });

    systemHandoffRunning = false;

    // Hide classified content and NULL dialogue.
    openClassified.style.display = "none";
    classifiedPanel.style.display = "none";
    nullPanel.style.display = "none";

    clearInterval(nullTypingTimer);
    clearTimeout(nullInterferenceTimer);
    clearTimeout(nullGlitchTimer);

    nullMessage.textContent = "";

    mainMenu.style.display = "none";
    loginPage.style.display = "none";
    registerPage.style.display = "none";

    // Reset the intro.
    currentLine = 0;
    introSkipped = false;

    clearTimeout(typingTimer);
    clearTimeout(nextLineTimer);

    terminalText.textContent = "";

    terminal.style.display = "block";
    skipIntroButton.style.display = "block";

    nextLine();
});

/* ---------- Save progress (chapters completed) ---------- */

const SAVE_KEY = "cyberQuests.save.v1";
const continueButton = document.getElementById("continue-button");

function loadSave() {
    try {
        const data = JSON.parse(localStorage.getItem(SAVE_KEY));
        const done = Number(data && data.completed) || 0;
        return { completed: Math.min(3, Math.max(0, done)) };
    } catch (error) {
        return { completed: 0 };
    }
}

// Progress only ever moves forward, so replaying never erases it.
function writeSave(completed) {
    try {
        if (completed > loadSave().completed) {
            localStorage.setItem(SAVE_KEY, JSON.stringify({ completed }));
        }
    } catch (error) { /* storage may be blocked; ignore */ }
}

function refreshContinueButton() {
    if (!continueButton) return;

    const done = loadSave().completed;

    if (done >= 1 && done < 3) {
        continueButton.style.display = "";
        continueButton.textContent = "CONTINUE // CHAPTER 0" + (done + 1);
    } else {
        continueButton.style.display = "none";
    }
}

if (continueButton) {
    continueButton.addEventListener("click", () => {
        const done = loadSave().completed;

        resumeAudio();
        resetGameState();

        openClassified.style.display = "none";
        classifiedPanel.style.display = "none";
        nullPanel.style.display = "none";
        clearInterval(nullTypingTimer);
        clearTimeout(nullInterferenceTimer);
        clearTimeout(nullGlitchTimer);

        mainMenu.style.display = "none";

        if (done >= 2) {
            startChapter3();
        } else {
            startChapter2();
        }
    });
}

refreshContinueButton();


/* ---------- Login / logout button ---------- */

let currentUser = null;

if (loginMenuButton) {
    loginMenuButton.addEventListener("click", async () => {
        // Signed in: this button logs the agent out.
        if (currentUser && cyberSupabase) {
            const { error } = await cyberSupabase.auth.signOut();

            if (error) {
                showSystemError("LOGOUT FAILED: " + error.message);
            } else {
                showSystemError("SESSION CLOSED. AGENT LOGGED OUT.");
            }
            return;
        }

        setVisible(startScreen, false);
        setVisible(mainMenu, false);
        setVisible(registerPage, false);
        setVisible(loginPage, true);
    });
}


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

                    // Begin Chapter 1 after the terminal boot.
                    startDialogue();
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

function returnToMainMenu() {
    setVisible(startScreen, false);
    setVisible(terminal, false);
    setVisible(skipIntroButton, false);
    setVisible(loginPage, false);
    setVisible(registerPage, false);
    setVisible(settingsPage, false);
    setVisible(dialogueScene, false);
    setVisible(document.getElementById("mission-screen"), false);
    setVisible(document.getElementById("completion-screen"), false);
    setVisible(document.getElementById("intruder-screen"), false);
    setVisible(document.getElementById("false-trail-screen"), false);
    setVisible(document.getElementById("chapter-end-screen"), false);
    closeNullPuzzleMessage();
    refreshContinueButton();
    setVisible(mainMenu, true, "flex");

    // Remove any leftover initializing scene.
    document.querySelectorAll(".system-handoff").forEach((element) => {
        element.remove();
    });

    systemHandoffRunning = false;
}

/*LOGIN / REGISTER*/

/* ==========================================
   CYBER QUESTS — SUPABASE AUTHENTICATION
   ========================================== */

// Open the registration page.
registerButton.addEventListener("click", () => {
    loginPage.style.display = "none";
    registerPage.style.display = "block";
    errorPanel.style.display = "none";
});

// Return to the login page.
backLoginButton.addEventListener("click", () => {
    registerPage.style.display = "none";
    loginPage.style.display = "block";
    errorPanel.style.display = "none";
});

// Register a new agent.
document.getElementById("create-account")
    .addEventListener("click", async (event) => {
        event.preventDefault();

        if (!cyberSupabase) {
            showSystemError("ACCOUNT SERVICE OFFLINE. CONTINUE AS GUEST.");
            return;
        }

        const email = registerEmail.value.trim().toLowerCase();
        const username = registerUsername.value.trim().toLowerCase();
        const password = registerPassword.value;
        const confirmation = confirmPassword.value;

        if (!email || !username || !password || !confirmation) {
            showSystemError("ERROR: COMPLETE ALL REGISTRATION FIELDS.");
            return;
        }

        if (!/^[a-z0-9_]{3,20}$/.test(username)) {
            showSystemError(
                "INVALID AGENT ID. USE 3–20 LETTERS, NUMBERS, OR UNDERSCORES."
            );
            return;
        }

        if (password.length < 6) {
            showSystemError(
                "PASSWORD MUST CONTAIN AT LEAST 6 CHARACTERS."
            );
            return;
        }

        if (password !== confirmation) {
            showSystemError("PASSWORDS DO NOT MATCH.");
            return;
        }

        try {
            const { data, error } =
                await cyberSupabase.auth.signUp({
                    email: email,
                    password: password,
                    options: {
                        data: {
                            username: username
                        }
                    }
                });

            if (error) throw error;

            // Supabase may require email confirmation first.
            if (data.user && !data.session) {
                showSystemError(
                    "REGISTRATION RECEIVED. CHECK YOUR EMAIL TO CONFIRM YOUR ACCOUNT."
                );
                return;
            }

            if (data.session) {
                showSystemError(
                    "AGENT REGISTRATION SUCCESSFUL. ACCESS GRANTED."
                );

                setTimeout(() => {
                    errorPanel.style.display = "none";
                    returnToMainMenu();
                }, 1200);
            }
        } catch (error) {
            console.error("Registration error:", error);

            showSystemError(
                "REGISTRATION FAILED: " + error.message
            );
        }
    });

// Log in an existing agent.
loginButton.addEventListener("click", async (event) => {
    event.preventDefault();

    if (!cyberSupabase) {
        showSystemError("ACCOUNT SERVICE OFFLINE. CONTINUE AS GUEST.");
        return;
    }

    const email = loginEmail.value.trim().toLowerCase();
    const password = document.getElementById("password").value;

    if (!email || !password) {
        showSystemError("ENTER YOUR EMAIL AND PASSWORD.");
        return;
    }

    try {
        const { data, error } =
            await cyberSupabase.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) throw error;

        console.log(
            "Authenticated agent:",
            data.user.id,
            data.user.user_metadata?.username
        );

        errorPanel.style.display = "none";

        await updateAgentUsername(data.user);

        // Show the successful login prompt.
        const username =
            data.user.user_metadata?.username ||
            data.user.email ||
            "Agent";

        showLoginSuccess(username);


    } catch (error) {
        console.error("Login error:", error);

        showSystemError(
            "AUTHENTICATION FAILED: " + error.message
        );
    }
});

// Guest mode remains available without an account.
guestButton.addEventListener("click", () => {
    console.log("Guest mode activated");
    returnToMainMenu();
});

// Keep the menu in sync with the Supabase session.
function updateAuthUI(user) {
    currentUser = user || null;

    if (loginMenuButton) {
        loginMenuButton.textContent = currentUser ? "LOGOUT" : "LOGIN";
    }

    updateAgentUsername(currentUser);
}

async function checkSavedSession() {
    if (!cyberSupabase) return;

    try {
        const { data, error } = await cyberSupabase.auth.getSession();

        if (error) throw error;

        updateAuthUI(data.session ? data.session.user : null);

        cyberSupabase.auth.onAuthStateChange((event, session) => {
            // Defer: calling Supabase inside this callback can deadlock.
            setTimeout(() => {
                updateAuthUI(session ? session.user : null);
            }, 0);
        });
    } catch (error) {
        console.error("Session check failed:", error);
    }
}

checkSavedSession();

// Press Enter inside the forms to submit them.
[loginEmail, document.getElementById("password")].forEach((input) => {
    input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            loginButton.click();
        }
    });
});

[registerEmail, registerUsername, registerPassword, confirmPassword]
    .forEach((input) => {
        input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                document.getElementById("create-account").click();
            }
        });
    });


/* =========================
   SETTINGS
   ========================= */

settingsButton.addEventListener("click", () => {
    mainMenu.style.display = "none";
    settingsPage.style.display = "flex";
});


settingsBack.addEventListener("click", () => {
    settingsPage.style.display = "none";
    mainMenu.style.display = "flex";
});


volumeSlider.addEventListener("input", () => {
    const volume = Number(volumeSlider.value);

    volumeValue.textContent = volume + "%";
    masterVolume = volume / 100;

    applyVolumes();
    saveSettings();
});


typingToggle.addEventListener("click", () => {
    typingSoundEnabled = !typingSoundEnabled;

    typingToggle.textContent =
        typingSoundEnabled ? "ON" : "OFF";

    saveSettings();
});


/* Settings are remembered between visits. */
const SETTINGS_KEY = "cyberQuests.settings.v1";

// Master volume applies to every audio source, not just the synth music.
function applyVolumes() {
    introMusic.volume = 0.17 * masterVolume;
    backstoryVideo.volume = masterVolume;

    if (musicGain) {
        musicGain.gain.value = musicVolume * masterVolume;
    }
}

function saveSettings() {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({
            volume: Math.round(masterVolume * 100),
            typing: typingSoundEnabled,
            music: musicEnabled
        }));
    } catch (error) { /* storage may be blocked; ignore */ }
}

function loadSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
        if (!saved) return;

        if (Number.isFinite(saved.volume)) {
            const volume = Math.min(100, Math.max(0, saved.volume));
            masterVolume = volume / 100;
            volumeSlider.value = volume;
            volumeValue.textContent = volume + "%";
        }
        if (typeof saved.typing === "boolean") {
            typingSoundEnabled = saved.typing;
            typingToggle.textContent = typingSoundEnabled ? "ON" : "OFF";
        }
        if (typeof saved.music === "boolean") {
            musicEnabled = saved.music;
        }
    } catch (error) { /* corrupt data; use defaults */ }
}

loadSettings();
applyVolumes();
introMusic.muted = !musicEnabled;
musicToggle.textContent = musicEnabled ? "ON" : "OFF";

musicToggle.addEventListener("click", async () => {
    if (musicEnabled) {
        musicEnabled = false;
        stopMusic();
        introMusic.muted = true;
        musicToggle.textContent = "OFF";
    } else {
        musicEnabled = true;
        introMusic.muted = false;
        musicToggle.textContent = "ON";
        await startMusic();
    }

    saveSettings();
});


/* =========================
   BUTTON SOUNDS
   ========================= */

document.addEventListener("click", (event) => {
    if (event.target.closest("button")) {
        playClickSound();
    }
});


/* =========================
   SYSTEM ERROR PANEL
   ========================= */

function showSystemError(message) {
    errorMessage.textContent = message;
    errorPanel.style.display = "block";

    playErrorSound();
}


errorDismiss.addEventListener("click", () => {
    errorPanel.style.display = "none";
});


/* =========================
   NULL INTERFERENCE
   ========================= */

function triggerNullInterference() {
    clearTimeout(nullInterferenceTimer);

    nullInterferenceTimer = setTimeout(() => {
        nullPanel.style.display = "block";

        nullMessage.textContent =
            "SYSTEM STATUS: COMPROMISED\n" +
            "A.E.G.I.S. SECURITY OVERRIDE FAILED.";

        playErrorSound();
        document.body.classList.add("glitch");

        clearTimeout(nullGlitchTimer);

        nullGlitchTimer = setTimeout(() => {
            document.body.classList.remove("glitch");

            nullMessage.textContent =
                "You still think you're in control, Agent N-07?";
        }, 600);
    }, 1500);
}


/* =========================
   INVESTIGATE NULL
   ========================= */

nullTestButton.addEventListener("click", () => {
    // Subsequent investigations.
    if (nullEventTriggered) {
        nullClickCount++;

        nullPanel.style.display = "block";

        // Unlock File 007 after five repeat investigations.
        if (nullClickCount >= 5 && !classifiedUnlocked) {
            classifiedUnlocked = true;

            classifiedPanel.style.display = "none";
            nullMessage.textContent = nullSecretMessage;

            openClassified.style.display = "inline-block";

            playErrorSound();
            return;
        }

        const responseIndex = Math.min(
            nullClickCount - 1,
            nullResponses.length - 1
        );

        if (Math.random() < 0.35) {
            nullMessage.textContent =
                "SIGNAL CORRUPTED... DON'T TRUST A.E.G.I.S.";

            document.body.classList.add("glitch");

            setTimeout(() => {
                document.body.classList.remove("glitch");
                nullMessage.textContent = nullResponses[responseIndex];
            }, 700);
        } else {
            nullMessage.textContent = nullResponses[responseIndex];
        }

        playErrorSound();
        return;
    }

    // First contact with NULL.
    nullEventTriggered = true;

    document.body.classList.add("glitch");

    setTimeout(() => {
        document.body.classList.remove("glitch");
    }, 600);

    showSystemError("UNKNOWN PROCESS DETECTED. SOURCE: NULL");

    nullPanel.style.display = "block";
    nullMessage.textContent = "";

    const firstNullMessage =
        "You call this system secure? I've been here longer than you, Agent N-07.";

    let characterIndex = 0;

    clearInterval(nullTypingTimer);

    nullTypingTimer = setInterval(() => {
        if (characterIndex >= firstNullMessage.length) {
            clearInterval(nullTypingTimer);
            return;
        }

        nullMessage.textContent += firstNullMessage[characterIndex];
        characterIndex++;
    }, 35);

    nullTestButton.textContent = "ANOMALY DETECTED";

    triggerNullInterference();
});


/* =========================
   CLASSIFIED FILE 007
   ========================= */

classifiedClose.addEventListener("click", () => {
    classifiedPanel.style.display = "none";
});


openClassified.addEventListener("click", () => {
    if (!classifiedUnlocked) {
        showSystemError("ACCESS DENIED: FILE 007 IS LOCKED");
        return;
    }

    classifiedPanel.style.display = "block";
});


/* =========================
   INITIAL VISIBILITY
   ========================= */

openClassified.style.display = "none";
classifiedPanel.style.display = "none";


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

/* ==========================================
   CYBER QUESTS — RPG DIALOGUE SYSTEM
   ========================================== */

const dialogueScene = document.getElementById("dialogue-scene");
const characterPortrait = document.getElementById("character-portrait");
const characterName = document.getElementById("character-name");
const dialogueText = document.getElementById("dialogue-text");
const dialoguePrompt = document.getElementById("dialogue-prompt");

const storyDialogue = [
    {
        name: "A.E.G.I.S.",
        portrait: "A.E.G.I.S.",
        text: "Agent N-07, do you read me?"
    },
    {
        name: "A.E.G.I.S.",
        portrait: "A.E.G.I.S.",
        text: "An unknown signal has appeared inside the NEXUS network."
    },
    {
        name: "AGENT N-07",
        portrait: "N-07",
        text: "What's the source?"
    },
    {
        name: "A.E.G.I.S.",
        portrait: "A.E.G.I.S.",
        text: "Unknown. The signal is rewriting our security logs. Trace its origin."
    }
];

let activeDialogueLines = storyDialogue;
let dialogueFinishCallback = null;
let dialogueIndex = 0;
let dialogueTyping = false;
let dialogueTimer = null;
let dialogueCharIndex = 0;

function startDialogue(lines = storyDialogue, onFinish = null) {
    if (!dialogueScene) return;

    activeDialogueLines = lines;
    dialogueFinishCallback = onFinish;
    dialogueIndex = 0;
    dialogueScene.style.display = "block";
    showDialogueLine();
}

function showDialogueLine() {
    if (dialogueIndex >= activeDialogueLines.length) {
        finishDialogue();
        return;
    }

    const line = activeDialogueLines[dialogueIndex];

    characterName.textContent = line.name;
    characterPortrait.textContent = line.portrait;
    dialogueText.textContent = "";
    dialoguePrompt.textContent = "CLICK OR PRESS SPACE ▼";

    dialogueCharIndex = 0;
    dialogueTyping = true;

    typeDialogueCharacter(line.text);
}

function typeDialogueCharacter(text) {
    if (dialogueCharIndex < text.length) {
        dialogueText.textContent += text[dialogueCharIndex];
        dialogueCharIndex++;

        dialogueTimer = setTimeout(() => {
            typeDialogueCharacter(text);
        }, 28);
    } else {
        dialogueTyping = false;
    }
}

function advanceDialogue() {
    if (dialogueScene.style.display === "none") return;

    // First press: reveal the entire current sentence.
    if (dialogueTyping) {
        clearTimeout(dialogueTimer);
        dialogueText.textContent = activeDialogueLines[dialogueIndex].text;
        dialogueTyping = false;
        return;
    }

    // Next press: move to the next sentence.
    dialogueIndex++;
    showDialogueLine();
}

function finishDialogue() {
    dialogueScene.style.display = "none";

    if (typeof dialogueFinishCallback === "function") {
        const callback = dialogueFinishCallback;
        dialogueFinishCallback = null;
        callback();
        return;
    }

    const missionScreen = document.getElementById("mission-screen");
    if (missionScreen) missionScreen.style.display = "block";
}

dialogueScene.addEventListener("click", advanceDialogue);

document.addEventListener("keydown", (event) => {
    if (
        event.code === "Space" ||
        event.code === "Enter"
    ) {
        if (dialogueScene.style.display !== "none") {
            event.preventDefault();
            if (!event.repeat) advanceDialogue();
        }
    }
});

/* ==========================================
   CYBER QUESTS — PUZZLE 1: THE SIGNAL
   Hybrid investigation: evidence + decoding + deduction
   ========================================== */

/* ==========================================
   NULL — CHAPTER 1 PUZZLE INTERFERENCE
   Fair-play rule: interference can mislead, but
   the player can always recover the real evidence.
   ========================================== */
const missionScreen = document.getElementById("mission-screen");
let nullPuzzleSeen = false;
let nullForgedLogShown = false;
let nullOriginalLogRestored = false;
let nullFinalInterruptShown = false;

function ensureNullPuzzleOverlay() {
    let overlay = document.getElementById("null-puzzle-overlay");
    if (overlay) return overlay;
    overlay = document.createElement("section");
    overlay.id = "null-puzzle-overlay";
    overlay.className = "null-puzzle-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-live", "assertive");
    overlay.innerHTML = `
        <div class="null-puzzle-card">
            <div class="null-puzzle-tag">// UNAUTHORIZED PROCESS</div>
            <div class="null-puzzle-name">NULL</div>
            <p id="null-puzzle-text"></p>
            <div class="null-puzzle-actions" id="null-puzzle-actions"></div>
        </div>`;
    missionScreen.appendChild(overlay);
    return overlay;
}

function showNullPuzzleMessage(message, actions = [{label:"DISMISS", action: () => closeNullPuzzleMessage()}]) {
    const overlay = ensureNullPuzzleOverlay();
    overlay.querySelector("#null-puzzle-text").textContent = message;
    const actionsBox = overlay.querySelector("#null-puzzle-actions");
    actionsBox.replaceChildren();
    actions.forEach(({label, action}) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", action);
        actionsBox.appendChild(button);
    });
    overlay.classList.add("active");
    document.body.classList.add("null-interference-glitch");
    window.setTimeout(() => document.body.classList.remove("null-interference-glitch"), 550);
}

function closeNullPuzzleMessage() {
    const overlay = document.getElementById("null-puzzle-overlay");
    if (overlay) overlay.classList.remove("active");
}

function introduceNullToPuzzle() {
    if (nullPuzzleSeen) return;
    nullPuzzleSeen = true;
    showNullPuzzleMessage("You keep opening doors that were closed for a reason, Agent N-07. I can see every file you touch.");
}

function restoreOriginalAccessLog() {
    nullOriginalLogRestored = true;
    const clue = signalClues.find(item => item.id === "beta");
    if (clueDisplay && clue) {
        clueDisplay.textContent = `${clue.title}\n\n${clue.text}\n\n[FORENSIC NOTE] The forged copy failed its checksum. Original record restored.`;
    }
    const restoreButton = document.getElementById("null-restore-log");
    if (restoreButton) restoreButton.textContent = "ORIGINAL LOG RESTORED";
    closeNullPuzzleMessage();
    showNullPuzzleMessage("You found the checksum mismatch. Clever. But the next file won't be so easy.");
}

const signalClues = [
    {
        id: "alpha", buttonId: "terminal-alpha", statusId: "alpha-status",
        title: "TRACE ANALYZER // EVIDENCE 01",
        text: "ROUTE REPORT\n\nOrigin: NEXUS NODE 07\nExternal ingress: NONE\nFirewall status: INTACT\n\nThe signal appears to have been generated from inside this facility. No outside connection is recorded."
    },
    {
        id: "beta", buttonId: "terminal-beta", statusId: "beta-status",
        title: "ACCESS AUDIT // EVIDENCE 02",
        text: "IDENTITY REPORT\n\n02:14:08 — ROOT credential accepted\n02:14:09 — Security log altered\n02:14:10 — Session marked: AGENT N-07\n\nBut the facility's location record places Agent N-07 inside the isolated archive vault at 02:14. The records contradict each other."
    },
    {
        id: "gamma", buttonId: "terminal-gamma", statusId: "gamma-status",
        title: "PACKET RECOVERY // EVIDENCE 03",
        text: "DAMAGED PACKET RESTORED\n\nSignature: ROOT-CERTIFICATE\nPayload format: HEX / ASCII\nPayload: 4E 55 4C 4C\n\nA valid certificate was used, but the access record may not prove who was actually at the terminal."
    }
];

const recoveredClues = new Set();
const clueCounter = document.getElementById("clue-counter");
const clueDisplay = document.getElementById("clue-display");
const decodePanel = document.getElementById("decode-panel");
const deductionPanel = document.getElementById("deduction-panel");
const decodeAnswer = document.getElementById("decode-answer");
const decodeFeedback = document.getElementById("decode-feedback");
const checkDecodeButton = document.getElementById("check-decode");
const submitDeductionButton = document.getElementById("submit-deduction");
const unlockSignalButton = document.getElementById("unlock-signal");
let packetDecoded = false;
let deductionCorrect = false;

function updateSignalProgress() {
    if (clueCounter) clueCounter.textContent = `EVIDENCE RECOVERED: ${recoveredClues.size} / 3`;
    if (recoveredClues.size === signalClues.length && decodePanel) {
        decodePanel.hidden = false;
        if (clueDisplay) clueDisplay.textContent = "ALL THREE RECORDS RECOVERED. Compare their details, then decode the packet below.";
        if (!nullFinalInterruptShown) {
            nullFinalInterruptShown = true;
            showNullPuzzleMessage("STOP. That packet is not meant for you. Close this investigation and forget what you saw.", [
                {label:"IGNORE NULL — CONTINUE", action: closeNullPuzzleMessage}
            ]);
        }
    }
}

function investigateTerminal(clue) {
    const button = document.getElementById(clue.buttonId);
    const status = document.getElementById(clue.statusId);
    if (!button || !status || !clueDisplay) return;
    if (!nullPuzzleSeen) introduceNullToPuzzle();
    if (clue.id === "beta" && !nullOriginalLogRestored) {
        clueDisplay.textContent = `${clue.title}\n\nFORGED COPY — CHECKSUM: INVALID\n\n02:14:08 — ROOT credential accepted\n02:14:09 — Agent N-07 logged in from EXTERNAL GATEWAY\n02:14:10 — Firewall override successful\n\n[WARNING] This record conflicts with TRACE ANALYZER: no external ingress was recorded. The checksum is invalid. Find a way to recover the original.`;
        if (!nullForgedLogShown) {
            nullForgedLogShown = true;
            showNullPuzzleMessage("I fixed your little investigation. The evidence now says what I want it to say.", [
                {label:"RESTORE ORIGINAL LOG", action: restoreOriginalAccessLog},
                {label:"CLOSE", action: closeNullPuzzleMessage}
            ]);
        }
    } else {
        clueDisplay.textContent = `${clue.title}\n\n${clue.text}`;
    }
    if (!recoveredClues.has(clue.id)) {
        recoveredClues.add(clue.id);
        button.classList.add("collected");
        status.textContent = "EVIDENCE RECOVERED";
        updateSignalProgress();
    }
}

signalClues.forEach((clue) => {
    const button = document.getElementById(clue.buttonId);
    if (button) button.addEventListener("click", () => investigateTerminal(clue));
});

if (checkDecodeButton) {
    checkDecodeButton.addEventListener("click", () => {
        const answer = (decodeAnswer?.value || "").trim().toUpperCase();
        if (answer === "NULL") {
            packetDecoded = true;
            decodeFeedback.textContent = "PAYLOAD DECODED: NULL. The label is a process name, not proof of a person's identity.";
            decodeFeedback.classList.add("success");
            deductionPanel.hidden = false;
            decodeAnswer.disabled = true;
            checkDecodeButton.disabled = true;
        } else {
            decodeFeedback.textContent = "UNRECOGNIZED OUTPUT. Convert each hexadecimal byte into its ASCII character.";
            decodeFeedback.classList.remove("success");
        }
    });
}

if (decodeAnswer) {
    decodeAnswer.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            checkDecodeButton.click();
        }
    });
}

const deductionChoices = document.querySelectorAll('input[name="signal-deduction"]');
deductionChoices.forEach((choice) => {
    choice.addEventListener("change", () => {
        if (submitDeductionButton) submitDeductionButton.disabled = false;
    });
});

if (submitDeductionButton) {
    submitDeductionButton.addEventListener("click", () => {
        const selected = document.querySelector('input[name="signal-deduction"]:checked');
        const feedback = document.getElementById("deduction-feedback");
        if (!selected || !packetDecoded || !feedback) return;
        if (selected.value === "clone") {
            deductionCorrect = true;
            feedback.textContent = "CONCLUSION ACCEPTED. The firewall shows no outside entry, while the location records contradict the N-07 session. The strongest explanation is credential impersonation.";
            feedback.classList.add("success");
            unlockSignalButton.disabled = false;
            unlockSignalButton.textContent = "CONFIRM INVESTIGATION FINDINGS";
        } else {
            deductionCorrect = false;
            feedback.textContent = "THE EVIDENCE DOES NOT SUPPORT THAT CONCLUSION. Recheck the firewall report and the conflicting 02:14 location records.";
            feedback.classList.remove("success");
            unlockSignalButton.disabled = true;
        }
    });
}

if (unlockSignalButton) {
    unlockSignalButton.addEventListener("click", () => {
        if (recoveredClues.size !== signalClues.length || !packetDecoded || !deductionCorrect) return;
        document.getElementById("mission-screen").style.display = "none";
        const completionScreen = document.getElementById("completion-screen");
        if (completionScreen) completionScreen.style.display = "flex";
        writeSave(1);
    });
}

const continueChapterButton =
    document.getElementById("continue-chapter-button");

if (continueChapterButton) {
    continueChapterButton.addEventListener("click", startChapter2);
}

/* ==========================================
   CHAPTER 2 — THE INTRUDER
   ========================================== */

const intruderDialogue = [
    { name: "A.E.G.I.S.", portrait: "A.E.G.I.S.", text: "Agent N-07. We have a second breach. This one is not hiding." },
    { name: "AGENT N-07", portrait: "N-07", text: "Where did it enter?" },
    { name: "A.E.G.I.S.", portrait: "A.E.G.I.S.", text: "Three security records disagree. One of them has been altered." },
    { name: "NULL", portrait: "NULL", text: "You found my first footprint. Did you think I would stop there?" },
    { name: "AGENT N-07", portrait: "N-07", text: "You're inside the security system." },
    { name: "NULL", portrait: "NULL", text: "Inside? Agent... I used the door you left open." }
];

function startChapter2() {
    const completion = document.getElementById("completion-screen");
    if (completion) completion.style.display = "none";
    startDialogue(intruderDialogue, () => {
        const screen = document.getElementById("intruder-screen");
        if (screen) screen.style.display = "block";
    });
}

const intruderEvidence = [
    {
        id: "door",
        title: "ACCESS GATE // 02:14:08",
        text: "A security gate opened using AGENT N-07's access token. The physical gate sensor reports no one was present."
    },
    {
        id: "power",
        title: "POWER GRID // 02:13:51",
        text: "The maintenance corridor camera and motion sensors were disabled 17 seconds before the gate opened."
    },
    {
        id: "token",
        title: "TOKEN AUDIT // 02:14:08",
        text: "The access token carries N-07's ID, but its encryption signature is a perfect mirror — not the original agent key."
    }
];

const intruderFound = new Set();
const intruderEvidenceBox = document.getElementById("intruder-evidence-display");
const intruderCount = document.getElementById("intruder-counter");
const intruderAnalyze = document.getElementById("analyze-intruder");

intruderEvidence.forEach((item) => {
    const button = document.getElementById(`evidence-${item.id}`);
    if (!button) return;
    button.addEventListener("click", () => {
        intruderEvidenceBox.textContent = `${item.title}\n\n${item.text}`;
        if (!intruderFound.has(item.id)) {
            intruderFound.add(item.id);
            button.classList.add("collected");
            button.querySelector("small").textContent = "RECORD EXTRACTED";
            intruderCount.textContent = `RECORDS EXTRACTED: ${intruderFound.size} / 3`;
        }
        if (intruderFound.size === 3) {
            intruderAnalyze.disabled = false;
            intruderEvidenceBox.textContent += "\n\nALL RECORDS EXTRACTED. IDENTIFY THE INTRUDER.";
        }
    });
});

if (intruderAnalyze) {
    intruderAnalyze.addEventListener("click", () => {
        if (intruderFound.size !== 3) return;
        document.getElementById("intruder-analysis").style.display = "block";
        intruderAnalyze.style.display = "none";
    });
}

document.querySelectorAll("[data-intruder-answer]").forEach((button) => {
    button.addEventListener("click", () => {
        const feedback = document.getElementById("intruder-feedback");
        if (button.dataset.intruderAnswer === "null") {
            feedback.textContent = "IDENTITY CONFIRMED: NULL used a mirrored copy of N-07's credentials. The real agent key remains secure.";
            feedback.className = "intruder-feedback correct";
            document.getElementById("intruder-complete").style.display = "block";
            document.querySelectorAll("[data-intruder-answer]").forEach((choice) => choice.disabled = true);
        } else {
            feedback.textContent = "CONCLUSION REJECTED. The evidence does not support this identity. Re-check the three records.";
            feedback.className = "intruder-feedback wrong";
        }
    });
});

const intruderContinue = document.getElementById("intruder-continue");
if (intruderContinue) {
    intruderContinue.addEventListener("click", () => {
        document.getElementById("intruder-screen").style.display = "none";
        document.getElementById("intruder-complete").style.display = "none";
        document.getElementById("intruder-analysis").style.display = "none";
        writeSave(2);
        startChapter3();
    });
}


function showLoginSuccess(username) {
    const prompt = document.getElementById("login-success");
    const message = prompt.querySelector(".success-message");

    message.textContent = `Welcome back, ${username}.`;
    prompt.classList.add("show");
}

document.getElementById("success-continue").addEventListener("click", () => {
    document.getElementById("login-success").classList.remove("show");

    returnToMainMenu();
});


/* ==========================================
   CHAPTER 3 — THE FALSE TRAIL / ARCHIVE MAZE
   ========================================== */
const falseTrailDialogue = [
    { name: "A.E.G.I.S.", portrait: "A.E.G.I.S.", text: "The credential trail ends beneath the old archive. There is a directory here that does not appear on any official map." },
    { name: "AGENT N-07", portrait: "N-07", text: "A hidden directory? Why seal it?" },
    { name: "A.E.G.I.S.", portrait: "A.E.G.I.S.", text: "The archive has been reorganized into a maze. Reach the vault and recover whatever was hidden inside." },
    { name: "NULL", portrait: "NULL", text: "I would turn back, Agent. Some files are better left buried. And you... are very easy to mislead." }
];

const archiveMazeMap = [
"###############",
"#S....#.......#",
"#.##..#.#####.#",
"#....##.....#.#",
"####....###.#.#",
"#......#...#..#",
"#.######.#.####",
"#........#....#",
"#.##########..#",
"#............E#",
"###############"
];
let mazePlayer = { x: 1, y: 1 };
let mazeMoves = 0;
let mazeUnlocked = false;
let mazeInterferenceShown = false;

function startChapter3() {
    const chapter2 = document.getElementById("intruder-screen");
    if (chapter2) chapter2.style.display = "none";
    startDialogue(falseTrailDialogue, () => {
        const screen = document.getElementById("false-trail-screen");
        if (screen) screen.style.display = "block";
        renderArchiveMaze();
    });
}

function renderArchiveMaze() {
    const board = document.getElementById("archive-maze");
    if (!board || mazeUnlocked) return;
    board.innerHTML = "";
    archiveMazeMap.forEach((row, y) => {
        [...row].forEach((cell, x) => {
            const tile = document.createElement("div");
            tile.className = "maze-cell";
            tile.setAttribute("role", "gridcell");
            if (cell === "#") tile.classList.add("wall");
            if (cell === "E") tile.classList.add("exit");
            if (mazePlayer.x === x && mazePlayer.y === y) tile.classList.add("player");
            board.appendChild(tile);
        });
    });
    const pos = document.getElementById("maze-position");
    if (pos) pos.textContent = `X: ${String(mazePlayer.x).padStart(2,"0")} // Y: ${String(mazePlayer.y).padStart(2,"0")} // MOVES: ${mazeMoves}`;
}

function moveArchivePlayer(direction) {
    if (mazeUnlocked) return;
    const vectors = { up:[0,-1], down:[0,1], left:[-1,0], right:[1,0] };
    const vector = vectors[direction];
    if (!vector) return;
    const nextX = mazePlayer.x + vector[0];
    const nextY = mazePlayer.y + vector[1];
    if (!archiveMazeMap[nextY] || archiveMazeMap[nextY][nextX] === "#" || !archiveMazeMap[nextY][nextX]) return;
    mazePlayer = { x:nextX, y:nextY };
    mazeMoves++;
    renderArchiveMaze();
    if (mazeMoves === 5 && !mazeInterferenceShown) {
        mazeInterferenceShown = true;
        const warning = document.getElementById("null-maze-warning");
        warning.textContent = "NULL // I moved the archive map while you were reading it. Or did I? The walls haven't changed. Keep going.";
        document.body.classList.add("null-interference-glitch");
        window.setTimeout(() => document.body.classList.remove("null-interference-glitch"), 550);
    }
    if (archiveMazeMap[nextY][nextX] === "E") unlockSecretFile();
}

function unlockSecretFile() {
    if (mazeUnlocked) return;
    mazeUnlocked = true;
    const status = document.getElementById("maze-status");
    if (status) status.textContent = "LOCATION: VAULT-0 // FILE: RECOVERED";
    document.getElementById("archive-maze").innerHTML = '<div class="maze-vault-open">VAULT ACCESS GRANTED</div>';
    const file = document.getElementById("secret-file");
    if (file) file.hidden = false;
    const warning = document.getElementById("null-maze-warning");
    warning.textContent = "NULL // You found it. That file was sealed for a reason. Now ask yourself why A.E.G.I.S. lied.";
}

document.addEventListener("keydown", (event) => {
    const screen = document.getElementById("false-trail-screen");
    if (!screen || screen.style.display === "none" || mazeUnlocked) return;
    const keys = { ArrowUp:"up", w:"up", W:"up", ArrowDown:"down", s:"down", S:"down", ArrowLeft:"left", a:"left", A:"left", ArrowRight:"right", d:"right", D:"right" };
    const direction = keys[event.key];
    if (direction) { event.preventDefault(); moveArchivePlayer(direction); }
});

document.querySelectorAll("[data-maze-move]").forEach((button) => {
    button.addEventListener("click", () => moveArchivePlayer(button.dataset.mazeMove));
});

const falseTrailContinue = document.getElementById("false-trail-continue");
if (falseTrailContinue) {
    falseTrailContinue.addEventListener("click", () => {
        document.getElementById("false-trail-screen").style.display = "none";
        writeSave(3);
        document.getElementById("end-moves").textContent = mazeMoves;
        document.getElementById("chapter-end-screen").style.display = "flex";
    });
}


/* ==========================================
   NEW GAME / CONTINUE: RESET CHAPTER STATE
   Without this, replaying in one session kept
   old evidence, a solved maze and disabled inputs.
   ========================================== */

function resetGameState() {
    // ----- Chapter 1 -----
    recoveredClues.clear();
    signalClues.forEach((clue) => {
        const button = document.getElementById(clue.buttonId);
        const status = document.getElementById(clue.statusId);
        if (button) button.classList.remove("collected");
        if (status) status.textContent = "NOT INVESTIGATED";
    });

    nullPuzzleSeen = false;
    nullForgedLogShown = false;
    nullOriginalLogRestored = false;
    nullFinalInterruptShown = false;
    packetDecoded = false;
    deductionCorrect = false;
    closeNullPuzzleMessage();

    if (clueCounter) clueCounter.textContent = "EVIDENCE RECOVERED: 0 / 3";
    if (clueDisplay) {
        clueDisplay.textContent =
            "Select a terminal to inspect its evidence. You can revisit terminals at any time.";
    }

    decodePanel.hidden = true;
    deductionPanel.hidden = true;
    decodeAnswer.value = "";
    decodeAnswer.disabled = false;
    checkDecodeButton.disabled = false;
    decodeFeedback.textContent = "Awaiting decoded payload...";
    decodeFeedback.classList.remove("success");

    deductionChoices.forEach((choice) => { choice.checked = false; });
    submitDeductionButton.disabled = true;

    const deductionFeedback = document.getElementById("deduction-feedback");
    deductionFeedback.textContent = "";
    deductionFeedback.classList.remove("success");

    unlockSignalButton.disabled = true;
    unlockSignalButton.textContent = "INVESTIGATION INCOMPLETE";

    // ----- Chapter 2 -----
    intruderFound.clear();
    intruderEvidence.forEach((item) => {
        const button = document.getElementById(`evidence-${item.id}`);
        if (!button) return;
        button.classList.remove("collected");
        button.querySelector("small").textContent = "NOT EXTRACTED";
    });

    intruderCount.textContent = "RECORDS EXTRACTED: 0 / 3";
    intruderEvidenceBox.textContent = "Select a security record to inspect it.";
    intruderAnalyze.disabled = true;
    intruderAnalyze.style.display = "";

    document.getElementById("intruder-analysis").style.display = "none";
    document.getElementById("intruder-complete").style.display = "none";

    const intruderFeedback = document.getElementById("intruder-feedback");
    intruderFeedback.textContent = "";
    intruderFeedback.className = "intruder-feedback";

    document.querySelectorAll("[data-intruder-answer]").forEach((choice) => {
        choice.disabled = false;
    });

    // ----- Chapter 3 -----
    mazePlayer = { x: 1, y: 1 };
    mazeMoves = 0;
    mazeUnlocked = false;
    mazeInterferenceShown = false;

    document.getElementById("secret-file").hidden = true;
    document.getElementById("maze-status").textContent =
        "LOCATION: ARCHIVE ENTRANCE // FILE: LOCKED";
    document.getElementById("null-maze-warning").textContent =
        "NULL // You really think the archive wants you here?";
}
