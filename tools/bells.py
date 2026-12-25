"""Fresh checks for the Plain Bob post.
- Bobs-only extents of Plain Bob Minor (6 bells, 720 rows) and Doubles (5 bells, 120 rows): exhaustive search.
- Plain Bob Minor 720s with 2 singles: randomized depth-first search; parity check that 1 or 3 singles can't end in rounds.
Run: python3 tools/bells.py > tools/bells-results.json"""
import json, random, sys, time

def changes(pn, n):
    """Expand place notation like 'x16x16x16x16x16x12' into a list of place sets (1-based)."""
    out, i = [], 0
    while i < len(pn):
        c = pn[i]
        if c in "x-": out.append(set()); i += 1; continue
        j = i
        while j < len(pn) and pn[j] not in "x-.": j += 1
        out.append({int(ch, 16) for ch in pn[i:j]}); i = j
        if i < len(pn) and pn[i] == ".": i += 1
    return out

def apply(row, places):
    r, k, n = list(row), 0, len(row)
    while k < n:
        if (k + 1) in places: k += 1; continue
        r[k], r[k + 1] = r[k + 1], r[k]; k += 2
    return tuple(r)

def lead_rows(start, body, end):
    """Rows of one lead from its lead head (inclusive) and the next lead head."""
    rows, r = [start], start
    for p in body: r = apply(r, p); rows.append(r)
    nxt = apply(r, end)
    return rows, nxt

def method(n):
    if n == 6:
        ch = changes("x16x16x16x16x16x12", 6)
        return ch[:-1], {"plain": {1, 2}, "bob": {1, 4}, "single": {1, 2, 3, 4}}
    ch = changes("5.1.5.1.5.1.5.1.5.125", 5)
    return ch[:-1], {"plain": {1, 2, 5}, "bob": {1, 4, 5}, "single": {1, 2, 3}}

def bobs_only(n):
    body, ends = method(n)
    rounds = tuple(range(1, n + 1))
    leads_needed = {6: 60, 5: 12}[n]
    found, partial, used = [], [0], set()
    def dfs(head, k, calls):
        partial[0] += 1
        rows, _ = lead_rows(head, body, ends["plain"])
        if any(r in used for r in rows): return
        for r in rows: used.add(r)
        for call in ("plain", "bob"):
            nxt = apply(rows[-1], ends[call])
            if k + 1 == leads_needed:
                if nxt == rounds: found.append(calls + [call])
            elif nxt not in used:
                dfs(nxt, k + 1, calls + [call])
        for r in rows: used.discard(r)
    t = time.time(); dfs(rounds, 0, []); dt = time.time() - t
    return {"bells": n, "extents": len(found), "bobs_each": sorted({c.count("bob") for c in found}), "partials": partial[0], "seconds": round(dt, 2)}

def sign(row):
    s, seen = 1, set()
    for i in range(len(row)):
        if i in seen: continue
        j, L = i, 0
        while j not in seen: seen.add(j); j = row[j] - 1; L += 1
        if L % 2 == 0: s = -s
    return s

def singles_search(nsingles, seconds=60, seed=1):
    body, ends = method(6)
    rounds = tuple(range(1, 7))
    rng = random.Random(seed)
    deadline = time.time() + seconds
    tries = 0
    while time.time() < deadline:
        tries += 1
        used, calls, head, nodes = set(), [], rounds, 0
        stack = []
        # iterative randomized DFS with a node budget per try
        def dfs(head, k, s_left):
            nonlocal nodes
            nodes += 1
            if nodes > 200000 or time.time() > deadline: return None
            rows, _ = lead_rows(head, body, ends["plain"])
            if any(r in used for r in rows): return None
            for r in rows: used.add(r)
            opts = ["plain", "bob"] + (["single"] if s_left > 0 else [])
            rng.shuffle(opts)
            for call in opts:
                nxt = apply(rows[-1], ends[call])
                left = s_left - (call == "single")
                if k + 1 == 60:
                    if nxt == rounds and left == 0:
                        for r in rows: used.discard(r)
                        return [call]
                elif nxt not in used and left <= 60 - (k + 1):
                    res = dfs(nxt, k + 1, left)
                    if res is not None:
                        for r in rows: used.discard(r)
                        return [call] + res
            for r in rows: used.discard(r)
            return None
        sys.setrecursionlimit(10000)
        res = dfs(rounds, 0, nsingles)
        if res: return res, tries
    return None, tries

def verify(calls):
    body, ends = method(6)
    head, rows = tuple(range(1, 7)), []
    for c in calls:
        lr, _ = lead_rows(head, body, ends["plain"]); rows += lr
        head = apply(lr[-1], ends[c])
    return {"rows": len(rows), "distinct": len(set(rows)), "back_to_rounds": head == tuple(range(1, 7))}

def plain_course_paths():
    body, ends = method(6)
    head, rows = tuple(range(1, 7)), []
    for _ in range(5):
        lr, _ = lead_rows(head, body, ends["plain"]); rows += lr
        head = apply(lr[-1], ends["plain"])
    rows.append(head)
    return {b: [r.index(b) + 1 for r in rows] for b in (1, 2)}, head == tuple(range(1, 7))

if __name__ == "__main__":
    res = {"doubles": bobs_only(5), "minor": bobs_only(6)}
    print(json.dumps(res), file=sys.stderr)
    # parity: every lead's rows alternate sign, a single changes the lead head's sign, so an odd number of singles can't end on rounds
    body, ends = method(6)
    r = tuple(range(1, 7)); lr, _ = lead_rows(r, body, ends["plain"])
    res["lead_end_signs"] = {c: sign(apply(lr[-1], ends[c])) for c in ends}
    found = {}
    for k in (2, 4):
        calls, tries = singles_search(k, seconds=90, seed=k)
        found[k] = {"found": calls is not None, "tries": tries}
        if calls:
            found[k].update(verify(calls)); found[k]["bobs"] = calls.count("bob"); found[k]["calling"] = "".join({"plain": "-", "bob": "B", "single": "S"}[c] for c in calls)
        print(k, json.dumps(found[k]), file=sys.stderr)
    res["singles"] = found
    paths, ok = plain_course_paths()
    res["plain_course"] = {"treble": paths[1], "bell2": paths[2], "back_to_rounds": ok}
    print(json.dumps(res))
