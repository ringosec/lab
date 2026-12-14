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

| `mark-small.svg` | Pixel-drawn mark on a 16-unit grid, for 32 px and under (favicon, IDE chips, tool lists) |
| `mark-animated.svg` | Intro motion: upkeep tiles settle, the brown goal tile lands last; off under reduced motion |

`kit/avatar-brown.svg` / `-512.png`: white mark on a brown circle, the default avatar for GitHub, X, Slack and app icons. `wall-check.png`: the mark tested on a YC-style wall and in a nav bar.

Rules:
- Color mark on white or light gray only. On dark backgrounds use the white versions (black tiles vanish on dark).
- Clear space: half the mark's width on every side. Nothing else enters it.
- Minimum size: the full mark at 24 px and up; at 32 px and under use `mark-small.svg`.
- In logo rows and partner pages, use the one-color versions; the off-center plus keeps it recognizable.
- Don't rotate, recolor, re-center the plus, add effects, or put the mark in a container other than the app squircle.
The wordmark is Inter Bold set as text; outline it (`inkscape --export-text-to-path`) before print.

Not yet made: `favicon.ico` (needs ImageMagick; `.svg` + PNGs cover modern browsers), a designer pass.
