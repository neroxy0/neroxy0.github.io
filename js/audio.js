/* Cyber Quests audio: your original synth/music code, plus new SFX for NULL and dialogue. */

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
        let finished = false;

        function finish() {
            if (finished) return;
            finished = true;
            introMusic.pause();
            introMusic.currentTime = 0;
            introMusic.volume = startVolume;
            resolve();
        }

        function fadeStep(now) {
            if (finished) return;

            const progress = Math.min(
                (now - startTime) / duration,
                1
            );

            introMusic.volume = startVolume * (1 - progress);

            if (progress < 1) {
                requestAnimationFrame(fadeStep);
            } else {
                finish();
            }
        }

        requestAnimationFrame(fadeStep);

        // requestAnimationFrame stops in background tabs, which would freeze
        // the intro on a black screen. This timer guarantees we move on.
        setTimeout(finish, duration + 300);
    });
}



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

/* =========================
   MUSIC ENGINE: one synthesised theme per place
   =========================
   musicGain is the master bus. Every theme gets its own bus that is
   cross-faded in when the game moves to a new screen, environment or chapter.

   Themes:  menu · env_server / env_archive / env_void / env_core / env_vault (story scenes)
            puzzle1 … puzzle5 (chapters) · results · ending
   Add a theme by adding one entry to MUSIC_THEMES. */

let musicTimers = [];
let musicOneShots = [];
let musicStep = 0;
let musicBus = null;              // the theme that is currently audible
let musicThemeName = null;
let musicWanted = "menu";         // what the game last asked for (applied once audio is running)

/* ---- scales and helpers ---- */
const SCALES = {
    minor:  [0, 2, 3, 5, 7, 8, 10],
    phryg:  [0, 1, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    whole:  [0, 2, 4, 6, 8, 10],
    pent:   [0, 3, 5, 7, 10],
    majpent:[0, 2, 4, 7, 9]
};
const degHz = (root, scale, d) => {
    const n = SCALES[scale].length;
    const oct = Math.floor(d / n);
    return root * Math.pow(2, (SCALES[scale][((d % n) + n) % n] + 12 * oct) / 12);
};

/* A theme = continuous drones + a step sequencer.
   drones: [frequency, wave, level, filter cutoff]
   hits(step) returns notes: [frequency, seconds, volume, wave, pan(-1..1)?] */
const MUSIC_THEMES = {
    /* the original main-menu soundtrack */
    menu: {
        stepMs: 250,
        drones: [[55, "sawtooth", 0.12, 150], [82.41, "sawtooth", 0.055, 220], [110, "triangle", 0.10, 650],
                 [164.81, "sine", 0.08, 900], [220, "sawtooth", 0.025, 450, true], [329.63, "triangle", 0.018, 700, true]],
        hits(step) {
            const s = step % 16, out = [];
            if (s % 4 === 0) out.push([90, 0.38, 0.65, "sine"]);
            if (s % 4 === 2) out.push([65, 0.22, 0.30, "triangle"]);
            if (s === 4 || s === 12) out.push([440, 0.16, 0.12, "triangle"], [660, 0.20, 0.06, "sine"]);
            if (s === 7 || s === 15) out.push([880, 0.12, 0.045, "sine"]);
            return out;
        }
    },

    /* ---- story scenes: slow, ambient, no drums ---- */
    env_server: {   // humming server room
        stepMs: 320,
        drones: [[55, "sawtooth", 0.07, 120], [110, "triangle", 0.06, 400], [165, "sine", 0.04, 700, true]],
        hits(step) {
            const s = step % 32, out = [];
            if (s === 0) out.push([degHz(110, "minor", 0), 2.4, 0.10, "sine"]);
            if (s === 12) out.push([degHz(110, "minor", 4), 2.2, 0.08, "sine"]);
            if (s === 22) out.push([degHz(220, "minor", 2), 1.6, 0.05, "triangle"]);
            if (s % 8 === 4) out.push([2400, 0.04, 0.012, "square"]);      // faint disk ticks
            return out;
        }
    },
    env_archive: {  // cold dusty memory vault
        stepMs: 420,
        drones: [[65.4, "triangle", 0.08, 300], [98, "sine", 0.06, 500], [196, "sine", 0.025, 900, true]],
        hits(step) {
            const s = step % 24, out = [];
            const bell = { 0: 0, 5: 3, 11: 2, 16: 5, 20: 1 }[s];
            if (bell !== undefined) out.push([degHz(261.6, "whole", bell), 3.0, 0.07, "sine"], [degHz(261.6, "whole", bell) * 2.01, 2.0, 0.02, "sine"]);
            return out;
        }
    },
    env_void: {     // empty space outside the game
        stepMs: 500,
        drones: [[55, "sawtooth", 0.06, 110], [55.9, "sawtooth", 0.06, 110], [27.5, "sine", 0.10, 80]],
        hits(step) {
            const s = step % 16, out = [];
            if (s === 0) out.push([48, 0.5, 0.40, "sine"]);
            if (s === 1) out.push([48, 0.5, 0.25, "sine"]);                // slow heartbeat
            if (Math.random() < 0.10) out.push([degHz(440, "whole", Math.floor(Math.random() * 6)), 0.5, 0.025, "sine", Math.random() * 2 - 1]);
            return out;
        }
    },
    env_core: {     // A.E.G.I.S. core: heavy and ominous
        stepMs: 350,
        drones: [[41.2, "sawtooth", 0.10, 130], [61.7, "sawtooth", 0.04, 200], [123.5, "triangle", 0.05, 500, true], [185, "sine", 0.03, 800, true]],
        hits(step) {
            const s = step % 16, out = [];
            if (s === 0) out.push([60, 0.9, 0.55, "sine"]);
            if (s === 8) out.push([degHz(123.5, "phryg", 1), 2.4, 0.07, "triangle"]);
            if (s === 12) out.push([degHz(246.9, "phryg", 4), 1.8, 0.04, "sine"]);
            return out;
        }
    },
    env_vault: {    // Voss's sealed vault: low, dignified, lonely
        stepMs: 520,
        drones: [[73.4, "triangle", 0.07, 350], [110, "sine", 0.05, 600], [138.6, "sine", 0.03, 700, true]],
        hits(step) {
            const s = step % 16, out = [];
            if (s === 0) out.push([degHz(146.8, "minor", 0), 3.0, 0.08, "sine"]);
            if (s === 6) out.push([degHz(146.8, "minor", 2), 2.6, 0.06, "sine"]);
            if (s === 10) out.push([degHz(146.8, "minor", 4), 3.2, 0.06, "triangle"]);
            return out;
        }
    },

    /* ---- chapters: each puzzle has its own rhythm ---- */
    puzzle1: {      // forensic console: steady, investigative
        stepMs: 190,
        drones: [[73.4, "sawtooth", 0.05, 160], [110, "triangle", 0.045, 500, true]],
        hits(step) {
            const s = step % 16, out = [];
            const bass = { 0: 0, 3: 0, 6: 1, 10: 0, 12: 3, 14: 1 }[s];
            if (bass !== undefined) out.push([degHz(73.4, "phryg", bass), 0.26, 0.26, "triangle"]);
            if (s % 4 === 0) out.push([70, 0.20, 0.30, "sine"]);
            if (s % 2 === 1) out.push([2200, 0.03, 0.02, "square"]);
            if (s === 8) out.push([degHz(293.7, "phryg", 4), 0.5, 0.05, "sine"]);
            return out;
        }
    },
    puzzle2: {      // the mirror: one arpeggio up on the left, its reflection down on the right
        stepMs: 210,
        drones: [[55, "triangle", 0.07, 250], [110, "sine", 0.04, 600]],
        hits(step) {
            const up = [0, 2, 4, 7, 9, 7, 4, 2], s = step % 8, out = [];
            out.push([degHz(220, "dorian", up[s]), 0.22, 0.10, "triangle", -0.7]);
            out.push([degHz(220, "dorian", up[7 - s]), 0.22, 0.10, "triangle", 0.7]);
            if (step % 8 === 0) out.push([degHz(55, "dorian", 0), 0.5, 0.30, "sine"]);
            if (step % 8 === 4) out.push([degHz(55, "dorian", 4), 0.4, 0.2, "sine"]);
            return out;
        }
    },
    puzzle3: {      // false trail: sparse and wary; the beat falls in threes like the gates flip
        stepMs: 330,
        drones: [[65.4, "sawtooth", 0.04, 140], [98, "triangle", 0.04, 400], [130.8, "sine", 0.03, 650, true]],
        hits(step) {
            const s = step % 6, out = [];
            if (s === 0) out.push([80, 0.35, 0.40, "sine"], [degHz(261.6, "whole", 0), 0.9, 0.06, "sine"]);
            if (s === 3) out.push([60, 0.30, 0.30, "sine"], [degHz(261.6, "whole", 3), 0.9, 0.05, "sine"]);
            if (step % 24 === 13) out.push([degHz(523.2, "whole", 5), 1.4, 0.04, "sine", 0.5]);
            return out;
        }
    },
    puzzle4: {      // the fourth wall: unsettling, detuned, glitchy
        stepMs: 240,
        drones: [[55, "sawtooth", 0.055, 120], [58, "sawtooth", 0.05, 120], [220, "sine", 0.02, 800, true]],
        hits(step) {
            const s = step % 16, out = [];
            if (s === 0 || s === 6) out.push([52, 0.45, 0.40, "sine"]);
            if (Math.random() < 0.18) out.push([degHz(880, "whole", Math.floor(Math.random() * 6)), 0.06, 0.04, "square", Math.random() * 2 - 1]);
            if (s === 10) out.push([degHz(110, "phryg", 1), 1.2, 0.07, "sawtooth"]);
            return out;
        }
    },
    puzzle5: {      // last command: fast, driving, urgent
        stepMs: 125,
        drones: [[49, "sawtooth", 0.08, 220], [98, "sawtooth", 0.03, 400, true]],
        hits(step) {
            const s = step % 16, out = [];
            if (s % 4 === 0) out.push([95, 0.2, 0.7, "sine"]);
            if (s % 2 === 0) out.push([degHz(49, "phryg", [0, 0, 3, 0, 5, 0, 3, 1][(s / 2) % 8]), 0.12, 0.28, "sawtooth"]);
            if (s === 4 || s === 12) out.push([180, 0.07, 0.10, "square"]);
            out.push([degHz(392, "phryg", [0, 2, 4, 5, 7, 5, 4, 2][s % 8]), 0.09, 0.045, "triangle", (s % 2) ? 0.5 : -0.5]);
            return out;
        }
    },

    /* ---- after a chapter / at the end ---- */
    results: {      // debrief: calmer, a little hope
        stepMs: 230,
        drones: [[65.4, "triangle", 0.07, 300], [130.8, "sine", 0.05, 700, true]],
        hits(step) {
            const s = step % 16, out = [];
            if (s % 4 === 0) out.push([degHz(130.8, "majpent", [0, 2, 4, 3][(s / 4) % 4]), 0.9, 0.10, "triangle"]);
            if (s % 2 === 0) out.push([degHz(523.2, "majpent", [0, 1, 2, 3, 4, 3, 2, 1][(s / 2) % 8]), 0.3, 0.05, "sine", 0.3]);
            return out;
        }
    },
    ending: {       // credits-quiet pads
        stepMs: 600,
        drones: [[98, "triangle", 0.07, 400], [147, "sine", 0.05, 600], [196, "sine", 0.035, 800, true]],
        hits(step) {
            const s = step % 16, out = [];
            if (s === 0) out.push([degHz(196, "minor", 0), 4.0, 0.08, "sine"]);
            if (s === 5) out.push([degHz(196, "minor", 2), 3.5, 0.06, "sine"]);
            if (s === 10) out.push([degHz(392, "minor", 4), 3.5, 0.05, "sine", 0.4]);
            return out;
        }
    }
};

/* Fade a theme bus out and clean it up. */
function retireMusicBus(bus, fadeSeconds) {
    if (!bus) return;
    bus.timers.forEach((t) => clearInterval(t));
    bus.timers = [];
    if (bus.audio && bus.file) { try { musicResume[bus.file] = bus.audio.currentTime; } catch (e) { } }
    const t = audioContext.currentTime;
    try {
        bus.gain.gain.cancelScheduledValues(t);
        bus.gain.gain.setValueAtTime(bus.gain.gain.value, t);
        bus.gain.gain.linearRampToValueAtTime(0, t + fadeSeconds);
    } catch (error) { /* context closed */ }
    setTimeout(() => {
        bus.oscs.forEach((osc) => { try { osc.stop(); } catch (error) { } osc.disconnect(); });
        bus.oscs = [];
        if (bus.audio) { try { bus.audio.pause(); bus.audio.removeAttribute("src"); bus.audio.load(); } catch (error) { } }
        if (bus.src) { try { bus.src.disconnect(); } catch (error) { } }
        try { bus.gain.disconnect(); } catch (error) { }
    }, fadeSeconds * 1000 + 120);
}

/* Optional music files from CQ_CONFIG.music.tracks (falls back to synth if none). */
const musicResume = {};           // file -> last playback position, so a track resumes where it left off
function trackFor(name) {
    const cfg = window.CQ_CONFIG && CQ_CONFIG.music && CQ_CONFIG.music.tracks;
    return (cfg && typeof cfg[name] === "string" && cfg[name]) ? cfg[name] : "";
}

function buildFileBus(name, file, fadeIn) {
    const t0 = audioContext.currentTime;
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(1, t0 + fadeIn);
    gain.connect(musicGain);

    const el = new Audio();
    el.loop = true;
    el.preload = "auto";
    el.src = file;
    const bus = { name, file, gain, oscs: [], timers: [], filters: [], audio: el, src: null };
    try {
        bus.src = audioContext.createMediaElementSource(el);
        bus.src.connect(gain);
    } catch (error) { console.error("Music file could not be routed:", error); }

    el.addEventListener("loadedmetadata", () => {
        const at = musicResume[file] || 0;
        if (at > 0 && isFinite(el.duration) && at < el.duration - 2) { try { el.currentTime = at; } catch (e) { } }
    }, { once: true });
    // If the file is missing/unplayable, fall back to the synthesized theme.
    el.addEventListener("error", () => {
        if (musicBus === bus && MUSIC_THEMES[name]) {
            console.warn("Music file failed, using synth for " + name + ": " + file);
            retireMusicBus(bus, 0.3);
            musicBus = buildMusicBus(name, 0.6, true);
        }
    }, { once: true });
    const pr = el.play();
    if (pr && pr.catch) pr.catch((error) => console.warn("Music file blocked:", error));
    return bus;
}

/* Build one theme: its drones, plus the step sequencer. */
function buildMusicBus(name, fadeIn, forceSynth) {
    const file = forceSynth ? "" : trackFor(name);
    if (file) return buildFileBus(name, file, fadeIn);
    const theme = MUSIC_THEMES[name];
    const t0 = audioContext.currentTime;
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(1, t0 + fadeIn);
    gain.connect(musicGain);

    const bus = { name, gain, oscs: [], timers: [], filters: [] };

    theme.drones.forEach(([freq, type, level, cutoff, sweeps]) => {
        const osc = audioContext.createOscillator();
        const filter = audioContext.createBiquadFilter();
        const g = audioContext.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        filter.type = "lowpass";
        filter.frequency.value = cutoff;
        filter.Q.value = 1.2;
        g.gain.value = level;
        osc.connect(filter);
        filter.connect(g);
        g.connect(gain);
        osc.start();
        bus.oscs.push(osc);
        if (sweeps) bus.filters.push([filter, cutoff]);
    });

    // Slowly breathing filters on the "pad" drones.
    let phase = 0;
    bus.timers.push(setInterval(() => {
        phase += 0.25;
        bus.filters.forEach(([filter, base], i) => {
            filter.frequency.setTargetAtTime(base * (0.6 + 0.5 * (Math.sin(phase + i) + 1)), audioContext.currentTime, 0.3);
        });
    }, 250));

    function hit(frequency, duration, volume, type, pan) {
        const t = audioContext.currentTime;
        const osc = audioContext.createOscillator();
        const env = audioContext.createGain();
        const filter = audioContext.createBiquadFilter();
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, t);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1800, t);
        filter.frequency.exponentialRampToValueAtTime(180, t + duration);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(volume, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        osc.connect(filter);
        filter.connect(env);
        let tail = env;
        if (pan && audioContext.createStereoPanner) {
            const p = audioContext.createStereoPanner();
            p.pan.value = pan;
            env.connect(p);
            tail = p;
        }
        tail.connect(gain);
        musicOneShots.push(osc);
        osc.onended = () => {
            osc.disconnect(); filter.disconnect(); env.disconnect();
            if (tail !== env) tail.disconnect();
            musicOneShots = musicOneShots.filter((item) => item !== osc);
        };
        osc.start(t);
        osc.stop(t + duration + 0.02);
    }

    let step = 0;
    bus.timers.push(setInterval(() => {
        if (!musicEnabled || audioContext.state !== "running") return;
        theme.hits(step).forEach((n) => hit(n[0], n[1], n[2], n[3], n[4]));
        step++;
        musicStep = step;
    }, theme.stepMs));

    return bus;
}

/* Switch to another theme with a cross-fade. */
function setMusicTheme(name) {
    if (!MUSIC_THEMES[name]) return;
    musicWanted = name;
    if (!musicGain || !musicEnabled || name === musicThemeName) return;   // applied by startMusic() later
    const nextFile = trackFor(name);
    if (nextFile && musicBus && musicBus.file === nextFile) {   // same track: keep it playing
        musicBus.name = name;
        musicThemeName = name;
        return;
    }
    retireMusicBus(musicBus, 1.4);
    musicBus = buildMusicBus(name, 1.6);
    musicThemeName = name;
}

async function startMusic(theme) {
    if (theme) musicWanted = theme;
    if (musicGain) { setMusicTheme(musicWanted); return; }

    try {
        if (audioContext.state !== "running") {
            await audioContext.resume();
        }
    } catch (error) {
        console.error("Music audio could not start:", error);
        return;
    }

    if (!musicEnabled || audioContext.state !== "running") return;
    if (musicGain) return;                       // started while we were waiting

    const now = audioContext.currentTime;
    musicGain = audioContext.createGain();
    musicGain.gain.setValueAtTime(0, now);
    musicGain.gain.linearRampToValueAtTime(musicVolume * masterVolume, now + 1.5);
    musicGain.connect(audioContext.destination);

    musicBus = buildMusicBus(musicWanted, 0.2);
    musicThemeName = musicWanted;
    console.log("CYBER QUESTS music started: " + musicThemeName);
}

function stopMusic() {
    retireMusicBus(musicBus, 0.05);
    musicBus = null;
    musicThemeName = null;

    musicTimers.forEach((timer) => clearInterval(timer));
    musicTimers = [];
    musicOneShots.forEach((osc) => { try { osc.stop(); } catch (error) { } osc.disconnect(); });
    musicOneShots = [];

    if (musicGain) {
        const bus = musicGain;
        musicGain = null;
        setTimeout(() => { try { bus.disconnect(); } catch (error) { } }, 200);
    }
}

/* The game calls this whenever the screen / environment / chapter changes. */
CQ.music = {
    themeFor() {
        const screen = CQ.screens && CQ.screens.current;
        const env = document.getElementById("scene-bg") ? document.getElementById("scene-bg").dataset.env : "";
        if (CQ.dialogue && CQ.dialogue.active) return "env_" + ({ server: "server", archive: "archive", void: "void", core: "core", vault: "vault" }[env] || "server");
        switch (screen) {
            case "level": return CQ.activeLevel ? "puzzle" + CQ.activeLevel : null;
            case "dialogue": return "env_" + ({ server: "server", archive: "archive", void: "void", core: "core", vault: "vault" }[env] || "server");
            case "terminal": return "env_server";
            case "results": return "results";
            case "ending": return "ending";
            case "menu": case "settings": case "board": case "login": case "register": return "menu";
            default: return null;                  // keep whatever is playing
        }
    },
    sync() {
        const name = this.themeFor();
        if (name) setMusicTheme(name);
    },
    set: setMusicTheme,
    get current() { return musicThemeName; }
};


/* =========================
   NEW SFX (NULL, dialogue, results)
   ========================= */

function tone(freq, dur, type = "sine", vol = 0.05, slideTo = null, delay = 0) {
    if (!soundEffectsEnabled || audioContext.state !== "running") return;
    const t = audioContext.currentTime + delay;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol * masterVolume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
}

function playGlitchSound() {
    for (let i = 0; i < 5; i++) {
        tone(200 + Math.random() * 1600, 0.05, "square", 0.04, null, i * 0.045);
    }
}

function playWhoosh() { tone(120, 0.5, "sawtooth", 0.035, 900); }
function playSuccessSound() { tone(523, 0.12, "triangle", 0.06); tone(659, 0.12, "triangle", 0.06, null, 0.1); tone(988, 0.3, "triangle", 0.06, null, 0.2); }
function playFailSound() { tone(300, 0.25, "sawtooth", 0.05, 90); }
function playNullVoice() { tone(70 + Math.random() * 25, 0.09, "sawtooth", 0.05, 45); }

/* Dialogue "voice blip": every speaker has a different pitch. */
const BLIP_PITCH = { aegis: 640, n07: 420, null: 110, voss: 300, sys: 800 };
function playBlip(who) {
    const base = BLIP_PITCH[who] || 500;
    tone(base + Math.random() * 40, 0.03, who === "null" ? "sawtooth" : "square", 0.025);
}
