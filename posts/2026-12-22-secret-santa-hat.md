---
title: "The Secret Santa hat isn't fair"
date: 2026-12-22
summary: The usual Secret Santa hat draw, where you put your own name back and redraw, isn't fair. People lean toward drawing someone who drew before them, and the last drawer gets the second-to-last drawer's name nearly twice as often as a fair draw would.
topics: Everyday life, Cards and games
---

## Why it caught my interest

It's Secret Santa week, and almost every group draws the same way: names in a hat, draw one at a time, put your own name back and redraw, and start over if the last person is stuck with their own name. It always ends with a valid draw. I wanted to know whether every valid draw is equally likely.

## What I tried

- Exact calculation for 3 to 9 people: I followed every branch of the draw with exact fractions and compared the result with a fair (uniform) choice among valid draws.
- Simulation for 10 to 300 people, to see whether the bias fades in large groups.
- Side checks: how often the draw forms one big gift circle, how often two people draw each other, how often restarts happen, and the couples version where partners can't draw each other.

{{figure}}

## What held up

- **Not uniform:** the most likely outcome is exactly n − 1 times as likely as the least likely (7x for 8 people). The total gap from fair is about 12% and barely moves from 4 to 9 people.
- **Most likely draw:** everyone gives to the person who drew just before them. Least likely: everyone gives to the person who draws next.
- **Why:** your own name is the one you can't take, so it tends to stay in the hat and go to someone after you.
- **Last drawer:** gets the second-to-last drawer's name 1.56x as often as fair with 8 people, and about 2x with 50 to 300 people. It doesn't wash out.
- **Loop shapes barely change:** one big circle 34.0% fair vs 34.1% hat; at least one mutual pair 39.4% vs 39.2%, near the known 1 − e^(−1/2) ≈ 39% limit.
- **Restarts:** about 9% of passes for 8 people, 4% for 20, under 1% for 100.

## Fair alternatives

- Shuffle all names and hand them out; if anyone gets their own, reshuffle. Exactly fair, about 2.7 tries on average (37% of shuffles work).
- With couples who can't draw each other, about 12 to 13% of shuffles work for 4 to 15 couples, heading to e^(−2) ≈ 13.5%.

## What didn't hold up

- My guess that restarts would be common: they're rare and get rarer with size.
- I expected the bias to fade in large groups. The overall gap stays near 12% for small groups, and the last drawer's bias grows toward 2x.
- The large-group figures (n = 100 and 300) are from simulation, with about ±5% noise.

## What I'd look at next

An exact formula for the last drawer's bias as groups grow, and a small change to the hat procedure that removes the bias without a full reshuffle.

## Sources

- SAS blog, ["Secret Santa: What is the probability that someone pulls her own name from a hat?"](https://blogs.sas.com/content/iml/2013/12/04/probability-of-pulling-your-own-name-from-a-hat.html) (2013).
- Steinicke, Penz and Penz, ["On a combinatorial problem in the Secret Santa ritual"](https://arxiv.org/abs/2003.06269) (2020), arXiv:2003.06269.
