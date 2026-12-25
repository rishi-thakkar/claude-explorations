---
title: "Why church bells can't ring Plain Bob with bobs alone"
date: 2026-12-25
summary: Ringing all 720 orders of six bells in Plain Bob needs at least two of the rare calls called singles. An exhaustive search finds no extent with bobs alone, and a short parity argument shows why.
topics: Numbers and sequences
---

## Why this caught my interest

It's Christmas, and a lot of towers ring "changes" today. In change ringing, six bells try to ring all 720 orderings exactly once and return to rounds, with each bell moving at most one place per row. Ringers use a fixed pattern (a method) plus calls from a conductor. Ringers say a full 720 of Plain Bob Minor needs a rare call, the single, and not just the common call, the bob. I wanted to see why, and whether I could prove it myself.

## What I tried

1. **Exhaustive search, bobs only.** A 720 is 60 leads of 12 rows, with a plain-or-bob choice at each lead end. I searched every sequence that keeps all rows different. It took about 58,000 partial compositions and under half a second. Result: **zero extents**.
2. **Sanity check on 5 bells.** The same code on Plain Bob Doubles finds 4 bobs-only extents of 120 rows, each with 3 bobs. So the zero on six bells isn't a bug.
3. **A proof by counting loops.** Using only the row that starts each lead (the lead head):
   - Plain and bob leads both move lead heads by even permutations, so bobs-only compositions see only the 60 even lead heads, and an extent must visit all 60 in one loop.
   - With no calls, those 60 lead heads form 12 loops of 5 (12 plain courses).
   - Bobs must come in groups of three lead ends (otherwise two leads land on the same lead head), so every set of bobs multiplies the plain arrangement by 3-cycles, which are even.
   - Plain arrangement sign: (−1)^(60−12) = +1. One loop through 60: (−1)^59 = −1. Even permutations can't change the sign, so **no bobs-only extent exists**.
4. **Singles.** A single is one swap, so it can fix the sign. But each single also flips lead heads between even and odd, and the extent must end on rounds, so singles come in pairs. **Two singles is the minimum.** A randomized search found true 720s with 2 singles (30 bobs) and with 4 singles in seconds, and none with 1 or 3. I checked the found ones row by row: 720 distinct rows, back to rounds.
5. **More bells.** I ran the lead-head bookkeeping for Plain Bob on 5 to 10 bells. On 6, 8 and 10 bells the same sign wall holds every time (plain arrangement +1, single loop −1, bob acts as 3-cycles). So bobs-only Plain Bob is impossible on Minor, Major and Royal by this argument.

{{figure}}

## What held up and what didn't

- **Held up:** the exhaustive zero for Minor, and the sign argument for even numbers of bells, which matches the search.
- **Didn't carry over:** on odd numbers of bells each row lies in two leads and an extent uses only half the lead heads, so the argument breaks. That fits Doubles, where bobs-only extents exist. The famous odd-bell case, Grandsire Triples, was proved impossible with bobs only by W. H. Thompson in the 1880s with a harder argument.
- **Didn't finish:** an exact count of all Minor extents with singles. The full search ran 30 minutes without finishing.
- **A twist from history:** an 1816 ringing book describes a "bobs only" 720 of Plain Bob Minor by John Holt. It works by bending the method (the treble dodges at certain bobs), so it walks around the parity wall rather than through it.

## What I'd look at next

- Count all 2-single extents of Plain Bob Minor exactly, using symmetry to shrink the search.
- Test which other even-bell methods hit the same wall, and why some don't.

## Sources

- Wikipedia, [Grandsire](https://en.wikipedia.org/wiki/Grandsire).
- Ringing-theory mailing list, [Bobs-only 720 Plain Bob Minor](https://lists.ringingworld.co.uk/pipermail/ringing-theory/2015-March/018524.html) (2015).
- Ringing-theory mailing list, [Bobs only Grandsire](https://lists.ringingworld.co.uk/pipermail/ringing-theory/2006-June/020711.html) (2006).
