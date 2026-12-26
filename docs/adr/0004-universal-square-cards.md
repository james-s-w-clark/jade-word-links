# ADR 0004: Universal Square Cards Across All Placemat Shapes

- **Status:** Accepted (supersedes the N-sided card geometry in ADR 0001)
- **Date:** 2026-12-26

## Context

In ADR 0001, we matched each placemat's side count (`3`, `4`, or `5`) with matching polygonal cards (triangles for 3-sided, squares for 4-sided, pentagons for 5-sided). After playtesting all three shapes visually in the browser, it became clear why the original *So Clover!* chose **square cards**:

1. **Legibility & layout:** Square cards provide generous, balanced space on all 4 edges without the narrow acute apexes of triangles or tight slanted edges of pentagons.
2. **One universal deck:** A single deck of standard 4-word square cards can be used across **any** placemat shape (3-, 4-, or 5-sided), simplifying both physical printing and digital dealing.
3. **Organic blossom framing:** When 5 square cards are arranged radially inside a 5-petal plum blossom (`五瓣梅花`)—or 3 square cards inside a 3-sided jade seal (`三才玉印`)—each square still presents **2 outer edges** to its two adjacent outer sides and **2 inner edges** toward the center, forming a clean decorative notch between paired words on every outer side.

## Decision

- Standardize **all cards** to **4-word squares** (`CARD_SIDES = 4`, 90° rotation) across every placemat shape (`3`, `4`, and `5` sides).
- Keep the outer placemat shapes distinct (**三才玉印**, **海棠花窗**, **五瓣梅花**) while positioning each square card radially at its corner slot with non-overlapping clearance (`ringRadius > 1.376 * cardRadius` for 5-sided, `ringRadius > cardRadius` for 3-sided).

## Consequences

- **Positive:** Cleaner word legibility on 3- and 5-sided boards; consistent 90° rotation mental model; one universal card deck if ever printed physically or shared across game modes.
- **Trade-off:** On 3- and 5-sided boards, the two outer edges of adjacent square cards meet at a slight decorative angle rather than being strictly collinear, which is bridged visually by the golden outer bracket connecting each pair to its clue box.
