---
title: "How long before a random loop ties itself in a knot?"
date: 2026-12-23
summary: Random loops of equal sticks knot themselves by pure chance. About 29% of 100-stick loops are knotted and 96% of 800-stick ones, and squeezing a loop into a small ball makes knots far more likely.
topics: Random walks and growth, Everyday life
---

## Why it caught my interest

Holiday lights and earbuds come out of storage knotted, though nothing wants them to knot. I wanted to see how fast knots appear by pure chance in a closed loop of equal sticks joined at random angles, and what happens when the loop is crammed into a small space, as a cord in a box or DNA in a virus shell is.

## What I tried

- **Loops:** n unit sticks, started as n/2 random directions plus their opposites in shuffled order (closes automatically), then mixed with crankshaft moves (spin the stretch between two corners about the line joining them).
- **Knot tests:** flatten onto a random plane, read the crossings, and compute the knot determinant (1 if unknotted, 3 trefoil, 5 figure-eight) and the Alexander polynomial at t = 5 (a power of 5 if unknotted). Either test failing proves a knot; rare knots pass both, so knots are slightly undercounted.
- **Checks:** drawn trefoil, figure-eight and torus knots all came out right; three random views of each loop agreed (after fixing an early bug from sticks that doubled straight back, which made crossings ill-defined).
- **Runs:** 2,000 loops per length up to 300 sticks, 1,000 at 400 to 800. Confinement: 600 loops each for 50 and 100 sticks in balls of radius 1.5 to 10 stick lengths, with a check that the mixing had settled.

## What held up

| Sticks | Knotted | Trefoil | Figure-eight |
|---|---|---|---|
| 20 | 3.9% | 3.4% | 0.4% |
| 100 | 28.6% | 17.1% | 3.6% |
| 200 | 52.6% | 22.6% | 4.2% |
| 400 | 77.7% | 18.5% | 3.3% |
| 800 | 95.6% | 7.8% | 1.9% |

{{figure}}

- The chance of staying unknotted falls as exp(−n/N0). My fit on 200+ sticks gives N0 about 251 (rough 95% range 224 to 284). A study of nearly two billion loops found 246.5 for the same pure-exponential fit (259 with a small correction term).
- Trefoils peak near 200 sticks at about 23% of loops, then complex knots take over. Trefoils outnumber figure-eights about 4 to 5 times, near the published 4.6.

**Confinement, 100 sticks:** free 29% knotted; ball radius 10: 36%; radius 6: 40%; radius 4: 61%; radius 3: 82%; radius 2: 99%. In the tightest balls trefoils vanish and nearly every knot is too complex for my simple naming, matching the DNA-in-virus-shell finding that almost all knots there had over 10 crossings. For 50 sticks: free about 13%, radius 2: 66%, radius 1.5: 91%.

## What didn't, or isn't settled

- Even a roomy radius-10 ball raised knotting from 29% to 36%, with about 1 move in 6 rejected. My guess: spread-out loops (mostly unknotted) have fewer places to sit inside the ball, so it favors compact ones. Untested.
- I didn't match the published confinement setup exactly, so only the trend is compared.
- Knots with trivial Alexander polynomial are missed.

## What I'd look at next

Give the sticks thickness (known to push N0 far higher), and confine the loop's center rather than a fixed point to test the "places to sit" idea.

## Sources

- Xiong, Taylor, Dennis and Whittington, [Knot probabilities in equilateral random polygons](https://arxiv.org/abs/2108.07197) (2021), arXiv:2108.07197.
- Raymer and Smith, Spontaneous knotting of an agitated string (2007), PNAS 104.
- Arsuaga, Vázquez, Trigueros, Sumners and Roca, Knotting probability of DNA molecules confined in restricted volumes (2002), PNAS 99.
