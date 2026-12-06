# ZZ Games — full backup

This one repo holds the whole ZZ Games site **and every game on it** (all under `games/`,
casino games under `gamble/`). Every link is relative, so it works from any GitHub account
with no edits.

## If ZZ Games gets blocked

1. Make a new GitHub account.
2. Click **+ → Import repository** (github.com/new/import), paste this repo's URL, give it any name, click **Begin import**.
   (Or on a computer: `git clone <this repo's URL>` then push it to a new empty repo on the new account.)
3. In the new repo: **Settings → Pages → Branch: main, folder: / (root) → Save**.
4. After a minute or two the site is live at `https://NEWNAME.github.io/REPO-NAME/`.

Tip: name the repo `NEWNAME.github.io` and the site lives at the shorter `https://NEWNAME.github.io/`.

## Notes

- Tung Tung Kart's online multiplayer and ZZ Craft's shared AI still call their Netlify
  backends; if those are blocked too, the games still run (Tung Tung Kart falls back to
  PeerJS rooms, ZZ Craft to its 20,000 built-in recipes).
- Movies/TV still stream from CineSrc/TMDB, which are outside sites.
