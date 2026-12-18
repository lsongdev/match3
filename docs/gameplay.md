# Gameplay

[Configuration](configuration.md) · [Architecture](architecture.md)

Match3 is a move-limited gem puzzle. Complete every objective before running out of moves.

## Controls

- On a touchscreen, swipe a gem toward an orthogonally adjacent gem. On mouse or touch, you can also select a gem and then select its neighbor.
- Select the same gem again to deselect it. Diagonal swaps, holes, and blocked cells are not valid swap targets.
- A swap is accepted when it produces a horizontal or vertical match of at least three gems of the same color, or directly activates compatible special gems. Invalid swaps revert and do not consume a move.
- Input is locked while a move's animations and cascades play.

## Objectives and scoring

The HUD shows the level, remaining moves, score, score target, any color collection objectives, and remaining obstacles by type. The progress bar tracks the score objective only.

To win a level, meet **all** of the following:

1. Reach the target score.
2. Collect the required number of gems of every requested color, if present.
3. Remove every ice tile, crate, and stone, if present. Permanent holes do not count.

Each successful swap costs one move, regardless of the number of cascades. A wave scores:

```text
points = (gems removed + obstacle cells damaged) × 10 × cascade number
```

The first wave is ×1, the second is ×2, and so on. A cell of terrain can take at most one point of damage per wave. A gem converted into a special gem is not counted as removed in that wave. Rainbow gems do not count toward any color collection goal.

After a wave, gems fall and empty playable cells refill. New matches trigger further waves automatically without using additional moves. When no valid swap remains, the game tries to reshuffle the existing gems; if no playable permutation is found within the search limit, it generates a new board without resetting score, goals, terrain, or inventory.

Winning on the final move takes priority over losing. After the final cascade animation and a brief settling delay, a result card appears over the board with the score and remaining moves. Use **Next level** to proceed or **Try again** to replay a failed level. A completed level can also be replayed. Restart starts the current level afresh. After the last level, Next level returns to level 1.

## Feedback and contextual tips

Score gains, combos and special activations appear briefly in a translucent overlay spanning the entire top statistics panel, with the original counters retained underneath. No scoring overlay covers the board. The visual feedback timer does not delay input; board-changing animations are kept short and input is locked until the board has settled. The result card still waits briefly after the final cascade.

Tap a special gem, obstacle or hole at any time for a quiet explanation beneath the board. Explanations can be repeated without limits and do not use local storage. The explanation follows selection and clears on deselection, ordinary gem selection, a tap outside the board or a swap/tool action. Temporary notices use the same fixed-height message area and disappear automatically. The tool buttons also explain their actions. Reduced-motion preferences disable celebratory animations and the extra end-of-level delay.

## Sound effects

Original synthesized sound effects accompany selection, swaps, matches, increasingly high-pitched cascades, special blasts, obstacle damage, tools, shuffles and level results. Use the speaker icon next to Restart to toggle sound; the preference is saved locally. Sound starts only after a user gesture and never blocks game input. On iOS, turn off system silent mode and check media volume if no sound is heard. No background music is played.

## Special gems

| Formation | Special gem | Effect when activated |
| --- | --- | --- |
| Three in a line | None | Removes matched gems |
| Four horizontally | Row gem | Clears its entire row |
| Four vertically | Column gem | Clears its entire column |
| T, L or crossing matches | Bomb gem | Clears a 3×3 area centered on the gem |
| Five or more in one line | Rainbow gem | Clears gems of a chosen color when swapped |

Intersecting runs are treated as a single match group; a five-or-longer run takes priority over a crossing match. The engine creates at most one special gem per group at an eligible ordinary gem, preferring the player's swap destination, then source. Newly created special gems are protected from the removal effects of that wave.

Special gems activate when removed by a match, another special gem, or a suitable tool. Two adjacent special gems can be swapped directly, even without making a normal match. Both activate at their new positions. A rainbow gem can be swapped with any adjacent gem to remove gems of that color; two rainbows clear all gems and damage all destructible obstacles once. A rainbow triggered without a swap uses its stored color. Rainbows do not form ordinary color matches.

Special effects may trigger other specials in the same wave, but each affected gem is removed only once. Board-edge blasts are clipped to valid cells; line effects reach across holes and blockers.

## Tools

The icon-only toolbar sits beneath the board. A small number on a limited-use tool shows its remaining inventory.

| Icon | Tool | Default uses per level | Action |
| --- | --- | ---: | --- |
| 💡 | Hint | Unlimited | Highlights a legal swap; does not execute it |
| 🔀 | Shuffle | 2 | Rearranges existing gems while retaining their IDs, colors and special types |
| 🔨 | Hammer | 3 | Removes a chosen gem or damages a chosen obstacle |
| 💣 | Bomb | 1 | Clears or damages cells in a clipped 3×3 area |

Tool counts can vary by level. Tools do not spend normal moves. Hammer and bomb can trigger special gems, score points, damage terrain and start cascades. Select the tool, then tap a target on the board; tap the selected tool again to cancel. A hole cannot be targeted. Shuffle acts immediately. Failed actions do not spend inventory.

## Terrain

| Terrain | Durability | How to remove | Effect on movement |
| --- | ---: | --- | --- |
| Ice | 1 or 2 | Direct hit, including a match, special creation on that cell, or tool | A gem can occupy and move through the cell |
| Wooden crate | 1 or 2 | Direct hit or an orthogonally adjacent gem removal | Blocks swaps, gravity and refill at that cell until removed |
| Stone | 2 | Direct hit by a tool or applicable special effect | Blocks swaps, gravity and refill at that cell until removed |
| Hole | Permanent | Cannot be removed | No gem can occupy this cell |

A normal adjacent match does not damage stone. A single-color rainbow effect does not directly target empty blocked cells. Ice, crates and stones stay at their original coordinates even when gems move or shuffle. The HUD shows remaining obstacle **cells**, not total remaining hit points.

Gravity runs independently within each vertical segment separated by a blocker or hole. Each segment refills independently; there is no diagonal sliding. Destroying a blocker opens that cell to falling and spawning gems.

## Progress

The browser automatically saves the current level, settled board, remaining moves, score, color collection totals, tool counts, obstacle durability and random generator state in local storage. Reloading resumes the saved game when compatible. The game works offline after its resources have been cached by the service worker.

There are currently 24 levels. Levels 1–12 introduce score, color collection, terrain and irregular boards. Levels 13–16 revisit these mechanics with new layouts, 17–20 combine multiple obstacles and collection goals, and 21–24 offer tighter budgets or more layered goals. Level difficulty and tool inventories are configuration values rather than guaranteed difficulty ratings.
