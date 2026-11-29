/* =====================================================================
   CYBER QUESTS: EDITABLE SETTINGS
   Change the text below to customise the opening credits.
   Nothing else in the game needs to be touched.
   ===================================================================== */

window.CQ_CONFIG = {
    credits: {
        enabled: true,            // false = no credits scene at all
        showEveryLaunch: true,    // true = every time the game starts; false = new players only
        slideSeconds: 3.2,        // how long each credit slide stays on screen

        // Each slide: a small heading and one or more lines under it.
        // Add, remove or reorder slides freely.
        slides: [
            { heading: "",                lines: ["CYBER QUESTS"], big: true },
            { heading: "A GAME BY",       lines: ["YOUR NAME"] },
            { heading: "STORY & DESIGN",  lines: ["YOUR NAME"] },
            { heading: "PROGRAMMING",     lines: ["YOUR NAME"] },
            { heading: "MUSIC",           lines: ["\"Dark Sci-Fi\" by Leberch", "\"The Mountain\", Alex Grohl, Atlas Audio,", "Blesk Sound, Sub Clair (via Pixabay)"] },
            { heading: "SPECIAL THANKS",  lines: ["Everyone who plays and reports bugs"] }
        ],

        footer: "© 2087 A.E.G.I.S. // ALL RIGHTS RESERVED"   // small line at the bottom of every slide ("" to hide)
    },

    /* Music files used in each part of the game (paths are relative to index.html).
       - Several themes may share one file: it then keeps playing when you move between them.
       - Leave a theme out (or set it to "") to use the built-in synthesized music instead.
       - To use your own track, drop an .mp3 into the music/ folder and put its name here. */
    music: {
        tracks: {
            menu:        "music/menu-relaxing-piano.mp3",   // main menu, settings, leaderboard, login
            env_server:  "music/env-atmospheric.mp3",       // chapter 1 story scenes + AEGIS terminal
            env_archive: "music/env-atmospheric.mp3",       // chapter 2 story scenes
            env_void:    "music/dark-scary.mp3",            // chapter 3 story scenes
            env_core:    "music/dark-scary.mp3",            // chapter 4 story scenes
            env_vault:   "music/dark-scary.mp3",            // chapter 5 story scenes
            puzzle1:     "music/puzzle-advert.mp3",         // chapter 1 puzzle
            puzzle2:     "music/puzzle-advert.mp3",         // chapter 2 puzzle
            puzzle3:     "music/puzzle-advert.mp3",         // chapter 3 puzzle
            puzzle4:     "music/dark-scary.mp3",            // chapter 4 puzzle
            puzzle5:     "music/dark-scary.mp3",            // chapter 5 puzzle
            results:     "music/results-sad-story.mp3",     // chapter results screen
            ending:      "music/ending-the-mountain.mp3"    // final ending
        }
    }
};
