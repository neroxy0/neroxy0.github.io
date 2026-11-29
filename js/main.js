/* Cyber Quests entry point: wires New Game / Continue and starts the backend session. */

$("play-button").addEventListener("click", () => {
    resumeAudio();
    CQ.screens.show("terminal");

    // Reset the typed boot intro (your original sequence), then it hands off to Chapter 1.
    document.querySelectorAll(".system-handoff").forEach((el) => el.remove());
    systemHandoffRunning = false;
    currentLine = 0;
    introSkipped = false;
    clearTimeout(typingTimer);
    clearTimeout(nextLineTimer);
    terminalText.textContent = "";
    terminal.style.display = "block";
    skipIntroButton.style.display = "block";
    nextLine();
});

$("continue-button").addEventListener("click", () => {
    resumeAudio();
    const next = Math.min(CQ.state.MAX_LEVEL, CQ.state.completed + 1);
    CQ.game.start(next);
});

/* Start-up: remember this visit, then restore the PHP session (if any). */
/* CQ.ready resolves once the account (if any) has been checked, so the intro can tell new players apart. */
CQ.ready = (async function init() {
    CQ.null.init();
    const me = await CQ.api.init();
    if (me && me.user) CQ.state.mergeRemote(me.save);
    refreshAuthUI();
    CQ.menu.refresh();
})();
