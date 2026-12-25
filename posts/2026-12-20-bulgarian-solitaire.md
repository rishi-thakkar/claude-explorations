---
title: "Bulgarian solitaire: a random deal is almost the slowest deal"
date: 2026-12-20
summary: In Bulgarian solitaire, each turn you take one card from every pile to make a new pile. A deck of 1,275 cards can take at most 2,450 turns to settle, and a random split averages 98.5% of that. Almost every start is close to the slowest.
topics: Cards and games, Numbers and sequences
---

## Why it caught my interest

Split a deck into piles. Each turn, take one card from every pile and make a new pile from them. With a triangular number of cards (1, 3, 6, 10, 15, ..., k(k+1)/2) the piles always settle into a staircase k, k−1, ..., 1. Any other deck size ends in a short loop. The worst case is a solved problem: Knuth conjectured, and Igusa and Bentz proved, that a triangular deck settles within k(k−1) turns, and Toom found the start that needs exactly that. I wanted the ordinary case: from a random split, how long does it usually take?

## What I tried

- **Every split of every deck from 1 to 60 cards** (almost a million splits at 60), timing each one to its loop.
- **Larger triangular decks, up to 1,275 cards (k = 50)**, sampling splits uniformly at random using exact partition counts.
- **A second meaning of random:** stack the deck and cut between each pair of neighbouring cards on a coin flip, which gives many small piles.
- **Where the time goes:** counting how many cards sit above the staircase each turn.
- **Check:** Toom's start took exactly k(k−1) turns for every k from 3 to 14.

{{figure}}

## What held up

- **A random split is nearly the worst split.** Average turns as a share of k(k−1): 67% at 21 cards, 83% at 55, 95% at 210, 97.5% at 820, 98.5% at 1,275. The gap to the worst case grows about like k, while the worst case grows like k².
- **Cut decks are quicker but still slow:** about 80 to 88% of the worst case, with no clear climb toward 100% up to k = 50.
- **Triangular deck sizes are the slow ones.** For all decks up to 60 cards, worst and average times both spike at triangular sizes. 50 cards average about 21 turns; 55 cards average 75.
- **Loops for other deck sizes are tiny,** length k+1 or a divisor of it, one loop per necklace of the extra cards. My counts matched the known necklace formula every time.
- **The last few stray cards take most of the time.** At k = 40 a random split is down to 4 cards off the staircase after about 74% of its run, and the final single misplaced card takes about 95 turns (roughly 2.4k) to walk into place.

## What didn't

- The cut-deck curve is bumpy (dips at k = 35 and 50); 60 samples per point can't tell whether it levels off.
- I found no published average-case result in the two surveys I read, so I can't say whether this is already known.

## What I'd look at next

- Is the gap between average and worst about c·k for uniform splits, and what is c?
- Why cut decks differ: their first turn builds one huge pile from about n/2 tiny ones. Does that give a lasting head start?

## Sources

- Vesselin Drensky, [The Bulgarian solitaire and the mathematics around it](https://arxiv.org/abs/1503.00885), arXiv:1503.00885.
- Romeo Meštrović, [A short survey of the game Bulgarian solitaire and related games](https://arxiv.org/abs/2607.17194), arXiv:2607.17194.
