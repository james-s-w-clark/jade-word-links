# 玉盘连词 · Jade Word Links

A lightweight web prototype exploring cooperative Chinese word-association across 3-, 4-, and 5-sided traditional Chinese placemat motifs, keeping every outer edge to **two words** to connect.

> **Live App (GitHub Pages):** https://james-s-w-clark.github.io/jade-word-links/

> **Unofficial Fan Prototype:** An unofficial, non-commercial Chinese language-learning prototype inspired by the cooperative word-association mechanic of *So Clover!* (by François Romain / Repos Production). Not affiliated with or endorsed by the publisher — if you enjoy the game, please pick up the physical board game! It's an absolute blast and great to see everyone's creativity and cooperation.

## Features

- **Three Chinese placemat shapes** (all using **universal 4-word square cards**, always 2 words per outer edge):
  - **三才玉印 (3 sides):** 3 square cards on a rounded triangular jade seal
  - **海棠花窗 (4 sides):** 4 square cards on a four-lobed begonia lattice window
  - **五瓣梅花 (5 sides):** 5 square cards on a five-petal plum blossom plaque
- **Curated Chinese word pool** (`words.js`) with optional **拼音 (Pinyin)** and **English** gloss toggles, plus custom word pool support.
- **Interactive playtesting:** rotate and swap cards, write connecting clues on each edge, and switch into **Guess Mode** (with an optional decoy card) to test how well clues hold up in Chinese.

## Run Locally

No build step required—serve the directory with any static HTTP server:

```sh
python3 -m http.server 8765
```

Then open [http://localhost:8765](http://localhost:8765).

## Architecture Decision Records

- [ADR 0001: Chinese Word-Association Prototype](docs/adr/0001-chinese-so-clover-prototype.md)
- [ADR 0002: Wavelength-Inspired Round Flow & Tactile Card Controls](docs/adr/0002-wavelength-flow-and-controls.md)
- [ADR 0003: WCAG 2.2 AA Accessibility Standards](docs/adr/0003-wcag-accessibility-standards.md)
- [ADR 0004: Universal Square Cards Across All Placemat Shapes](docs/adr/0004-universal-square-cards.md)
