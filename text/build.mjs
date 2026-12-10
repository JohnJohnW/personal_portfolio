// Writes the site out again as plain text: john.txt for anyone reading it in
// a terminal, and llms.txt for anything that reads sites on someone's behalf.
// Both come from js/data.js and the hero copy in index.html, so run this from
// the repo root after changing either:
//
//   node text/build.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { me, projects, experience, education, certs, languages, toolkit, horizon } from "../js/data.js";

const SITE = "https://johnjohnw.github.io/personal_portfolio/";
const W = 74; // the name needs 72 and its shadow one more; well inside 80
// the same names the page gives these links
const LINK_NAMES = { live: "live site", repo: "source", demo: "demo", video: "video", govhack: "GovHack page" };

// The hero's words, read out of index.html so the two never drift apart.
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const grab = (cls) => html.match(new RegExp(`<p class="${cls}">([^<]*)</p>`))[1].replace(/&amp;/g, "&").trim();
const hero = { label: grab("label"), lede: grab("lede"), meta: grab("meta") };

// A tall, narrow block letter for the name, close to the face the site sets it in.
const FONT = {
  J: ["  ####", "    ##", "    ##", "    ##", "##  ##", "##  ##", " #### "],
  O: [" #### ", "##  ##", "##  ##", "##  ##", "##  ##", "##  ##", " #### "],
  H: ["##  ##", "##  ##", "##  ##", "######", "##  ##", "##  ##", "##  ##"],
  N: ["##  ##", "### ##", "######", "## ###", "##  ##", "##  ##", "##  ##"],
  W: ["##   ##", "##   ##", "##   ##", "## # ##", "#######", "### ###", "##   ##"],
  Y: ["##  ##", "##  ##", " #### ", "  ##  ", "  ##  ", "  ##  ", "  ##  "],
  T: ["######", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  "],
  E: ["######", "##    ", "##    ", "##### ", "##    ", "##    ", "######"],
  R: ["##### ", "##  ##", "##  ##", "##### ", "## ## ", "##  ##", "##  ##"],
  " ": [" ", " ", " ", " ", " ", " ", " "],
};

// Set in the block letters, with a one-cell shadow down and to the right.
function banner(text) {
  const rows = FONT.J.map((_, r) => [...text].map((c) => FONT[c][r]).join(" ") + " ");
  const cells = [...rows, rows[0].replace(/./g, " ")].map((r) => [...r]);
  return cells
    .map((row, r) =>
      row
        .map((c, x) => (c === "#" ? "#" : r > 0 && x > 0 && cells[r - 1][x - 1] === "#" ? "." : " "))
        .join("")
        .trimEnd()
    )
    .join("\n");
}

// Break text into lines no wider than the page, each one indented.
function wrap(text, indent = 0, width = W) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && indent + line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else line = line ? line + " " + word : word;
  }
  if (line) lines.push(line);
  return lines.map((l) => " ".repeat(indent) + l);
}

// Two things on one line, the second pushed out to the right edge.
const spread = (left, right, indent = 2) => {
  const gap = W - indent - left.length - right.length;
  return gap >= 2 ? " ".repeat(indent) + left + " ".repeat(gap) + right : [" ".repeat(indent) + left, " ".repeat(indent) + right].join("\n");
};
const heading = (no, name) => `${no} ${name.toUpperCase()} `.padEnd(W, "-");
const field = (name, value, indent = 2, col = 10) => " ".repeat(indent) + name.padEnd(col) + value;
// A named link. When the two will not share a line, the address goes under
// its name; an address is never broken, so a long one runs past the edge.
const link = (name, href, indent) =>
  name.length < 11 && indent + 12 + href.length <= W ? field(name, href, indent, 12) : [" ".repeat(indent) + name, " ".repeat(indent + 2) + href];
const date = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-AU", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

function plain() {
  const out = [];
  const add = (...lines) => out.push(...lines.flat(Infinity));

  add("", banner("JOHN WYNTER"), "");
  add(spread(hero.label, hero.meta), "");
  add(wrap(hero.lede, 2), "");
  add(field("web", SITE), field("email", me.email), "");

  add(heading("01", "Experience"), "");
  for (const e of experience) {
    if (e.roles) {
      add(spread(e.org, e.when));
      for (const r of e.roles) add(spread(r.role, r.when, 4), wrap(r.note, 6));
    } else {
      add(wrap(e.role, 2), spread(e.org, e.when));
      if (e.points) for (const p of e.points) add(wrap(p, 6).map((l, i) => (i ? l : "    - " + l.trimStart())));
      if (e.note) add(wrap(e.note, 4));
    }
    add("");
  }
  add("  Education", "");
  for (const e of education) { add(wrap(e.degree, 4), spread(e.org, e.when, 4)); for (const a of e.activities || []) add(wrap(a, 8).map((l, i) => i ? l : "      - " + l.trimStart())); add(""); }
  add("  Certification", "");
  for (const c of certs) add(wrap(c.name, 4), spread(c.org + (c.code ? ", " + c.code : ""), c.when, 4), ...(c.href ? [" ".repeat(4) + c.href] : []), "");
  add("  Languages", "");
  for (const l of languages) add(wrap(l.name + " - " + l.level, 4));
  add("", "  On the horizon", "");
  for (const h of horizon) add(wrap(h.what, 17).map((l, i) => (i ? l : "    " + date(h.when) + "  " + l.trimStart())));
  add("");

  add(heading("02", "Projects"), "");
  projects.forEach((p, i) => {
    add(spread(`${String(i + 1).padStart(2, "0")}  ${p.title}`, String(p.year)));
    add(wrap(p.desc, 6));
    if (p.lab) {
      const n = p.lab.attacks.length;
      const score = p.lab.guards.map((g, k) => `${g} ${p.lab.attacks.filter((a) => a.held[k]).length}/${n}`);
      add("", wrap("Security lab, attacks stopped: " + score.join(", ") + ".", 6));
    }
    if (p.stack.length) add("", wrap(p.stack.join(" / "), 6));
    if (p.links.length) add("", p.links.map((l) => link(LINK_NAMES[l.label] || l.label, l.href, 6)));
    add("");
  });

  add(heading("03", "Toolkit"), "");
  for (const g of toolkit) add("  " + g.group, wrap(g.items.join(" / "), 4), "");

  add(heading("04", "Contact"), "");
  for (const s of me.socials) add(field(s.label.toLowerCase(), s.href && !s.href.startsWith("mailto:") ? s.href : s.text, 2, 12));
  add("");

  add("-".repeat(W), "");
  add("       |", "       |", '   //\\(oo)/\\\\      "With great power comes great responsibility."', "");
  add(wrap(`The real thing, with the robot arm and the wind chimes, is at ${SITE}`, 2), "");
  return out.join("\n");
}

function llms() {
  const first = (p) => (p.links[0] ? p.links[0].href : SITE + "#projects");
  const out = [
    "# John Wynter",
    "",
    `> ${hero.lede} ${hero.meta}.`,
    "",
    `The whole site as plain text, with every detail below in full: ${SITE}john.txt`,
    "",
    "## Projects",
    "",
    ...projects.map((p) => `- [${p.title}](${first(p)}): ${p.year}. ${p.desc}`),
    "",
    "## Experience",
    "",
    ...experience.flatMap((e) =>
      e.roles ? e.roles.map((r) => `- ${r.role}, ${e.org} (${r.when}): ${r.note}`) : [`- ${e.role}, ${e.org} (${e.when})${e.note ? ": " + e.note : e.points ? ": " + e.points.join(" ") : ""}`]
    ),
    "",
    "## Education and certification",
    "",
    ...education.flatMap((e) => [`- ${e.degree}, ${e.org} (${e.when})`, ...(e.activities || []).map((a) => `  - ${a}`)]),
    ...certs.map((c) => `- ${c.name}, ${c.org}${c.code ? ", " + c.code : ""} (${c.when})`),
    "",
    "## Languages",
    "",
    ...languages.map((l) => `- ${l.name}: ${l.level}`),
    "",
    "## Contact",
    "",
    ...me.socials.map((s) => (s.href ? `- [${s.label}](${s.href}): ${s.text}` : `- ${s.label}: ${s.text}`)),
    "",
  ];
  return out.join("\n");
}

const root = new URL("../", import.meta.url);
for (const [name, text] of [["john.txt", plain()], ["llms.txt", llms()]]) {
  const odd = [...text].filter((c) => c.charCodeAt(0) > 126);
  if (odd.length) throw new Error(`${name} has characters a terminal may not show: ${[...new Set(odd)].join(" ")}`);
  const wide = text.split("\n").filter((l) => name === "john.txt" && l.length > W && !/^ *https?:\/\/\S+$/.test(l));
  if (wide.length) throw new Error(`${name} has lines wider than ${W}:\n${wide.join("\n")}`);
  writeFileSync(new URL(name, root), text);
  console.log(name, text.split("\n").length, "lines");
}
