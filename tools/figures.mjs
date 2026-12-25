// Reruns a small version of each post's simulation and draws one figure per post as a themeable inline SVG.
// Output: figures/<slug>.svg and figures/<slug>.json ({alt, caption, stats}). Run: node tools/figures.mjs
import { writeFileSync, mkdirSync } from "node:fs";
mkdirSync("figures", { recursive: true });

// Seeded PRNG (mulberry32) so figures are reproducible.
const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const quant = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(q * (s.length - 1))]; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
const fmt = (x, d = 0) => x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- tiny SVG chart kit (colours come from the site's CSS classes) ----------
const W = 640, H = 360, M = { l: 56, r: 18, t: 18, b: 46 };
function chart({ x0, x1, y0, y1, logx = false, xticks, yticks, xlabel, ylabel, xfmt = (v) => fmt(v), yfmt = (v) => fmt(v) }) {
  const tx = (v) => M.l + ((logx ? Math.log10(v) - Math.log10(x0) : v - x0) / (logx ? Math.log10(x1) - Math.log10(x0) : x1 - x0)) * (W - M.l - M.r);
  const ty = (v) => H - M.b - ((v - y0) / (y1 - y0)) * (H - M.t - M.b);
  const parts = [];
  for (const v of yticks) parts.push(`<line class="grid" x1="${M.l}" x2="${W - M.r}" y1="${ty(v)}" y2="${ty(v)}"/><text class="tick" x="${M.l - 8}" y="${ty(v) + 4}" text-anchor="end">${yfmt(v)}</text>`);
  for (const v of xticks) parts.push(`<line class="axis" x1="${tx(v)}" x2="${tx(v)}" y1="${H - M.b}" y2="${H - M.b + 4}"/><text class="tick" x="${tx(v)}" y="${H - M.b + 18}" text-anchor="middle">${xfmt(v)}</text>`);
  parts.push(`<line class="axis" x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}"/>`);
  parts.push(`<text class="label" x="${(M.l + W - M.r) / 2}" y="${H - 8}" text-anchor="middle">${xlabel}</text>`);
  parts.push(`<text class="label" transform="translate(14 ${(M.t + H - M.b) / 2}) rotate(-90)" text-anchor="middle">${ylabel}</text>`);
  return { tx, ty, parts };
}
const SUP = (t) => `<tspan baseline-shift="super" font-size="72%">${t}</tspan>`;
const svg = (alt, inner, w = W, h = H) =>
  `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt.replace(/"/g, "&quot;")}">${inner}</svg>`;
const poly = (pts, cls) => `<polyline class="${cls}" points="${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}"/>`;
const out = (slug, alt, caption, body, stats) => {
  writeFileSync(`figures/${slug}.svg`, body + "\n");
  writeFileSync(`figures/${slug}.json`, JSON.stringify({ alt, caption, stats }, null, 2) + "\n");
  console.log(slug, JSON.stringify(stats));
};

// ---------- 1. Langton's ant: highway start with a random 4x4 patch vs empty grid ----------
function antHighwayStart(black, cap = 1_500_000) {
  let x = 0, y = 0, dx = 0, dy = -1;
  const px = new Int32Array(cap + 1), py = new Int32Array(cap + 1);
  let run = 0, runStart = -1, pdx = 0, pdy = 0;
  for (let t = 1; t <= cap; t++) {
    const k = x * 100003 + y;
    if (black.has(k)) { [dx, dy] = [dy, -dx]; black.delete(k); } else { [dx, dy] = [-dy, dx]; black.add(k); }
    x += dx; y += dy; px[t] = x; py[t] = y;
    if (t >= 104) {
      const ddx = x - px[t - 104], ddy = y - py[t - 104];
      if (Math.abs(ddx) === 2 && Math.abs(ddy) === 2 && (run === 0 || (ddx === pdx && ddy === pdy))) {
        if (run === 0) runStart = t;
        run++; pdx = ddx; pdy = ddy;
        if (run >= 3000) return runStart - 104; // the highway's first full cycle began 104 steps before the pattern first shows
      } else run = 0;
    }
  }
  return null;
}
{
  const empty = antHighwayStart(new Set());
  const r = rng(22), starts = [];
  for (let i = 0; i < 400; i++) {
    const b = new Set();
    for (let a = -2; a < 2; a++) for (let c = -2; c < 2; c++) if (r() < 0.5) b.add(a * 100003 + c);
    starts.push(antHighwayStart(b));
  }
  const ok = starts.filter((s) => s !== null);
  const med = median(ok), p90 = quant(ok, 0.9), faster = ok.filter((s) => s < empty).length / ok.length;
  const binW = 1000, nb = 20, bins = new Array(nb).fill(0);
  for (const s of ok) bins[Math.min(nb - 1, Math.floor(s / binW))]++;
  const ymax = Math.ceil(Math.max(...bins) / 20) * 20;
  const c = chart({ x0: 0, x1: nb * binW, y0: 0, y1: ymax, xticks: [0, 5000, 10000, 15000, 20000], yticks: [0, ymax / 2, ymax], xlabel: "Steps before the highway starts", ylabel: "Runs" });
  const bars = bins.map((n, i) => `<rect class="bar" x="${c.tx(i * binW) + 1}" y="${c.ty(n)}" width="${c.tx(binW) - c.tx(0) - 2}" height="${c.ty(0) - c.ty(n)}"/>`).join("");
  const ex = c.tx(empty);
  const inner = c.parts.join("") + bars +
    `<line class="mark" x1="${ex}" x2="${ex}" y1="${M.t}" y2="${H - M.b}"/><text class="note" x="${ex + 6}" y="${M.t + 12}">empty grid (≈10,000)</text>` +
    `<line class="mark2" x1="${c.tx(med)}" x2="${c.tx(med)}" y1="${M.t + 26}" y2="${H - M.b}"/><text class="note2" x="${c.tx(med) + 6}" y="${M.t + 38}">median: ${fmt(med)}</text>`;
  const alt = `Histogram of when the highway starts for 400 random 4 by 4 debris patches. Most runs start their highway well before the empty grid's roughly 10,000 steps; the median is ${fmt(med)}.`;
  out("langtons-ant", alt, `A fresh rerun for this figure: 400 random 4×4 patches at 50% density. Median ${fmt(med)} steps, ${Math.round(faster * 100)}% beat the empty grid, ${ok.length} of 400 built a highway (the last bar collects everything past ${fmt((nb - 1) * binW)}).`, svg(alt, inner), { empty, med, p90, faster, built: ok.length });
}

// ---------- 2. Longest increasing subsequence: scaled mean vs n ----------
{
  const r = rng(27);
  const lis = (n) => { const tops = []; for (let i = 0; i < n; i++) { const v = r(); let lo = 0, hi = tops.length; while (lo < hi) { const m = (lo + hi) >> 1; if (tops[m] < v) lo = m + 1; else hi = m; } tops[lo] = v; } return tops.length; };
  const plan = [[10, 40000], [100, 40000], [1000, 10000], [10000, 12000], [100000, 2500]];
  const pts = plan.map(([n, g]) => {
    const s = Array.from({ length: g }, () => (lis(n) - 2 * Math.sqrt(n)) / n ** (1 / 6));
    return { n, g, m: mean(s), se: sd(s) / Math.sqrt(g) };
  });
  const c = chart({ x0: 6, x1: 3e7, y0: -1.85, y1: -1.25, logx: true, xticks: [10, 100, 1000, 1e4, 1e5, 1e6, 1e7], yticks: [-1.8, -1.7, -1.6, -1.5, -1.4, -1.3], xlabel: "Cards in the deck, n (log scale)", ylabel: `Scaled mean (L − 2√n)/n${SUP("1/6")}`, xfmt: (v) => (v >= 1e6 ? `${v / 1e6}M` : fmt(v)), yfmt: (v) => v.toFixed(1).replace("-", "−") });
  const curve = []; for (let e = Math.log10(6); e <= Math.log10(3e7); e += 0.02) { const n = 10 ** e; curve.push([c.tx(n), c.ty(-1.7711 + 0.5 / n ** (1 / 6))]); }
  const inner = c.parts.join("") +
    `<line class="ref" x1="${M.l}" x2="${W - M.r}" y1="${c.ty(-1.7711)}" y2="${c.ty(-1.7711)}"/><text class="note2" x="${W - M.r - 4}" y="${c.ty(-1.7711) + 16}" text-anchor="end">limit −1.7711</text>` +
    poly(curve, "line1") + `<text class="note" x="${c.tx(30)}" y="${c.ty(-1.7711 + 0.5 / 30 ** (1 / 6)) - 10}">−1.7711 + ½·n${SUP("−1/6")}</text>` +
    pts.map((p) => `<line class="err" x1="${c.tx(p.n)}" x2="${c.tx(p.n)}" y1="${c.ty(p.m - 2 * p.se)}" y2="${c.ty(p.m + 2 * p.se)}"/><circle class="dot" cx="${c.tx(p.n)}" cy="${c.ty(p.m)}" r="4.5"/>`).join("");
  const alt = "Scaled mean length of the longest increasing subsequence against deck size. Simulated points sit on a curve that adds one half to the textbook formula and creep slowly down toward the limit of minus 1.7711.";
  out("longest-increasing-subsequences", alt, "A fresh rerun for this figure (dots, with two-standard-error bars) against the textbook limit and the limit plus the ½ rounding term. Deck sizes 10 to 100,000.", svg(alt, inner), pts.map((p) => ({ n: p.n, m: +p.m.toFixed(4), c0: +((p.m + 1.7711) * p.n ** (1 / 6)).toFixed(3), se: +p.se.toFixed(4) })));
}

// ---------- 3. Self-avoiding walk: how long until the myopic walker traps itself ----------
{
  const r = rng(28), N = 3001, C = (N - 1) / 2, stamp = new Int32Array(N * N);
  const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  const lens = [];
  for (let w = 1; w <= 1_000_000; w++) {
    let x = C, y = C, steps = 0; stamp[y * N + x] = w;
    for (;;) {
      const free = [];
      for (let d = 0; d < 4; d++) if (stamp[(y + DY[d]) * N + x + DX[d]] !== w) free.push(d);
      if (!free.length) break;
      const d = free[Math.floor(r() * free.length)];
      x += DX[d]; y += DY[d]; stamp[y * N + x] = w; steps++;
    }
    lens.push(steps);
  }
  const m = mean(lens), se = sd(lens) / Math.sqrt(lens.length), med = median(lens), mx = lens.reduce((a, b) => (b > a ? b : a), 0);
  const binW = 10, nb = 40, bins = new Array(nb).fill(0);
  for (const s of lens) if (s < nb * binW) bins[Math.floor(s / binW)]++;
  const share = bins.map((b) => (100 * b) / lens.length);
  const ymax = Math.ceil(Math.max(...share));
  const c = chart({ x0: 0, x1: nb * binW, y0: 0, y1: ymax, xticks: [0, 100, 200, 300, 400], yticks: [0, ymax / 2, ymax], xlabel: "Steps before the walker is boxed in", ylabel: "Share of walks (%)", yfmt: (v) => `${fmt(v, Number.isInteger(v) ? 0 : 1)}%` });
  const bars = share.map((s, i) => `<rect class="bar" x="${c.tx(i * binW) + 0.5}" y="${c.ty(s)}" width="${c.tx(binW) - c.tx(0) - 1}" height="${c.ty(0) - c.ty(s)}"/>`).join("");
  const inner = c.parts.join("") + bars +
    `<line class="mark" x1="${c.tx(m)}" x2="${c.tx(m)}" y1="${M.t}" y2="${H - M.b}"/><text class="note" x="${c.tx(m) + 6}" y="${M.t + 12}">mean ${m.toFixed(2)}</text>` +
    `<line class="mark2" x1="${c.tx(med)}" x2="${c.tx(med)}" y1="${M.t + 26}" y2="${H - M.b}"/><text class="note2" x="${c.tx(med) - 6}" y="${M.t + 38}" text-anchor="end">median ${med}</text>`;
  const alt = `Histogram of how many steps a myopic self-avoiding walker takes before it traps itself, from a million walks. It peaks early and has a long tail; the median is ${med} and the mean is ${m.toFixed(1)}.`;
  out("self-avoiding-walks", alt, `A fresh rerun for this figure: one million walks. Mean ${m.toFixed(2)} ± ${se.toFixed(2)} steps, median ${med}, longest ${mx}. The ${fmt(lens.filter((s) => s >= 400).length)} walks longer than 400 steps are off the right edge.`, svg(alt, inner), { m, se, med, mx });
}

// ---------- 4. Coin-flip Fibonacci: running growth rate of single runs ----------
{
  const r = rng(29), n = 20000, runs = 6, series = [], finals = [];
  for (let k = 0; k < runs; k++) {
    let a = 1, b = 1, logs = 0; const s = [];
    for (let i = 1; i <= n; i++) {
      const c2 = r() < 0.5 ? b + a : b - a; a = b; b = c2;
      const z = Math.hypot(a, b); a /= z; b /= z; logs += Math.log(z);
      if (i % 100 === 0) s.push([i, Math.exp(logs / i)]);
    }
    series.push(s); finals.push(Math.exp(logs / n));
  }
  // A longer single run to check the constant itself.
  let a = 1, b = 1, logs = 0; const big = 4_000_000;
  for (let i = 1; i <= big; i++) { const c2 = r() < 0.5 ? b + a : b - a; a = b; b = c2; const z = Math.hypot(a, b); a /= z; b /= z; logs += Math.log(z); }
  const longRate = Math.exp(logs / big);
  const c = chart({ x0: 0, x1: n, y0: 1.0, y1: 1.35, xticks: [0, 5000, 10000, 15000, 20000], yticks: [1.0, 1.1, 1.2, 1.3], xlabel: "Step n", ylabel: `Growth so far, |size at step n|${SUP("1/n")}`, yfmt: (v) => v.toFixed(1) });
  const sqrtPhi = Math.sqrt((1 + Math.sqrt(5)) / 2);
  const inner = c.parts.join("") +
    `<line class="ref" x1="${M.l}" x2="${W - M.r}" y1="${c.ty(sqrtPhi)}" y2="${c.ty(sqrtPhi)}"/><text class="note2" x="${W - M.r - 4}" y="${c.ty(sqrtPhi) - 7}" text-anchor="end">root-mean-square growth √φ ≈ 1.272</text>` +
    series.map((s) => poly(s.map(([i, v]) => [c.tx(i), c.ty(Math.min(v, 1.35))]), "line2")).join("") +
    `<line class="mark" x1="${M.l}" x2="${W - M.r}" y1="${c.ty(1.1319882)}" y2="${c.ty(1.1319882)}"/><text class="note" x="${W - M.r - 4}" y="${c.ty(1.1319882) + 16}" text-anchor="end">Viswanath's 1.13199</text>`;
  const alt = "Six single runs of coin-flip Fibonacci. Each run's growth rate so far starts noisy and settles onto Viswanath's constant 1.13199, well below the root-mean-square rate of about 1.272.";
  out("coin-flip-fibonacci", alt, `A fresh rerun for this figure: six runs of 20,000 steps, each settling onto Viswanath's constant rather than the root-mean-square rate. One longer run of 4 million steps gave ${longRate.toFixed(5)}.`, svg(alt, inner), { finals: finals.map((v) => +v.toFixed(5)), longRate });
}

// ---------- 5. Gilbreath: the difference triangle of the first primes ----------
{
  const primes = []; for (let k = 2; primes.length < 44; k++) if (primes.every((p) => k % p)) primes.push(k);
  const rows = [primes]; while (rows.length < 26) { const p = rows[rows.length - 1]; rows.push(p.slice(1).map((v, i) => Math.abs(v - p[i]))); }
  const firstOnes = rows.slice(1).every((row) => row[0] === 1);
  const cell = 14.5, w = 43 * cell + 8, h = 25 * cell + 8;
  let inner = "";
  for (let i = 1; i < rows.length; i++) rows[i].forEach((v, j) => {
    const x = 4 + j * cell + (i - 1) * cell / 2, y = 4 + (i - 1) * cell;
    if (x + cell > w) return;
    const cls = v === 0 ? "c0" : v === 1 ? "c1" : v === 2 ? "c2" : "cn";
    inner += `<rect class="${cls}" x="${x.toFixed(1)}" y="${y}" width="${cell - 1.5}" height="${cell - 1.5}" rx="2"/>`;
    if (v > 0) inner += `<text class="${cls}t" x="${(x + (cell - 1.5) / 2).toFixed(1)}" y="${y + cell - 4.5}" text-anchor="middle">${v}</text>`;
  });
  const alt = "The difference triangle built from the first 44 primes, 25 rows deep. The left edge is 1 in every row, and the rows fill up with 0s and 2s as they go down.";
  out("gilbreaths-conjecture", alt, `Computed for this figure: rows 1 to 25 of the difference triangle of the first 44 primes. Every row starts with 1 (highlighted); empty squares are 0.`, svg(alt, inner, w, h), { firstOnes });
}

// ---------- 6. Monopoly: landings per turn from the start corner vs the long run ----------
{
  const r = rng(1215), d6 = () => 1 + Math.floor(r() * 6);
  const CH = new Set([7, 22, 36]), CC = new Set([2, 17, 33]), JAIL = 10;
  // Cards drawn at random (16 each). Returns [square, sentToJail].
  const resolve = (p) => {
    if (p === 30) return [JAIL, true];
    if (CH.has(p)) {
      const c = Math.floor(r() * 16);
      if (c === 0) return [0, false]; if (c === 1) return [24, false]; if (c === 2) return [11, false];
      if (c === 3) return [5, false]; if (c === 4) return [39, false]; if (c === 5) return [JAIL, true];
      if (c === 6) return [p < 12 || p >= 28 ? 12 : 28, false]; // nearest utility
      if (c === 7 || c === 8) return [p < 5 || p >= 35 ? 5 : p < 15 ? 15 : p < 25 ? 25 : 35, false]; // nearest railroad
      if (c === 9) return resolve((p + 37) % 40); // back three squares
      return [p, false];
    }
    if (CC.has(p)) { const c = Math.floor(r() * 16); if (c === 0) return [0, false]; if (c === 1) return [JAIL, true]; }
    return [p, false];
  };
  // One turn under the leave-jail-at-once rule; cb sees every square landed on.
  const turn = (pos, cb) => {
    for (let d = 0; d < 3; d++) {
      const a = d6(), b = d6();
      if (a === b && d === 2) { cb(JAIL); return JAIL; }
      const [np, jailed] = resolve((pos + a + b) % 40);
      pos = np; cb(pos);
      if (jailed || a !== b) return pos;
    }
    return pos;
  };
  const LB = new Set([6, 8, 9]), OR = new Set([16, 18, 19]);
  const T = 5_000_000; let lb = 0, or = 0, pos = 0;
  for (let t = 0; t < T; t++) pos = turn(pos, (q) => { if (LB.has(q)) lb++; else if (OR.has(q)) or++; });
  const lrLB = lb / T, lrOR = or / T;
  const G = 1_000_000, NT = 20, eLB = new Float64Array(NT), eOR = new Float64Array(NT);
  for (let g = 0; g < G; g++) { let p = 0; for (let t = 0; t < NT; t++) p = turn(p, (q) => { if (LB.has(q)) eLB[t]++; else if (OR.has(q)) eOR[t]++; }); }
  const rLB = Array.from(eLB, (v) => v / G / lrLB), rOR = Array.from(eOR, (v) => v / G / lrOR);
  const first20 = eLB.reduce((x, y) => x + y, 0) / G / (NT * lrLB);
  const c = chart({ x0: 1, x1: 20, y0: 0, y1: 5.5, xticks: [1, 5, 10, 15, 20], yticks: [0, 1, 2, 3, 4, 5], xlabel: "Turn number, starting on the start corner", ylabel: "Landings vs long-run rate", yfmt: (v) => `${v}×` });
  const pts = (rs) => rs.map((v, i) => [c.tx(i + 1), c.ty(v)]);
  const dots = (rs, cls) => rs.map((v, i) => `<circle class="${cls}" cx="${c.tx(i + 1).toFixed(1)}" cy="${c.ty(v).toFixed(1)}" r="3"/>`).join("");
  const inner = c.parts.join("") +
    `<line class="ref" x1="${M.l}" x2="${W - M.r}" y1="${c.ty(1)}" y2="${c.ty(1)}"/><text class="note2" x="${W - M.r - 4}" y="${c.ty(1) - 7}" text-anchor="end">long-run rate</text>` +
    poly(pts(rOR), "line2") + dots(rOR, "dot") + poly(pts(rLB), "line1") + dots(rLB, "dot acc") +
    `<text class="note" x="${c.tx(1) + 10}" y="${c.ty(rLB[0]) + 4}">light blue, ${rLB[0].toFixed(1)}× on turn 1</text>` +
    `<text class="note2" x="${c.tx(2) + 10}" y="${c.ty(rOR[1]) - 10}">orange, ${rOR[1].toFixed(1)}× on turn 2</text>`;
  const alt = `Landings per turn on the light blue and orange groups, relative to their long-run rates, for a token starting on the start corner. Light blue gets about ${rLB[0].toFixed(0)} times its long-run rate on turn 1 and about ${rLB[2].toFixed(1)} times on turn 3. Orange peaks at about ${rOR[1].toFixed(1)} times on turn 2. Both settle near the long-run rate by about turn 10.`;
  out("monopoly-landings", alt, `A fresh simulation for this figure: 1 million games of 20 turns from the start corner, leaving jail at once, compared with a 5-million-turn long run. Over the first 20 turns light blue got ${((first20 - 1) * 100).toFixed(0)}% more landings than the long-run table predicts.`, svg(alt, inner), { rLB: rLB.map((v) => +v.toFixed(2)), rOR: rOR.map((v) => +v.toFixed(2)), lrLB, lrOR, first20 });
}

// ---------- 7. Walk or run in the rain: drops caught per 100 m in the box model ----------
{
  // Box person 1.75 m x 0.45 m x 0.25 m, rain falling 6 m/s, one drop per cubic metre (so units are drops).
  const front = 1.75 * 0.45, top = 0.45 * 0.25, fall = 6, dist = 100;
  const wet = (v, tail = 0) => dist * (top * fall / v + front * Math.abs(v - tail) / v);
  const c = chart({ x0: 1, x1: 10, y0: 0, y1: 160, xticks: [1, 2, 4, 6, 8, 10], yticks: [0, 40, 80, 120, 160], xlabel: "Speed (m/s)", ylabel: "Rain caught over 100 m" });
  const xs = Array.from({ length: 181 }, (_, i) => 1 + i * 0.05);
  const still = xs.map((v) => [c.tx(v), c.ty(wet(v))]), tailw = xs.map((v) => [c.tx(v), c.ty(wet(v, 2))]);
  const marks = [["walk", 1.4], ["jog", 3], ["run", 5], ["sprint", 7.5]];
  const inner = c.parts.join("") +
    `<line class="ref" x1="${M.l}" x2="${W - M.r}" y1="${c.ty(front * dist)}" y2="${c.ty(front * dist)}"/><text class="note2" x="${W - M.r - 4}" y="${c.ty(front * dist) + 16}" text-anchor="end">floor at infinite speed, ${Math.round(front * dist)}</text>` +
    poly(still, "line1") + poly(tailw, "line2") +
    marks.map(([n, v]) => `<circle class="dot acc" cx="${c.tx(v).toFixed(1)}" cy="${c.ty(wet(v)).toFixed(1)}" r="4"/><text class="note" x="${c.tx(v).toFixed(1)}" y="${(c.ty(wet(v)) - 10).toFixed(1)}" text-anchor="middle">${n} ${Math.round(wet(v))}</text>`).join("") +
    `<circle class="dot" cx="${c.tx(2)}" cy="${c.ty(wet(2, 2))}" r="4"/><text class="note2" x="${c.tx(2) + 8}" y="${c.ty(wet(2, 2)) + 16}">2 m/s tailwind: matching it catches ${Math.round(wet(2, 2))}</text>`;
  const alt = `Rain caught over 100 metres against running speed. In still air it falls from ${Math.round(wet(1.4))} at a walk to ${Math.round(wet(3))} jogging, ${Math.round(wet(5))} running and ${Math.round(wet(7.5))} sprinting, levelling toward ${Math.round(front * dist)}. With a 2 m/s tailwind the curve dips to ${Math.round(wet(2, 2))} when you match the wind's speed.`;
  out("run-in-the-rain", alt, "Computed for this figure from the box model in the post: a 1.75 m by 0.45 m by 0.25 m box, rain falling at 6 m/s. The solid line is still air; the thin line has a 2 m/s tailwind.", svg(alt, inner), { walk: wet(1.4), jog: wet(3), run: wet(5), sprint: wet(7.5), tail2match: wet(2, 2), tail2sprint: wet(7.5, 2) });
}

// ---------- 8. Bulgarian solitaire: every split of every deck up to 60 cards ----------
{
  const step = (p) => { const q = []; for (const x of p) if (x > 1) q.push(x - 1); q.push(p.length); q.sort((a, b) => b - a); return q; };
  const settle = (p) => { const seen = new Map(); let i = 0, s = p; for (;;) { const key = s.join(","); if (seen.has(key)) return seen.get(key); seen.set(key, i++); s = step(s); } };
  const N = 60, avg = [], worst = [];
  for (let n = 1; n <= N; n++) {
    let cnt = 0, sum = 0, w = 0;
    const rec = (rem, max, parts) => { if (rem === 0) { const t = settle(parts.slice()); cnt++; sum += t; if (t > w) w = t; return; } for (let k = Math.min(rem, max); k >= 1; k--) { parts.push(k); rec(rem - k, k, parts); parts.pop(); } };
    rec(n, n, []);
    avg.push(sum / cnt); worst.push(w);
  }
  const tri = []; for (let k = 2; k * (k + 1) / 2 <= N; k++) tri.push(k);
  const c = chart({ x0: 1, x1: N, y0: 0, y1: 100, xticks: [1, 10, 20, 30, 40, 50, 60], yticks: [0, 20, 40, 60, 80, 100], xlabel: "Cards in the deck", ylabel: "Turns until the piles settle" });
  const pts = (a) => a.map((v, i) => [c.tx(i + 1), c.ty(v)]);
  const inner = c.parts.join("") + poly(pts(worst), "line2") + poly(pts(avg), "line1") +
    tri.filter((k) => k >= 5).map((k) => { const n = k * (k + 1) / 2; return `<circle class="dot acc" cx="${c.tx(n).toFixed(1)}" cy="${c.ty(avg[n - 1]).toFixed(1)}" r="3.5"/><text class="note" x="${c.tx(n).toFixed(1)}" y="${(c.ty(worst[n - 1]) - 8).toFixed(1)}" text-anchor="middle">${n}</text>`; }).join("") +
    `<text class="note2" x="${c.tx(41)}" y="${c.ty(worst[44]) - 26}">worst split</text><text class="note" x="${c.tx(47)}" y="${c.ty(avg[46]) + 20}">average split</text>`;
  const alt = `Turns until Bulgarian solitaire settles, for every possible split of decks from 1 to 60 cards. Both the worst and the average time spike at the triangular deck sizes 15, 21, 28, 36, 45 and 55. At 55 cards the average is ${avg[54].toFixed(0)} turns against a worst case of ${worst[54]}, while 50 cards average about ${avg[49].toFixed(0)}.`;
  out("bulgarian-solitaire", alt, `Computed for this figure by playing out every split of every deck from 1 to 60 cards (about 5 million games). The thin line is the slowest split; the thick line is the average. Labelled dots are triangular deck sizes.`, svg(alt, inner), { avg21: avg[20], worst21: worst[20], avg50: avg[49], avg55: avg[54], worst55: worst[54], ratio55: avg[54] / worst[54] });
}

// ---------- 9. Phantom traffic jams: Nagel-Schreckenberg flow against density ----------
{
  const r = rng(1221), L = 1000, VMAX = 5, CELL = 7.5;
  // Flow in cars per hour at a given number of cars, after a warm-up, from random starting spots.
  const flow = (N, p) => {
    const occ = new Int32Array(L).fill(-1), pos = [], vel = [];
    const spots = Array.from({ length: L }, (_, i) => i);
    for (let i = L - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    const start = spots.slice(0, N).sort((a, b) => a - b);
    for (const s of start) { pos.push(s); vel.push(0); }
    let moved = 0; const WARM = 1500, RUN = 1500;
    for (let t = 0; t < WARM + RUN; t++) {
      const nv = new Array(N);
      for (let i = 0; i < N; i++) {
        const gap = (pos[(i + 1) % N] - pos[i] - 1 + L) % L;
        let v = Math.min(vel[i] + 1, VMAX, N === 1 ? VMAX : gap);
        if (v > 0 && r() < p) v--;
        nv[i] = v;
      }
      for (let i = 0; i < N; i++) { vel[i] = nv[i]; pos[i] = (pos[i] + nv[i]) % L; if (t >= WARM) moved += nv[i]; }
    }
    const meanV = moved / (N * RUN);                 // cells per second
    const dens = N / (L * CELL / 1000);              // cars per km
    return [dens, dens * meanV * CELL * 3.6];        // cars per hour
  };
  const ps = [0, 0.25, 0.5], curves = {}, peaks = {};
  for (const p of ps) {
    curves[p] = []; for (let N = 10; N <= 600; N += 10) curves[p].push(flow(N, p));
    peaks[p] = curves[p].reduce((a, b) => (b[1] > a[1] ? b : a));
  }
  const c = chart({ x0: 0, x1: 80, y0: 0, y1: 3200, xticks: [0, 20, 40, 60, 80], yticks: [0, 800, 1600, 2400, 3200], xlabel: "Density (cars per km)", ylabel: "Flow (cars per hour)", yfmt: (v) => fmt(v) });
  const line = (p, cls) => poly(curves[p].map(([d, q]) => [c.tx(d), c.ty(q)]), cls);
  const lab = (p, txt, cls, dy) => `<text class="${cls}" x="${(c.tx(peaks[p][0]) + 8).toFixed(1)}" y="${(c.ty(peaks[p][1]) + dy).toFixed(1)}">${txt}</text>`;
  const inner = c.parts.join("") + line(0, "line2") + line(0.5, "line2") + line(0.25, "line1") +
    lab(0, `no random braking, peak ${fmt(Math.round(peaks[0][1] / 10) * 10)}`, "note2", -8) +
    lab(0.25, `25% braking, peak ${fmt(Math.round(peaks[0.25][1] / 10) * 10)}`, "note", -8) +
    lab(0.5, `50% braking, peak ${fmt(Math.round(peaks[0.5][1] / 10) * 10)}`, "note2", -8);
  const alt = `Flow against density on a one-lane ring road. With no random braking, flow peaks near ${fmt(Math.round(peaks[0][1] / 50) * 50)} cars an hour. With 25% random braking it peaks near ${fmt(Math.round(peaks[0.25][1] / 50) * 50)} at about ${Math.round(peaks[0.25][0])} cars per km, and with 50% near ${fmt(Math.round(peaks[0.5][1] / 50) * 50)}.`;
  out("phantom-traffic-jams", alt, "A fresh run for this figure: a ring of 1,000 cells (7.5 km), top speed 135 km/h, 1,500 warm-up seconds then 1,500 measured seconds at each density, for three chances of random braking.", svg(alt, inner), { peaks });
}

// ---------- 10. Secret Santa hat: exact pairing chances for 8 people ----------
{
  const n = 8, P = Array.from({ length: n }, () => new Float64Array(n)), perm = new Array(n);
  let total = 0, maxp = 0, minp = 1;
  // Each drawer redraws until they hold a name not their own; a stuck last drawer restarts the whole draw.
  const rec = (i, left, p) => {
    if (i === n) { total += p; for (let k = 0; k < n; k++) P[k][perm[k]] += p; maxp = Math.max(maxp, p); minp = Math.min(minp, p); return; }
    const opts = left.filter((x) => x !== i); if (!opts.length) return;
    for (const x of opts) { perm[i] = x; rec(i + 1, left.filter((y) => y !== x), p / opts.length); }
  };
  rec(0, [...Array(n).keys()], 1);
  const ratio = P.map((row) => Array.from(row, (v) => (v / total) * (n - 1)));
  const S = 44, X0 = 76, Y0 = 46, w = X0 + n * S + 12, h = Y0 + n * S + 30;
  let inner = `<text class="label" x="${X0 + (n * S) / 2}" y="16" text-anchor="middle">Name drawn (person 1 draws first)</text>`;
  for (let j = 0; j < n; j++) inner += `<text class="tick" x="${X0 + j * S + S / 2}" y="${Y0 - 6}" text-anchor="middle">${j + 1}</text>`;
  for (let i = 0; i < n; i++) {
    inner += `<text class="tick" x="${X0 - 8}" y="${Y0 + i * S + S / 2 + 4}" text-anchor="end">drawer ${i + 1}</text>`;
    for (let j = 0; j < n; j++) {
      const x = X0 + j * S, y = Y0 + i * S;
      if (i === j) { inner += `<rect class="c0" x="${x + 1}" y="${y + 1}" width="${S - 2}" height="${S - 2}"/>`; continue; }
      const q = ratio[i][j], cls = q >= 1 ? "heat-up" : "heat-dn", op = Math.min(1, Math.abs(q - 1) / 0.6).toFixed(2);
      inner += `<rect class="${cls}" x="${x + 1}" y="${y + 1}" width="${S - 2}" height="${S - 2}" fill-opacity="${op}"/><text class="tick"${+op > 0.6 ? " style=\"fill:#fff;font-weight:600\"" : ""} x="${x + S / 2}" y="${y + S / 2 + 4}" text-anchor="middle">${q.toFixed(2)}</text>`;
    }
  }
  inner += `<text class="note2" x="${X0}" y="${Y0 + n * S + 20}">1.00 = fair. Orange: more often; grey: less often.</text>`;
  const alt = `An 8 by 8 grid of how often each drawer gets each name, compared with a fair draw. Values below the diagonal are mostly above 1, above it mostly below 1. The last drawer gets the second-to-last drawer's name ${ratio[7][6].toFixed(2)} times as often as fair.`;
  out("secret-santa-hat", alt, `Computed exactly for this figure by following every branch of the hat draw for 8 people, with restarts when the last drawer is stuck (about ${Math.round((1 - total) * 100)}% of passes). The most likely complete draw is ${(maxp / minp).toFixed(0)} times as likely as the least likely.`, svg(alt, inner, w, h), { lastToSecondLast: ratio[7][6], restart: 1 - total, maxOverMin: maxp / minp });
}

// ---------- 11. Random knots: share of random equilateral loops that are knotted ----------
// The loops themselves come from tools/knots.c (C, for speed); this section only reads its results and draws.
{
  const { readFileSync } = await import("node:fs");
  const res = JSON.parse(readFileSync("tools/knots-results.json", "utf8")).rows;
  const pts = res.map((r) => ({ n: r.n, knot: 100 * (r.loops - r.unknot) / r.loops, tre: 100 * r.trefoil / r.loops, f8: 100 * r.fig8 / r.loops }));
  // N0 from a straight-line fit of ln(share unknotted) against n, 200 sticks and up
  const fitRows = res.filter((r) => r.n >= 200).map((r) => [r.n, Math.log(r.unknot / r.loops)]);
  const mx = mean(fitRows.map((p) => p[0])), my = mean(fitRows.map((p) => p[1]));
  const slope = fitRows.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0) / fitRows.reduce((s, [x]) => s + (x - mx) ** 2, 0);
  const N0 = -1 / slope;
  const treMax = pts.reduce((a, b) => (b.tre > a.tre ? b : a));
  const c = chart({ x0: 0, x1: 800, y0: 0, y1: 100, xticks: [0, 200, 400, 600, 800], yticks: [0, 25, 50, 75, 100], xlabel: "Sticks in the loop", ylabel: "Share of loops (%)", yfmt: (v) => `${v}%` });
  const line = (k, cls) => poly(pts.map((p) => [c.tx(p.n), c.ty(p[k])]), cls);
  const dots = (k, cls) => pts.map((p) => `<circle class="${cls}" cx="${c.tx(p.n).toFixed(1)}" cy="${c.ty(p[k]).toFixed(1)}" r="3"/>`).join("");
  const last = pts[pts.length - 1];
  const inner = c.parts.join("") + line("knot", "line1") + dots("knot", "dot acc") + line("tre", "line2") + dots("tre", "dot") + line("f8", "line2") +
    `<text class="note" x="${c.tx(420).toFixed(1)}" y="${(c.ty(71)).toFixed(1)}">any knot</text>` +
    `<text class="note2" x="${(c.tx(treMax.n) + 6).toFixed(1)}" y="${(c.ty(treMax.tre) - 8).toFixed(1)}">trefoil, peak ${Math.round(treMax.tre)}% near ${treMax.n} sticks</text>` +
    `<text class="note2" x="${c.tx(330).toFixed(1)}" y="${(c.ty(8.5)).toFixed(1)}">figure-eight</text>`;
  const alt = `Share of random equilateral loops that are knotted, against the number of sticks. Knotting rises from ${Math.round(pts[0].knot)}% at 20 sticks to ${Math.round(pts[2].knot)}% at 100, ${Math.round(pts[4].knot)}% at 200 and ${Math.round(last.knot)}% at 800. Trefoils peak near ${treMax.n} sticks at about ${Math.round(treMax.tre)}% and then fall as more complex knots take over; figure-eights stay under 6%.`;
  const total = res.reduce((s, r) => s + r.loops, 0);
  out("random-knots", alt, `A fresh run for this figure: ${fmt(total)} random loops from 20 to 800 sticks, each mixed with 3 crankshaft moves per stick and tested with the knot determinant and the Alexander polynomial at t = 5. Fitting the unknotted share from 200 sticks up gives N0 ≈ ${Math.round(N0)}.`, svg(alt, inner),
    { N0, pts: pts.map((p) => ({ n: p.n, knot: +p.knot.toFixed(1), tre: +p.tre.toFixed(1), f8: +p.f8.toFixed(1) })) });
}

// ---------- 12. Snowflake arms: how well the six arms match as noise rises ----------
// The crystals come from tools/snowflake.c (C, for speed); this section only reads its results and draws.
{
  const { readFileSync } = await import("node:fs");
  const res = JSON.parse(readFileSync("tools/snowflake-results.json", "utf8"));
  const S = Object.fromEntries(res.settings.map((s) => [s.name, s.rows.filter((r) => r.sigma > 0).map((r) => [r.sigma * 100, mean(r.match)])]));
  const c = chart({ x0: 0.1, x1: 30, y0: 0.6, y1: 1.0, logx: true, xticks: [0.1, 0.3, 1, 3, 10, 30], yticks: [0.6, 0.7, 0.8, 0.9, 1.0], xlabel: "Random wobble in each cell's top-up (%, log scale)", ylabel: "Arm match after a 60° turn", xfmt: (v) => `${v}%`, yfmt: (v) => v.toFixed(1) });
  const line = (k, cls) => poly(S[k].map(([x, y]) => [c.tx(x), c.ty(y)]), cls);
  const dots = (k, cls) => S[k].map(([x, y]) => `<circle class="${cls}" cx="${c.tx(x).toFixed(1)}" cy="${c.ty(y).toFixed(1)}" r="3"/>`).join("");
  const at = (k, x) => S[k].find((p) => Math.abs(p[0] - x) < 1e-9)[1];
  const inner = c.parts.join("") + line("plate", "line2") + dots("plate", "dot") + line("dendrite", "line1") + dots("dendrite", "dot acc") +
    `<text class="note2" x="${c.tx(0.12).toFixed(1)}" y="${(c.ty(1.0) + 16).toFixed(1)}">plate</text>` +
    `<text class="note" x="${c.tx(0.12).toFixed(1)}" y="${c.ty(0.79).toFixed(1)}">fern-like dendrite</text>`;
  const f2 = (v) => v.toFixed(2);
  const alt = `Arm match against noise for two computer snowflakes. The plate stays at 1.00 up to 3% noise and is still ${f2(at("plate", 30))} at 30%. The dendrite drops to ${f2(at("dendrite", 0.1))} at 0.1% noise, ${f2(at("dendrite", 1))} at 1% and ${f2(at("dendrite", 30))} at 30%. With no noise both match perfectly.`;
  out("snowflake-arms", alt, `A fresh run for this figure: Reiter's model on a hexagonal grid of radius ${res.radius} cells, grown until the ice reaches 85% of the way to the edge, 3 seeds per point. Dendrite: beta 0.40, gamma 0.001. Plate: beta 0.95, gamma 0.01. With no noise, both score exactly 1.`, svg(alt, inner), { S });
}

// ---------- 13. Plain Bob Minor: the plain course as the paths of the treble and bell 2 ----------
// The rows come from tools/bells.py (which also reruns the post's searches); this section only draws.
{
  const { readFileSync } = await import("node:fs");
  const res = JSON.parse(readFileSync("tools/bells-results.json", "utf8"));
  const T = res.plain_course.treble, B2 = res.plain_course.bell2, nRows = T.length - 1;
  const c = chart({ x0: 0, x1: nRows, y0: 6.5, y1: 0.5, xticks: [0, 12, 24, 36, 48, 60], yticks: [1, 2, 3, 4, 5, 6], xlabel: "Row (rounds at 0 and 60; a lead end every 12 rows)", ylabel: "Place in the row", yfmt: (v) => `${v}` });
  const leadEnds = [12, 24, 36, 48].map((x) => `<line class="ref" x1="${c.tx(x)}" x2="${c.tx(x)}" y1="${M.t}" y2="${H - M.b}"/>`).join("");
  const line = (ys, cls) => poly(ys.map((y, i) => [c.tx(i), c.ty(y)]), cls);
  const inner = c.parts.join("") + leadEnds + line(B2, "line2") + line(T, "line1") +
    `<text class="note" x="${(c.tx(5) + 6).toFixed(1)}" y="${(c.ty(6) + 4).toFixed(1)}">treble</text>` +
    `<text class="note2" x="${(c.tx(8) + 6).toFixed(1)}" y="${(c.ty(6) + 18).toFixed(1)}">bell 2</text>`;
  const alt = `The plain course of Plain Bob Minor drawn as two paths across 60 rows. The treble hunts steadily from first place to sixth and back every 12 rows. Bell 2 hunts too, but at each lead end it is knocked onto a new course and dodges in a different pair of places, and after five leads every bell is back where it started.`;
  out("plain-bob-bobs-only", alt, `Drawn from a fresh run of Plain Bob Minor's plain course (no calls): 5 leads of 12 rows, back to rounds after row 60. The same run repeated the post's searches: 0 bobs-only extents on six bells, 4 on five bells (3 bobs each), and a true 720 with 2 singles.`, svg(alt, inner), { back: res.plain_course.back_to_rounds });
}
