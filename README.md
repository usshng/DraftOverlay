<div align="center">

# DraftOverlay

**Broadcast-style champion select overlay for League of Legends**

Your own draft, live, looking like Worlds, LCK, LPL, LEC, LCS, LCP or CBLOL.

**English** · [Español](README.es.md) · [简体中文](README.zh-CN.md) · [한국어](README.ko.md) · [Português](README.pt-BR.md)

[![Download for Windows](https://img.shields.io/badge/Download-Windows%20x64-2f8cff?style=for-the-badge&logo=windows)](../../releases/latest/download/DraftOverlay-win-x64.zip)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-blue?style=for-the-badge)](LICENSE)

![DraftOverlay with the Worlds theme](docs/worlds.jpg)

</div>

## Features

- **Real time** — reads champion select straight from the League client on your PC and appears on top of it only while you are in champ select.
- **Bans, picks, skins and chromas** of every player, a timer in sync with the client and the real game patch.
- **League themes** — Worlds, LCK, LPL, LEC, LCS, LCP, CBLOL and a classic one, each styled after its broadcast.
- **22 overlay languages** (champion names included). Menus and settings follow your Windows language.
- **Team tags, coaches and team logos** — all optional.
- **Music during champ select** — shuffle everything, a theme pack, a single playlist or one song on loop.
- Smooth entry animation, ban "slam" on confirmation, fast skin switching.

## Download and install (Windows)

1. Download **[DraftOverlay-win-x64.zip](../../releases/latest/download/DraftOverlay-win-x64.zip)** from the [latest release](../../releases/latest).
2. Unzip it anywhere (for example `Documents\DraftOverlay`).
3. Open **`DraftOverlay.exe`**. An icon appears in the system tray, next to the clock.
4. Enter champion select — the overlay shows up by itself.

> **"Windows protected your PC"?** The app is not code-signed (signing certificates cost money). Click **More info → Run anyway**. The full source code is in this repository so you can check what it does.

Want to see it without playing? Tray icon → **Show demo**.

## Themes

| Worlds | LCK |
|:-:|:-:|
| ![Worlds](docs/worlds.jpg) | ![LCK](docs/lck.jpg) |
| **LPL** | **LEC** |
| ![LPL](docs/lpl.jpg) | ![LEC](docs/lec.jpg) |
| **LCS** | **LCP** |
| ![LCS](docs/lcs.jpg) | ![LCP](docs/lcp.jpg) |
| **CBLOL** | |
| ![CBLOL](docs/cblol.jpg) | |

## Music, logos and teams

| Choose what plays | Teams, coaches and logos |
|:-:|:-:|
| ![Music window](docs/music-window.jpg) | ![Teams window](docs/teams-window.jpg) |

The app ships **without music or league logos** (they belong to their owners). Add your own in your Music folder:

```
Music\DraftOverlay\
├── Worlds\              ← one pack per theme
│   ├── logo.png         ← center logo (png, svg, webp or jpg)
│   ├── Orchestral\      ← playlists: subfolders with songs
│   └── ...
├── LCK\
└── song.mp3             ← loose songs play in themes without their own music
```

Tray icon → **Music → Choose music…** to pick what plays, **Theme → Open pack** to open the folder.

## Is it safe? Is it allowed?

- It only **reads** data the League client already exposes on your own computer (`127.0.0.1`). It does not touch the game, inject anything or send data anywhere.
- It only shows champion select information you can already see in the client — no hidden information, no gameplay advantage.

## Building from source

- **Windows (Electron):** `build-windows.sh` (needs Node.js). Main process in `windows/`, overlay page in `ui/`.
- **macOS (Swift):** `build.sh` (needs Xcode command line tools).

## License

Copyright (C) 2026 Shuhang

DraftOverlay is free software under the **[GNU General Public License v3.0](LICENSE)**. You can use, study, share and modify it. If you distribute a modified version, it must stay GPL-3.0, with its source code published and this copyright notice kept.

The Oswald font is included under the SIL Open Font License (`ui/fonts/OFL.txt`).

## Legal

DraftOverlay isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

Champion images are loaded from Data Dragon and CommunityDragon while the app runs; they are not part of this repository. League and team logos shown in the screenshots belong to their respective owners.
