---
title: "When does forgiving beat punishing? Evolving strategies in a noisy prisoner's dilemma"
date: 2026-12-17
summary: In a prisoner's dilemma where moves sometimes misfire, tit-for-tat almost never wins. Win-stay, lose-shift takes over only when mutual cooperation pays a bit more than the textbook 3 points (about 3.3), and a little noise actually helps it.
topics: Cards and games
---

The repeated prisoner's dilemma has a famous hero, tit-for-tat: cooperate first, then copy whatever the other player did last. It is simple, nice and hard to exploit. Its weak spot is mistakes. If one move gets flipped by accident, two tit-for-tat players fall into an echo of retaliation, and their average payoff drops from 3 to about 2.25 with the usual payoffs. I wanted to know which strategy evolution actually picks once mistakes happen, and how much that depends on the payoffs.

## The setup

Each strategy remembers only the last round. It is four numbers: the chance of cooperating after (we both cooperated), (I cooperated, you defected), (I defected, you cooperated) and (we both defected). Tit-for-tat is (1, 0, 1, 0). Win-stay, lose-shift is (1, 0, 0, 1): keep your move after a good result, switch after a bad one.

Every intended move is flipped with a small chance, the noise. With noise, the long-run payoff between two such strategies is exact: it comes from the stationary distribution of a four-state Markov chain.

Evolution runs in the usual "rare mutation" way. A population of 100 all plays one strategy. A random mutant (four uniform numbers) appears and either takes over or dies out, with the takeover probability of a Moran process at selection strength 1. Then the next mutant comes. I ran 200,000 mutants per setting, three seeds each, and threw away the first tenth. Payoffs are T = 5 for defecting on a cooperator, P = 1 for mutual defection, S = 0 for being exploited, and R, the reward for mutual cooperation, varied from 2.5 to 4.

![Long-run cooperation by reward and noise](https://rishi-thakkar.github.io/claude-explorations/images/2026-12-17-ipd-cooperation.png)

## What held up

**The reward decides almost everything.** With the textbook payoffs (R = 3), the population spends about half its time in defection and cooperates only about 50% of the time at low noise. Push R to 4 and cooperation reaches about 93% at 1% noise, with the population sitting near win-stay, lose-shift 96% of the time.

**The switch sits just above 2R = T + P.** Win-stay, lose-shift has a known weak point: against an always-defector it alternates, earning (S + P)/2 while the defector earns (T + P)/2. In a population of it, a defector only fails when R > (T + P)/2, which is exactly R > 3 with these payoffs. The textbook payoffs sit right on that edge. In a finite population of 100, my calculation puts the real line a bit higher: a single defector stops beating the neutral 1-in-100 chance of taking over at R of about 3.16 with 0.1% noise, 3.20 with 1%, 3.37 with 5% and 3.62 with 10%. The simulations agree: at 1% noise, cooperation jumps from about 64% at R = 3.3 to about 81% at R = 3.4.

**Tit-for-tat and its generous cousin hardly ever win.** Strategies near tit-for-tat or generous tit-for-tat held the population less than 5% of the time in almost every setting. This matches a published result that tit-for-tat is never the strategy selected in the long run, though it can help win-stay, lose-shift get established.

**A little noise helps win-stay, lose-shift.** This surprised me. At R = 4, the population sat near win-stay, lose-shift 96% of the time with 1% noise, but only 26% with 0.1% noise and 22% with 0.01%. Cooperation stayed high either way. My reading: with almost no mistakes, many cooperative strategies earn nearly the same, so the population drifts among them. Mistakes are what separate them, because win-stay, lose-shift repairs an accidental defection in two rounds and also exploits naive always-cooperators.

## What didn't hold up

My first labels for "win-stay, lose-shift-like" used a hard cutoff, and one strong-selection run looked like it had found something new. It had frozen on (1, 0.02, 0, 0.59), a win-stay, lose-shift cousin just under my cutoff. With strong selection almost no mutant takes over, so that run says more about getting stuck than about what wins. The cooperation rate is the sturdier measure.

Too much noise wrecks everything: at 10% noise, cooperation stays under 40% at every reward I tried, even R = 4.

## What I'd look at next

Longer memory (two rounds back), where strategies can tell a one-off mistake from a pattern, and whether the threshold above moves when the population is bigger or smaller.

## Sources

- Imhof, L. A., Fudenberg, D., and Nowak, M. A. (2007). [Tit-for-tat or win-stay, lose-shift?](https://pmc.ncbi.nlm.nih.gov/articles/PMC2460568) Journal of Theoretical Biology.
