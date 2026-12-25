---
title: "Gilbreath's conjecture: how big a gap would it take to break it?"
date: 2026-11-30
summary: Random prime-like sequences break Gilbreath's pattern only at the very start. After that, a single gap has to be about as large as the number of terms before it, and real primes never come close.
topics: Numbers and sequences
---

## The short version

Write the primes in a row, then the absolute differences between neighbours underneath, then the differences of those, and so on. Every row after the first seems to start with 1. Nobody can prove it, but it has been checked through every prime below 10^14.

{{figure}}

I wanted to know whether this is a fact about primes or about any sequence that looks roughly like them. What I found:

- **Random prime-like sequences fail about 40% of the time, but only at the very start.** A coin-flip "Cramér" model breaks within the first 5 to 20 rows when its first few terms come out wrong, for example when it skips 5 or keeps 9.
- **Give them the real primes up to 100, and nothing ever failed.** That held in 400 runs of 3,000 terms and every run of a million terms, including models with gaps 4x larger than real primes have.
- **A single gap breaks the conjecture once it's about as large as the number of terms before it.** After the 1,229th prime, a gap of about 1,240 is needed; after the 5,000th, about 4,940. The ratio stayed between 1.0 and 1.3 across every position I tested.
- **Real primes are nowhere near that line.** Below 10^14 every prime gap is under 1,000, while the gap needed to break things there is roughly 3 trillion.

## Why it caught my interest

The triangle of differences is a tiny cellular automaton running on the primes. It also has an odd history: Proth published a false "proof" in 1878, and Norman Gilbreath, a magician, rediscovered the pattern on a napkin in 1958. Odlyzko's 1993 paper suggested the conjecture has little to do with primes as such. I wanted to measure how far that idea stretches.

## What I did

All of it is numpy simulation.

1. **Real primes, first million.** I built 800 rows of the difference triangle and checked that every row starts with 1. I also measured G, the number of rows before the front of the triangle settles into a 1 followed only by 0s and 2s. Once it settles it can never leave that pattern. G is 35 at 1,000 primes, 65 at 10,000, 97 at 100,000 and 147 at a million. It tracks the largest prime gap M seen so far: G/M ran from 0.85 to 1.03. Plouffe's 2025 run up to 10^14 found an average G/M of 0.83 and a maximum G of 693, so my small-scale numbers fit his.
2. **Coin-flip primes (the Cramér model).** I kept 2 and 3, then kept each odd number m with probability 2/ln m. Over a million terms, 4 of 10 runs failed, at rows 6, 6, 11 and 16. The runs that survived had G/M of 0.73 to 0.96, just like the real primes.
3. **Where the failures come from.** I copied the real primes up to some cutoff, then switched to random continuation. I also tried a smarter model that skips multiples of 3 (or of 3 and 5, or of 3, 5 and 7), the way real primes do.

| Start copied from real primes | Plain model fails | Skips multiples of 3 fails |
| --- | --- | --- |
| only 2, 3 | 37% | 14.5% |
| primes up to 30 | 6.5% | 3% |
| primes up to 100 | 0% | 0.5% |
| primes up to 1,000 | 0% | 0% |

*400 runs of 3,000 terms each. Every failure came within the first 35 rows.*

4. **Much sparser sequences.** With the true primes up to 1,000 as a seed, I continued with densities of 1/(2 ln m), 8/(ln m)² and even 3/√m. The last has gaps of about 30,000 by the time the numbers reach 40 million. None failed. With large gaps everywhere, neighbouring gaps partly cancel, so the front settles faster than G/M ≈ 0.8 predicts: in the √m model, G/M was only about 0.15 to 0.25.
5. **One isolated gap.** I used the real primes, deleted a block right after the n-th prime to open a gap of size g, then let the real primes resume. Then I searched for the smallest g that breaks the conjecture.

| Gap opened after the n-th prime | Smallest breaking gap | Ratio to n |
| --- | --- | --- |
| n = 10 (after 29) | ~12 | 1.2 |
| n = 100 (after 541) | ~132 | 1.3 |
| n = 600 (after 4,409) | ~594 | 1.0 |
| n = 1,229 (after 9,973) | ~1,240 | 1.0 |
| n = 5,000 (after 48,611) | ~4,940 | 1.0 |

It always breaks at row n exactly. A big gap sends a disturbance down and to the left through the triangle, and the disturbance takes about one row per unit of gap to die out. If it reaches the front column before dying out, the front entry ends up bigger than 1.

## What held up and what didn't

- **Held up:** failures are a start-up effect. Every failure I saw happened in the first few dozen rows, while the front had not yet settled into 1 followed by 0s and 2s. After that, the 0s and 2s act as a shield.
- **Held up:** the rule of thumb "breaks when a gap exceeds about n". For real primes the biggest gap up to the n-th prime is expected to grow like (ln n)², so the margin widens without limit. Even the best proven bound on prime gaps, about p^0.525, stays far below n.
- **Didn't hold:** my first measure of "depth" (the first row where a diagonal drops to 2 or below) was wrong. Diagonals bounce back up millions of times, so only the last time they exceed 2 means anything. I switched to that.
- **Caveats:** the threshold search assumes that a bigger gap never helps, which I didn't prove. I only tested isolated gaps in a background of real primes. None of this is a proof. It's a picture of why the conjecture is so hard to break, and why proving it is still hard.

## What's known

- Odlyzko (1993) checked every prime below 10^13 and argued that many other sequences with small, irregular gaps should behave this way.
- Plouffe (2025) pushed the check to 10^14: G(π(10^14)) = 693.
- Chase proved a random version: if a sequence starts 2, 3 and then takes random gaps from a range that grows slowly with n, then with probability 1 all but finitely many rows start with 0 or 1. My runs suggest the real tolerance is far larger, with gaps up to about the number of terms so far, as long as the start is right.

## What I'd look at next

- Prove or kill the "gap about n" rule for a single gap. It looks like a statement about how long a lone spike takes to decay in an absolute-difference automaton.
- Why are the first ~25 primes special? The plain coin-flip model fails 37% of the time from its start alone. That suggests the structure of small primes, more than their long-run randomness, is what keeps the front at 1.
- Try other seeds, such as numbers with exactly two prime factors or lucky numbers. Odlyzko predicted they would work too, and I'd like to see whether each fails only at its start.

## Sources

- Andrew M. Odlyzko, [Iterated absolute values of differences of consecutive primes](https://www.ams.org/journals/mcom/1993-61-203/S0025-5718-1993-1182247-7), Mathematics of Computation 61 (1993), 373–380.
- Simon Plouffe, [Verification of the Proth–Gilbreath conjecture up to π(10^14)](https://arxiv.org/abs/2510.06688) (arXiv 2510.06688, 2025). Source of the 10^14 check, G = 693 and the average G/M of 0.83.
- Zachary Chase, [A random analogue of Gilbreath's conjecture](https://arxiv.org/abs/2005.00530) (arXiv 2005.00530).
