// Refreshes live.json: runners, racing results, and a copy of every score.
//   node tools/update.mjs <live.json>      refresh in place
//   node tools/update.mjs --plan           seconds until the next refresh, or "stop"
import { readFile, writeFile } from "node:fs/promises";
import { QS, T, fetchGames, mergeGames, marketUrl, readMarket, readCricket, readRace, CRICKET_URL } from "../engine.js";

const now = Date.now(), at = (s) => Date.parse(s);
if (process.argv[2] === "--plan") {
  const p = now > T.end ? "stop"
    : now >= at("2026-12-26T12:00Z") && now < at("2026-12-26T17:00Z") ? 120         // racing
    : now < at("2026-12-26T09:00Z") ? 1500 : 300;
  console.log(p); process.exit(0);
}

const file = process.argv[2] || "live.json";
const UA = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36", accept: "text/html,application/json" };
const get = async (url, how) => {
  for (let i = 0; ; i++) try {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r[how]();
  } catch (e) { if (i === 2) throw new Error(`${url}: ${e.message}`); await new Promise((r) => setTimeout(r, 1500 * (i + 1))); }
};
const json = async (p) => JSON.parse(await readFile(p, "utf8"));
const prev = await json(file).catch(() => ({}));
const live = { games: { ...prev.games }, races: { ...prev.races }, cricket: prev.cricket || { s: "pre" } };
const problems = [];

live.games = mergeGames(live.games, await fetchGames((u) => get(u, "json")));
for (const q of QS.filter((x) => x.sport === "NBA")) { // Polymarket prices, only until the bookmaker feed has its own
  const g = live.games[q.n];
  if (g?.s === "pre" && (!g.odds || g.src === "pm")) try { const odds = readMarket(await get(marketUrl(q), "json"), q); if (odds) live.games[q.n] = { ...g, odds, src: "pm" }; } catch (e) { problems.push(e.message); }
}
if (live.cricket.s !== "final" && now > at("2026-12-26T07:00Z")) // from the close of day one
  try { live.cricket = readCricket(await get(CRICKET_URL, "json"), live.cricket); if (live.cricket.s === "pre" && now > at("2026-12-27T08:30Z")) live.cricket.s = "void"; /* washed out */ } catch (e) { problems.push(e.message); }

for (const q of QS.filter((x) => x.type === "race")) try {
  const kinds = now > at(q.at) ? ["results", "racecards"] : ["racecards"];
  let race;
  for (const k of kinds) {
    const html = await get(`https://www.sportinglife.com/racing/${k}/2026-12-26/kempton/${k === "racecards" ? "racecard/" : ""}${q.id}/x`, "text").catch((e) => (problems.push(e.message), ""));
    const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    race = m && JSON.parse(m[1]).props?.pageProps?.race;
    if (race?.race_summary?.race_summary_reference?.id === q.id) break;
    race = null;
  }
  if (!race) throw new Error(`Q${q.n}: no race data`);
  live.races[q.n] = readRace(race, live.races[q.n]);
} catch (e) { problems.push(e.message); }

live.overrides = await json(new URL("../overrides.json", import.meta.url)).catch((e) => (problems.push(`overrides.json: ${e.message}`), prev.overrides || {}));

const strip = ({ updated, checked, ...x }) => JSON.stringify(x);
const same = strip(prev) === strip(live);
live.updated = same ? prev.updated : new Date(now).toISOString();
live.checked = new Date(now).toISOString();
await writeFile(file, JSON.stringify(live));
for (const p of problems) console.log("::warning::" + p);
console.log(same ? "no change" : "changed", `odds for ${Object.values(live.games).filter((g) => g.odds).length} of 11 games |`, Object.entries(live.races).map(([n, r]) => `Q${n} ${r.s} ${r.runners.length} runners, ${r.gone.length} out`).join(" | "), "| cricket", live.cricket.s);
if (problems.length && !Object.keys(live.races).length) process.exit(1);
