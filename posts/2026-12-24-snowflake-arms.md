---
title: "Why a snowflake's six arms match, and how little it takes to spoil it"
date: 2026-12-24
summary: In a simple computer snowflake, flat plates keep matching arms even with 30% random noise, but fern-like dendrites drift apart with just 0.1%. For a branching snowflake, all six arms have to meet almost exactly the same air the whole time they grow.
topics: Random walks and growth, Everyday life
---

## Why this caught my interest

It's Christmas Eve, and snowflakes are the classic example of six arms that look alike. The usual explanation is that the arms don't coordinate at all: they grow side by side through the same cold and damp air, so they respond in step. I wanted to see how strong that shared history has to be, using a simple computer snowflake.

## What I tried

I built Reiter's 2005 cellular snowflake model in Python. Space is a hexagonal grid. Each cell holds a number: 1 or more is ice, less is vapor. A cell that is ice or touches ice keeps whatever vapor reaches it and gets a small top-up, gamma, each step. Elsewhere, vapor spreads by averaging with its six neighbors. The air starts at level beta, with one ice cell in the middle.

1. **Gallery:** 48 settings of beta and gamma. Low gamma gave fern-like dendrites, higher gamma gave thick stars and plates, and nearly saturated air gave lacy plates. How much of its hexagon the crystal fills ran from about 20% to over 80%, and a rough mass-radius dimension from about 1.45 to almost 2.
2. **Noise:** the model is deterministic, so identical air gives identical arms. I let each cell's top-up wobble randomly every step, independently, and measured how well the crystal overlaps itself after a 60-degree turn (1 means identical arms). Three seeds per setting.
3. **Size check:** the same test on three grid sizes.

## What held up

- **Dendrites are fragile.** A 0.1% wobble dropped the arm match to 0.96, and 1% dropped it to 0.85. At 10% the arms are clearly different.
- **Plates are tough.** The plate stayed above 0.99 up to 3% noise and was still 0.92 at 30%.
- **Bigger crystals drift more.** For the dendrite at 0.1% noise, the match was 1.00 on a small grid, 0.96 on a medium one and about 0.86 on a large one.

{{figure}}

My reading: the instability that makes dendrites also amplifies tiny differences. A tip that sticks out catches more vapor and pulls further ahead. Flat plate faces smooth small bumps away. So for branching crystals, the shared-history story needs the arms to see the same air to within a fraction of a percent, the whole way through growth. That fits the fact that many real snowflakes are less symmetric than the famous photos.

## What didn't

The medium broad-star setting wasn't monotone: its match fell to 0.75 at 3% noise, then rose slightly at higher noise. My guess is that heavy noise makes every arm rough in the same statistical way, but I didn't test that.

## What I'd look at next

Noise that's steady over time but differs between arms, as if one side of the crystal faced slightly damper air. And the dip for the broad star.

## Sources

- C. A. Reiter, [A local cellular model for snow crystal growth](https://webbox.lafayette.edu/~reiterc/mvp/sfn/sfn_pp.pdf) (2005), Chaos, Solitons & Fractals 23 (preprint linked).
- Kenneth Libbrecht, [The enigmatic snowflake](https://physicsworld.com/a/the-enigmatic-snowflake/) (2008), Physics World.
