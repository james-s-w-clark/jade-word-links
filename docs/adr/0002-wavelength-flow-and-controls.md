# ADR 0002: Wavelength-Inspired Round Flow & Tactile Card Controls

- **Status:** Proposed (Controls implemented; multiplayer round flow next)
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
2. **Target multiplayer round flow (next milestone):**
   - **Phase 1 — Simultaneous Clue Writing (`All Write`):** Every player gets their own private placemat + random cards and submits clues for all outer edges in parallel.
   - **Phase 2 — Sequential Reveal (`Reveal 1 by 1`):** The active player's board is shown to the rest of the room with clues locked and cards scrambled (+1 decoy card).
   - **Phase 3 — Live Discussion & Collaborative Manipulation (`Discuss & Move`):** Guessers move and rotate cards on the shared placemat in real time (like the Wavelength dial), then lock in to reveal the score and advance to the next player's board.

## Consequences

- **Immediate:** Card manipulation in the current solo/pass-and-play prototype feels crisp and mobile-friendly without accidental rotations.
- **Future:** Provides a clear blueprint for adding lightweight room sync (e.g., WebSockets / PartyKit / Cloudflare Durable Objects) without reworking the board UI.
