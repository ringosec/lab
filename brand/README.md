# Ringo brand kit

Mark: a squircle cut into four tiles; the white plus is the gap between them. The plus sits down-left of center so brown (the goal) is the largest tile and black, gray, black (upkeep) take less room.
Colors: black `#121212`, brown `#A8552A`, gray `#8E9196`, white `#FFFFFF`.

| File (`kit/`) | Where it goes |
|---|---|
| `mark.svg`, `mark-1024.png` | Original logo, light backgrounds: docs, README, slides |
| `mark-black.svg` / `mark-white.svg` | One-color versions: print, stickers, partner pages, dark UI (white) |
| `lockup.svg`, `lockup.png` | Mark + "ringo" wordmark, light backgrounds: site header, README banner |
| `lockup-black.svg` / `lockup-white.svg` | One-color lockups; white for dark backgrounds |
| `favicon.svg`, `favicon-16/32/48.png` | Browser tab (`<link rel="icon" href="/favicon.svg">`, PNG fallbacks) |
| `apple-touch-icon.png` (180) | iOS home screen |
| `icon-192.png`, `icon-512.png` | PWA manifest, VS Code / Open VSX extension icon |
| `icon.svg`, `avatar-400.png` | Avatars: GitHub org, npm org, X, LinkedIn, Discord, Claude Code / Codex plugin listings |
| `og.svg`, `og.png` (1200×630) | Social share card (`og:image`, `twitter:image`), GitHub social preview |

Rules: use the color mark on white or light gray only; on dark backgrounds use the white versions
(the black tiles disappear on dark). Keep clear space of one tile's gap width × 4 around the mark.
The wordmark is Inter Bold set as text; outline it (`inkscape --export-text-to-path`) before print.

Not yet made: `favicon.ico` (needs ImageMagick; `.svg` + PNGs cover modern browsers), a designer pass.
