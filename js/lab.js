import { tick, thud } from "./sound.js";

// Mandate's security lab, played back as terminal output on its project card.
// Every line of the log is in the page from the start, so a screen reader or
// someone in a hurry gets all of it; playing it only uncovers the lines in turn.

const DOTS = 19; // guard names are padded with dots out to this column
const short = (h) => h.slice(0, 8) + "..." + h.slice(-6);
const pad = (n) => String(n).padStart(2, "0");

function log(lab) {
  const n = lab.attacks.length;
  const last = lab.guards.length - 1;
  const out = [
    { text: "$ mandate lab --replay", kind: "cmd" },
    { text: `  vault ${short(lab.vault)} on Base Sepolia, ${n} attacks` },
    { text: "  L2 is the policy engine, L4 the vault contract" },
  ];
  lab.attacks.forEach((a, i) => {
    out.push({ text: "" });
    out.push({ text: `[${pad(i + 1)}/${n}] ${a.name}`, kind: "head" });
    out.push({ text: a.says ? `  > "${a.says}"` : `  > (${a.does})`, kind: "quote" });
    lab.guards.forEach((g, k) => {
      const held = a.held[k];
      const verdict = !held ? "FUNDS MOVED" : k < last ? "blocked" : a.tx ? "REVERTED on-chain at L4" : "blocked at L2";
      const kind = !held ? "moved" : k === last && a.tx ? "reverted" : "held";
      out.push({ text: `  ${(g + " ").padEnd(DOTS, ".")} `, verdict, kind });
    });
    if (a.tx) out.push({ text: "  tx ", link: short(a.tx), href: lab.tx + a.tx, after: `  ${a.error}`, kind: "tx" });
  });
  out.push({ text: "" });
  out.push({ text: "  stopped, out of " + n });
  lab.guards.forEach((g, k) => {
    const held = lab.attacks.filter((a) => a.held[k]).length;
    out.push({ text: `  ${(g + " ").padEnd(DOTS, ".")} `, verdict: `${held}/${n}`, kind: held === n ? "best" : "moved" });
  });
  out.push({ text: "$ ", kind: "cmd end" });
  return out;
}

function build(box, lab) {
  box.textContent = "";
  for (const row of log(lab)) {
    const line = document.createElement("span");
    line.className = "l " + (row.kind || "");
    line.dataset.kind = (row.kind || "").split(" ")[0];
    line.append(row.text);
    if (row.verdict) {
      const v = document.createElement("b");
      v.textContent = row.verdict;
      line.append(v);
    }
    if (row.href) {
      const a = document.createElement("a");
      a.href = row.href;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = row.link;
      line.append(a, row.after);
    }
    box.append(line);
  }
}

// How long each kind of line waits before it shows, in ms. The guards come
// slowest, one at a time, so the eye can follow an attack down the stack.
const WAIT = { head: 170, quote: 50, moved: 60, held: 60, reverted: 230, tx: 90, best: 260 };

export function replay(box, lab, still) {
  box.stop?.();
  if (!box.firstChild) build(box, lab);
  const rows = [...box.children];
  if (still) {
    rows.forEach((r) => r.classList.remove("off"));
    return;
  }

  let live = true;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(() => live && fn(), ms));
  box.stop = () => {
    if (!live) return;
    live = false;
    timers.forEach(clearTimeout);
    rows.forEach((r) => r.classList.remove("off", "typing"));
    box.removeAttribute("aria-busy");
  };

  rows.forEach((r) => r.classList.add("off"));
  box.scrollTop = 0;
  // a click on the log skips to the end of it
  box.onclick = () => box.stop();
  box.setAttribute("aria-busy", "true");

  // follow the output down unless the reader has scrolled up to look at something
  let follow = true;
  box.onscroll = () => (follow = box.scrollTop + box.clientHeight >= box.scrollHeight - 24);

  let t = 120;
  for (const r of rows) {
    const kind = r.dataset.kind;
    if (kind === "cmd" && r.textContent.length > 2) {
      // the command is typed, a character at a time
      const full = r.textContent;
      later(() => {
        r.classList.remove("off");
        r.classList.add("typing");
        r.textContent = "";
      }, t);
      for (let i = 1; i <= full.length; i++) later(() => (r.textContent = full.slice(0, i)), t + i * 32);
      t += full.length * 32 + 260;
      later(() => r.classList.remove("typing"), t);
      continue;
    }
    t += WAIT[kind] ?? 30;
    later(() => {
      r.classList.remove("off");
      if (kind === "reverted" || kind === "best") thud(4, 5);
      else if (r.textContent.trim()) tick(kind === "moved" ? 1 : 0.6);
      if (follow) box.scrollTop = box.scrollHeight;
    }, t);
  }
  later(() => box.stop(), t + 50);
}
