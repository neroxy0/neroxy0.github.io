/* Cyber Quests game state: chapter progress, NULL's trust, NULL's memory of the player,
   and best scores. Always saved in the browser; mirrored to the PHP server when logged in. */

window.CQ = window.CQ || {};

CQ.state = (() => {
    const KEY = "cyberQuests.save.v2";
    const OLD_KEY = "cyberQuests.save.v1";
    const MAX_LEVEL = 5;

    const fresh = () => ({
        completed: 0,
        trust: 0,
        scores: {},                    // { "1": { score, time_ms, moves } }
        memory: {
            visits: 0, firstSeen: 0, lastSeen: 0,
            quits: 0, deaths: 0, exitDodges: 0, tabAways: 0,
            idle: 0, chats: 0, hints: 0,
            seen: {},                  // one-shot NULL lines already delivered
            ending: null,              // "purge" | "free" | "mirror"
            classified: false,
            introSeen: false           // story video already watched (synced with the account)
        }
    });

    let data = fresh();
    let pushTimer = null;

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(KEY));
            if (saved) {
                const base = fresh();
                data = { ...base, ...saved, memory: { ...base.memory, ...(saved.memory || {}) } };
            } else {
                // migrate the old v1 save (chapters completed only)
                const old = JSON.parse(localStorage.getItem(OLD_KEY));
                if (old && Number(old.completed)) data.completed = Math.min(MAX_LEVEL, Number(old.completed));
            }
        } catch (error) { data = fresh(); }
    }

    function persistLocal() {
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (error) { /* storage blocked */ }
    }

    function pushRemote() {
        clearTimeout(pushTimer);
        pushTimer = setTimeout(() => {
            CQ.api.saveProgress({ completed: data.completed, trust: data.trust, memory: data.memory });
        }, 600);
    }

    function save() {
        persistLocal();
        pushRemote();
    }

    load();

    return {
        MAX_LEVEL,
        get completed() { return data.completed; },
        get trust() { return data.trust; },
        get memory() { return data.memory; },
        get scores() { return data.scores; },

        save,

        completeLevel(level) {
            if (level > data.completed) data.completed = Math.min(MAX_LEVEL, level);
            save();
        },

        addTrust(delta) {
            const before = data.trust;
            data.trust = Math.max(-100, Math.min(100, data.trust + delta));
            save();
            document.dispatchEvent(new CustomEvent("cq:trust", { detail: { before, after: data.trust } }));
        },

        trustLabel() {
            const t = data.trust;
            if (t <= -60) return "HOSTILE";
            if (t <= -20) return "WARY";
            if (t < 20) return "NEUTRAL";
            if (t < 60) return "CURIOUS";
            return "ALLIED";
        },

        /* Remember a best score locally (the server keeps its own best per user). */
        recordScore(level, entry) {
            const best = data.scores[level];
            if (!best || entry.score > best.score) data.scores[level] = entry;
            save();
        },

        totalScore() {
            return Object.values(data.scores).reduce((sum, s) => sum + (s.score || 0), 0);
        },

        /* After login: server progress wins on chapters (max) and memory; local scores are kept. */
        mergeRemote(remote) {
            if (!remote) { pushRemote(); return; }
            data.completed = Math.max(data.completed, remote.completed || 0);
            data.trust = Number.isFinite(remote.trust) ? remote.trust : data.trust;
            const rm = remote.memory && typeof remote.memory === "object" ? remote.memory : {};
            const m = data.memory;
            ["visits", "quits", "deaths", "exitDodges", "tabAways", "idle", "chats", "hints"]
                .forEach((k) => { m[k] = Math.max(m[k] || 0, rm[k] || 0); });
            m.seen = { ...(rm.seen || {}), ...m.seen };
            m.ending = m.ending || rm.ending || null;
            m.classified = m.classified || !!rm.classified;
            // Account is the source of truth for "new player": watched it, or already progressed, on any device.
            m.introSeen = !!(m.introSeen || rm.introSeen || (remote.completed || 0) > 0);
            save();
        },

        /* A player is new until the story video has been watched or a chapter has been finished. */
        isNewPlayer() {
            return !data.memory.introSeen && data.completed === 0;
        },

        markIntroSeen() {
            if (data.memory.introSeen) return;
            data.memory.introSeen = true;
            save();
        },

        reset() { data = fresh(); save(); }
    };
})();
