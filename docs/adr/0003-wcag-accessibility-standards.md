# ADR 0003: WCAG 2.2 AA Accessibility Standards

- **Status:** Accepted
- **Date:** 2026-12-26

## Context

This prototype is a tactile, visually rich tabletop game with custom SVG card geometry, bilingual Chinese/English labels, modal explainers, and interactive rotation/swapping controls. Without explicit accessibility guardrails, custom SVG boards frequently fail keyboard navigation, color contrast, target sizing, and screen-reader announcements.

## Decision

Adopt **WCAG 2.2 Level AA** as a baseline requirement for all UI work in this repository:

1. **Color & Non-Text Contrast (1.4.3, 1.4.11):**
   - Maintain ≥ **4.5:1** contrast for all normal body, placeholder, muted/inner-word, and button text (including hover states).
   - Maintain ≥ **3:1** contrast for interactive input borders, focus outlines, and UI icons.
   - Support Windows High Contrast / Forced Colors via `@media (forced-colors: active)`.
2. **Never Rely on Color Alone (1.4.1):**
   - In Guess Mode verification, pair green/red card borders with explicit **`✓` / `✗` badges** and descriptive `aria-label` state text.
   - Active edge highlights pair color changes with bold typography, bracket stroke weight changes, and text labels.
3. **Keyboard & Semantic Controls (2.1.1, 2.4.7, 4.1.2):**
   - Use native `<button>`, `<input>`, `<label for>`, `<dialog closedby="any">`, and landmark elements (`<header>`, `<main>`, `<aside>`), plus a skip link to `#main-board`.
   - Ensure every interactive summary row, card slot, and card control is keyboard-operable (`Tab`, `Enter`/`Space`, `R`/Arrow keys for rotation, `Esc` to dismiss) with a visible `:focus-visible` indicator.
   - Announce state changes (deals, rotations, swaps, guess scores) via a single polite `aria-live="polite"` region.
4. **Target Size & Motion Preferences (2.5.8, 2.3.3):**
   - Keep all clickable/tappable controls (including on-card mini-controls and `?` hint buttons) at least **24×24 CSS px**.
   - Respect `@media (prefers-reduced-motion: reduce)` by disabling transitions.

## Consequences

- **Positive:** The board remains usable across desktop keyboard navigation, mobile touch screens, low-vision settings, and screen readers—even as new multiplayer and board features are added.
- **Ongoing rule:** Any future card shape, theme, or multiplayer control must preserve ≥4.5:1 text contrast, ≥24×24px hit targets, non-color state indicators, and full keyboard parity.
