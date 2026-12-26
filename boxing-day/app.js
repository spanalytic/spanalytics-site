import { T, QS, Q, ROUNDS, MAX, settle, table, spFavourite, fetchGames, mergeGames, readCricket, CRICKET_URL } from "./engine.js";
import { openStore, slug } from "./store.js";
import { face, gift, crown, tree, cracker, JOKES, confetti } from "./art.js";

const cfg = window.BD, $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mem = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("bd26." + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("bd26." + k, JSON.stringify(v)); } catch { /* private mode: carry on without */ } },
};
const blank = () => ({ name: "", picks: {}, v: 2 }); // v2: cricket questions moved to day two
const S = { live: { games: {}, races: {}, cricket: { s: "pre" } }, names: null, cards: null, draft: mem.get("draft", blank()),
  mine: mem.get("mine", []), code: mem.get("code", ""), skew: 0, store: null, fresh: true, open: new Set() };
const saveDraft = () => { if (!S.draft.edit) mem.set("draft", S.draft); }; // changes to a submitted card are only kept once saved
const mineOf = (id) => S.mine.find((c) => slug(c.name) === id);
const now = () => cfg.now?.() ?? Date.now() + S.skew;
const phase = () => (now() < T.closes ? "pre" : "post");

const fmt = (o) => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Dublin", hourCycle: "h23", ...o });
const hm = fmt({ hour: "2-digit", minute: "2-digit" }), day = fmt({ weekday: "short" });
const when = (q) => { const d = new Date(q.at), w = day.format(d); return (w === "Sat" ? "" : w + " ") + hm.format(d); };
const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

// ---------- words for questions and picks ----------
const title = (q) => q.type === "fb" ? `${q.home} v ${q.away}` : q.type === "us" ? `${q.away[1]} v ${q.home[1]}` : q.type === "race" ? q.name : q.text;
const SHORT = { 12: "Higher runs, day two", 13: "10+ wickets, day two", 14: "A century, day two", 19: "Total goals", 20: "King George margin" };
const brief = (q) => q.type === "fb" ? title(q) : q.type === "us" ? `${q.away[1].split(" ").at(-1)} v ${q.home[1].split(" ").at(-1)}` : SHORT[q.n] || q.name;
const horse = (n, id) => { const r = S.live.races?.[n]; return r?.runners.find((h) => h.id === String(id)) || r?.gone.find((h) => h.id === String(id)); };
function said(q, v, short) {
  if (v === undefined || v === null || v === "") return "No pick";
  if (q.type === "fb") return short ? v : { H: q.home, D: "Draw", A: q.away }[v];
  if (q.type === "us") { const s = [q.away, q.home].find((x) => x[0] === v); return short ? s?.[1].split(" ").at(-1) : s?.[1]; }
  if (q.type === "race") return horse(q.n, v)?.name || "Unknown horse";
  if (q.type === "cr") return q.opts.find((o) => o[0] === v)?.[1];
  return q.type === "margin" && !short ? `${v} ${Number(v) === 1 ? "length" : "lengths"}` : q.type === "goals" && !short ? plural(v, "goal") : String(v);
}
const price = (q, v) => (q.type === "race" ? S.live.races?.[q.n]?.runners.find((h) => h.id === String(v))?.price : S.live.games?.[q.n]?.odds?.[v]) || "";
const isOut = (q, v) => q.type === "race" && v && S.live.races?.[q.n] && !S.live.races[q.n].runners.some((h) => h.id === String(v));

// ---------- the card ----------
function raceBody(q) {
  const r = S.live.races?.[q.n];
  if (!r) return `<p class="shut">Runners are loading.</p>`;
  return `<div class="field">${r.runners.map((h) => `<label class="horse"><input type="radio" name="q${q.n}" value="${esc(h.id)}"${String(S.draft.picks[q.n]) === h.id ? " checked" : ""}>
    <span class="no">${esc(h.no)}</span><span><b>${esc(h.name)}</b><small>${esc([h.jockey, h.trainer].filter(Boolean).join(" / "))}</small></span><span class="price">${esc(h.price)}</span></label>`).join("")}</div>
    ${r.gone.length ? `<p class="gone">Out: ${r.gone.map((h) => `<s>${esc(h.name)}</s>`).join(", ")}</p>` : ""}`;
}
function ask(q) {
  const v = S.draft.picks[q.n], at = `<small>${when(q)}${q.sport ? ", " + q.sport : ""}${q.type === "fb" || q.type === "us" ? `<span data-w="${q.n}"></span>` : ""}</small>`;
  const odd = (val) => `<small class="od" data-o="${q.n}|${val}">${esc(price(q, val))}</small>`;
  const box = (val, label, aria, more = "") => `<label class="box"><input type="radio" name="q${q.n}" value="${val}" aria-label="${esc(aria || label)}"${v === val ? " checked" : ""}><span aria-hidden="true">${esc(label)}${more}</span></label>`;
  if (q.type === "fb") return `<fieldset id="f${q.n}"><legend><span class="qt">${q.home}<br>${q.away}${at}</span></legend><div class="boxes">${[["H", q.home + " win"], ["D", "Draw"], ["A", q.away + " win"]].map(([k, say]) => `<span class="opt">${box(k, k, say)}${odd(k)}</span>`).join("")}</div></fieldset>`;
  if (q.type === "us") return `<fieldset id="f${q.n}" class="wide"><legend><span class="qt">${at}</span></legend><div class="boxes">${[q.away, q.home].map(([k, name]) => box(k, name, name, odd(k))).join("")}</div></fieldset>`;
  if (q.type === "cr") return `<fieldset id="f${q.n}" class="wide"><legend><span class="qt">${q.text}</span></legend><div class="boxes">${q.opts.map((o) => box(...o)).join("")}</div></fieldset>`;
  if (q.type === "race") return `<fieldset id="f${q.n}" class="race"><legend><span class="qt">${esc(q.name)}${at}</span></legend><div id="r${q.n}">${raceBody(q)}</div></fieldset>`;
  return `<fieldset id="f${q.n}"><legend><label class="qt" for="q${q.n}">${q.text}<small>${q.type === "goals" ? "A whole number" : "For example 2.5. Official margins go in quarters"}</small></label></legend>
    <input class="txt num" id="q${q.n}" name="q${q.n}" type="number" inputmode="${q.type === "goals" ? "numeric" : "decimal"}" min="0" max="${q.type === "goals" ? 70 : 99}" step="${q.type === "goals" ? 1 : 0.25}" value="${esc(v ?? "")}"></fieldset>`;
}
const needed = () => QS;
const missing = () => needed().filter((q) => S.draft.picks[q.n] === undefined || S.draft.picks[q.n] === "" || isOut(q, S.draft.picks[q.n]));

function drawCard() {
  const el = $("v-card");
  if (phase() === "post") {
    el.innerHTML = `<div class="stack"><div class="sheet"><h2>Cards are closed</h2><p class="lede">Entries shut at noon. ${S.mine.length ? "Here is what you picked." : "Everyone's picks are now open under Picks."}</p></div>${S.mine.map((c) => `<div class="sheet"><h2>${esc(c.name)}</h2>${sealed(c)}</div>`).join("")}</div>`;
    return;
  }
  if (S.mine.length && !S.another && !S.draft.edit) {
    el.innerHTML = `<div class="stack">${S.mine.map((c, i) => { const out = QS.filter((q) => isOut(q, c.picks[q.n]));
      return `<div class="sheet"><div class="done">${gift(hue(c.name))}<div><h2>${esc(c.name)}'s card is in</h2><p class="lede">${S.saved === slug(c.name) ? "<b>Your changes are saved.</b> " : ""}You can change it here until noon on Boxing Day. Then everyone's cards open together.</p></div></div>
      ${out.length ? `<p class="err">${out.map((q) => `${esc(said(q, c.picks[q.n]))} isn't running in the ${esc(q.name)}.`).join(" ")} Change your pick, or you get the starting-price favourite.</p>` : ""}
      <p class="acts2"><button class="btn" data-edit="${esc(slug(c.name))}" type="button">Change my picks</button>${i ? "" : `<button class="btn alt" id="another" type="button">Fill in a card for someone else</button>`}</p>${sealed(c)}</div>`; }).join("")}<div class="sheet">${pull()}</div></div>`;
    wirePull(el);
    $("another").onclick = () => { S.another = true; S.saved = null; drawCard(); scrollTo(0, 0); };
    el.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => { const c = mineOf(b.dataset.edit); S.saved = null; S.draft = { name: c.name, picks: { ...c.picks }, v: 2, edit: b.dataset.edit }; drawCard(); scrollTo(0, $("tabs").offsetTop); }));
    return;
  }
  const rnd = (r) => `<div class="rnd r${r}" style="--o:${r}"><header><h2>${ROUNDS[r - 1].name}</h2><p>${ROUNDS[r - 1].note}</p>${gift([4, 3, 0, 2, 5][r - 1])}</header>${
     QS.filter((q) => q.round === r).map(ask).join("")}</div>`;
  el.innerHTML = `<form id="form" novalidate><div class="sheet">${S.draft.edit ? `<h2>Change ${esc(S.draft.name)}'s picks</h2><p class="lede">The card you sent still counts until you save a new one. You can change it as often as you like until noon on Boxing Day.</p>`
    : `<h2>Fill in your card</h2><p class="lede">20 picks, ${MAX} points. Your card stays wrapped until noon on Boxing Day. Until then you can change it on the phone or computer you enter on.</p>`}
    <p class="tip">Odds are just a guide and don't change the points. There are none for the cricket or bonus questions.</p>
    ${S.mine.length ? `<p class="acts2"><button class="btn alt" id="keep" type="button">${S.draft.edit ? "Keep my card as it is" : "Back to my card"}</button></p>` : ""}
    <div class="who">${S.draft.edit ? "" : `<label>Your name<input class="txt" id="name" maxlength="20" autocomplete="given-name" value="${esc(S.draft.name)}"></label>`}
    ${S.code ? "" : `<label>Family code<input class="txt" id="code" maxlength="30" autocapitalize="off" autocomplete="off" spellcheck="false"></label>`}</div></div>
    <div class="coupon"><div class="col">${rnd(1)}${rnd(3)}${rnd(4)}${rnd(5)}</div><div class="col">${rnd(2)}</div></div>
    <div class="bar"><span id="count"></span><div class="cane" aria-hidden="true"><i id="prog"></i></div><button class="btn" id="go" type="submit">Check and submit</button></div></form>`;
  const form = $("form");
  if ($("keep")) $("keep").onclick = () => { S.another = false; endEdit(); say(""); drawCard(); scrollTo(0, 0); };
  form.addEventListener("input", (e) => {
    const t = e.target, m = t.name?.match(/^q(\d+)$/);
    if (t.id === "name") S.draft.name = t.value;
    if (m) {
      const q = Q[m[1]];
      if (q.type === "goals" || q.type === "margin") { const n = t.value === "" ? undefined : Number(t.value); n === undefined ? delete S.draft.picks[q.n] : (S.draft.picks[q.n] = n); }
      else S.draft.picks[q.n] = t.value;
      $("f" + q.n).classList.remove("miss");
    }
    saveDraft(); say(""); count();
  });
  form.addEventListener("submit", (e) => { e.preventDefault(); review(); });
  count();
}
const endEdit = () => { S.draft = mem.get("draft", blank()); };
function count() {
  if (!$("count")) return;
  const n = needed().length, early = now() < T.opens;
  $("count").textContent = early ? "Submitting opens Wed 11:00" : `${n - missing().length} of ${n} picked`;
  $("prog").style.width = `${(100 * (n - missing().length)) / n}%`;
  $("go").disabled = early; $("go").textContent = early ? "Draft saved" : S.draft.edit ? "Check and save" : "Check and submit";
}
const hue = (n) => [...slug(n)].reduce((t, c) => t + c.charCodeAt(0), 0); // same present for the same name
const photo = (r) => { const p = S.pics?.[r.id]; return /^data:image\/jpeg;base64,[\w+/=]+$/.test(p || "") ? `<img src="${p}" alt="">` : face(hue(r.name)); };
const pull = () => `<div class="pull">${cracker}<button class="btn alt" type="button">Pull a cracker</button><div class="joke" role="status"></div></div>`;
let jk = Math.floor(Math.random() * JOKES.length);
function wirePull(el) { const b = el.querySelector(".pull .btn"); if (b) b.onclick = () => { const [q, a] = JOKES[jk++ % JOKES.length]; el.querySelector(".joke").innerHTML = `<b>${esc(q)}</b>${esc(a)}`; b.textContent = "Pull another"; confetti(); }; }
const sealed = (c, was) => `<ul class="slip two">${QS.map((q) => `<li><span class="w">${esc(brief(q))}</span><span class="p">${esc(said(q, c.picks[q.n]))}${price(q, c.picks[q.n]) ? ` <span class="od">${esc(price(q, c.picks[q.n]))}</span>` : ""}${isOut(q, c.picks[q.n]) ? "<small>Non-runner. You get the starting-price favourite</small>" : ""}${was && was[q.n] !== c.picks[q.n] ? `<small class="was">Changed from ${esc(said(q, was[q.n]))}</small>` : ""}</span></li>`).join("")}</ul>`;

function review() {
  const name = S.draft.name.trim().replace(/\s+/g, " "), code = S.code || $("code").value.trim(), miss = missing(), p = S.draft.picks, old = S.draft.edit && mineOf(S.draft.edit);
  const bad = (id, msg) => { say(msg); const e = $(id); e.scrollIntoView({ block: "center" }); (e.matches("input") ? e : e.querySelector("input"))?.focus({ preventScroll: true }); };
  document.querySelectorAll(".miss").forEach((x) => x.classList.remove("miss"));
  if (!name) return bad("name", "Add your name first.");
  const lost = () => { const l = mem.get("pending", null); return !old && l && slug(l.name) === slug(name) ? l : null; }; // an earlier send whose answer never came back
  if (!old && !lost() && S.names?.some((x) => x.id === slug(name))) return bad("name", `There is already a card for ${name}. Use a different name.`);
  if (!code) return bad("code", "Add the family code. It is in the message the link came in.");
  if (miss.length) { miss.forEach((q) => $("f" + q.n).classList.add("miss")); return bad("f" + miss[0].n, `${plural(miss.length, "pick")} still to make.`); }
  if (!Number.isInteger(p[19]) || p[19] < 0 || p[19] > 70) return bad("q19", "Total goals needs a whole number.");
  if (!(p[20] >= 0 && p[20] <= 99)) return bad("q20", "The margin needs a number of lengths, such as 2.5.");
  say("");
  const picks = Object.fromEntries(needed().map((q) => [q.n, p[q.n]])), d = $("review");
  if (old && QS.every((q) => old.picks[q.n] === picks[q.n])) return say("You haven't changed anything yet.");
  const go = old ? "Save my changes" : "Submit my card";
  d.innerHTML = `<h2 id="rv-h">${esc(name)}'s ${old ? "new picks" : "card"}</h2><p class="lede">${old ? "This replaces the card you sent before." : "You can still change it here until noon on Boxing Day."}</p>${sealed({ picks }, old?.picks)}<p class="err" id="rv-e" role="alert"></p>
    <div class="acts"><button class="btn" id="send" type="button">${go}</button><button class="btn alt" id="back" type="button">Go back</button></div>`;
  $("back").onclick = () => d.close();
  // Each change must quote the picks the card holds now. If an earlier answer was lost, that could be either version.
  const change = async (versions) => { for (let i = 0; ; i++) try { return await S.store.edit(name, picks, code, versions[i]); } catch (e) { if (e.why !== "refused" || i === versions.length - 1) throw e; } };
  $("send").onclick = async () => {
    const b = $("send"); b.disabled = true; b.textContent = old ? "Saving" : "Submitting"; $("rv-e").textContent = "";
    try {
      if (!S.store) throw Object.assign(new Error("offline"), { why: "network" });
      if (old) { await change([old.picks, ...(old.maybe || [])]); old.picks = picks; delete old.maybe; }
      else {
        try { await S.store.submit(name, picks, code); } catch (e) { const l = lost(); if (e.why !== "taken" || !l) throw e; await change([l.picks]); }
        S.mine.unshift({ name, picks }); mem.set("pending", null); mem.set("draft", blank());
      }
      S.code = code; mem.set("code", code); mem.set("mine", S.mine);
      S.saved = old ? slug(name) : null; S.another = false; endEdit();
      d.close(); drawCard(); scrollTo(0, 0); confetti(); loadNames();
    } catch (e) {
      if (e.why === "network") { if (old) { old.maybe = [picks, ...(old.maybe || [])].slice(0, 4); mem.set("mine", S.mine); } else if (!lost()) mem.set("pending", { name, picks }); }
      $("rv-e").textContent = e.why === "taken" ? `There is already a card for ${name}. Go back and use a different name.`
        : e.why === "network" ? (old ? "No connection, so your changes may not be saved yet. Try again." : "No connection, so your card may not be in yet. Your picks are saved here. Try again.")
        : now() >= T.closes ? (old ? "Cards closed at noon, so this change wasn't saved. The card you sent before still stands." : "Cards closed at noon, so this one was not accepted.")
        : old ? "That change wasn't accepted. The card you sent before still stands. Reload the page and try again."
        : "Not accepted. The family code is probably wrong: check the message the link came in.";
      if (e.why === "refused" && !old) { S.code = ""; mem.set("code", ""); const n = S.draft.name; drawCard(); S.draft.name = n; }
      b.disabled = false; b.textContent = go;
    }
  };
  d.showModal();
}

// ---------- table, picks, results ----------
const ptCell = (q, r, o) => o.s === "void" ? `<span class="pt z">void</span>` : o.s === "final" ? `<span class="pt${r.pts ? "" : " z"}">${r.pts}</span>` : r.live ? `<span class="pt lv">+${r.live}</span>` : `<span class="pt z">${o.s === "live" ? "live" : ""}</span>`;
function drawTable(t) {
  const el = $("v-table");
  if (phase() === "pre") {
    const n = S.names?.length || 0, key = JSON.stringify(S.names?.map((x) => x.id));
    if (key === S.treeKey && el.firstChild) return; // leave a pulled cracker on screen
    S.treeKey = key;
    el.innerHTML = `<div class="sheet under"><h2>${n ? `${plural(n, "present")} under the tree` : "Nothing under the tree yet"}</h2><p class="lede" style="margin-inline:auto">${n ? "One for every card that's in. They all open at noon on Boxing Day, and this turns into the league table." : "A present lands here for every card that comes in. They all open at noon on Boxing Day."}</p>
      ${tree}<ul class="names">${(S.names || []).map((x) => `<li>${gift(hue(x.name))}<span>${esc(x.name)}</span></li>`).join("")}</ul>${pull()}</div>`;
    wirePull(el);
    return;
  }
  if (!t) { S.treeKey = null; el.innerHTML = `<div class="sheet"><h2>Unwrapping the cards</h2><p class="lede">${S.cards ? "No cards were submitted." : "Loading everyone's picks."}</p></div>`; return; }
  const [a] = t.rows, top = t.rows.filter((r) => r.pos === 1), left = QS.length - t.settled;
  const next = t.rows.find((r) => r.pos > 1), gap = next ? a.total - next.total : 0;
  const head = t.done ? (top.length > 1 ? `${list(top.map((r) => r.name))} share the crown on ${a.total}` : `${a.name} takes the crown with ${a.total}`)
    : !a.total ? "The cards are unwrapped" : top.length > 1 ? `${top.length > 3 ? `${top.length} level` : `${list(top.map((r) => r.name))} level`} on ${a.total}` : `${a.name} leads by ${gap || a.total}`;
  const on = QS.filter((q) => t.S[q.n].s === "live" && q.type !== "goals" && q.type !== "margin");
  const label = ["Football", "Racing", "Cricket", "US", "Bonus"], mine = new Set(S.mine.map((m) => slug(m.name)));
  S.treeKey = null;
  el.innerHTML = `<div class="stack"><div class="sheet"><h2>${esc(head)}</h2><p class="lede">${t.done ? `Final. ${plural(t.max, "point")} were available.` : `${plural(left, "question")} to settle, ${t.max} points available.${t.rows.some((r) => r.live) ? " Pink points are still in play. They count in the totals but can change." : ""}`}</p>
    ${on.length ? `<div class="now">${on.map((q) => `<div><span>${esc(brief(q))}</span><b class="lv">${esc(t.S[q.n].text || "Off")}${q.type === "fb" && t.S[q.n].clock ? " " + esc(t.S[q.n].clock) : ""}</b></div>`).join("")}</div>` : ""}</div>
    <ol class="lgt">${t.rows.map((r) => `<li class="${r.pos === 1 && r.total ? "lead " : ""}${mine.has(r.id) ? "me" : ""}"><details data-id="${esc(r.id)}"${S.open.has(r.id) ? " open" : ""}><summary>
      <span class="av">${r.pos === 1 && r.total ? crown : ""}${photo(r)}<b class="rank">${r.pos}${r.tied ? "=" : ""}</b></span><span><span class="nm">${esc(r.name)}${mine.has(r.id) ? `<span class="you">You</span>` : ""}</span><span class="sub">${r.rounds.map((p, i) => (p ? `${label[i]} ${p}` : "")).filter(Boolean).join(", ") || "Nothing yet"}</span></span>
      <span class="tot"><span class="big">${r.total}</span>${r.live ? `<span class="lv">incl. ${r.live} live</span>` : ""}</span></summary>
      <ul class="slip">${QS.map((q) => `<li><span class="w">${esc(brief(q))}</span><span class="p">${esc(said(q, r.picks[q.n]))}${isOut(q, r.picks[q.n]) ? `<small>Non-runner, now ${esc(spFavourite(S.live.races[q.n])?.name && t.S[q.n].s === "final" ? spFavourite(S.live.races[q.n]).name : "the starting-price favourite")}</small>` : ""}</span>${ptCell(q, r.by[q.n], t.S[q.n])}</li>`).join("")}</ul></details></li>`).join("")}</ol></div>`;
  if (t.done && !S.cheered) { S.cheered = true; confetti(); }
  el.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", () => S.open[d.open ? "add" : "delete"](d.dataset.id)));
}
function drawPicks(t) {
  const el = $("v-picks");
  if (!t) { el.innerHTML = `<div class="sheet"><div class="done">${gift(0)}<div><h2>No peeking</h2><p class="lede">Every card is sealed until noon on Boxing Day. Then everyone's 20 picks open here, side by side.</p></div></div></div>`; return; }
  const x = el.querySelector(".scroll")?.scrollLeft || 0;
  el.innerHTML = `<div class="sheet"><h2>Who picked what</h2><p class="lede">Green means it scored.${t.rows.some((r) => r.live) ? " Pink is scoring as things stand." : ""}</p><div class="scroll" tabindex="0" role="region" aria-label="All picks"><table class="grid"><thead><tr><th scope="col">Question</th>${t.rows.map((r) => `<th scope="col"><span class="av">${photo(r)}</span>${esc(r.name)}</th>`).join("")}</tr></thead>
    <tbody>${QS.map((q) => `<tr><th scope="row">${esc(brief(q))}</th>${t.rows.map((r) => { const m = r.by[q.n], s = t.S[q.n].s, v = r.picks[q.n];
      return `<td class="${m.pts ? "hit" : m.live ? "warm" : s === "final" || s === "void" ? "out" : ""}"><span>${v === undefined ? "–" : isOut(q, v) ? `<s>${esc(said(q, v, 1))}</s>` : esc(said(q, v, 1))}${m.pts && m.pts < q.max ? ` (${m.pts})` : ""}</span></td>`; }).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  el.querySelector(".scroll").scrollLeft = x;
}
function drawResults(t) {
  const St = t?.S || settle(S.live);
  $("v-results").innerHTML = `<div class="sheet"><h2>Fixtures and results</h2></div><div class="res">${ROUNDS.map((r) => `<div class="r${r.r}"><h3>${r.name}</h3>${QS.filter((q) => q.round === r.r).map((q) => {
    const o = St[q.n], rc = S.live.races?.[q.n];
    let sc = o.s === "void" ? "Void" : o.s === "pre" ? when(q) : o.text || "", more = "";
    if (o.s === "live" && q.type === "fb") more = o.clock; if (o.s === "live" && q.type === "race") sc = o.val ? "Unofficial" : "Awaiting result";
    if (o.s === "live" && q.type === "margin" && o.val !== undefined) more = "Unofficial until the horses have weighed in";
    if (q.type === "race" && rc) {
      if (o.s === "final" || (o.s === "live" && o.val)) { if (o.s === "final") sc = ""; more = [1, 2, 3].flatMap((p) => rc.runners.filter((h) => h.pos === p).map((h) => `${p}. ${h.name} ${h.price}`)).join("  ·  "); const f = spFavourite(rc); if (f && rc.gone.length) more += `  ·  SP favourite ${f.name}`; }
      else if (o.s === "pre") more = `${plural(rc.runners.length, "runner")}${rc.gone.length ? `. Out: ${rc.gone.map((h) => h.name).join(", ")}` : ""}`;
    }
    if (q.type === "us" && o.s !== "pre" && o.s !== "void") sc = `${o.text}${o.s === "final" ? "" : " " + (o.clock || "")}`;
    if (o.s === "void") more = q.n === 20 && o.text ? `Won by a ${o.text.toLowerCase()}, so no points and 6 off the maximum` : `Nobody scores, and ${q.max} points come off the maximum`;
    const won = t && o.s === "final" ? t.rows.filter((x) => x.by[q.n].pts).sort((x, y) => y.by[q.n].pts - x.by[q.n].pts).map((x) => x.name + (q.type === "race" || q.round === 5 ? ` ${x.by[q.n].pts}` : "")) : null;
    return `<article><b>${esc(title(q))}</b><span class="sc${o.s === "live" ? " lv" : ""}">${esc(sc)}</span>${more ? `<p>${esc(more)}</p>` : ""}${won ? `<p>${won.length ? "Points: " + esc(list(won)) : "Nobody scored on this one"}</p>` : ""}</article>`;
  }).join("")}</div>`).join("")}</div>`;
}

// ---------- chrome ----------
const VIEWS = ["card", "table", "picks", "results", "rules"];
let shown;
function route() {
  const h = location.hash.slice(1), v = VIEWS.includes(h) ? h : phase() === "pre" ? "card" : "table";
  VIEWS.forEach((x) => { $("v-" + x).hidden = x !== v; });
  document.querySelectorAll("#tabs a").forEach((a) => (a.hash === "#" + v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (shown && shown !== v) $("tabs").offsetTop < scrollY && scrollTo(0, $("tabs").previousElementSibling.offsetHeight);
  shown = v;
}
const say = (m) => { $("alert").textContent = m; $("alert").hidden = !m; };
function tick() {
  const left = T.closes - now(), h = Math.floor(left / 36e5), m = Math.floor(left / 6e4) % 60;
  const span = h >= 48 ? `${Math.floor(h / 24)} days` : h ? `${plural(h, "hour")} ${m} min` : `${m + 1} min`;
  $("clock").textContent = left > 0 ? `Cards close in ${span}` : now() < T.end ? "Scores update by themselves" : "Full time";
  const key = `${phase()}|${now() < T.opens}`;
  if (S.key && S.key !== key) { S.key = key; if (phase() === "post" && S.draft.edit) { endEdit(); $("review").close(); } drawCard(); draw(); route(); if (phase() === "post") loadCards(); }
  S.key = key;
}
let sig = {};
function draw() {
  const t = phase() === "post" && S.cards?.length ? table(S.cards, S.live) : null;
  drawTable(t); drawPicks(t); drawResults(t);
  for (const q of QS.filter((x) => x.type === "race")) { // refresh runners without touching the rest of the form
    const r = S.live.races?.[q.n], s = r && JSON.stringify([r.runners.map((h) => [h.id, h.no, h.jockey, h.price]), r.gone]);
    if (s === sig[q.n] || !$("r" + q.n)) continue;
    sig[q.n] = s; const p = S.draft.picks[q.n], was = isOut(q, p) && horse(q.n, p);
    if (was) { delete S.draft.picks[q.n]; saveDraft(); say(`${was.name} is out of the ${q.name}. Pick another horse.`); }
    $("r" + q.n).innerHTML = raceBody(q); count();
  }
  document.querySelectorAll("[data-o]").forEach((e) => { const [n, v] = e.dataset.o.split("|"), p = price(Q[n], v); if (e.textContent !== p) e.textContent = p; });
  document.querySelectorAll("[data-w]").forEach((e) => { const g = S.live.games?.[e.dataset.w]; e.textContent = !g?.odds ? ", odds not out yet" : g.src === "pm" ? ", Polymarket price" : ""; });
  $("fresh").textContent = S.live.updated ? `Runners, odds and results last changed ${fmt({ weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(S.live.updated))}. ${S.fresh ? "" : "Can't reach the scores right now, so these may be out of date."}` : "";
}

// ---------- data ----------
const get = async (u) => { const r = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout?.(15000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
async function loadLive() {
  if (cfg.live) { S.live = cfg.live(); return draw(); }
  const base = (await Promise.allSettled([get(cfg.data), get("data/live.json")])).filter((x) => x.status === "fulfilled").map((x) => x.value)
    .sort((a, b) => String(b.checked).localeCompare(String(a.checked)))[0];
  S.fresh = !!base;
  const L = base || S.live;
  if (now() > T.closes - 6e5 && now() < T.end) { // straight from the source, so scores are seconds old
    const [games, cr] = await Promise.all([fetchGames(get), L.cricket?.s === "final" || now() < T.cricket ? null : get(CRICKET_URL).then((j) => readCricket(j, L.cricket)).catch(() => null)]);
    L.games = mergeGames(L.games, games); if (cr) L.cricket = cr;
  }
  S.live = L; draw();
}
async function loadNames() { try { S.names = await S.store.names(); draw(); } catch (e) { console.warn(e); } }
async function loadCards() { try { S.cards = await S.store.cards(); draw(); if (!S.pics && S.code && S.store.pics) { S.pics = {}; try { S.pics = await S.store.pics(S.code); draw(); } catch (e) { console.warn(e); } } } catch (e) { console.warn(e); setTimeout(loadCards, 8000); } }

async function start() {
  if (S.draft.v !== 2) { for (const n of [12, 13, 14]) delete S.draft.picks[n]; S.draft.v = 2; mem.set("draft", S.draft); }
  const j = location.hash.match(/^#join-([\w-]+)$/);
  if (j) { S.code = j[1]; mem.set("code", S.code); history.replaceState(null, "", location.pathname + location.search); }
  if (!cfg.now) try { const d = Date.parse((await fetch("config.js", { method: "HEAD", cache: "no-store" })).headers.get("date")); if (d && Math.abs(d - Date.now()) > 5000) S.skew = d - Date.now(); } catch { /* use the phone's clock */ }
  drawCard(); draw(); tick(); route();
  addEventListener("hashchange", route); setInterval(tick, 10000);
  loadLive().catch(console.warn);
  try { S.store = cfg.store || (await openStore(cfg)); } catch (e) { console.warn(e); say("Can't reach the card box. Check your connection and reload."); }
  if (S.store) { loadNames(); if (phase() === "post") loadCards(); }
  let n = 0;
  setInterval(() => { if (document.hidden || cfg.live) return; n++;
    const busy = now() > T.closes && now() < T.end;
    if (busy || n % 8 === 0) loadLive().catch(console.warn);
    if (n % (phase() === "pre" ? 4 : 20) === 0 && S.store) phase() === "pre" ? loadNames() : loadCards();
  }, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { tick(); loadLive().catch(console.warn); } });
}
window.BD_APP = { S, refresh() { drawCard(); loadLive(); S.store.names().then((x) => { S.names = x; draw(); }); phase() === "post" ? loadCards() : (S.cards = null); tick(); route(); } };
start();
