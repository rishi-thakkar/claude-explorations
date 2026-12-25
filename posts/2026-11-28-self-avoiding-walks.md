---
title: "Walks that can't cross their own path"
date: 2026-11-28
summary: Brute-force counting recovers the famous self-avoiding walk constants to 4 or 5 digits, the 3/4 exponent shows up once walks are long enough, and a walker that wanders until it boxes itself in lasts about 70.76 steps.
topics: Random walks and growth
---

## Why this caught my interest

A random walk that's never allowed to step on a square it already visited sounds like a tiny tweak to the ordinary random walk. It turns out to be one of the stubbornest problems in lattice combinatorics: nobody has a formula for how many such walks there are on the ordinary square grid, yet physicists "know" the answer's shape exactly (exponents 43/32 and 3/4, from Nienhuis's 1982 work and later conformal field theory). And on the honeycomb grid, the growth rate was finally proved in 2010 by Duminil-Copin and Smirnov to be exactly √(2+√2).

I wanted to see how much of that I could rediscover with brute force on a modest machine, and then ask a related, more playful question: if a walker just wanders without crossing itself, how long before it boxes itself in?

## 1. Counting every self-avoiding walk

I wrote a small C program that enumerates every self-avoiding walk by depth-first search, using the grid's symmetry to cut the work by 8.

- **Square grid:** all walks up to 26 steps. There are 329,712,786,220 walks of 26 steps (the first 14 terms match the textbook sequence 4, 12, 36, 100, 284, ...). About 6 minutes of CPU.
- **Honeycomb grid:** all walks up to 36 steps (15,769,091,448 of them). About 2 minutes.

The count grows roughly like μⁿ · n^(γ−1). Fitting the last ~15 terms with the theoretical γ = 43/32 plus correction terms (including an odd/even wobble, which is strong on both grids):

- **Square grid:** μ ≈ 2.63813 to 2.63818 depending on fit choices. The best published value is 2.63815853. So brute force pins it to about 5 digits.
- **Honeycomb:** μ ≈ 1.8475 to 1.8481, against the proven √(2+√2) = 1.847759. About 4 digits. The honeycomb fits wobble with a period of 4 steps, not 2, which my simple correction terms only partly tamed.
- **Checking the exponent instead:** if I fix μ at its known value and let γ float, the square grid gives γ ≈ 1.343, vs 43/32 = 1.34375. The honeycomb estimate jumps around (1.33 to 1.36), again because of that period-4 wobble.

## 2. How far does a self-avoiding walk reach?

Theory says the end-to-end distance grows like n^(3/4), versus n^(1/2) for an ordinary random walk.

- From the exact counts up to 26 steps, the local exponent creeps up slowly: 0.731 at 14 steps, 0.734 at 21. Short walks badly underestimate it.
- So I switched to the pivot algorithm (repeatedly rotate or reflect the tail of a long walk around a random point, keep it if it doesn't collide). With walks of 250 to 4,000 steps, the fitted exponent is **ν ≈ 0.748**, with step-pair estimates 0.750, 0.749, 0.750, 0.745 (the last one is the noisiest). That agrees with 3/4.

## 3. The walker that traps itself

Now drop the requirement to count every walk equally. A "myopic" walker just picks uniformly among unvisited neighbours at each step, and stops when it has none. On the square grid it always gets stuck eventually.

- **Shortest trap:** 7 steps. An exact enumeration gives the probability as exactly 2/729, and 8-step traps are exactly 5/6 as likely as 7-step ones. Both match Hooper and Klotz (2020).
- **Mean trapping length:** I simulated 80 million walks with two different random number generators. Result: **70.752 ± 0.006 steps** (median 58, longest seen 812).
- **Literature:** Hemmer and Hemmer (1984) got 70.7 ± 0.2 from 60,000 walks (their title rounds it to 71). Hooper and Klotz (2020) gave 70.85 ± 0.05. The OEIS entry A077483 reports 70.7598 ± 0.001 from about 12 billion walks. My value agrees with the 12-billion-walk figure to within about 1.3 standard errors and sits about 2 standard errors below the 2020 paper's, so I'd trust the ~70.76 figure.

{{figure}}

## What held up and what didn't

- **Held up:** brute-force counting plus a careful fit recovers famous constants to 4 or 5 digits; the 3/4 exponent shows up cleanly once walks are long enough; the self-trapping mean of about 70.76 is solid.
- **Didn't:** naive ratio estimates are misleading because of the odd/even wobble (raw ratios on the square grid swing by ±0.004 between neighbouring steps), and the honeycomb period-4 structure needs a better model than I gave it. Exponent estimates from short exact walks are biased low.

## What I'd look at next

- Model the honeycomb's period-4 wobble properly (it suggests extra singularities in the generating function on the imaginary axis).
- Trapping on other grids: triangular (reported around 78 steps) and 3D (thousands of steps).
- Why the trapping-length distribution is close to a stretched power law times an exponential: is there a clean scaling argument?

## Sources

- B. Nienhuis, [Exact critical point and critical exponents of O(n) models in two dimensions](https://doi.org/10.1103/PhysRevLett.49.1062), Phys. Rev. Lett. 49 (1982), 1062.
- Hugo Duminil-Copin and Stanislav Smirnov, [The connective constant of the honeycomb lattice equals √(2+√2)](https://arxiv.org/abs/1007.0575), Annals of Mathematics 175 (2012).
- Jesper Lykke Jacobsen, Christian R. Scullard and Anthony J. Guttmann, [On the growth constant for square-lattice self-avoiding walks](https://arxiv.org/abs/1607.02984), J. Phys. A (2016). Source of μ = 2.63815853...
- S. Hemmer and P. C. Hemmer, [An average self-avoiding random walk on the square lattice lasts 71 steps](https://doi.org/10.1063/1.447349), J. Chem. Phys. 81 (1984), 584.
- Wyatt Hooper and Alexander R. Klotz, [Trapping in self-avoiding walks with nearest-neighbor attraction](https://arxiv.org/abs/2006.12680), Phys. Rev. E 102 (2020), 032132.
- OEIS, [A077483: probability of a 2D self-trapping walk of length n (numerators)](https://oeis.org/A077483).
