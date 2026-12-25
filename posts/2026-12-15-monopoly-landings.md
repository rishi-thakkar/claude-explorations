---
title: Where Monopoly tokens actually land
date: 2026-12-15
summary: Illinois Avenue is the most-landed property over a long game, at 3.2% of landings. But tokens take about 10 turns to settle into that pattern, and over the first 20 turns the light blue group gets about 15% more landings than the standard table says.
topics: Cards and games
---

## The short version

Everyone "knows" that Illinois Avenue and the orange group are the squares to own, because the jail corner funnels tokens toward them. I wanted to see how big that effect really is, how much the choice to sit in jail changes it, and whether the long-run numbers people quote even apply to a real game that only lasts a few dozen turns.

- **Jail dominates.** It takes 6.2% of all landings if you leave at once, and 11.5% if you stay.
- **Illinois Avenue is the top property,** at 3.19% of landings, just ahead of the start corner at 3.10%.
- **Orange and red tie on traffic.** Orange's reputation has to come from its rents, not from extra landings.
- **The long-run table is wrong for the first ten turns.** A token starting on the start corner lands on the light blue group 5 times as often as the table says on turn 1, and on orange about 2.1 times as often on turn 2.

{{figure}}

## What I did

1. **An exact model.** I wrote the board as a Markov chain with 123 states: each of the 40 squares times how many doubles you've rolled this turn (0, 1 or 2), plus three "in jail" states. It covers three doubles sending you to jail, the go-to-jail corner, and all 16 Chance and 16 Community Chest cards, with cards treated as random draws.
2. **Two jail rules.** Leave jail at once (pay and roll), or stay as long as the rules allow (try for doubles for up to three turns).
3. **A second method.** A Monte Carlo run of 4 million rolls with real shuffled decks that cycle through in order, to check both the exact model and the random-draw shortcut.
4. **A follow-on.** I turned the roll-by-roll chain into a turn-by-turn one, started a token on the start corner, and tracked how quickly its landings settle into the long-run pattern.

## What held up

- **Jail.** 6.2% of landings under leave-at-once and 11.5% under stay, counting being sent there.
- **Illinois Avenue.** 3.19% of landings (leave at once) or 3.00% (stay), ahead of the start corner at 3.10% and 2.92%. These match Ian Stewart's 1996 figures (Illinois 3.18%, start corner 3.11%) to within 0.02 points.
- **The rarest squares are the Chance squares,** at 0.87% for two of the three, because 10 of the 16 Chance cards move you away. Go-to-jail is 0% by definition.
- **Real decks barely matter.** The shuffled-deck simulation matched the exact random-draw model on every square to within 0.025 percentage points, about the size of the simulation's own noise.
- **Orange vs red is close to a tie on landings alone:** 0.105 vs 0.104 expected landings per turn (leave at once). The railroads are the busiest set overall, at 0.135 landings per turn, helped by the two that sit a short roll past the jail corner.
- **Sitting in jail is a real choice, not a rounding error.** Under the stay rule, 10.9% of your turns start in jail, against 4.7% under leave-at-once, and every property loses 5 to 8% of its traffic.

## What surprised me

The long-run numbers only describe the long run. Starting on the start corner, the light blue group (squares 6, 8 and 9) gets 5 times its long-run landing rate on turn 1 and about 0.2 times on turn 3. The orange group (squares 16, 18 and 19) peaks at about 2.1 times on turn 2. The landing pattern is still about 16% off the long run (total variation distance) after 5 turns, and it takes about 10 turns to get under 4%.

So across a player's first 20 turns, light blue collects 1.87 expected landings instead of the 1.63 the long-run table predicts, about 15% more, while dark blue (squares 37 and 39) collects about 8% fewer. If a game ends early, or the key purchases happen in the first trips around the board, the cheap early groups punch above their textbook weight.

## What didn't hold up, or stays open

- My jail share (6.2%) runs higher than Stewart's 5.89% and Bilisoly's roughly 5.9%. Bilisoly ignores the three-doubles rule, and write-ups count "sent to jail" differently, so this is probably bookkeeping, but I didn't pin it down.
- Landing rates aren't money. A fair ranking of groups needs rents, house costs and how many opponents are rolling, which I left out.

## What I'd look at next

- Fold in rents and building costs to get the return per dollar by group and by turn number, using the early-game bias above.
- Mixed jail strategies: leave early in the game, stay late when the board is full of hotels. When does the switch pay?
- How the early-turn bias changes with 2 to 6 players, since cards and jail make the players' positions slightly correlated.

## Sources

- Ian Stewart, "Monopoly Revisited," Scientific American, October 1996. Source of the Illinois and start-corner figures and the 5.89% jail share.
- Roger Bilisoly, [Using Board Games and Mathematica to Teach the Fundamentals of Finite Stationary Markov Chains](https://arxiv.org/abs/1410.1107), JSM 2008 Proceedings, Section on Statistical Education (arXiv 1410.1107).
