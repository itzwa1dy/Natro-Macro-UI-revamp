# Third-Party Notices & Attributions

**Natro Macro - UI revamp** is an unofficial derivative work licensed under the **GNU General Public License v3.0** ([LICENSE.md](./LICENSE.md)). It builds upon or bundles the following open-source and third-party components:

---

## 1. Upstream Macro Engine

- **Natro Macro** (`v1.1.2` + `NatroTeam/NatroMacroDev` `OCR-text-search` branch, commit `d137acb2df`)
  - Copyright © Natro Team (<https://github.com/NatroTeam>)
  - Repository: <https://github.com/NatroTeam/NatroMacro> and <https://github.com/NatroTeam/NatroMacroDev>
  - License: **GNU General Public License v3.0 (GPL-3.0)**

---

## 2. Bundled Interpreter Binaries

- **AutoHotkey v2.0.12** (`submacros/AutoHotkey32.exe`, `submacros/AutoHotkey64.exe`)
  - Created by Chris Mallett, Steve Gray (`@Lexikos`), and AutoHotkey contributors
  - Corresponding Source Code: <https://github.com/AutoHotkey/AutoHotkey/releases/tag/v2.0.12>
  - License: **GNU General Public License v2.0 or later (GPL-2.0-or-later)**

---

## 3. UI Icons & Styling References

- **Tabler Icons** (SVG icon paths adapted in `ui/icons.js`)
  - Copyright (c) 2020–2024 Paweł Kuna
  - Source: <https://tabler.io/icons> / <https://github.com/tabler/tabler-icons>
  - License: **MIT License**
- **Mantine** (Dark/Light color palette conventions referenced in `ui/styles.css`)
  - Copyright (c) 2021–2026 Vitaly Rtishchev and Mantine contributors
  - Source: <https://mantine.dev> / <https://github.com/mantinedev/mantine>
  - License: **MIT License**

---

## 4. Upstream AutoHotkey Libraries & Functions (Inherited from Natro Macro)

Retained from upstream `NatroTeam/NatroMacro` and `NatroTeam/.github/CREDITS.md`:

- **Gdip_All.ahk** (`lib/Gdip_All.ahk`) — by tic, tariqporter, buliasz, `@marius-sucan`, and contributors (<https://github.com/buliasz/AHKv2-Gdip>)
- **Gdip_ImageSearch.ahk** (`lib/Gdip_ImageSearch.ahk`) — by `@MasterFocus` & `@mmikeww`, ported to AHK v2 by SP (<https://github.com/MasterFocus/AutoHotkey>). Header states CC BY-SA 3.0 (retained verbatim from upstream Natro Macro).
- **JSON.ahk** (`lib/JSON.ahk`) — by `@thqby` and `@HotKeyIt` (<https://github.com/thqby/ahk2_lib/blob/master/JSON.ahk>)
- **OCR.ahk** (`lib/OCR.ahk`) — UWP OCR class by `Myurius` (from `NatroTeam/NatroMacroDev` `OCR-text-search` branch) & UWP OCR reference by `malcev`
- **HashFile.ahk** (`lib/HashFile.ahk`) — by Deo, modified for AHK v2 by `@Lexikos`
- **LevenshteinDistance.ahk** (`lib/LevenshteinDistance.ahk`) — by Ninju
- **Discord.ahk** (`lib/Discord.ahk`) — by SP, partially referencing `@G33kDude/Discord.ahk`
- **DurationFromSeconds.ahk** (`lib/DurationFromSeconds.ahk`) & **Roblox.ahk** (`lib/Roblox.ahk`) — by SP
- **ShellRun()** by `@Lexikos`, **Args()** and **GDI_SetImageX()** by SKAN
- **Zez Macro** — early foundational inspiration credited by Natro Team

---

## 5. Game Assets & Trademarks

- **Roblox** and **Bee Swarm Simulator** (including in-game item, planter, field, and buff reference sprites in `nm_image_assets/` and `ui/assets/items/`) are the property of **Roblox Corporation** and **Onett**. This project is not affiliated with, endorsed by, or sponsored by Roblox Corporation or Onett.
- **Revolution Macro** is the property of **Revolution Software LLC** (Liam / `nosyliam`). It is cited solely as visual UI inspiration in the Credits tab for identification only; **no Revolution Macro source code, binaries, models, or proprietary assets are included in this repository**.
