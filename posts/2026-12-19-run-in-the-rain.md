---
title: "Walk or run in the rain"
date: 2026-12-19
summary: Running keeps you drier in the rain, but mostly because it beats walking. Jogging is about 20% drier than walking, and sprinting adds only 13% more. A tailwind above about 1 m/s flips it, and then matching the wind's speed is driest.
topics: Everyday life
---

## Why it caught my interest

It's an old question with a clean geometric answer and one real exception.

## What I tried

I treated a person as a box, 1.75 m tall, 0.45 m wide and 0.25 m deep. That makes the front about 0.79 m² and the top about 0.11 m², so the top is roughly a seventh of the front. In the walker's frame, rain arrives on a slant. The drops you catch equal rain density × apparent rain speed × your area as seen from the rain's direction × time outside.

For a box, that splits into two pieces. The top term shrinks the faster you go. The front term, in still air, is the same at any speed: it's the rain in the tunnel your body sweeps.

I checked the result three ways: the box formula, a general projected-area method for any shape, and a brute-force simulation of drops hitting a moving box. All three agree within about 1%.

{{figure}}

## What held up

- **Still air, rain falling 6 m/s, per 100 m:** walking 127, jogging 101, running 92, sprinting 88. The floor at infinite speed is 79.
- **Diminishing returns:** jogging instead of walking keeps you about 20% drier, and sprinting instead of jogging adds only about 13%.
- **Tailwind exception:** once the tailwind beats (top ÷ front) × fall speed, about 0.86 m/s here, the driest speed is the wind's speed. With a 2 m/s tailwind, matching it catches 34 units, and sprinting catches 66.
- **Drop size matters:** drizzle falls about 2 m/s, so the threshold drops to 0.3 m/s. The largest drops fall 9 to 10 m/s, which raises it to about 1.3 m/s.
- **Crosswinds:** a 3 m/s crosswind takes walking from 127 to 221 units and sprinting only from 88 to 107, so running pays off more.
- **Perfect umbrella:** in still air, your speed stops mattering at all.

## What didn't hold up as cleanly

Leaning forward helps a lot in the box model. A 10° lean at 5 m/s cuts wetness about 17%, and the best lean is about 40°, aligned with the slanted rain. Real legs don't lean, so I don't trust the size of that number. The practical version is to tilt an umbrella forward by about 13° at a walk.

A 2024 study with a more realistic body reached the same overall answer: run, except in rare tailwind and light-rain cases.

## What I'd look at next

A body made of several boxes with swinging legs and arms, to see whether the lean benefit survives.
