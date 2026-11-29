/* Cyber Quests API client (PHP backend).
   If the PHP server is unreachable (e.g. index.html opened from disk), the game
   keeps working in LOCAL mode with progress and scores stored in the browser. */

window.CQ = window.CQ || {};

CQ.api = {
    base: "api/index.php",
    online: false,
    token: "",
    user: null,

    async call(action, { method = "GET", data = null, query = "" } = {}) {
        const options = { method, credentials: "same-origin", headers: {} };

        if (method === "POST") {
            options.headers["Content-Type"] = "application/json";
            options.headers["X-CQ-Token"] = this.token;
            options.body = JSON.stringify(data || {});
        }

        const response = await fetch(`${this.base}?action=${action}${query}`, options);
        let json;

        try {
            json = await response.json();
        } catch (error) {
            throw new Error("SERVER OFFLINE");   // not JSON: PHP isn't running here
        }

        if (!json.ok) {
            const error = new Error(json.error || "REQUEST FAILED");
            error.status = response.status;
            throw error;
        }
        return json;
    },

    /* Called once on load: restores the session and CSRF token. */
    async init() {
        try {
            const me = await this.call("me");
            this.online = true;
            this.token = me.token;
            this.user = me.user;
            return me;
        } catch (error) {
            this.online = false;
            this.user = null;
            return null;
        }
    },

    async register(username, password) {
        const result = await this.call("register", { method: "POST", data: { username, password } });
        this.user = result.user;
        this.token = result.token;
        return result;
    },

    async login(username, password) {
        const result = await this.call("login", { method: "POST", data: { username, password } });
        this.user = result.user;
        this.token = result.token;
        return result;
    },

    async logout() {
        await this.call("logout", { method: "POST" });
        this.user = null;
        const me = await this.call("me");     // fresh token for the new session
        this.token = me.token;
    },

    saveProgress(payload) {
        if (!this.online || !this.user) return Promise.resolve(null);
        return this.call("save", { method: "POST", data: payload }).catch(() => null);
    },

    submitScore(payload) {
        if (!this.online || !this.user) return Promise.reject(new Error("NOT LOGGED IN"));
        return this.call("score", { method: "POST", data: payload });
    },

    leaderboard(level = 0) {
        return this.call("leaderboard", { query: `&level=${level}` });
    }
};
