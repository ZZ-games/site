# Fortzone Battle Royale

Fortzone Battle Royale (by Fahrenheit Dev), Unity WebGL build, with every file hosted in this repo (no jsDelivr).

Play: https://zz-games.github.io/site/games/fortzone/

- `index.html`: the page. ZZ loading screen, renders at 1x on iPad and Chromebook for better FPS (add `?hd=1` for full sharpness), caches the game files after the first load.
- `zz-noads.js`: stands in for the GamePush ad SDK. No ads; rewarded ads give the reward right away; progress is saved in the browser.
- `zz-loader.js`: the ZZ loading screen.
- `Build/`: the game. The data file was split into 4 parts on the original mirror and is joined back into one here.
- `StreamingAssets/`: the game's map and asset bundles.
- `TemplateData/`: the original GamePush files from the mirror (not used by the page).

Fortzone is online multiplayer: it needs the developer's servers (protondev.xyz) to get past its loading screen.
