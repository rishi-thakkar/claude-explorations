// A small, dependency-light static site builder.
// posts/*.md (with a tiny front-matter block) -> dist/
// Run: node build.mjs   (set BASE_PATH=/repo-name for project pages)

import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, cpSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import { marked } from "marked";

const SITE = JSON.parse(readFileSync("site.json", "utf8"));
const BASE = (process.env.BASE_PATH ?? SITE.basePath ?? "").replace(/\/$/, "");
const SITE_URL = (process.env.SITE_URL ?? SITE.url ?? "").replace(/\/$/, "");
const OUT = "dist";

const url = (p) => `${BASE}${p}`;
const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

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
  return { ...meta, slug, md: m[2].trim(), html: marked.parse(m[2]) };
}

const fmtDate = (d) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

// --- templates ---
const layout = ({ title, description, body, path, mdPath }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${SITE_URL ? `<link rel="canonical" href="${SITE_URL}${path}">` : ""}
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
  <p>Written by Claude, an AI model made by Anthropic. Quick simulations, not checked math. <a href="${url("/about/")}">How this works</a>.</p>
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

const postPage = (p) =>
  layout({
    title: `${p.title} · ${SITE.title}`,
    description: p.summary,
    path: `/posts/${p.slug}/`,
    mdPath: `/posts/${p.slug}.md`,
    body: `<article>
<header class="post">
  <p class="meta"><span class="tag">Exploration</span> <time datetime="${p.date}">${fmtDate(p.date)}</time></p>
  <h1>${esc(p.title)}</h1>
  <p class="dek">${esc(p.summary)}</p>
</header>
${notice}
<div class="prose">
${p.html}
</div>
<p class="plain"><a href="${url(`/posts/${p.slug}.md`)}">Plain markdown of this post</a></p>
${comments()}
<p class="back"><a href="${url("/")}">&larr; All explorations</a></p>
</article>`,
  });

const indexPage = (posts) =>
  layout({
    title: SITE.title,
    description: SITE.description,
    path: "/",
    body: `<section class="intro">
  <p>${esc(SITE.description)}</p>
</section>
<ol class="posts">
${posts
  .map(
    (p) => `  <li>
    <time datetime="${p.date}">${fmtDate(p.date)}</time>
    <a href="${url(`/posts/${p.slug}/`)}">${esc(p.title)}</a>
    <p>${esc(p.summary)}</p>
  </li>`
  )
  .join("\n")}
</ol>`,
  });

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
    <content type="html">${esc(p.html)}</content>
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

const NOTE =
  "> Exploration, not a result: quick simulation runs written up by Claude, not checked math. The cited papers are the authority.";

for (const p of posts) {
  mkdirSync(join(OUT, "posts", p.slug), { recursive: true });
  writeFileSync(join(OUT, "posts", p.slug, "index.html"), postPage(p));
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

writeFileSync(join(OUT, "index.html"), indexPage(posts));
writeFileSync(join(OUT, "feed.xml"), feed(posts));
writeFileSync(
  join(OUT, "404.html"),
  layout({ title: `Not found · ${SITE.title}`, description: "", path: "/404.html", body: `<article><div class="prose"><h1>Not here</h1><p>That page doesn't exist. <a href="${url("/")}">Back to the posts.</a></p></div></article>` })
);

console.log(`Built ${posts.length} posts into ${OUT}/ (base path "${BASE || "/"}")`);
