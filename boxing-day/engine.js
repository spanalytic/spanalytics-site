// Boxing Day Challenge: the questions, how feeds are read, and how cards are scored.
// Used unchanged by the browser (app.js) and by the GitHub Action (tools/update.mjs).

export const T = {
  opens:   Date.parse("2026-12-23T11:00:00Z"), // after final racing declarations (10:00)
  cricket: Date.parse("2026-12-26T23:30:00Z"), // first ball of day two at the MCG
  closes:  Date.parse("2026-12-26T12:00:00Z"), // noon Irish time: cards close and are revealed
  end:     Date.parse("2026-12-27T09:00:00Z"), // day two of the Test finishes about 07:00
};

const fb = (n, id, at, home, away) => ({ n, id, at, home, away, type: "fb", round: 1, max: 2 });
const race = (n, id, at, name) => ({ n, id, at, name, type: "race", round: 2, max: 5 });
const us = (n, id, at, sport, away, home) => ({ n, id, at, sport, away, home, type: "us", round: 4, max: 3 });

export const ROUNDS = [
  { r: 1, name: "Premier League", note: "2 points for each correct result" },
  { r: 2, name: "Kempton races", note: "5 for a win, 2 second, 1 third" },
  { r: 3, name: "Boxing Day Test", note: "4 points each. Day two only: Saturday 23:30 to about 07:00" },
  { r: 4, name: "NBA and NHL", note: "3 points for each winner, overtime included" },
  { r: 5, name: "Bonus", note: "6 if exact, 3 if within one, 1 if within two" },
];

export const QS = [
  fb(1, "401878737", "2026-12-26T12:30Z", "Aston Villa", "Leeds United"),
  fb(2, "401879197", "2026-12-26T15:00Z", "Everton", "Sunderland"),
  fb(3, "401878734", "2026-12-26T15:00Z", "Fulham", "Brighton"),
  fb(4, "401879196", "2026-12-26T15:00Z", "Ipswich Town", "Brentford"),
  fb(5, "401878731", "2026-12-26T15:00Z", "Tottenham", "Bournemouth"),
  fb(6, "401878733", "2026-12-26T17:30Z", "Hull City", "Liverpool"),
  fb(7, "401878732", "2026-12-26T20:00Z", "Newcastle United", "Manchester City"),
  race(8, 955225, "2026-12-26T13:20Z", "Wayward Lad Novices' Chase"),
  race(9, 955226, "2026-12-26T13:55Z", "Christmas Hurdle"),
  race(10, 951356, "2026-12-26T14:30Z", "King George VI Chase"),
  race(11, 955228, "2026-12-26T15:40Z", "Kempton Mares' Handicap Hurdle"),
  { n: 12, type: "cr", round: 3, max: 4, at: "2026-12-26T23:30Z", text: "Higher runs scored on day two", opts: [["AUS", "Australia"], ["NZL", "New Zealand"]] },
  { n: 13, type: "cr", round: 3, max: 4, at: "2026-12-26T23:30Z", text: "10 or more wickets on day two?", opts: [["Y", "Yes"], ["N", "No"]] },
  { n: 14, type: "cr", round: 3, max: 4, at: "2026-12-26T23:30Z", text: "Any batter reaches a century on day two?", opts: [["Y", "Yes"], ["N", "No"]] },
  us(15, "401910187", "2026-12-26T18:00Z", "NBA", ["POR", "Portland Trail Blazers"], ["WAS", "Washington Wizards"]),
  us(16, "401910188", "2026-12-26T20:30Z", "NBA", ["CHA", "Charlotte Hornets"], ["ATL", "Atlanta Hawks"]),
  us(17, "401892994", "2026-12-26T23:00Z", "NHL", ["TBL", "Tampa Bay Lightning"], ["FLA", "Florida Panthers"]),
  us(18, "401892997", "2026-12-27T00:00Z", "NHL", ["TOR", "Toronto Maple Leafs"], ["MTL", "Montreal Canadiens"]),
  { n: 19, type: "goals", round: 5, max: 6, at: "2026-12-26T12:30Z", text: "Total goals in all seven Premier League games" },
  { n: 20, type: "margin", round: 5, max: 6, at: "2026-12-26T14:30Z", text: "King George VI Chase winning margin, in lengths" },
];
export const Q = Object.fromEntries(QS.map((q) => [q.n, q]));
export const MAX = QS.reduce((s, q) => s + q.max, 0); // 70

// ---------- reading the feeds ----------

const VOID = /POSTPONED|CANCEL|ABANDON|FORFEIT/;

// The prices bookmakers use, so a converted price reads like a normal one.
const LADDER = "1/50 1/33 1/25 1/20 1/16 1/12 1/10 1/8 1/7 1/6 1/5 2/9 1/4 2/7 3/10 1/3 4/11 2/5 4/9 1/2 8/15 4/7 8/13 4/6 8/11 4/5 5/6 10/11 Evens 11/10 6/5 5/4 11/8 6/4 13/8 7/4 15/8 2/1 9/4 5/2 11/4 3/1 10/3 7/2 4/1 9/2 5/1 11/2 6/1 13/2 7/1 15/2 8/1 17/2 9/1 10/1 11/1 12/1 14/1 16/1 20/1 25/1 33/1 40/1 50/1 66/1 100/1"
  .split(" ").map((f) => { const [a, b] = f === "Evens" ? [1, 1] : f.split("/"); return [f, b / (+a + +b)]; });
/** A chance from 0 to 1 -> the nearest usual fraction */
const nearest = (p) => LADDER.reduce((a, b) => (Math.abs(b[1] - p) < Math.abs(a[1] - p) ? b : a))[0];
/** American odds (+120, -115, "EVEN") -> the nearest usual fraction, or null */
export function fraction(us) {
  const n = /^even/i.test(us) ? 100 : Number(us);
  if (!n || Math.abs(n) < 100) return null;
  return nearest(n > 0 ? 100 / (n + 100) : -n / (100 - n));
}
/** Stopgap for NBA games the bookmaker feed hasn't priced: a Polymarket event -> {pick: "8/15"} or undefined */
export const marketUrl = (q) => `https://gamma-api.polymarket.com/events?slug=nba-${q.away[0]}-${q.home[0]}-2026-12-26`.toLowerCase();
export function readMarket(events, q) {
  const ev = events?.[0], m = ev?.markets?.find((x) => x.question === ev.title || x.sportsMarketType === "moneyline");
  if (!m || m.closed || Math.abs(Date.parse(ev.startTime) - Date.parse(q.at)) > 12 * 3600e3) return;
  const names = JSON.parse(m.outcomes), prices = JSON.parse(m.outcomePrices).map(Number), out = {};
  for (const [code, team] of [q.away, q.home]) {
    const p = prices[names.findIndex((x) => team.endsWith(x))];
    if (!(p > 0.02 && p < 0.98)) return;
    out[code] = nearest(p);
  }
  return Math.abs(prices[0] + prices[1] - 1) < 0.05 ? out : undefined;
}
/** Match odds from an ESPN event -> {pick: "6/5"} or undefined when they aren't all there */
function readOdds(c, q) {
  const o = (c.odds || []).find((x) => x?.moneyline || x?.homeTeamOdds?.moneyLine); if (!o) return;
  const get = (k) => fraction(o.moneyline?.[k]?.close?.odds ?? (k === "draw" ? o.drawOdds : o[`${k}TeamOdds`])?.moneyLine);
  const [h, d, a] = [get("home"), q.type === "fb" ? fraction(o.drawOdds?.moneyLine) || get("draw") : "-", get("away")];
  if (!h || !d || !a) return;
  return q.type === "fb" ? { H: h, D: d, A: a } : { [q.home[0]]: h, [q.away[0]]: a };
}
/** Newer games over older ones. Odds stay as they were at the start, since in-play prices are not taken. */
export const mergeGames = (old = {}, neu = {}) => {
  const out = { ...old };
  for (const n in neu) out[n] = { ...neu[n], ...(neu[n].odds || !old[n]?.odds ? {} : { odds: old[n].odds, ...(old[n].src && { src: old[n].src }) }) };
  return out;
};

/** One ESPN scoreboard event -> {s, hs, as, clock, win}. `win` is "home" | "away" | null. */
export function readGame(ev, q) {
  const c = ev.competitions[0], st = (c.status || ev.status), name = st.type.name;
  const side = (k) => c.competitors.find((x) => x.homeAway === k) || {};
  const g = { hs: Number(side("home").score ?? 0), as: Number(side("away").score ?? 0), clock: st.type.shortDetail || "" };
  const moved = Math.abs(Date.parse(ev.date) - Date.parse(q.at)) > 12 * 3600e3;
  if (VOID.test(name) || moved) return { ...g, s: "void" };
  if (st.type.state === "pre") { const odds = readOdds(c, q); return { ...g, s: "pre", ...(odds && { odds }) }; }
  if (q.type === "us") g.win = side("home").winner ? "home" : side("away").winner ? "away" : null;
  if (st.type.state === "post" && st.type.completed) return { ...g, s: q.type === "us" && !g.win && g.hs === g.as ? "live" : "final" };
  return { ...g, s: "live" };
}

const TEST_DAY = 2;
/** Each side's match total and wickets at the close of day `n`, from the scorer's notes. */
export function closeOf(notes, n) {
  const t = {}, at = (k) => (t[k] ||= { runs: 0, wkts: 0, r: 0, w: 0 }); // runs/wkts: finished innings, r/w: innings in progress
  let ended = false, last = "";
  for (let d = 1; d <= n; d++) {
    ended = false;
    const day = notes.filter((x) => Number(x.dayNumber) === d);
    const close = (k, r, w) => { ended = true; if (last !== `${k}${r}/${w}`) Object.assign(at(k), { r, w }); };
    for (const { text = "" } of day) {
      const m = text.match(/^(Innings Break|End Of Day|Stumps): (.+?) - (\d+)(?:\/(\d+))?/i);
      if (!m || ended) continue; // notes after the close are repeats
      const k = m[2], r = +m[3], w = +(m[4] ?? 10);
      if (/^Innings/i.test(m[1])) { const x = at(k); x.runs += r; x.wkts += w; x.r = x.w = 0; last = `${k}${r}/${w}`; } else close(k, r, w);
    }
    if (!ended) for (const { text = "" } of day) {
      const m = text.match(/^day \d+ - (.+?) (?:1st|2nd) innings (\d+)(?:\/(\d+))?/i);
      if (m && !/end of match/.test(text)) close(m[1], +m[2], +(m[3] ?? 10));
    }
  }
  return { ended, side: Object.fromEntries(Object.entries(t).map(([k, x]) => [k, { runs: x.runs + x.r, wkts: x.wkts + x.w }])) };
}

/** ESPN cricket summary -> the second day of the Test only: match totals now, less the totals at the close of day one. */
export function readCricket(sum, prev, day = TEST_DAY) {
  const comp = sum.header?.competitions?.[0] || {}, notes = sum.notes || [], st = comp.status?.type || {};
  const code = (k) => (/New Zealand/i.test(k) ? "NZL" : "AUS");
  const pack = (side) => { const o = { AUS: 0, NZL: 0, wkts: 0 }; for (const [k, x] of Object.entries(side)) { o[code(k)] += x.runs; o.wkts += x.wkts; } return o; };
  const on = notes.filter((n) => Number(n.dayNumber) === day), later = notes.some((n) => Number(n.dayNumber) > day);
  const eve = closeOf(notes, day - 1), base = eve.ended ? pack(eve.side) : prev?.base || null;
  const out = { s: "pre", runs: { AUS: 0, NZL: 0 }, wkts: 0, ton: false, ...(base && { base }) };

  const card = { AUS: 0, NZL: 0, wkts: 0 };
  for (const t of comp.competitors || []) for (const l of t.linescores || []) if (l.isBatting) { card[code(t.team.displayName)] += l.runs || 0; card.wkts += l.wickets || 0; }
  const moved = base && ["AUS", "NZL", "wkts"].some((k) => card[k] !== base[k]);
  if (st.state === "post" && !on.length && !later && !moved) return { ...out, s: "void" }; // over before day two
  if (!base || (!on.length && !later && !moved)) return out;

  const shut = closeOf(notes, day);
  if (later && !shut.ended) return prev?.s === "final" ? prev : { ...out, ...prev, s: "live" }; // no closing score to work from: hold what we had
  const to = later ? pack(shut.side) : card; // the scorecard rolls on into day three, the notes do not
  out.runs = { AUS: to.AUS - base.AUS, NZL: to.NZL - base.NZL };
  out.wkts = to.wkts - base.wkts;
  out.ton = on.some((n) => /^[^:]+: 100 off /.test(n.text || ""));
  if (Math.min(out.runs.AUS, out.runs.NZL, out.wkts) < 0) return { ...out, ...prev, s: "live" };
  const played = out.runs.AUS + out.runs.NZL + out.wkts > 0;
  out.s = shut.ended || later || st.state === "post" ? (played ? "final" : "void") : "live";
  return out;
}

const FRAC = { "¼": 0.25, "½": 0.5, "¾": 0.75 };
/** "7 ½" -> 7.5, "½" -> 0.5, "nk" / "hd" / "nse" / "dist" -> null (not expressed in lengths) */
export function lengths(d) {
  const m = String(d ?? "").trim().match(/^(\d+)?\s*([¼½¾])?$/);
  return m && (m[1] || m[2]) ? Number(m[1] || 0) + (FRAC[m[2]] || 0) : null;
}
const dec = (f) => { const m = String(f || "").match(/^(\d+)\/(\d+)$/); return m ? m[1] / m[2] : /^ev/i.test(f || "") ? 1 : null; };

/** Sporting Life race JSON -> {s, runners, gone, margin}. Horses that vanish or are marked out go to `gone`. */
export function readRace(r, prev) {
  const sum = r.race_summary, runners = [], gone = new Map((prev?.gone || []).map((h) => [h.id, h]));
  // The feed sometimes gives a horse a new id. Picks are stored by id, so a horse keeps the first one we saw.
  const key = (n) => n.toLowerCase().replace(/[^a-z0-9]/g, "");
  const known = new Map([...(prev?.gone || []), ...(prev?.runners || [])].map((h) => [key(h.name), h.id]));
  for (const x of r.rides || []) {
    const h = { id: known.get(key(x.horse.name)) || String(x.horse.horse_reference.id), no: x.cloth_number, name: x.horse.name };
    if (x.ride_status !== "RUNNER") { gone.set(h.id, h); continue; }
    gone.delete(h.id);
    const books = (x.bookmakerOdds || []).filter((b) => b.decimalOdds).sort((a, b) => b.decimalOdds - a.decimalOdds);
    runners.push({ ...h, jockey: x.jockey?.name || "", trainer: x.trainer?.name || "",
      price: x.betting?.current_odds || books[0]?.fractionalOdds || "",
      fav: x.betting?.favourite?.betting_favourite || "", pos: x.finish_position || 0,
      dist: x.finish_distance || "", out: x.casualty?.reason || "" });
  }
  if (!runners.length) throw new Error("race has no runners");
  const now = new Set(runners.map((h) => h.id));
  for (const h of prev?.runners || []) if (!now.has(h.id) && !gone.has(h.id)) gone.set(h.id, { id: h.id, no: h.no, name: h.name });
  runners.sort((a, b) => a.no - b.no);

  const stage = sum.race_stage || "";
  const s = /ABANDON|VOID/.test(stage) ? "void" : stage === "WEIGHEDIN" && runners.some((h) => h.pos === 1) ? "final"
    : /^(OFF|FINISHED|RESULT|WEIGHEDIN|PHOTO)/.test(stage) ? "live" : "pre";
  const out = { s, stage, time: sum.time, runners, gone: [...gone.values()].sort((a, b) => a.name.localeCompare(b.name)) };
  if (s === "final" || (s === "live" && runners.some((h) => h.pos === 1))) { // live: finishing order known, not yet weighed in
    const firsts = runners.filter((h) => h.pos === 1), second = runners.find((h) => h.pos === 2);
    out.margin = firsts.length === 1 && second ? second.dist : "dead heat";
  }
  return out;
}

/** The official SP favourite; joint favourites go to the lowest racecard number. */
export function spFavourite(rc) {
  const marked = rc.runners.filter((h) => h.fav);
  if (marked.length) return marked.sort((a, b) => a.no - b.no)[0];
  const priced = rc.runners.map((h) => [dec(h.price), h]).filter((x) => x[0] !== null);
  return priced.sort((a, b) => a[0] - b[0] || a[1].no - b[1].no)[0]?.[1] || null;
}

// ---------- settling ----------

/** live data -> {n: {s: pre|live|final|void, val, text}} for all 20 questions */
export function settle(live) {
  const S = {}, G = live.games || {}, R = live.races || {}, C = live.cricket || { s: "pre" };
  for (const q of QS) {
    let o = { s: "pre" };
    if (q.type === "fb" || q.type === "us") {
      const g = G[q.n];
      if (g) {
        o = { s: g.s, clock: g.clock };
        if (g.s === "live" || g.s === "final") {
          const lead = g.hs > g.as ? "home" : g.as > g.hs ? "away" : null;
          o.val = q.type === "fb" ? { home: "H", away: "A" }[lead] || "D" : (g.win || lead) ? q[g.win || lead][0] : null;
          o.text = q.type === "fb" ? `${g.hs}-${g.as}` : `${g.as}-${g.hs}`;
        }
      }
    } else if (q.type === "race") {
      const r = R[q.n];
      if (r) { o = { s: r.s }; if (r.s === "final") o.val = r; else if (r.s === "live" && r.margin !== undefined) { o.val = r; o.text = "Unofficial result"; } }
    } else if (q.type === "cr") {
      o = { s: C.s };
      if (C.s === "live" || C.s === "final") {
        const { AUS, NZL } = C.runs;
        if (q.n === 12) { o.val = AUS === NZL ? null : AUS > NZL ? "AUS" : "NZL"; o.text = `Australia ${AUS}, New Zealand ${NZL}`; }
        if (q.n === 13) { o.val = C.wkts >= 10 ? "Y" : "N"; o.text = `${C.wkts} ${C.wkts === 1 ? "wicket" : "wickets"}`; }
        if (q.n === 14) { o.val = C.ton ? "Y" : "N"; o.text = C.ton ? "Century scored" : "No century"; }
      }
    } else if (q.type === "goals") {
      const all = QS.filter((x) => x.type === "fb").map((x) => G[x.n]?.s || "pre");
      const sum = QS.filter((x) => x.type === "fb").reduce((t, x) => t + (["live", "final"].includes(G[x.n]?.s) ? G[x.n].hs + G[x.n].as : 0), 0);
      o = all.includes("void") ? { s: "void" } : all.every((s) => s === "final") ? { s: "final", val: sum, text: `${sum} goals` }
        : all.some((s) => s !== "pre") ? { s: "live", val: null, text: `${sum} so far` } : { s: "pre" };
    } else {
      const r = R[10];
      if (r?.s === "void") o = { s: "void" };
      else if (r?.s === "final") {
        const v = lengths(r.margin);
        o = v === null ? { s: "void", text: { nse: "Nose", sh: "Short head", hd: "Head", nk: "Neck" }[r.margin] || r.margin } : { s: "final", val: v, text: `${r.margin} ${v > 1 ? "lengths" : "length"}` };
      } else if (r) { const v = lengths(r.margin); o = { s: r.s, ...(r.s === "live" && v !== null && { val: v, text: `${r.margin} ${v > 1 ? "lengths" : "length"}` }) }; }
    }
    const fix = live.overrides?.[`q${q.n}`];
    if (fix) o = { ...o, ...fix };
    S[q.n] = o;
  }
  return S;
}

const near = (d) => (d < 0.001 ? 6 : d <= 1.001 ? 3 : d <= 2.001 ? 1 : 0);

/** Points for one pick. Returns {pts, live, sub}: `live` is what it would earn if things stayed as they are. */
export function mark(q, pick, o, live) {
  if (pick === undefined || pick === null || pick === "" || o.s === "pre" || o.s === "void") return { pts: 0, live: 0 };
  let p = 0, sub;
  if (q.type === "race") {
    const rc = o.val?.runners ? o.val : live.races?.[q.n];
    if (!rc || !o.val) return { pts: 0, live: 0 };
    let h = rc.runners.find((x) => x.id === String(pick));
    if (!h) h = sub = spFavourite(rc);
    p = { 1: 5, 2: 2, 3: 1 }[h?.pos] || 0;
  } else if (q.type === "goals" || q.type === "margin") p = o.val === null || o.val === undefined ? 0 : near(Math.abs(o.val - pick));
  else p = o.val !== null && o.val !== undefined && o.val === pick ? q.max : 0;
  return o.s === "final" ? { pts: p, live: 0, sub } : { pts: 0, live: p, sub };
}

/** Every card scored and ranked. Ties: closest Q19, then most football results, then shared. */
export function table(cards, live) {
  const S = settle(live), max = QS.reduce((s, q) => s + (S[q.n].s === "void" ? 0 : q.max), 0);
  const done = QS.every((q) => S[q.n].s === "final" || S[q.n].s === "void");
  const rows = cards.map((c) => {
    const by = Object.fromEntries(QS.map((q) => [q.n, mark(q, c.picks[q.n], S[q.n], live)]));
    const sum = (k, f = () => true) => QS.filter(f).reduce((t, q) => t + by[q.n][k], 0);
    return { ...c, by, total: sum("pts") + sum("live"), live: sum("live"), // points in play count straight away
      rounds: ROUNDS.map((r) => sum("pts", (q) => q.round === r.r) + sum("live", (q) => q.round === r.r)),
      goalGap: S[19].s === "final" ? Math.abs(S[19].val - c.picks[19]) : 0,
      fbRight: sum("pts", (q) => q.type === "fb") / 2 };
  });
  const cmp = (a, b) => b.total - a.total || (done ? a.goalGap - b.goalGap || b.fbRight - a.fbRight : 0);
  rows.sort((a, b) => cmp(a, b) || a.live - b.live || a.name.localeCompare(b.name));
  rows.forEach((r, i) => { r.pos = i && cmp(rows[i - 1], r) === 0 ? rows[i - 1].pos : i + 1; });
  rows.forEach((r) => { r.tied = rows.filter((x) => x.pos === r.pos).length > 1; });
  return { rows, S, max, done, settled: QS.filter((q) => ["final", "void"].includes(S[q.n].s)).length };
}

// ---------- shared fetching (ESPN allows browsers; Sporting Life does not) ----------

export const ESPN = "https://site.api.espn.com/apis/site/v2/sports";
const BOARDS = [["soccer/eng.1", "fb"], ["basketball/nba", "NBA"], ["hockey/nhl", "NHL"]];
const kind = (q) => (q.type === "fb" ? "fb" : q.sport);

/** Latest scores for the 11 games. Boards that fail are skipped, so old values stay. */
export async function fetchGames(get) {
  const out = {};
  await Promise.all(BOARDS.map(async ([path, k]) => {
    try {
      const j = await get(`${ESPN}/${path}/scoreboard?dates=20261226`);
      for (const q of QS.filter((x) => kind(x) === k)) {
        const ev = j.events?.find((e) => e.id === q.id);
        if (ev) out[q.n] = readGame(ev, q);
      }
    } catch (e) { console.warn(path, e.message); }
  }));
  return out;
}
export const CRICKET_URL = "https://site.web.api.espn.com/apis/site/v2/sports/cricket/24270/summary?event=1528713";
