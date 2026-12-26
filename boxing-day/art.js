// Small drawings used by the page. All original, all plain SVG.
const WRAP = [["#e02439", "#ffd23f"], ["#08834a", "#fff"], ["#1667d9", "#ffd23f"], ["#d1237f", "#fff"], ["#ffc629", "#e02439"], ["#6d3be0", "#7ff0e4"]];
const PAPER = [
  (c) => `<g fill="${c}" opacity=".35"><circle cx="22" cy="58" r="5"/><circle cx="32" cy="80" r="5"/><circle cx="72" cy="56" r="5"/><circle cx="82" cy="78" r="5"/></g>`,
  (c) => `<g stroke="${c}" stroke-width="5" opacity=".3"><path d="M10 62 34 38M10 88l32-32M62 92l30-30M62 66l24-24"/></g>`,
  (c) => `<g fill="${c}" opacity=".35"><path d="m24 56 3 6 6 1-5 4 1 7-5-3-6 3 1-7-4-4 6-1zM76 66l3 6 6 1-5 4 1 7-5-3-6 3 1-7-4-4 6-1z"/></g>`,
];
export const gift = (i, cls = "") => { const [c, r] = WRAP[i % WRAP.length]; return `<svg class="gift ${cls}" viewBox="0 0 100 100" aria-hidden="true"><rect x="8" y="36" width="84" height="60" rx="6" fill="${c}"/>${PAPER[i % 3](r)}<rect x="4" y="27" width="92" height="17" rx="5" fill="${c}"/><rect x="4" y="40" width="92" height="4" fill="#1f1147" opacity=".18"/><rect x="42" y="27" width="16" height="69" fill="${r}"/><path d="M50 27C30 27 22 17 27 10s19 0 23 17c4-17 18-24 23-17s-3 17-23 17z" fill="${r}"/><path d="M50 27C38 24 31 18 33 15s11 2 17 12c6-10 15-15 17-12s-5 9-17 12z" fill="#1f1147" opacity=".18"/></svg>`; };
export const crown = `<svg class="crown" viewBox="0 0 100 56" aria-hidden="true"><path d="M6 54 2 12l22 18L50 2l26 28 22-18-4 42z" fill="#e02439"/><path d="M6 54 5 42h90l-1 12z" fill="#a90f22"/><circle cx="50" cy="26" r="5" fill="#fff"/><circle cx="24" cy="36" r="4" fill="#ffd23f"/><circle cx="76" cy="36" r="4" fill="#ffd23f"/></svg>`;
export const tree = `<svg class="tree" viewBox="0 0 240 250" aria-hidden="true"><rect x="106" y="212" width="28" height="36" fill="#8a4f27"/><path d="M120 22 176 96h-24l44 56h-28l48 64H24l48-64H44l44-56H64z" fill="#08834a"/><path d="M120 22 176 96h-24l44 56h-28l48 64h-96z" fill="#0b9c59"/><path d="M78 100q44 26 86 4M56 158q64 30 126 4" stroke="#ffd23f" stroke-width="6" fill="none" stroke-linecap="round"/><g><circle cx="100" cy="84" r="8" fill="#e02439"/><circle cx="140" cy="128" r="9" fill="#ff7ab8"/><circle cx="88" cy="138" r="9" fill="#37c6f4"/><circle cx="70" cy="196" r="10" fill="#ffc629"/><circle cx="122" cy="192" r="10" fill="#e02439"/><circle cx="172" cy="196" r="10" fill="#fff"/><circle cx="128" cy="62" r="6" fill="#ffc629"/></g><path d="m120 0 8 17 18 2-13 13 3 18-16-9-16 9 3-18L94 19l18-2z" fill="#ffc629"/></svg>`;
export const cracker = `<svg class="crk" viewBox="0 0 200 64" aria-hidden="true"><path d="M4 8 34 20v24L4 56l10-12L4 32l10-12zM196 8l-30 12v24l30 12-10-12 10-12-10-12z" fill="#ffc629"/><path d="M34 20h18v24H34zM148 20h18v24h-18z" fill="#f08a00"/><rect x="50" y="8" width="100" height="48" rx="8" fill="#e02439"/><path d="M66 8h14v48H66zM120 8h14v48h-14z" fill="#fff"/><path d="m100 18 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#ffc629"/></svg>`;

// Stand-ins for anyone without a photo
const FACES = [
  `<rect width="100" height="100" fill="#37c6f4"/><circle cx="50" cy="60" r="32" fill="#fff"/><path d="M20 42c0-22 14-32 30-32s30 10 30 32z" fill="#e02439"/><rect x="15" y="36" width="70" height="11" rx="5" fill="#ffc629"/><circle cx="39" cy="58" r="4" fill="#1f1147"/><circle cx="61" cy="58" r="4" fill="#1f1147"/><path d="m48 63 26 5-26 5z" fill="#ff8a1f"/><path d="M38 78q12 8 24 0" stroke="#1f1147" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  `<rect width="100" height="100" fill="#9be8bd"/><circle cx="50" cy="56" r="34" fill="#8a4f27"/><path d="M22 78a34 34 0 0 0 56 0c-6-22-14-30-28-30s-22 8-28 30z" fill="#e8472b"/><circle cx="38" cy="44" r="5" fill="#1f1147"/><circle cx="62" cy="44" r="5" fill="#1f1147"/><path d="M43 50h14l-7 11z" fill="#ffc629"/>`,
  `<rect width="100" height="100" fill="#ffb3d6"/><circle cx="50" cy="58" r="33" fill="#5b2f1c"/><path d="M18 50c2-20 16-30 32-30s30 10 32 30c-6 10-12 0-18 6s-10 6-14-1-12 8-18 1-8 2-14-6z" fill="#fff6e4"/><circle cx="50" cy="16" r="6" fill="#e02439"/><path d="M52 14c6-10 16-9 20-5-6 6-13 8-20 5z" fill="#08834a"/><circle cx="40" cy="64" r="4" fill="#fff"/><circle cx="60" cy="64" r="4" fill="#fff"/><path d="M40 75q10 7 20 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
];
export const face = (i) => `<svg viewBox="0 0 100 100" aria-hidden="true">${FACES[i % FACES.length]}</svg>`;

export const JOKES = [
  ["Why won't the turkey open the batting?", "It's worried about going out for a duck."],
  ["Why do reindeer make terrible goalkeepers?", "Their antlers keep finding the net."],
  ["Why did the cracker lose the photo finish?", "It went off too early."],
  ["How does a Christmas tree watch ice hockey?", "It needles both sides."],
  ["Why did the sprout get left on the bench?", "Nobody wanted it on their plate, home or away."],
  ["What does Santa call a 0-0 draw?", "Coal-less."],
];

/** One burst of paper-cracker confetti. Skipped for anyone who prefers less motion. */
export function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas"), x = c.getContext("2d"), W = (c.width = innerWidth), H = (c.height = innerHeight), t0 = performance.now();
  c.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:50"; document.body.append(c);
  const bits = Array.from({ length: 130 }, () => ({ x: W / 2, y: H * 0.35, a: Math.random() * 6.3, v: 5 + Math.random() * 13, r: Math.random() * 6, s: 6 + Math.random() * 8, c: WRAP[(Math.random() * 6) | 0][0] }));
  (function f(t) {
    const k = (t - t0) / 16; x.clearRect(0, 0, W, H);
    for (const b of bits) { x.save(); x.translate(b.x + Math.cos(b.a) * b.v * k * 0.9, b.y + Math.sin(b.a) * b.v * k * 0.7 + 0.055 * k * k); x.rotate(b.r + k * 0.09); x.fillStyle = b.c; x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); x.restore(); }
    if (t - t0 < 2600) requestAnimationFrame(f); else c.remove();
  })(t0);
}
