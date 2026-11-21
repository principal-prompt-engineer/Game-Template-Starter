# My Game (from the game-template shell)

Started from Dot Dash: lobby, per-player difficulty with Adaptive, shared / vertical / horizontal / grid split screen, three map types with settable position, settings, pause with in-game settings, results with series of rounds, saved profiles, key rebinding, touch buttons or joystick. The only game-specific file is **`src/js/30-modes.js`** (placeholder "Starter" game) plus the character/world art in `80-draw.js` (`drawWalker`) and `20-world.js` (`paintWorld`).

Start with `skills/00-start-new-game`. Build and test: `node tools/build.js --test` (or `npm test`), one click: `run_build.bat` (Windows) / `run_build.sh` (macOS, Linux).

Checklist for a new game: rename (done by the template), set `APP_ID` / `APP_TITLE` / `APP_TAGLINE` / `THEME`, replace `MODES`, adapt `stepWalker` + `drawWalker` + `getInput` shape if needed, adjust `LEVELS` meaning, add tests next to `tools/tests/shell.js`.
