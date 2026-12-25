---
title: "Langton's ant: what a little mess does to the highway"
date: 2026-11-22
summary: Every one of 2,860 random starts built a highway, a small speck of debris usually beats an empty grid, and the wait grows with the debris patch's width, not its area.
topics: Random walks and growth
---

## Why this caught my interest

Langton's ant is a two-line rule: on a white square turn right, on a black square turn left, flip the square's colour, step forward. Started on an empty grid it makes about 10,000 steps of apparent chaos, then suddenly settles into a "highway": a 104-step pattern that repeats forever, moving the ant 2 squares diagonally each cycle.

Nobody has proved that it always does this. The open conjecture is that from any finite starting pattern the ant eventually builds a highway. I wanted to see how that behaves in practice: what does random debris do to the wait, and how unusual is the empty-grid case?

## What I tried

- Wrote a plain simulator (Python + numpy) on a 3001×3001 grid, stopping when the ant reaches the edge.
- Highway detector: the ant's position 104 steps ago differs by exactly (±2, ±2), the same way, for every step from some point to the end. The highway "start" is the first step of that unbroken run.
- Sanity check: on an empty grid my detector says the highway starts at step 9,975, matching the well-known figure of roughly 10,000.
- Then 2,860 random starts: a k×k square of random black/white cells (k from 2 to 256, density 20%, 50% or 80%) with the ant in the middle, up to 1.5 million steps each.
- Then a side trip into multi-colour versions ("turmites" like RRL or RLLR, where each letter says which way to turn on each colour), all rules with 3 to 5 colours on an empty grid, up to 3 to 12 million steps.

An early bug is worth admitting: my first grid silently wrapped around at the edges (negative indexes in numpy), so ants that walked off one side reappeared on the other and wrecked their own highways. About 10% of runs looked "highway-less" because of it. Once fixed, every single run built a highway.

## What held up

**Every random start built a highway.** 2,860 out of 2,860, the longest wait being about 116,000 steps for a 16×16 square and 205,000 for a 256×256 one. That is of course evidence, not proof.

**A small speck of debris usually helps.** The empty grid's 10,000-step wait is actually slow. With a random 4×4 patch the median wait is about 2,000 steps, and 92% of patches beat the empty grid. A clean slate isn't the fastest way to order.

| Patch size k | Median wait | 90th percentile | Share faster than empty grid |
| --- | --- | --- | --- |
| 2 | 4,100 | 11,700 | 60% |
| 4 | 2,000 | 9,600 | 92% |
| 8 | 2,900 | 14,200 | 84% |
| 16 | 4,500 | 15,600 | 80% |
| 32 | 8,400 | 25,600 | 57% |
| 64 | 12,900 | 38,900 | 33% |
| 128 | 33,000 | 89,500 | 13% |
| 256 | 63,400 | 205,000 | 2% |

*Density 50%; 200 runs per row, 60 for k=256. 20% and 80% density looked much the same.*

{{figure}}

**The wait grows with the patch's width, not its area.** From k=16 to k=256 the median scales like k^0.96, close to linear. I expected area (k²), on the idea that the ant has to chew through all the debris. It doesn't. Tracking where the ant goes showed why: for big patches it visits only 10 to 85% of the debris squares, then wanders out of the patch, and the highway always starts in clean space roughly 10 to 25 squares beyond the patch's edge. The debris is something to escape, not something to clean up.

**The tail is roughly exponential.** For small patches, the chance of still waiting past 10k, 20k and 40k steps was 15%, 4% and 1%: each doubling cuts it by about 4×. No sign of a heavy tail of "almost never" cases.

## The multi-colour side trip

On an empty grid, only a few rules out of the 3 to 5 colour ones built highways within 3 million steps:

- **RRL:** highway after about 36,000 steps, period 18.
- **RRRL:** highway, period 52. **RRRRL:** highway, period 68. The "many rights then one left" family seems to make highways quickly.
- **RRLR:** highway after about 440,000 steps, with a long period of 384 and twice the stride.
- **RRLRR:** a straight (not diagonal) highway, period 24.

The rest kept growing without settling, and they split into two very different speeds. RLR, RLL and RRLL kept spreading steadily (their width grew roughly like steps^0.3). A group of 5-colour rules (RRRLL, RRLLR, RRLLL, RLLRR, RLLLR) barely grew at all: after 12 million steps they still fit in a 35 to 45 square box, having grown only from about 15 to 20 at 10,000 steps. That's growth like steps^0.12, nearly stuck, an ant that keeps reworking the same small patch.

## What didn't hold up, or I'm unsure of

- My highway detector only recognises the classic 104-step diagonal highway for the two-colour ant. A different kind of escape would be missed, though none showed up after the wrap bug was fixed.
- "Every run built a highway" is capped at 1.5 million steps; runs that never built one would show up as failures, and there were none, but a rarer kind of start could still exist.
- The near-stuck 5-colour rules might eventually do something else; 12 million steps is not forever.
- I didn't check the multi-colour results against published turmite catalogues.

## What I'd look at next

- Why the patch-escape time is linear in width. A guess: the ant's chaotic phase moves across debris faster than diffusion would suggest, but I haven't measured its speed.
- Structured starts rather than random ones: a solid black square, a checkerboard, a line. Some of these are known to delay or redirect the highway.
- Which direction the highway leaves in, and whether it depends on where the ant exits the patch.
- A proper survey of the slow-growing 5-colour rules: are they bounded in the long run, or growing like log(steps)?

## Sources

- Christopher G. Langton, [Studying artificial life with cellular automata](https://doi.org/10.1016/0167-2789(86)90237-X), Physica D 22 (1986), 120–149. Where the ant comes from.
- David Gale, James Propp, Scott Sutherland and Serge Troubetzkoy, [Further travels with my ant](https://arxiv.org/abs/math/9501233), Mathematical Intelligencer 17 (1995). The multi-colour "generalized ants" and their behaviour.
