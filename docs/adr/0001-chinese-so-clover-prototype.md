# ADR 0001: Chinese So Clover Prototype (玉盘连词)

- **Status:** Accepted
- **Date:** 2026-12-26

## Introduction & Context

After playing *So Clover!*, we wanted to explore whether the core word-association mechanic works well in **Chinese**—where characters, compound words, homophones, and cultural idioms create different association dynamics than English.

To test this quickly without printing physical cards, we need a playable web prototype where a player can draw a random pool of Chinese words onto cards, place and rotate them on a placemat, type connecting clue words for each edge, and verify whether the associations feel natural and solvable.

We also explored two design directions for differentiating from the base game:
1. **Chinese-themed placemat shapes** with different side counts (3, 4, or 5 sides), while preserving the core constraint that **each outer edge pairs exactly two words** (connecting three words at once is too narrow and difficult).
2. **Special placemat modifiers** (e.g., rhyming constraints or cross-language rules).

## Decision

1. **Scope to the Chinese core loop first:** Defer special placemat modifier effects for now to keep the prototype focused on testing whether Chinese word-pair association works cleanly on its own.
2. **Unified `N`-gon geometry for 3, 4, and 5 sides:** Represent each placemat as a regular `N`-gon (`N ∈ {3, 4, 5}`) with `N` congruent `N`-sided cards placed at the corners:
   - **3 sides (三才玉印):** 3 equilateral-triangle cards (120° rotation)
   - **4 sides (海棠花窗):** 4 square cards (90° rotation, classic *So Clover!* layout)
   - **5 sides (五瓣梅花):** 5 regular-pentagon cards (72° rotation)
   Every configuration guarantees **exactly 2 outer-facing words per side** while keeping inward-facing words unused.
3. **Curated Chinese word pool with optional bilingual aids:** Ship a curated set of 175+ concrete, association-rich Chinese words (`words.js`) with toggleable Pinyin and English glosses, plus an in-app custom word pool input for quick iteration.
4. **Built-in Playtest / Guess Mode:** Allow locking written clues, shuffling and rotating the cards (with an optional decoy card), and scoring reconstruction directly in the browser.
5. **Zero-build static web stack:** Implement as vanilla HTML, CSS, and ES modules (`index.html`, `styles.css`, `app.js`, `words.js`) with inline SVG geometry and native HTML overlays so the prototype is fast to iterate on and has zero external dependencies.

## Consequences

- **Positive:** Immediate playtesting of 3-, 4-, and 5-sided Chinese boards with zero setup overhead; easy to tweak the word pool or add new shapes later.
- **Trade-offs:** No multiplayer sync or persistence yet—meant for solo clue-testing or pass-and-play on one screen. Special placemat rules can be layered onto the same board model in a future ADR once the Chinese word pool and shapes are validated.
