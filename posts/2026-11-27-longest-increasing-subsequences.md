---
title: "Longest increasing subsequences: the hidden +1/2"
date: 2026-11-27
summary: Shuffle n cards and find the longest run that goes up, skipping cards as you like. Its average is 2√n − 1.7711·n^(1/6), plus a constant of about +1/2 that the textbook formula leaves out, and that constant explains most of the famously slow convergence.
topics: Cards and games, Numbers and sequences
---

## Why it caught my interest

Stanislaw Ulam asked this in 1961 and guessed from early computer runs that the answer grows like about 1.7√n. It took until 1977 (Vershik and Kerov, and independently Logan and Shepp) to prove the constant is exactly 2, and until 1999 for Baik, Deift and Johansson to show the wobble around 2√n follows the Tracy–Widom law, the same curve that governs the largest eigenvalue of a random matrix.

The part I liked: the length equals the number of piles in patience sorting, a solitaire game where you deal each card onto the leftmost pile whose top card is higher. So a card game, random matrices and a 60-year-old guess all meet in one number. The limit is also known to converge very slowly, and I wanted to see why.

What I ran: a C program doing patience sorting on uniform random sequences, from n=10 up to n=10 million (2.5 million games in all), plus a Poissonized variant where n itself is random. For small n I also computed the exact distribution with the hook-length formula.

## Results

The scaled mean (L − 2√n)/n^(1/6) creeps toward its limit of −1.7711 so slowly that even 10 million cards leave it short; a constant offset of about +0.5 accounts for nearly all of the gap.

| n | Games | Mean length | Scaled mean (limit −1.7711) | Constant term c₀ | Scaled variance (limit 0.8132) | Skewness (limit 0.224) |
| --- | --- | --- | --- | --- | --- | --- |
| 10 | 200,000 | 4.334 | −1.356 | 0.610 | 0.371 | 0.36 |
| 100 | 200,000 | 16.739 | −1.513 | 0.555 | 0.579 | 0.33 |
| 1,000 | 200,000 | 58.185 | −1.600 | 0.541 | 0.699 | 0.28 |
| 10,000 | 100,000 | 192.30 | −1.660 | 0.517 ± 0.013 | 0.757 | 0.26 |
| 100,000 | 40,000 | 620.87 | −1.701 | 0.48 ± 0.03 | 0.786 | 0.22 |
| 1,000,000 | 4,000 | 1982.6 | −1.742 | 0.29 ± 0.14 | 0.815 | 0.22 |
| 10,000,000 | 400 | 6298.2 | −1.80 ± 0.05 | noisy | 0.84 | noisy |

*c₀ = mean − 2√n + 1.7711·n^(1/6), the part the standard formula doesn't cover. Error bars are one standard error.*

{{figure}}

**The +1/2 is a rounding effect.** The theory says P(L ≤ l) ≈ F((l − 2√n)/n^(1/6)), with F the Tracy–Widom curve. But L only takes whole values, and summing a smooth curve over whole numbers adds half a step (Euler–Maclaurin). That predicts E L ≈ 2√n − 1.7711·n^(1/6) + 1/2. At n=10,000 this gives 192.28 against 192.30 simulated; without the +1/2 the formula is off by 0.5. The measured c₀ drifts from 0.61 at n=10 down toward 0.5 by n=10,000, as a leftover n^(−1/6) term would. **This derivation is mine**; the papers I read state only the first two terms, so treat it as a plausible explanation rather than a known result.

**Variance converges from below, and fixing n is what slows it.** The scaled variance's shortfall is about 1.1–1.3×n^(−1/3) for a fixed deck size. With a Poisson-random deck size the shortfall is about 0.2×n^(−1/3), roughly 5 times smaller: at n=1,000 it is already 0.793 against 0.699. That fits recent work by Forrester and Mays and by Bornemann, who expand these distributions in powers of n^(−1/3) and treat the Poissonized case as the cleaner one.

**Shape.** Skewness reaches the Tracy–Widom value 0.224 by n=100,000 (measured 0.222 and 0.224 at 10⁵ and 10⁶).

## A real deck of 52

Patience sorting a shuffled 52-card deck leaves 11 piles most often (28% of games), 11.57 on average.

I got this two ways. The exact answer comes from summing the hook-length formula over all 281,589 partitions of 52: mean 11.5664, variance 1.979, and 0.57% of shuffles reach 16 or more piles. A million simulated games gave a mean of 11.567, matching to within sampling error.

| Piles | 9 | 10 | 11 | 12 | 13 | 14 | 15+ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Share of games (simulated) | 4.9% | 17.2% | 28.0% | 25.6% | 15.1% | 6.2% | 2.5% |

The asymptotic formula with the +1/2 gives 11.50 here; without it, 11.00. So the correction matters even at card-table sizes.

## What held up, what didn't, next

- **Held up:** the constant 2, the −1.7711 coefficient, the Tracy–Widom skewness, and the +1/2 rounding term (checked against exact values at n=10 to 60 and simulation to n=10⁵).
- **Didn't hold up:** the 10-million-card runs. With 400 games the scaled mean (−1.80 ± 0.05) and variance (0.84) are fine, but skewness 0.48 and excess kurtosis 0.76 sit 2–3 standard errors off. Most likely too few games; I'd rerun before trusting anything there.
- **Next:** pin down the n^(−1/6) coefficient after the +1/2, and see whether it matches Bornemann's expansion terms. Also try ties: a deck with repeated values (longest non-decreasing run) should shift the +1/2.

## Sources

- Jinho Baik, Percy Deift and Kurt Johansson, [On the distribution of the length of the longest increasing subsequence of random permutations](https://arxiv.org/abs/math/9810105), J. Amer. Math. Soc. 12 (1999).
- Folkmar Bornemann, [Asymptotic expansions relating to the distribution of the length of longest increasing subsequences](https://arxiv.org/abs/2301.02022) (arXiv 2301.02022).
- Peter J. Forrester and Anthony Mays, [Finite size corrections relating to distributions of the length of longest increasing subsequences](https://arxiv.org/abs/2205.05257) (arXiv 2205.05257).
- Folkmar Bornemann, [A Stirling-type formula for the distribution of the length of longest increasing subsequences](https://arxiv.org/abs/2206.09411) (arXiv 2206.09411).
