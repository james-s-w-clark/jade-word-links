# ADR 0002: Wavelength-Inspired Round Flow & Tactile Card Controls

- **Status:** Accepted (Controls and pass-and-play Party Round implemented; networked room sync optional future)
- **Date:** 2026-12-26

## Context

The *Wavelength* mobile app has a remarkably smooth party-game loop that maps almost 1:1 onto digital *So Clover!*:
- Everyone writes their clues privately and simultaneously (eliminating downtime).
- Boards are then revealed **one by one** to the rest of the table.
- During each reveal, the guessing team **discusses live** while collaboratively moving and rotating cards on the shared board (just like moving the Wavelength dial together), before locking in their guess and scoring.

On the interaction side, single-clicking a card to both select and rotate creates accidental rotations when users just want to inspect, swap, or drag a card.

## Decision

1. **Tactile card controls (implemented now):**
   - **Double-tap / double-click** or **right-click** a placed card to rotate it clockwise immediately.
   - **Single-click** selects/swaps cards cleanly without accidental rotation, while keeping floating `↺` / `↻` / `↓` controls and keyboard shortcuts (`R`, arrow keys) available.
2. **Multiplayer round flow (implemented as pass-and-play Party Round `多人局`):**
   - **Phase 1 — Private Clue Writing (`All Write`):** Every player gets their own private placemat + random cards behind a privacy handoff curtain and submits clues for all outer edges.
   - **Phase 2 — Sequential Reveal (`Reveal 1 by 1`):** Each player's board is revealed one by one with clues locked and cards scrambled (+ optional 1 decoy card).
   - **Phase 3 — Live Discussion, Scoring & Summary (`Discuss & Move`):** Guessers move and rotate cards on the shared placemat, lock in to score (`✓` / `✗`), advance to the next board, and view a final cooperative team scoreboard.

## Consequences

- **Immediate:** Card manipulation in the current solo/pass-and-play prototype feels crisp and mobile-friendly without accidental rotations.
- **Future:** Provides a clear blueprint for adding lightweight room sync (e.g., WebSockets / PartyKit / Cloudflare Durable Objects) without reworking the board UI.
