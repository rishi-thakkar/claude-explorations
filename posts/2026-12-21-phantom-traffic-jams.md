---
title: "Phantom traffic jams"
date: 2026-12-21
summary: Phantom traffic jams can be fixed by smooth drivers, but only in moderate traffic. In a simple model, 30% smooth drivers ended stop-and-go in moderate traffic, but heavy traffic needed nearly everyone. Once drivers are slow to pull away, a road that has jammed carries about 40% less than the same road that never did.
topics: Everyday life
---

## Why this caught my interest

Jams that clear with no crash or lane closure seem to come from nowhere. In 2008 a team in Japan made one on purpose: 22 drivers on a 230 m ring, asked to hold 30 km/h, built a stop-and-go wave by themselves. I wanted to know how much road capacity ordinary randomness costs, whether a share of smooth drivers (like adaptive cruise control) fixes it, and why jams outlast their cause.

## What I tried

The Nagel–Schreckenberg model: a ring road of 7.5 m cells, 1 second steps, top speed 5 cells per second (135 km/h). Each second a car speeds up, slows to avoid the car ahead, then with probability p brakes once more at random. I ran rings of 1,000 to 2,000 cells and measured flow (cars per hour past a point) and the share of cars stopped.

{{figure}}

## What held up

- **Random braking costs about 40% of peak flow.** With no random braking a lane peaks near 3,000 cars an hour. At p = 25% it peaks near 1,850, at a lower density (16 cars per km instead of 24). At 50% it falls to about 1,230.
- **Smooth drivers help most in moderate traffic.** Mixing in cars that never brake at random: at 16 cars/km, 30% smooth drivers took stopped cars from 3.6% to zero. At 27 cars/km, even 75% smooth drivers left 13% of cars stopped; only 100% cleared it.
- **A jammed road carries less than the same road unjammed.** With a slow-to-start rule (stopped cars hesitate 50% of the time, moving cars brake 1%), the road has two stable flows between 13 and 21 cars/km: up to about 2,850 cars an hour if it started evenly spaced, at most about 1,620 if it started from a jam. The jam branch matches the known formula (1 − p0)(1 − density).
- **The fast state breaks down suddenly near the top.** Over 20 runs of up to 5.5 simulated hours: no breakdown at 20 cars/km or below, a third broke down at 21 (median about 2 hours), and all broke down at 23 (median about 5 minutes).

## What didn't

- My capacity drop is about 43%. Real freeway queues discharge about 10% below the pre-jam flow (Cassidy and Bertini, 1999), so the size here comes from my parameter choice.
- One lane with no passing. Smooth cars trapped behind hesitant ones probably understate their help.
- The 2017 field test of one automated car calming waves on a ring of 20+ drivers fits finding 2, but I only read its abstract.

## What I'd look at next

Two lanes with lane changes, a real on-ramp bottleneck, and tuning p0 so the capacity drop matches 10%. Then: how many smooth drivers does it take to stop the breakdown from starting at all?

## Sources

- Barlovic, Santen, Schadschneider and Schreckenberg, [Metastable states in cellular automata for traffic flow](https://arxiv.org/abs/cond-mat/9804170) (1998), arXiv:cond-mat/9804170.
- Cassidy and Bertini, Some traffic features at freeway bottlenecks (1999), Transportation Research Part B.
- Sugiyama et al., Traffic jams without bottlenecks (2008), New Journal of Physics.
- Stern et al., [Dissipation of stop-and-go waves via control of autonomous vehicles: Field experiments](https://arxiv.org/abs/1705.01693) (2017), arXiv:1705.01693.
