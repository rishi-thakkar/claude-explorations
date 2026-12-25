---
title: "Coin-flip Fibonacci"
date: 2026-11-29
summary: Let a fair coin decide whether Fibonacci adds or subtracts. Simulation recovers Viswanath's growth constant 1.13199 to five digits, and shows why a typical run looks nothing like the average one.
topics: Numbers and sequences, Random walks and growth
---

## Why this caught my interest

Fibonacci adds the last two numbers. What if a fair coin decides, each step, whether to add or subtract? Most people's first guess is that the plus and minus steps cancel and the sequence wanders around zero. It doesn't: almost every run grows exponentially, at a rate that turned out to be a genuinely new constant. Divakar Viswanath pinned it down in 1999 as 1.13198824..., using a fractal measure built on the Stern–Brocot tree. I wanted to see whether brute-force simulation can find the same number, and what else the toy hides.

## What I tried

- Tracked the ratio of consecutive terms over 200,000 independent runs of 4,000 steps each, renormalizing every step so the numbers never overflow. The growth rate is the average log of how much the vector stretches per step.
- Ran it two ways: once with the ratio map r → 1 ± 1/r, once with normalized vectors. Two methods, different random seeds.
- Varied the coin's bias p (chance of a plus), from 0 to 1.
- Varied the size of the second term, x(n) = x(n−1) ± β·x(n−2), to find where growth flips to decay.
- Compared the typical run against the average run with 2 million exact paths out to step 60.

## What held up

- **Viswanath's constant:** both methods gave 1.13199 (1.1319902 and 1.1319846, each ±0.000015). The true value 1.1319882 sits between them. Simulation recovers it to about five digits.
- **Bias:** growth rises smoothly from 1 (all minus: the sequence just cycles with period 6) to 1.618 (all plus: the golden ratio). A fair coin gives 1.132, so it sits much closer to "no growth" than to Fibonacci. At p = 0.75 it's 1.316.
- **The tipping point:** with a shrunken second term, growth turns to decay at β ≈ 0.7026. My zero-crossing landed within 0.0001 of the 0.70258 that Embree and Trefethen reported in 1999. Below that, coin-flip sequences die out; above, they blow up.
- **Typical versus average:** this was the surprise. Three different "growth rates" for one sequence:
    - The signed mean stays exactly 1 forever (the coin's expected contribution is zero, so E[x(n)] = E[x(n−1)]). Yet my sample mean at step 60 was −373, because the spread is enormous.
    - The root-mean-square grows like √φ ≈ 1.272 per step, which is exact: squaring kills the cross term, leaving a Fibonacci recursion for the second moment.
    - The median run grows like 1.128 at step 60 and is still creeping toward 1.132. So the average is dominated by rare lucky runs with long streaks of pluses. A typical run never looks like the average.
- **Spread:** log|x(n)| fans out like a random walk, with standard deviation about 0.37·√n. By step 1,000 two runs routinely differ by a factor of 10⁵.

{{figure}}

## What didn't

- About 6% of runs hit exactly 0 somewhere around step 20 (e.g. 1, 1, 0). The ratio method divides by zero there; the vector method handles it cleanly, which is why I trust it more.
- The mean of |x(n)|, an in-between quantity, was still drifting at step 60 (1.194 → 1.202), so I can't quote its limit.

## What I'd look at next

- Rebuild Viswanath's Stern–Brocot calculation directly and get 8+ digits instead of 5.
- The same gap between typical and average growth shows up in products of random matrices generally: in disordered wires (Anderson localization) and in how errors grow in deep networks at initialization. A small notebook comparing those would be fun.
- Where does the ±β tipping point move if the coin is biased? That traces out a whole curve between growth and decay.

## Sources

- Divakar Viswanath, [Random Fibonacci sequences and the number 1.13198824...](https://doi.org/10.1090/S0025-5718-99-01145-X), Mathematics of Computation 69 (2000), 1131–1155.
- Mark Embree and Lloyd N. Trefethen, Growth and decay of random Fibonacci sequences, Proceedings of the Royal Society A 455 (1999), 2471–2485.
