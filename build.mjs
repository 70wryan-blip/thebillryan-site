// Static site generator for thebillryan.com. No dependencies.
// Usage: node build.mjs  ->  writes dist/
import { mkdirSync, writeFileSync, cpSync, rmSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
// A fingerprint of each asset's contents, so a browser fetches the new file whenever it changes (12/9/2026).
const ver = (f) => createHash("sha1").update(readFileSync(new URL(`./assets/${f}`, import.meta.url))).digest("hex").slice(0, 8);
const V = { css: ver("style.css"), js: ver("site.js") };
import * as D from "./data.mjs";

const OUT = "dist";
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmtDate = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${["January","February","March","April","May","June","July","August","September","October","November","December"][m - 1]} ${d}, ${y}`;
};

const NAV = [
  ["index.html", "Home"],
  ["writing.html", "Writing"],
  ["books.html", "Books"],
  ["book-club.html", "Book Club"],
  ["speaking.html", "Speaking"],
  ["letter.html", "The Letter"],
  ["shop.html", "Shop"],
  ["app.html", "The App"],
  ["about.html", "About"],
];

// Search and sharing (12/10/2026, Bill: "TBR site: SEO? Metrics?").
const ORIGIN = "https://www.thebillryan.com";
const cleanPath = (file) => file === "index.html" ? "/" : "/" + file.replace(/\.html$/, "");
const OG_IMAGE = { "the-quiet-suit.html": "og/og-the-quiet-suit.jpg", "the-work.html": "og/og-the-work.jpg", "app.html": "og/og-the-app.jpg", "book-club.html": "og/og-quiet-power.jpg", "liveforward.html": "og/og-liveforward.jpg", "the-quiet-suit-illustrated.html": "og/og-the-quiet-suit-illustrated-signed.jpg" };
const PERSON = {
  "@type": "Person", "@id": `${ORIGIN}/#bill`, name: "Bill Ryan", url: `${ORIGIN}/`,
  image: `${ORIGIN}/photos/bill-portrait.jpg`, jobTitle: "Author, speaker and builder",
  sameAs: [D.SUBSTACK, D.LINKEDIN, "https://www.instagram.com/thebillryan/"],
};
const bookLd = (b) => ({
  "@type": "Book", name: b.title, ...(b.sub ? { alternativeHeadline: b.sub } : {}),
  author: { "@id": `${ORIGIN}/#bill` }, ...(b.year ? { datePublished: String(b.year) } : {}),
  ...(b.cover ? { image: `${ORIGIN}/${b.cover}` } : {}), ...(b.line ? { description: b.line } : {}),
  url: b.page ? `${ORIGIN}${cleanPath(b.page.split("#")[0])}` : (b.url || `${ORIGIN}/books`),
  ...(b.url && b.url.includes("amazon.com") ? { sameAs: b.url } : {}),
});
function structuredData(file) {
  const graph = [PERSON];
  if (file === "index.html") graph.push({ "@type": "WebSite", "@id": `${ORIGIN}/#site`, name: "Bill Ryan", url: `${ORIGIN}/`, publisher: { "@id": `${ORIGIN}/#bill` } });
  if (file === "books.html") graph.push(...D.bookGroups.flatMap((g) => g.books).filter((b) => !b.forthcoming).map(bookLd));
  if (file === "the-quiet-suit.html") graph.push(bookLd(D.bookGroups[0].books[0]));
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

function page({ file, title, description, body }) {
  const url = ORIGIN + cleanPath(file);
  const img = `${ORIGIN}/${OG_IMAGE[file] || "og/og-default.jpg"}`;
  const nav = NAV.map(([href, label]) =>
    `<a href="${href}"${href === file ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="${file === "the-quiet-suit.html" ? "book" : "website"}">
<meta property="og:site_name" content="Bill Ryan">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${img}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<script type="application/ld+json">${structuredData(file)}</script>
<script defer src="/_vercel/insights/script.js"></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css?v=${V.css}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <div class="wrap head-row">
    <a class="wordmark" href="index.html">Bill Ryan</a>
    <button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="site-nav" id="site-nav" aria-label="Site">${nav}</nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="site-foot">
  <div class="wrap foot-grid">
    <div>
      <p class="foot-mark"><a href="index.html">Bill Ryan</a></p>
      <p class="foot-line">What are we building? And what is it doing to us?</p>
    </div>
    <nav aria-label="Footer">
      <a href="${D.SUBSTACK}">Substack</a>
      <a href="${D.LINKEDIN}">LinkedIn</a>
      <a href="letter.html">The Letter</a>
      <a href="liveforward.html">LiveForward</a>
      <a href="speaking.html#inquiry">Book Bill to speak</a>
    </nav>
  </div>
  <div class="wrap foot-small">&copy; 2026 Bill Ryan &middot; LiveForward Publishing</div>
</footer>
<script src="site.js?v=${V.js}"></script>
</body>
</html>`;
}

const scaleBar = (label) => `<p class="eyebrow">${label}</p>`;

const bookCover = (b, size = "") => {
  if (b.forthcoming && !b.cover) {
    return `<div class="cover ghost ${size}" aria-hidden="true"><span class="cover-title">${esc(b.title)}</span><span class="cover-author">Forthcoming</span></div>`;
  }
  if (b.cover) return `<img class="cover-img ${size}" src="${b.cover}" alt="Cover of ${esc(b.title)}${b.ratio ? " (illustrated edition)" : ""}" width="480" height="${b.ratio ? 600 : 720}"${b.ratio ? ` style="aspect-ratio:${b.ratio}"` : ""} loading="lazy">`;
  return `<div class="cover ${size}" style="--book:${b.color}" aria-hidden="true"><span class="cover-title">${esc(b.title)}${size === "large" && b.sub ? `<span class="cover-sub">${esc(b.sub)}</span>` : ""}</span><span class="cover-author">Bill Ryan</span></div>`;
};

const bookCard = (b) => {
  const link = b.forthcoming ? `<span class="muted">Forthcoming</span>`
    : `<a class="text-link" href="${b.url}">${b.linkLabel || "Paperback on Amazon"}</a>`;
  const more = b.page ? ` <a class="text-link" href="${b.page}">The book page and club questions</a>` : "";
  const signed = b.signed ? ` <a class="text-link" href="${b.signed}">Signed by Bill, $24.95 shipped</a>` : "";
  const work = b.work ? ` <a class="text-link" href="${b.work}">Free drawings to print</a>` : "";
  return `<article class="book">
  ${b.page ? `<a href="${b.page}" class="cover-link">${bookCover(b)}</a>` : bookCover(b)}
  <div class="book-body">
    <h3>${b.page ? `<a href="${b.page}">${esc(b.title)}</a>` : esc(b.title)}${b.isNew ? ' <span class="tag">New</span>' : ""}</h3>
    <p class="book-sub">${esc(b.sub)}${b.year ? ` &middot; ${b.year}` : ""}</p>
    <p>${esc(b.line)}</p>
    <p class="book-links">${link}${signed}${more}${work}</p>
  </div>
</article>`;
};

const pieceRow = (p) => `<li class="piece">
  <time datetime="${p.date}">${fmtDate(p.date)}</time>
  <div><a href="${p.url}" class="piece-title">${esc(p.title)}</a>${p.dek ? `<p>${esc(p.dek)}</p>` : ""}</div>
  ${p.lens ? `<span class="lens-chip">${esc(p.lens)}</span>` : ""}
</li>`;

const form = ({ id, kind, heading, intro, fields, button, unlock }) => `<section class="panel" id="${id}">
  <h2>${heading}</h2>
  ${intro ? `<p>${intro}</p>` : ""}
  <form class="contact-form" data-kind="${kind}"${unlock ? ` data-unlock="${unlock}"` : ""} novalidate>
    ${fields.map((f) => {
      const fid = `${id}-${f.name}`;
      const req = f.required ? " required" : "";
      let control;
      if (f.type === "textarea") control = `<textarea id="${fid}" name="${f.name}" rows="4"${req}></textarea>`;
      else if (f.type === "select") control = `<select id="${fid}" name="${f.name}"${req}>${f.options.map((o) => `<option>${esc(o)}</option>`).join("")}</select>`;
      else control = `<input id="${fid}" name="${f.name}" type="${f.type || "text"}"${req}${f.type === "email" ? ' autocomplete="email"' : ""}>`;
      return `<div class="field${f.wide ? " wide" : ""}"><label for="${fid}">${f.label}${f.required ? "" : ' <span class="opt">optional</span>'}</label>${control}</div>`;
    }).join("\n    ")}
    <div class="hp" aria-hidden="true"><label for="${id}-website">Leave this empty</label><input id="${id}-website" name="website" tabindex="-1" autocomplete="off"></div>
    <div class="field wide"><button type="submit" class="btn">${button}</button><p class="form-status" role="status"></p></div>
  </form>
</section>`;

const tqs = D.bookGroups[0].books[0];
const tqsi = D.bookGroups.flatMap((g) => g.books).find((b) => b.sub === "Illustrated hardcover");
const pages = [];

// ---------- Home
pages.push({
  file: "index.html",
  title: "Bill Ryan",
  description: "Bill Ryan writes, speaks and builds. Books, essays, talks and a weekly letter on what we are building, and what it is doing to us.",
  body: `<section class="hero wrap">
  <div class="hero-text">
    ${scaleBar("Author &middot; Speaker &middot; Builder")}
    <h1>What are we building? And what is it doing to us?</h1>
    <p class="lede">I grew up in a homebuilding family in Chicago and have spent a career building homes. Now I write every day about the ideas that connect the built world to the lived one, at every scale: the person, the home, the street and the country.</p>
    <p class="hero-actions"><a class="btn" href="letter.html">Get the Sunday letter</a><a class="btn ghost-btn" href="speaking.html">Book Bill to speak</a></p>
  </div>
  <a class="hero-book" href="the-work.html">
    ${bookCover(D.bookGroups.flatMap((g) => g.books).find((b) => b.title === "The Architecture of Why"), "large")}
    <span class="hero-book-note"><span class="tag">Coming January 5</span> The Architecture of Why: Designing Purpose That Holds Under Pressure.</span>
  </a>
</section>
<section class="wrap doors" aria-label="Where to go">
  <a class="door" href="writing.html"><span class="door-k">Read</span><span class="door-h">The writing</span><span class="door-p">Essays in four lenses, from the interior life to the Republic.</span></a>
  <a class="door" href="books.html"><span class="door-k">Own</span><span class="door-h">The books</span><span class="door-p">Ten books in print, with a third Why book on the way.</span></a>
  <a class="door" href="speaking.html"><span class="door-k">Invite</span><span class="door-h">Speaking</span><span class="door-p">Keynotes, workshops and retreat cohorts for teams.</span></a>
  <a class="door" href="book-club.html"><span class="door-k">Gather</span><span class="door-h">Book Club</span><span class="door-p">Questions for your club, and a visit from Bill.</span></a>
</section>
<section class="wrap section">
  <div class="section-head"><h2>A place to answer</h2><span class="tag">New</span></div>
  <p>The Bill Ryan app gives you one meditation from <em>Building the Rich Life</em> each morning, one question, and a private place to write your answer. It is $8 a month or $80 a year, and included with a paid Substack subscription.</p>
  <p class="hero-actions"><a class="btn" href="app.html">See the app</a></p>
</section>
<section class="wrap section">
  <div class="section-head"><h2>Building the Rich Life, the Second Edition</h2><span class="tag quiet">February 2027</span></div>
  <div class="teaser-row">
    ${bookCover(D.bookGroups.flatMap((g) => g.books).find((b) => b.cover === "covers/btrl-spring-edition.jpg"))}
    <div>
      <p>A new book, written a day at a time. Each day gives you a meditation, the same idea at three scales (the person, the home and the nation), one question to sit with, and one thing to do.</p>
      <p>It arrives a season at a time, and Spring is first. News of it will come in the Sunday letter.</p>
      <p class="hero-actions"><a class="btn" href="letter.html">Get the Sunday letter</a></p>
    </div>
  </div>
</section>
<section class="wrap section">
  <div class="section-head"><h2>Recent essays</h2><a class="text-link" href="writing.html">All the writing</a></div>
  <ul class="pieces">${D.pieces.slice(0, 4).map(pieceRow).join("")}</ul>
</section>`,
});

// ---------- Writing
pages.push({
  file: "writing.html",
  title: "Writing | Bill Ryan",
  description: "Essays by Bill Ryan in four lenses: The Interior, The Room, The Street and The Republic.",
  body: `<section class="wrap page-head">
  ${scaleBar("Writing")}
  <h1>The question does not change. The altitude does.</h1>
  <p class="lede">I publish on Substack, often more than once a day. The writing is arranged by height. Housing at the scale of a room is a design question. At the scale of a street it is a governance question. At the scale of a country it is a moral one.</p>
</section>
<section class="wrap ladder" aria-label="The four lenses">
  ${[...D.lenses].reverse().map((l, i) => `<a class="rung" href="${l.url}" style="--rung:${4 - i}">
    <span class="rung-scale">${esc(l.scale)}</span>
    <span class="rung-name">${esc(l.name)}</span>
    <span class="rung-text">${esc(l.text)}</span>
  </a>`).join("")}
  <p class="ladder-note">Four heights. One question. Start at the altitude you are standing on.</p>
</section>
<section class="wrap section">
  <div class="section-head"><h2>Recent essays</h2><a class="text-link" href="${D.SUBSTACK}">Everything on Substack</a></div>
  <ul class="pieces">${D.pieces.map(pieceRow).join("")}</ul>
</section>`,
});

// ---------- Books
pages.push({
  file: "books.html",
  title: "Books | Bill Ryan",
  description: "Books by Bill Ryan: fiction, purpose and the interior life, and the built world.",
  body: `<section class="wrap page-head">
  ${scaleBar("Books")}
  <h1>For thirty years, I wanted to write a book.</h1>
  <p class="lede">Ten are now in print. Some began on Substack and became books. Others began as books and unfolded there in public.</p>
</section>
${D.bookGroups.map((g) => `<section class="wrap section">
  <h2 class="group-h">${esc(g.name)}</h2>
  <div class="books">${g.books.map(bookCard).join("")}</div>
</section>`).join("")}`,
});

// ---------- The Quiet Suit
pages.push({
  file: "the-quiet-suit.html",
  title: "The Quiet Suit | Bill Ryan",
  description: "The Quiet Suit: A Santa Story. A widower finds an old Santa suit in a thrift store and quietly changes how a town cares for its own. Questions for your book club.",
  body: `<section class="wrap book-hero">
  ${bookCover(tqs, "large")}
  <div>
    ${scaleBar("A Christmas novel &middot; 2026")}
    <h1>The Quiet Suit <span class="h-sub">A Santa Story</span></h1>
    <p class="lede">A widower finds an old Santa suit in a thrift store and quietly changes how a town cares for its own.</p>
    <p>The story follows a man who finds an unlikely suit and acts on an impulse he does not fully understand. What begins with small acts of kindness soon becomes something larger. Strangers begin giving to strangers. A stone wall becomes a place of quiet generosity. And the man at the center of it all discovers that sometimes the most meaningful thing we can do is step aside.</p>
    <p>The Quiet Suit is a tender, contemplative holiday story about generosity, belonging, and the wonder we risk losing as we grow older.</p>
    <p>The novel unfolds in twenty-four short chapters, inspired by the Advent calendar and the anticipation of Christmas.</p>
    <p class="hero-actions"><a class="btn" href="${tqs.url}">Buy the paperback on Amazon</a><span class="muted">Also on Kindle</span></p>
    <dl class="facts">
      <div><dt>Form</dt><dd>A prologue, 24 chapters and an Author's Reflection</dd></div>
      <div><dt>Length</dt><dd>About 17,000 words; one or two evenings</dd></div>
      <div><dt>Dedication</dt><dd>For Stacy</dd></div>
      <div><dt>Published</dt><dd>November 10, 2026</dd></div>
    </dl>
  </div>
</section>
<section class="wrap section">
  <p>For the youngest readers in the family, The Quiet Suit is also an illustrated hardcover. <a class="text-link" href="the-quiet-suit-illustrated.html">Order a signed copy from Bill</a>.</p>
</section>
<section class="wrap section club" id="club">
  ${scaleBar("For your book club")}
  <h2>Questions for your club</h2>
  <details class="spoiler">
    <summary><span class="spoiler-k">Spoiler alert</span> These questions discuss the whole book, ending included. Finish it before your meeting. <span class="btn spoiler-open">View anyway</span></summary>
    <ol class="questions">${D.tqsQuestions.map(([h, q]) => `<li><strong>${esc(h)}</strong> ${esc(q)}</li>`).join("")}</ol>
  </details>
  <p><button class="btn ghost-btn" type="button" data-print>Print the one-page guide</button></p>
</section>
<div class="wrap">${form({
    id: "visit", kind: "Book club visit (The Quiet Suit)",
    heading: "Bring Bill to your club",
    intro: "Reading The Quiet Suit with your club? Bill visits book clubs in person in Palm Beach County, and by video anywhere.",
    fields: [
      { name: "name", label: "Your name", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "club", label: "Club name and where you meet", required: true, wide: true },
      { name: "mode", label: "In person or by video", type: "select", options: ["By video", "In person"] },
      { name: "members", label: "How many members" },
      { name: "dates", label: "A date or two that work", wide: true },
      { name: "message", label: "Anything we should know", type: "textarea", wide: true },
    ],
    button: "Ask for a visit",
  })}</div>`,
});

// ---------- The Quiet Suit, illustrated (signed copies)
const TQSI_BUY = "https://buy.stripe.com/14A28t8SQaud7DQ7Seew800";
pages.push({
  file: "the-quiet-suit-illustrated.html",
  title: "The Quiet Suit, Illustrated Hardcover, Signed | Bill Ryan",
  description: "The Quiet Suit illustrated hardcover, signed by Bill Ryan. $24.95 with shipping included in the US.",
  body: `<section class="wrap section" id="signed">
  ${scaleBar("A children’s book &middot; 2026")}
  <div class="book-hero">
    ${bookCover(tqsi, "large")}
    <div>
      <h1>The Quiet Suit <span class="h-sub">The illustrated hardcover, signed by Bill</span></h1>
      <p class="lede">${esc(tqsi.line)}</p>
      <p>An 8x10 illustrated hardcover for the youngest readers in the family. One snowy evening, a man in a worn red suit leaves a pair of gloves on a stone wall. A little girl finds them, and soon the neighbors begin leaving gifts of their own.</p>
      <p>Order it here and Bill signs it before it ships, to the child you name or with his signature alone.</p>
      <p><strong>$24.95, shipping included</strong>, to any address in the United States. Pay securely by card at checkout, and tell Bill whose name to sign it to. He signs it and ships it within a week. Christmas delivery cannot be promised this late in December.</p>
      <p class="hero-actions"><a class="btn" href="${TQSI_BUY}">Buy a signed copy, $24.95</a></p>
      <p class="muted">Prefer not to wait for a signature? <a class="text-link" href="${tqsi.url}">The hardcover is on Amazon</a>.</p>
    </div>
  </div>
</section>
<section class="wrap section">
  <h2>More than one copy?</h2>
  <p>Each checkout is for one signed copy. For several, check out once for each, or tell Bill below how many you would like and he will set up one order.</p>
</section>
<div class="wrap">${form({
    id: "copies", kind: "Signed copies: The Quiet Suit",
    heading: "Ask for several copies",
    fields: [
      { name: "name", label: "Your name", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "copies", label: "How many copies", required: true },
      { name: "message", label: "Names to sign them to, or anything else", type: "textarea", wide: true },
    ],
    button: "Send to Bill",
  })}</div>`,
});

// ---------- Book Club
pages.push({
  file: "book-club.html",
  title: "Book Club | Bill Ryan",
  description: "Discussion questions for book clubs reading Bill Ryan's books, a printable guide, and visits in person or by video.",
  body: `<section class="wrap page-head">
  ${scaleBar("Book Club")}
  <h1>Ten questions for every book, and a seat for Bill if you want one.</h1>
  <p class="lede">Each book gets ten questions in the order a meeting runs, free to use and print. For the novels, eight are about the story and two are about your own life. Bill visits clubs in person in Palm Beach County, and by video anywhere.</p>
</section>
<section class="wrap section">
  <h2>The books</h2>
  <ul class="club-list">${D.clubOrder.map((c) => `<li>${c.page ? `<a href="${c.page}">${esc(c.title)}</a>` : `<span>${esc(c.title)}</span>`}<span class="${c.page ? "tag" : "muted"}">${esc(c.status)}${c.page ? " · spoiler alert" : ""}</span></li>`).join("")}</ul>
  <p class="muted">In <a class="text-link" href="app.html">The Bill Ryan app</a>, each novel has its own room where readers post answers and Bill replies.</p>
</section>
<section class="wrap section club" id="the-quiet-suit">
  ${scaleBar("Book Club guide")}
  ${bookCard({ ...D.bookGroups.flatMap((g) => g.books).find((b) => b.title === "The Quiet Suit"), page: "" })}
  <h2>The Quiet Suit: questions for your club</h2>
  <p>Ten questions in the order a meeting runs: eight about the story, two about your own life.</p>
  <details class="spoiler">
    <summary><span class="spoiler-k">Spoiler alert</span> These questions discuss the whole book, ending included. Finish it before your meeting. <span class="btn spoiler-open">View anyway</span></summary>
    <ol class="questions">${D.tqsQuestions.map(([h, q]) => `<li><strong>${esc(h)}</strong> ${esc(q)}</li>`).join("")}</ol>
  </details>
  <p><button class="btn ghost-btn" type="button" data-print>Print the guide</button></p>
</section>
<section class="wrap section club" id="quiet-power">
  ${scaleBar("Book Club guide")}
  ${bookCard({ ...D.bookGroups.flatMap((g) => g.books).find((b) => b.title === "Quiet Power"), page: "" })}
  <h2>Quiet Power: questions for your club</h2>
  <p>Ten questions in the order a meeting runs: eight about the story, two about your own life.</p>
  <details class="spoiler">
    <summary><span class="spoiler-k">Spoiler alert</span> These questions discuss the whole book, ending included. Finish it before your meeting. <span class="btn spoiler-open">View anyway</span></summary>
    <ol class="questions">${D.qpQuestions.map(([h, q]) => `<li><strong>${esc(h)}</strong> ${esc(q)}</li>`).join("")}</ol>
  </details>
  <p><button class="btn ghost-btn" type="button" data-print>Print the guide</button></p>
</section>
<section class="wrap section club" id="joeys-angel">
  ${scaleBar("Book Club guide")}
  ${bookCard({ ...D.bookGroups.flatMap((g) => g.books).find((b) => b.title === "Joey's Angel"), page: "" })}
  <h2>Joey's Angel: questions for your club</h2>
  <p>${esc(D.jaGuide.intro)}</p>
  <details class="spoiler">
    <summary><span class="spoiler-k">Spoiler alert</span> These questions discuss the whole book, ending included. Finish it before your meeting. <span class="btn spoiler-open">View anyway</span></summary>
    ${(() => { let n = 0; return D.jaGuide.parts.map((p) => `<h3 class="guide-part">${esc(p.title)}</h3>
    <p class="muted"><em>${esc(p.lede)}</em></p>
    <ol class="questions" start="${n + 1}">${p.qs.map(([q, host]) => { n++; return `<li>${esc(q)}${host ? `<p class="host-note"><em>For the host: ${esc(host)}</em></p>` : ""}</li>`; }).join("")}</ol>`).join(""); })()}
    <div class="author-note">${D.jaGuide.authorNote.map((l) => `<p><em>${esc(l)}</em></p>`).join("")}<p class="muted">Bill Ryan</p></div>
  </details>
  <p><button class="btn ghost-btn" type="button" data-print>Print the guide</button></p>
</section>
<div class="wrap">${form({
    id: "club-visit", kind: "Book club visit",
    heading: "Bring Bill to your club",
    fields: [
      { name: "name", label: "Your name", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "book", label: "Which book", type: "select", options: ["The Quiet Suit", "Joey's Angel", "Quiet Power", "The Fulfillment Curve", "Fix Your Why", "Building the Rich Life", "Another book"] },
      { name: "mode", label: "In person or by video", type: "select", options: ["By video", "In person"] },
      { name: "club", label: "Club name and where you meet", required: true, wide: true },
      { name: "dates", label: "A date or two that work", wide: true },
      { name: "message", label: "Anything we should know", type: "textarea", wide: true },
    ],
    button: "Ask for a visit",
  })}</div>`,
});

// ---------- Speaking
pages.push({
  file: "speaking.html",
  title: "Speaking | Bill Ryan",
  description: "Bill Ryan speaks to companies, executive teams and retreats. Keynotes, workshops and retreat cohorts.",
  body: `<section class="wrap person-head">
  <div class="page-head">
    ${scaleBar("Speaking")}
    <h1>The builder who thinks at every scale.</h1>
    <p class="lede">I speak to companies, executive teams and retreats about purpose, leadership, housing and civic design, and what it takes to build a life that holds under pressure. From the half-second before a decision to the architecture of a nation's housing.</p>
    <p class="hero-actions"><a class="btn" href="#inquiry">Book Bill to speak</a></p>
  </div>
  <img class="portrait square" src="photos/bill-headshot.jpg" alt="Bill Ryan" width="602" height="640">
</section>
<section class="wrap section">
  <article class="signature">
    ${scaleBar("The signature talk")}
    <h2>${esc(D.signatureTalk.title)}</h2>
    <p class="lede">${esc(D.signatureTalk.line)}</p>
    <p class="meta">${esc(D.signatureTalk.formats)} &middot; For ${esc(D.signatureTalk.audience.toLowerCase())}</p>
  </article>
</section>
<section class="wrap section">
  <h2>More talks</h2>
  <div class="talks">${D.talks.map((t) => `<article class="talk"><h3>${esc(t.title)}</h3><p>${esc(t.line)}</p><p class="meta">${esc(t.formats)} &middot; For ${esc(t.audience.charAt(0).toLowerCase() + t.audience.slice(1))}</p></article>`).join("")}</div>
</section>
<section class="wrap section">
  <div class="cohort">
    ${scaleBar("The retreat cohort")}
    <h2>A talk, then thirty days.</h2>
    <p>For companies that want the idea to last past the room: the talk, followed by thirty days of daily practice for every attendee, invoiced as part of the speaking fee.</p>
  </div>
</section>
<div class="wrap">${form({
    id: "inquiry", kind: "Speaking inquiry",
    heading: "Book Bill to speak",
    intro: "Tell us about the room. Bill replies personally.",
    fields: [
      { name: "name", label: "Your name", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "org", label: "Organization", required: true },
      { name: "event", label: "Event and date", required: true },
      { name: "audience", label: "Audience and size", wide: true },
      { name: "talk", label: "Talk you have in mind", type: "select", wide: true, options: ["Not sure yet", D.signatureTalk.title, ...D.talks.map((t) => t.title)] },
      { name: "message", label: "Anything else", type: "textarea", wide: true },
    ],
    button: "Send the inquiry",
  })}</div>`,
});

// ---------- The Letter (Dave Brown's shape, pointed at the Sunday Digest)
pages.push({
  file: "letter.html",
  title: "The Bill Ryan Digest | Bill Ryan",
  description: "The Bill Ryan Digest: the week's essays in one place, every Sunday. Free.",
  body: `<section class="wrap letter-head">
  ${scaleBar("Free &middot; Every Sunday")}
  <h1>The Bill Ryan Digest</h1>
  <p class="lede">The week's essays in one place, with a note on what they add up to. Short enough to read with your Sunday coffee.</p>
  <div class="promises">
    <div><h3>The week, gathered</h3><p>Every essay from the past seven days, in one letter.</p></div>
    <div><h3>A few minutes</h3><p>Read the whole week, or pick the one that speaks to you.</p></div>
    <div><h3>From the builder who writes</h3><p>Homes, cities, work and the interior life, asked as one question.</p></div>
    <div><h3>Free, always</h3><p>No paywall on the letter. One click to leave if it is not for you.</p></div>
  </div>
  <div class="signup">
    <form class="substack-form" action="${D.SUBSTACK}/api/v1/free?nojs=true" method="post">
      <label for="sub-email">Your email</label>
      <div class="signup-row"><input id="sub-email" type="email" name="email" placeholder="you@example.com" required autocomplete="email"><button class="btn" type="submit">Subscribe</button></div>
      <p class="muted">You will be subscribed through Substack. Or <a class="text-link" href="${D.SUBSTACK}/subscribe">subscribe on Substack directly</a>.</p>
    </form>
  </div>
</section>
<section class="wrap section">
  <div class="section-head"><h2>Recent letters</h2><span class="muted">Read a few before you decide.</span></div>
  <ul class="pieces">${D.digests.map(pieceRow).join("")}</ul>
</section>`,
});

// ---------- Shop
pages.push({
  file: "shop.html",
  title: "Shop | Bill Ryan",
  description: "Pamphlets and books by Bill Ryan.",
  body: `<section class="wrap page-head">
  ${scaleBar("Shop")}
  <h1>Signed by Bill</h1>
  <div class="books">${bookCard(tqsi)}</div>
  <h1>Pamphlets</h1>
  <p class="lede">Short, printed, numbered. Each pamphlet makes one case from a series, in a form you can hold, keep and hand to someone else.</p>
</section>
<section class="wrap section">
  <div class="pamphlets">${D.pamphlets.map((p) => `<article class="pamphlet">
    <div class="p-cover" style="--book:${p.color}" aria-hidden="true"><span class="p-no">No. ${p.no}</span><span class="cover-title">${esc(p.title)}</span></div>
    <div><h3>No. ${p.no} &middot; ${esc(p.title)}</h3><p class="book-sub">${esc(p.sub)}</p><p><span class="tag quiet">${esc(p.status)}</span></p></div>
  </article>`).join("")}</div>
</section>
<section class="wrap section prose" id="stillness-and-strength">
  <h2>Inside No. 01: Stillness &amp; Strength</h2>
  <p>We admire the person who stays calm when everything goes wrong, and we assume the calm was summoned in the moment. This pamphlet makes a different case. What holds in the storm was built before the storm, a little every day.</p>
  <p>It draws on the Stoics and on hard seasons of my own. Inside are five short sections, a seven-day practice that takes five to ten minutes a day, and a guide to the full series it came from.</p>
  <p>It is printed, small enough to keep on a desk, and free to paid subscribers of <a href="${D.SUBSTACK}/subscribe">The Bill Ryan on Substack</a>.</p>
  <blockquote class="sample">
    <p class="eyebrow">A page from the pamphlet</p>
    <h3>Stillness Is Built</h3>
    <p>We admire the person who holds steady in the storm. The leader who stays calm when the deal falls apart. The parent who does not raise their voice. The friend who takes the bad news and keeps their footing. We call it strength, and we assume it was summoned in the moment, by force of will.</p>
    <p>It was not.</p>
    <p>What holds in the storm was built before the storm. It was built in ordinary mornings, in small choices, in drills no one saw. The calm you admire is the visible part of a practice.</p>
    <p>This matters because will runs out. A person who meets every hard moment with willpower alone is spending from an account that empties. Sooner or later, the storm outlasts the will.</p>
  </blockquote>
  <p>The next pamphlet is in preparation. <a class="text-link" href="letter.html">Get the Sunday letter</a> for news of it.</p>
</section>
<section class="wrap section">
  <h2>Books</h2>
  <p>Every book is available as a paperback on Amazon. <a class="text-link" href="books.html">See all ten</a>.</p>
</section>`,
});

// ---------- The App (opened December 21, 2026). Sold here through Stripe at the Substack price (ruled 12/21): a direct buyer gets the app;
// paid Substack subscribers have it included. A payment lets the buyer in on its own (thebillryan-app api/stripe-webhook.js).
const APP_URL = "https://app.thebillryan.com";
const APP_MONTHLY = "https://buy.stripe.com/6oU28t7OM0TDf6i5K6ew801";
const APP_ANNUAL = "https://buy.stripe.com/aFafZj3ywdGp0bogoKew802";
const APP_MANAGE = "https://billing.stripe.com/p/login/14A28t8SQaud7DQ7Seew800";
pages.push({
  file: "app.html",
  title: "The Bill Ryan App | A Guided Journal | Bill Ryan",
  description: "One meditation each morning, one question, and a private place to answer it. $8 a month or $80 a year, and included with a paid Substack subscription.",
  body: `<section class="wrap page-head">
  ${scaleBar("The Bill Ryan app &middot; Now open")}
  <h1>One meditation, one question, and a private place to answer.</h1>
  <p class="lede">The Bill Ryan is a guided journaling app built on <em>Building the Rich Life</em>. Read the day's meditation, write your answer, and then, if you like, read Bill's.</p>
  <p class="hero-actions"><a class="btn" href="${APP_MONTHLY}">$8 a month</a><a class="btn" href="${APP_ANNUAL}">$80 a year</a></p>
  <p>Subscribe here and you are in right away. Your subscription renews until you cancel, and you can <a class="text-link" href="${APP_MANAGE}">manage or cancel it</a> at any time.</p>
  <p>Already a paid subscriber to Bill's Substack? The app is included. <a class="text-link" href="${APP_URL}">Sign in</a></p>
</section>
<section class="wrap section">
  <h2>What is inside</h2>
  <div class="rooms">
    <div><h3>Today</h3><p>The day's meditation and its question. Write your answer first, then uncover Bill's.</p></div>
    <div><h3>My Year</h3><p>A calendar of every day you have written. Reread any of it, or download it all.</p></div>
    <div><h3>Share a thought</h3><p>Talk with other readers about the day's question, separate from your private answer.</p></div>
    <div><h3>Book Club</h3><p>A room for each novel, with questions to answer and other readers to answer with.</p></div>
    <div><h3>The Shelf</h3><p>Bill's books, pamphlets and completed series, in one place.</p></div>
    <div><h3>The Chronicle</h3><p>The recent essays and the Sunday letters.</p></div>
  </div>
</section>
<section class="wrap section prose">
  <h2>Your answers are yours</h2>
  <p>No other reader can see your private answers, and neither can Bill. You can download or delete them at any time. If you cancel your subscription, you keep your journal.</p>
  <h2>How to get in</h2>
  <ol>
    <li>Choose <a class="text-link" href="${APP_MONTHLY}">$8 a month</a> or <a class="text-link" href="${APP_ANNUAL}">$80 a year</a>. A welcome email arrives within a few minutes.</li>
    <li>On your phone, open <a class="text-link" href="${APP_URL}">app.thebillryan.com</a>, enter the email you paid with, and type in the code it sends you. There is no password.</li>
    <li>Add it to your Home Screen: in Safari, tap Share, then Add to Home Screen. On Android, use the menu in Chrome.</li>
  </ol>
  <p class="muted">If you subscribe on Substack instead, watch for Bill's invitation at that email address. Invitations go out every week. Any trouble getting in, <a class="text-link" href="#help">write to Bill</a>.</p>
</section>
<div class="wrap">${form({
    id: "help", kind: "App help",
    heading: "Trouble getting in?",
    intro: "Tell Bill what happened, and he will reply by email.",
    fields: [
      { name: "name", label: "Your name", required: true },
      { name: "email", label: "The email you subscribe with", type: "email", required: true },
      { name: "message", label: "What happened", type: "textarea", required: true, wide: true },
    ],
    button: "Send to Bill",
  })}</div>`,
});

// ---------- About
pages.push({
  file: "about.html",
  title: "About | Bill Ryan",
  description: "Bill Ryan grew up in a homebuilding family in Chicago, has built and sold more than 10,000 residences, and writes daily about the built world and the lived one.",
  body: `<section class="wrap person-head">
  <div class="page-head">
    ${scaleBar("About")}
    <h1>Before I could drive, I understood foundations.</h1>
    <p class="lede">Builder, author and speaker. The principles that build a better home build a better life.</p>
  </div>
  <img class="portrait" src="photos/bill-portrait.jpg" alt="Bill Ryan" width="800" height="1199">
</section>
<section class="wrap prose">
  <p>I grew up in a homebuilding family in Chicago. Before I could drive, I understood foundations. How they are poured. What they bear. What happens when they fail.</p>
  <p>Over the course of my career I have designed hundreds of homes and built and sold more than 10,000 residences. As President of Town &amp; Country Homes I tripled sales in three years and built the first production homes in Disney's new town of Celebration. I have been named to Crain's Chicago Business "40 Under 40" and recognized as a Legend in Residential Marketing by the National Association of Home Builders.</p>
  <p>Today I lead The High-Performance Home, a systems integrator for residential construction, advise buyers and sellers in Palm Beach County with Compass, and write daily about the ideas that connect the built world to the lived one.</p>
  <p>I am a Notre Dame graduate, a father, and a practitioner of the Stoic philosophy I write about. I do not study these ideas. I operate from them.</p>
  <h2>What I believe</h2>
  <ul class="beliefs"><li>Cities reveal who we are.</li><li>Homes shape behavior more than we admit.</li><li>Leadership is quieter than it looks.</li><li>Meaning does not announce itself. It accumulates.</li></ul>
  <p>Writing is how I examine these beliefs, refine them, and test them against reality. Sometimes it is how I find out I was wrong.</p>
  <p class="hero-actions"><a class="btn" href="speaking.html#inquiry">Book Bill to speak</a><a class="btn ghost-btn" href="${D.LINKEDIN}">LinkedIn</a></p>
</section>`,
});

// ---------- The Architecture of Why: reader resources. Printed in the book as thebillryan.com/the-work.
// The book promises access by registration: the sign-up saves to aow_waitlist, then site.js opens the files (data-unlock).
const DRAWINGS = [
  ["01", "The Preliminary Assessment", "What has the experience of building taught me?", "01-preliminary-assessment.pdf", 2],
  ["02", "The Site Plan", "What ground, capacity and authority do I possess?", "02-site-plan.pdf", 2],
  ["03", "Design Intent", "What life do I intend to build, and what will it serve?", "03-design-intent.pdf", 2],
  ["04", "The Foundation", "What values and commitments will govern my decisions?", "04-foundation.pdf", 5],
  ["05", "The Renovation Plan", "What will I cultivate, reshape or release?", "05-renovation-plan.pdf", 3],
  ["", "The Four-Wall Diagnostic", "What is missing? Examine any undertaking from four sides.", "four-wall-diagnostic.pdf", 1],
  ["", "Assembling Your Blueprint", "How the five drawings become one design.", "assembling-your-blueprint.pdf", 1],
  ["", "My Blueprint", "What will I build, and what will hold it?", "my-blueprint.pdf", 2],
];
const pagesOf = (n) => `${n} page${n === 1 ? "" : "s"}`;
pages.push({
  file: "the-work.html",
  title: "Continuing the Work | The Architecture of Why | Bill Ryan",
  description: "The Working Set of Drawings from The Architecture of Why, ready to print: five drawings and the Blueprint. Free with your email address.",
  body: `<section class="wrap book-hero">
  ${bookCover(D.bookGroups.flatMap((g) => g.books).find((b) => b.title === "The Architecture of Why"), "large")}
  <div>
  ${scaleBar("The Architecture of Why &middot; For readers")}
  <h1>Continuing the Work</h1>
  <p class="lede">You own the ground. You hold the pen. Here are the drawings from <em>The Architecture of Why</em>, ready to print and fill in.</p>
  <p id="work-intro">They are free. Leave your name and email, and they open on this page.</p>
  </div>
</section>
<div class="wrap" id="work-signup">${form({
    id: "the-work", kind: "AOW resources waitlist", unlock: "work-files",
    heading: "Open the drawings",
    intro: "",
    fields: [
      { name: "name", label: "Your name", required: true },
      { name: "email", label: "Email", type: "email", required: true },
    ],
    button: "Open the drawings",
  })}</div>
<section class="wrap section" id="work-files" tabindex="-1" hidden>
  <h2>Your drawings</h2>
  <p>Print them on letter-size paper and write by hand. Begin with Drawing 01 and work in order. Date each one, so you can return to it.</p>
  <p class="hero-actions"><a class="btn" href="the-work-files/working-set-of-drawings.pdf" target="_blank" rel="noopener">The full set, ${pagesOf(DRAWINGS.reduce((t, d) => t + d[4], 0))}</a></p>
  <div class="rooms">
${DRAWINGS.map(([no, t, q, f, n]) => `    <div><h3>${no ? `${no} &middot; ` : ""}${t}</h3><p>${q}</p><p><a class="text-link" href="the-work-files/${f}" target="_blank" rel="noopener" aria-label="Open ${t}, PDF">Open the PDF, ${pagesOf(n)}</a></p></div>`).join("\n")}
  </div>
</section>
<section class="wrap section" id="work-preview">
  <h2>What is in the set</h2>
  <div class="rooms">
${DRAWINGS.map(([no, t, q]) => `    <div><h3>${no ? `${no} &middot; ` : ""}${t}</h3><p>${q}</p></div>`).join("\n")}
  </div>
</section>`,
});

// ---------- LiveForward (Bill, 12/30/2026: "build it now"). The words are his, from "Introducing LiveForward" (10/15/2025) and his LiveForward lines.
pages.push({
  file: "liveforward.html",
  title: "LiveForward | Bill Ryan",
  description: "LiveForward is a practice of returning to the moment in front of you. The idea, a few lines to keep, and the ten-essay series Living Forward, by Bill Ryan.",
  body: `<section class="wrap lf-hero">
  <img class="lf-logo" src="liveforward-logo.svg" alt="" width="446" height="254">
  <div>
    <h1>LiveForward <span class="h-sub">A way of walking through life with clarity and grace.</span></h1>
    <p class="lede">We spend much of life either chasing what is ahead or replaying what is behind. LiveForward is my reminder to do neither.</p>
  </div>
</section>
<section class="wrap section prose">
  <h2>What it asks of you</h2>
  <p>LiveForward is the practice of returning to the moment in front of you. You release what you cannot change. You forgive yourself for the past, and you choose, instead, to shape the present.</p>
  <p>It does not pretend the past did not happen. It takes responsibility for it, and then it moves.</p>
</section>
<section class="wrap lf-three" aria-label="Three principles">
  ${D.liveForward.principles.map(([h, t]) => `<div><h2>${esc(h)}</h2><p>${esc(t)}</p></div>`).join("")}
</section>
<section class="wrap section lf-ask">
  <h2>A question to sit with</h2>
  <p class="lf-q">What did that mistake make possible that I could not see then?</p>
  <p>Think of one you are still carrying. Take a breath, and ask.</p>
</section>
<section class="wrap section">
  <h2>Lines to keep</h2>
  <ul class="beliefs">${D.liveForward.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
</section>
<section class="wrap section">
  <div class="section-head"><h2>Living Forward, the series</h2><a class="text-link" href="${D.liveForward.archive}">The complete series on Substack</a></div>
  <p>Ten essays and an epilogue. Read them slowly, in any order.</p>
  <ul class="pieces lf-series">${D.liveForward.essays.map(([t, dek, slug]) => `<li class="piece"><div><a href="${D.SUBSTACK}/p/${slug}" class="piece-title">${esc(t)}</a><p>${esc(dek)}</p></div></li>`).join("")}</ul>
</section>
<section class="wrap section">
  <h2>Where it began</h2>
  <p>I introduced LiveForward in October 2025, at sixty-five, in an essay and an episode of the podcast.</p>
  <p class="hero-actions"><a class="btn" href="${D.SUBSTACK}/p/introducing-liveforward">Read the essay</a><a class="btn ghost-btn" href="${D.SUBSTACK}/p/the-bill-ryan-podcast-7">Listen to the episode</a></p>
</section>`,
});

// ---------- Claim a pamphlet (Bill, 12/27/2026): a gift to paid Substack subscribers. Unlisted: not in the menus, the sitemap or search results.
pages.push({
  file: "claim.html",
  unlisted: true,
  title: "Claim Your Pamphlet | Bill Ryan",
  description: "Paid subscribers: tell Bill where to mail your copy of Stillness & Strength.",
  body: `<section class="wrap page-head">
  ${scaleBar("Pamphlet No. 01")}
  <h1>Claim your copy of Stillness &amp; Strength</h1>
  <p class="lede">This pamphlet is a gift to paid subscribers of <em>Building the Rich Life</em>. Tell me where to send it, and I will put one in the mail.</p>
</section>
<div class="wrap">${form({
    id: "claim", kind: "Pamphlet claim: Stillness and Strength",
    heading: "Where should it go?",
    intro: "One copy per subscriber, to addresses in the United States. Your address is used to mail the pamphlet and for nothing else.",
    fields: [
      { name: "name", label: "Your name", required: true },
      { name: "email", label: "The email you subscribe with", type: "email", required: true },
      { name: "street", label: "Street address", required: true },
      { name: "unit", label: "Apartment or unit" },
      { name: "city", label: "City", required: true },
      { name: "state", label: "State", required: true },
      { name: "zip", label: "ZIP code", required: true },
    ],
    button: "Send my copy",
  })}</div>`,
});

// Links that leave the site open in a new tab (Bill, 11/15).
const newTab = (html) => html.replace(/<a ((?:(?!target=)[^>])*?)href="(https?:\/\/(?!(?:www\.)?thebillryan\.com)[^"]+)"/g, '<a $1href="$2" target="_blank" rel="noopener"');
const noIndex = (p, html) => (p.unlisted ? html.replace("</head>", '<meta name="robots" content="noindex">\n</head>') : html);
for (const p of pages) writeFileSync(`${OUT}/${p.file}`, noIndex(p, newTab(page(p))));
cpSync("assets", OUT, { recursive: true });
// Sitemap and robots, so search engines find every page (12/10/2026).
const today = new Date().toISOString().slice(0, 10);
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter((p) => !p.unlisted).map((p) => `  <url><loc>${ORIGIN}${cleanPath(p.file)}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`);
writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log(`Built ${pages.length} pages into ${OUT}/`);
