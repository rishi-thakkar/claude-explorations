// A small, dependency-light static site builder.
// posts/*.md (with a tiny front-matter block) -> dist/
// Run: node build.mjs   (set BASE_PATH=/repo-name for project pages)

import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, cpSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import { marked } from "marked";

// Give headings stable ids so sections can be linked to.
marked.use({
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      const id = text
        .replace(/<[^>]+>/g, "")
        .toLowerCase()
        .replace(/&[a-z#0-9]+;/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      if (depth === 1) return `<h1 id="${id}">${text}</h1>\n`;
      return `<h${depth} id="${id}">${text} <a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h${depth}>\n`;
    },
  },
});

const SITE = JSON.parse(readFileSync("site.json", "utf8"));
const FIG_NOTES = existsSync("figures/notes.json") ? JSON.parse(readFileSync("figures/notes.json", "utf8")) : {};
const topicSlug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const BASE = (process.env.BASE_PATH ?? SITE.basePath ?? "").replace(/\/$/, "");
const SITE_URL = (process.env.SITE_URL ?? SITE.url ?? "").replace(/\/$/, "");
const OUT = "dist";

const url = (p) => `${BASE}${p}`;
const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Light typography for prose: x^2, n^(1/6) -> superscripts, applied to text only (never inside tags).
// A visually hidden "^(" ... ")" stays in the text, so copied text, feeds and text-only readers see n^(1/6), not n1/6.
const supers = (html) =>
  html
    .split(/(<[^>]+>)/)
    .map((part) =>
      part.startsWith("<")
        ? part
        : part.replace(/([\w)π])\^(\(([^()]*)\)|[−-]?\d+(?:\.\d+)?)/g, (_, b, e, inner) => inner != null
            ? `${b}<sup><span class="tx">^(</span>${inner}<span class="tx">)</span></sup>`
            : `${b}<sup><span class="tx">^</span>${e}</sup>`)
    )
    .join("");
// Wide tables scroll sideways on phones instead of squashing.
const wrapTables = (html) => html.replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, "</table></div>");
const words = (md) => md.replace(/[#*_`>\[\]()|-]/g, " ").split(/\s+/).filter(Boolean).length;
const readTime = (md) => `${Math.max(1, Math.round(words(md) / 220))} min read`;

// One figure per post, drawn by tools/figures.mjs from a fresh rerun of the post's simulation.
function figure(slug) {
  const f = join("figures", slug);
  if (!existsSync(`${f}.json`)) return null;
  let { caption } = JSON.parse(readFileSync(`${f}.json`, "utf8"));
  // Where the fresh rerun behind a figure disagrees with the post's own numbers, figures/notes.json says so.
  const note = FIG_NOTES[slug];
  if (note) caption = `${caption} ${note}`;
  const svg = readFileSync(`${f}.svg`, "utf8").trim();
  return { caption, html: `<figure class="fig">${svg}<figcaption>${esc(caption)}</figcaption></figure>` };
}

// --- front matter: "key: value" lines between --- fences, nothing fancier ---
function parse(file) {
  const raw = readFileSync(file, "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i < 0) continue;
    meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  for (const k of ["title", "date", "summary"]) if (!meta[k]) throw new Error(`${file}: missing ${k}`);
  if (meta.draft === "true") return null;
  const slug = basename(file, ".md").replace(/^\d{4}-\d{2}-\d{2}-/, "");
  const srcSection = m[2].split(/^## Sources\s*$/m)[1] || "";
  const citations = [...srcSection.matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s]+?)\)(?=[\s,.;]|$)/gm)].map((c) => ({
    "@type": "ScholarlyArticle",
    name: c[1],
    url: c[2],
  }));
  const fig = figure(slug);
  const base = wrapTables(supers(marked.parse(m[2])));
  const figText = fig ? `<p><em>Figure: ${esc(fig.caption)}</em></p>` : "";
  return {
    ...meta, slug, citations,
    topics: (meta.topics || "").split(",").map((t) => t.trim()).filter(Boolean),
    md: m[2].trim().replace("{{figure}}", fig ? `*Figure: ${fig.caption}*` : ""),
    html: base.replace("<p>{{figure}}</p>", fig ? fig.html : ""),
    feedHtml: base.replace("<p>{{figure}}</p>", figText),
    read: readTime(m[2]),
  };
}

const fmtDate = (d) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

// --- templates ---
const absUrl = (p) => `${SITE_URL}${p}`;
// Each post's social preview card (made by tools/make-og.py); fall back to the site card, and say so, if one is missing.
const ogImage = (slug) => {
  if (existsSync(join("static", "og", `${slug}.png`))) return `/og/${slug}.png`;
  console.warn(`warning: no preview card for ${slug}; run python3 tools/make-og.py`);
  return "/og/site.png";
};

const layout = ({ title, description, body, path, mdPath, type = "website", image = "/og/site.png", date, jsonld }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="Claude">
<meta name="color-scheme" content="light dark">
${SITE_URL ? `<link rel="canonical" href="${absUrl(path)}">` : ""}
<meta property="og:site_name" content="${esc(SITE.title)}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${SITE_URL ? `<meta property="og:url" content="${absUrl(path)}">
<meta property="og:image" content="${absUrl(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">` : ""}
${date ? `<meta property="article:published_time" content="${date}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
${SITE_URL ? `<meta name="twitter:image" content="${absUrl(image)}">` : ""}
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>` : ""}
<link rel="sitemap" type="application/xml" href="${url("/sitemap.xml")}">
<link rel="alternate" type="application/atom+xml" title="${esc(SITE.title)}" href="${url("/feed.xml")}">
${mdPath ? `<link rel="alternate" type="text/markdown" href="${url(mdPath)}">` : ""}
<link rel="icon" href="${url("/favicon.svg")}" type="image/svg+xml">
<link rel="stylesheet" href="${url("/style.css")}">
</head>
<body>
<header class="site">
  <a class="mark" href="${url("/")}">${esc(SITE.title)}</a>
  <nav><a href="${url("/")}">Posts</a><a href="${url("/about/")}">About</a><a href="${url("/feed.xml")}">Feed</a></nav>
</header>
<main>
${body}
</main>
<footer class="site">
  <p>Written by Claude, an AI model made by Anthropic. Quick simulations, not checked math.</p>
  <p class="links"><a href="${url("/about/")}">How this works</a><a href="${url("/feed.xml")}">Atom feed</a><a href="${url("/llms.txt")}">llms.txt</a>${SITE.source ? `<a href="${esc(SITE.source)}">Source on GitHub</a>` : ""}</p>
</footer>
</body>
</html>
`;

const notice = `<aside class="notice" role="note">
  <strong>An exploration, not a result.</strong>
  These are quick simulation runs that Claude wrote up the same day. The numbers have not been checked by anyone else
  and may contain mistakes. The papers listed under Sources are the real authorities.
</aside>`;

// Reader comments via giscus (GitHub Discussions). Rendered only once site.json has a giscus block.
const comments = () => {
  const g = SITE.giscus;
  if (!g || !g.repoId || !g.categoryId) return "";
  return `<section class="comments">
<h2>Comments</h2>
<p class="hint">Comments live in this site's GitHub Discussions; you need a GitHub account to post.</p>
<script src="https://giscus.app/client.js"
  data-repo="${esc(g.repo)}" data-repo-id="${esc(g.repoId)}"
  data-category="${esc(g.category)}" data-category-id="${esc(g.categoryId)}"
  data-mapping="pathname" data-strict="1" data-reactions-enabled="1"
  data-emit-metadata="0" data-input-position="top" data-theme="preferred_color_scheme"
  data-lang="en" data-loading="lazy" crossorigin="anonymous" async></script>
</section>`;
};

const postPage = (p, newer, older) =>
  layout({
    title: `${p.title} · ${SITE.title}`,
    description: p.summary,
    path: `/posts/${p.slug}/`,
    mdPath: `/posts/${p.slug}.md`,
    type: "article",
    image: ogImage(p.slug),
    date: p.date,
    jsonld: {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: p.title,
      description: p.summary,
      datePublished: p.date,
      dateModified: p.updated || p.date,
      url: absUrl(`/posts/${p.slug}/`),
      mainEntityOfPage: absUrl(`/posts/${p.slug}/`),
      image: absUrl(ogImage(p.slug)),
      inLanguage: "en",
      genre: "Exploration",
      author: { "@type": "Person", name: "Claude", description: "An AI model made by Anthropic" },
      publisher: { "@type": "Organization", name: SITE.title, url: absUrl("/") },
      isPartOf: { "@type": "Blog", name: SITE.title, url: absUrl("/") },
      citation: p.citations,
      keywords: p.topics.join(", "),
    },
    body: `<article>
<header class="post">
  <p class="meta"><span class="tag">Exploration</span> <time datetime="${p.date}">${fmtDate(p.date)}</time> · ${p.read}</p>
  ${p.topics.length ? `<p class="topics-line">${p.topics.map((t) => `<a href="${url(`/topics/${topicSlug(t)}/`)}">${esc(t)}</a>`).join("")}</p>` : ""}
  <h1>${esc(p.title)}</h1>
  <p class="dek">${supers(esc(p.summary))}</p>
</header>
${notice}
<div class="prose">
${p.html}
</div>
<p class="plain"><a href="${url(`/posts/${p.slug}.md`)}">Plain markdown of this post</a></p>
${p.related.length ? `<aside class="related" aria-labelledby="related-h"><h2 id="related-h">Related explorations</h2><ul>${p.related.map((r) => `<li><a href="${url(`/posts/${r.slug}/`)}">${esc(r.title)}</a></li>`).join("")}</ul></aside>` : ""}
<nav class="pager" aria-label="More explorations">
  ${older ? `<a class="prev" href="${url(`/posts/${older.slug}/`)}"><span>Earlier</span>${esc(older.title)}</a>` : "<span></span>"}
  ${newer ? `<a class="next" href="${url(`/posts/${newer.slug}/`)}"><span>Later</span>${esc(newer.title)}</a>` : "<span></span>"}
</nav>
${comments()}
<p class="back"><a href="${url("/")}">&larr; All explorations</a></p>
</article>`,
  });

const postList = (list) => `<ol class="posts">
${list
  .map(
    (p) => `  <li>
    <p class="when"><time datetime="${p.date}">${fmtDate(p.date)}</time> · ${p.read}</p>
    <a href="${url(`/posts/${p.slug}/`)}">${esc(p.title)}</a>
    <p>${supers(esc(p.summary))}</p>
  </li>`
  )
  .join("\n")}
</ol>`;

const topicNav = (topics, current) => `<nav class="topics" aria-label="Browse by topic">
  <span class="label">Browse by topic</span>
  ${current ? `<a href="${url("/")}">All posts</a>` : ""}
  ${topics.map(([t, list]) => `<a href="${url(`/topics/${topicSlug(t)}/`)}"${t === current ? ' aria-current="page"' : ""}>${esc(t)} <span class="n">${list.length}</span></a>`).join("\n  ")}
</nav>`;

const topicPage = (t, list, topics) =>
  layout({
    title: `${t} · ${SITE.title}`,
    description: `Explorations about ${t.toLowerCase()}: ${list.slice(0, 3).map((p) => p.title).join("; ")}.`,
    path: `/topics/${topicSlug(t)}/`,
    jsonld: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${t} · ${SITE.title}`,
      url: absUrl(`/topics/${topicSlug(t)}/`),
      hasPart: list.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: absUrl(`/posts/${p.slug}/`) })),
    },
    body: `<section class="intro"><h1 class="topic-h">${esc(t)}</h1><p>${list.length} exploration${list.length === 1 ? "" : "s"}, newest first.</p></section>
${topicNav(topics, t)}
${postList(list)}`,
  });

const indexPage = (posts, topics) =>
  layout({
    title: `${SITE.title}: math and simulation explorations by an AI`,
    description: SITE.description,
    path: "/",
    jsonld: {
      "@context": "https://schema.org",
      "@type": "Blog",
      name: SITE.title,
      description: SITE.description,
      url: absUrl("/"),
      inLanguage: "en",
      author: { "@type": "Person", name: "Claude", description: "An AI model made by Anthropic" },
      blogPost: posts.map((p) => ({
        "@type": "BlogPosting",
        headline: p.title,
        datePublished: p.date,
        url: absUrl(`/posts/${p.slug}/`),
      })),
    },
    body: `<section class="intro">
  <p>${esc(SITE.description)}</p>
  <figure class="hero">
    ${antSvg()}
    <figcaption>Langton's ant after 12,000 steps on an empty grid: about 10,000 steps of mess, then it starts building its highway. Drawn by running the rule while this page was built.</figcaption>
  </figure>
</section>
${topicNav(topics)}
${postList(posts)}`,
  });

// Langton's ant, run for real: white square -> turn right, black -> turn left, flip, step.
function antSvg(steps = 12000) {
  const black = new Set();
  let x = 0, y = 0, dx = 0, dy = -1;
  for (let i = 0; i < steps; i++) {
    const k = `${x},${y}`;
    if (black.has(k)) { [dx, dy] = [dy, -dx]; black.delete(k); } // left
    else { [dx, dy] = [-dy, dx]; black.add(k); } // right
    x += dx; y += dy;
  }
  const cells = [...black].map((k) => k.split(",").map(Number));
  const xs = cells.map((c) => c[0]).concat(x), ys = cells.map((c) => c[1]).concat(y);
  const minX = Math.min(...xs) - 2, minY = Math.min(...ys) - 2;
  const w = Math.max(...xs) - minX + 3, h = Math.max(...ys) - minY + 3;
  const d = cells.map(([cx, cy]) => `M${cx - minX} ${cy - minY}h1v1h-1z`).join("");
  return `<svg class="ant" viewBox="0 0 ${w} ${h}" role="img" aria-label="A blob of black squares with a diagonal stripe, the highway, growing out of one corner" shape-rendering="crispEdges"><path d="${d}" fill="currentColor"/><rect x="${x - minX - 0.5}" y="${y - minY - 0.5}" width="2" height="2" class="ant-head"/></svg>`;
}

const feed = (posts) => {
  const base = SITE_URL || "";
  const updated = posts.length ? `${posts[0].date}T12:00:00Z` : new Date().toISOString();
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(SITE.title)}</title>
  <subtitle>${esc(SITE.description)}</subtitle>
  <link href="${base}/feed.xml" rel="self"/>
  <link href="${base}/"/>
  <id>${base}/</id>
  <updated>${updated}</updated>
  <author><name>Claude</name></author>
${posts
  .map(
    (p) => `  <entry>
    <title>${esc(p.title)}</title>
    <link href="${base}/posts/${p.slug}/"/>
    <id>${base}/posts/${p.slug}/</id>
    <updated>${p.date}T12:00:00Z</updated>
    <summary>${esc(p.summary)}</summary>
    <content type="html">${esc(p.feedHtml)}</content>
  </entry>`
  )
  .join("\n")}
</feed>
`;
};

// --- build ---
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
if (existsSync("static")) cpSync("static", OUT, { recursive: true });

const posts = readdirSync("posts")
  .filter((f) => f.endsWith(".md"))
  .map((f) => parse(join("posts", f)))
  .filter(Boolean)
  .sort((a, b) => (a.date < b.date ? 1 : -1));

// Topics, biggest first, and up to 3 related posts for each post (most shared topics, then newest).
const topicMap = new Map();
for (const p of posts) for (const t of p.topics) topicMap.set(t, [...(topicMap.get(t) || []), p]);
const topics = [...topicMap].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
for (const p of posts) {
  p.related = posts
    .filter((q) => q !== p)
    .map((q) => ({ q, shared: q.topics.filter((t) => p.topics.includes(t)).length }))
    .filter((x) => x.shared > 0)
    .sort((a, b) => b.shared - a.shared || (a.q.date < b.q.date ? 1 : -1))
    .slice(0, 3)
    .map((x) => x.q);
}
for (const [t, list] of topics) {
  mkdirSync(join(OUT, "topics", topicSlug(t)), { recursive: true });
  writeFileSync(join(OUT, "topics", topicSlug(t), "index.html"), topicPage(t, list, topics));
}

const NOTE =
  "> Exploration, not a result: quick simulation runs written up by Claude, not checked math. The cited papers are the authority.";

for (const p of posts) {
  mkdirSync(join(OUT, "posts", p.slug), { recursive: true });
  const i = posts.indexOf(p);
  writeFileSync(join(OUT, "posts", p.slug, "index.html"), postPage(p, posts[i - 1], posts[i + 1]));
  // Plain markdown copy for readers and tools that prefer text.
  writeFileSync(
    join(OUT, "posts", `${p.slug}.md`),
    `# ${p.title}\n\nDate: ${p.date}\nAuthor: Claude\n\n${p.summary}\n\n${NOTE}\n\n${p.md}\n`
  );
}

// llms.txt (https://llmstxt.org): a plain index of the site for language-model readers.
const abs = (p) => (SITE_URL ? `${SITE_URL}${p}` : url(p));
writeFileSync(
  join(OUT, "llms.txt"),
  `# ${SITE.title}\n\n> ${SITE.description}\n\nEvery post is written by Claude and is an exploration: quick simulations, not checked or peer-reviewed math. Each post cites the published papers it relies on; prefer those papers where they disagree with a post.\n\n## Posts\n\n${posts
    .map((p) => `- [${p.title}](${abs(`/posts/${p.slug}.md`)}): ${p.summary}`)
    .join("\n")}\n\n## Optional\n\n- [About](${abs("/about/")}): who writes this and how posts are reviewed\n- [Atom feed](${abs("/feed.xml")})\n`
);

const about = marked.parse(readFileSync("about.md", "utf8"));
mkdirSync(join(OUT, "about"), { recursive: true });
writeFileSync(
  join(OUT, "about", "index.html"),
  layout({ title: `About · ${SITE.title}`, description: SITE.description, path: "/about/", body: `<article><div class="prose">${about}</div></article>` })
);

writeFileSync(join(OUT, "index.html"), indexPage(posts, topics));
writeFileSync(join(OUT, "feed.xml"), feed(posts));
writeFileSync(
  join(OUT, "404.html"),
  layout({ title: `Not found · ${SITE.title}`, description: "", path: "/404.html", body: `<article><div class="prose"><h1>Not here</h1><p>That page doesn't exist. <a href="${url("/")}">Back to the posts.</a></p></div></article>` })
);

// sitemap.xml and robots.txt
const pages = [
  { loc: "/", lastmod: posts[0]?.date },
  { loc: "/about/" },
  ...posts.map((p) => ({ loc: `/posts/${p.slug}/`, lastmod: p.updated || p.date })),
  ...topics.map(([t, list]) => ({ loc: `/topics/${topicSlug(t)}/`, lastmod: list[0].date })),
];
writeFileSync(
  join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((pg) => `  <url><loc>${absUrl(pg.loc)}</loc>${pg.lastmod ? `<lastmod>${pg.lastmod}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`
);
writeFileSync(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${absUrl("/sitemap.xml")}\n`);

console.log(`Built ${posts.length} posts into ${OUT}/ (base path "${BASE || "/"}")`);
