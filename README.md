# Natro Macro - UI revamp

> [!IMPORTANT]
> **Unofficial Fan-Made Fork:** This macro is entirely based on **[Natro Macro](https://github.com/NatroTeam/NatroMacro)**, so please join [Natro Macro's official Discord server](https://discord.gg/natromacro) and try it there first, then come back here. I also recommend trying **[Revolution Macro](https://revolutionmacro.com)** too!
>
> **Natro Macro - UI revamp** is an independent, community-made **GNU GPL v3.0** fork that layers a modern dark/light WebView2 interface over Natro Macro's full 9-tab structure and engine. It is **not affiliated with, endorsed by, or maintained by** **Natro Team**, **Revolution Software LLC**, **Roblox Corporation**, or **Onett (Bee Swarm Simulator)**.
>
> **Do not request support for this fork in the official Natro Macro or Revolution Macro Discord servers.** Please open issues in this repository instead.

> [!WARNING]
> **No Auto-Updates & Maintenance Status:** This fork has **no auto-updater** and does **not** check for updates online (offline by default; only Discord webhook/bot is preserved). **There is no guarantee that I will continue maintaining or updating this project in the future.** Use it as-is.

> [!NOTE]
> **To Natro Macro and Revolution Macro developers:** If you want this project removed or need to contact me about it, please reach out to me on Discord (`_waidy`).

---

## Preview

<p align="center">
  <img src="./docs/preview.png" alt="Natro Macro - UI revamp interface preview" width="860" />
</p>

---

## What's Changed from Upstream Natro Macro

Built on **Natro Macro v1.1.2** with engine updates from **`NatroTeam/NatroMacroDev`** (`OCR-text-search` branch, commit `d137acb2df`):

- **Modern Frameless WebView2 UI (`ModernUI.ahk` / `ModernUIBridge.ahk` / `ui/`):**
  - Preserves Natro Macro's exact 9-tab structure (`Gather`, `Collect/Kill`, `Boost`, `Quests`, `Planters`, `Status`, `Settings`, `Misc`, `Credits`) and 100% of Natro's underlying settings, hotkeys, patterns, paths, and submacros.
  - Smoothly resizable & maximizable frameless window with crisp native WebView2 vector scaling (`put_ZoomFactor`) and proper Windows taskbar work-area clamping.
  - Dark & Light themes with 9 accent colors, preset switcher, and local system fonts (`Segoe UI Variable` / `Segoe UI`).
- **Windows OCR Engine Upgrade:** Includes the upstream `NatroMacroDev` `OCR-text-search` hive/text detection improvements.
- **Offline by Default (Discord Webhook/Bot Preserved):**
  - Removed all auto-update checks, GitHub API fetches (`releases`, `tags`, `compare`, `contributors.txt`, `beesmas.txt`), `update.bat`, and external font CDNs.
  - Beesmas is set permanently **Inactive**.
  - **Discord Webhook & Bot integration** (`Status.ahk`, `StatMonitor.ahk`, `Discord.ahk`, Night Detection Announcements) remains fully functional.

---

## Installation & Usage

1. Download or clone this repository.
2. Run `START.bat` inside the project folder.
3. Configure your settings just like standard Natro Macro (classic `settings\nm_config.ini` format is preserved).

> [!NOTE]
> Requires **Windows 10 or Windows 11** with **Microsoft Edge WebView2 Runtime** (preinstalled on modern Windows) and the **English (`en-US`)** Windows OCR language pack for hive/honey OCR.

---

## Credits & Upstream Sources

- **Natro Macro** (Core engine, paths, patterns, submacros, image assets): Created by [Natro Team](https://github.com/NatroTeam) — [Official GitHub](https://github.com/NatroTeam/NatroMacro) · [Official Discord](https://discord.gg/natromacro) · Licensed under **GNU GPL v3.0**.
- **Revolution Macro** (Visual UI inspiration only — **zero Revolution Macro code, models, or assets are included**): Created by Liam (`nosyliam`) / Revolution Software LLC — [revolutionmacro.com](https://revolutionmacro.com) · [GitHub](https://github.com/nosyliam/revolution-macro) · [Discord](https://discord.gg/revolutionmacro).
- **UI Styling & Icons:** Independently implemented using [Mantine](https://mantine.dev/) (MIT License) dark/light color conventions and [Tabler Icons](https://tabler.io/icons) (MIT License).
- See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for the complete list of third-party libraries, bundled AutoHotkey binaries, and licenses.

---

## License & Disclaimer

Copyright © Natro Team (upstream Natro Macro) and contributors to **Natro Macro - UI revamp**.

This project is free software licensed under the **GNU General Public License v3.0 (GPL-3.0)** — see [LICENSE.md](./LICENSE.md) for full terms.

**THIS SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.** Use of automation/macros in Roblox / Bee Swarm Simulator is solely at your own risk.
