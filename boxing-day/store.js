// Cards in Firestore. The rules, not this file, enforce the deadline and the secrecy.
const BASE = "https://www.gstatic.com/firebasejs/12.19.0";
export const slug = (n) => n.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x";

export async function openStore(cfg) {
  const [{ initializeApp }, F] = await Promise.all([import(cfg.sdk?.app || `${BASE}/firebase-app.js`), import(cfg.sdk?.lite || `${BASE}/firebase-firestore-lite.js`)]);
  const db = F.getFirestore(initializeApp(cfg.firebase));
  if (cfg.emulator) F.connectFirestoreEmulator(db, ...cfg.emulator);
  const fields = (picks) => Object.fromEntries(Object.entries(picks).map(([n, v]) => [`q${n}`, v]));
  const names = async () => (await F.getDocs(F.collection(db, "bd26_names"))).docs
    .map((d) => ({ id: d.id, name: d.data().name, at: d.data().at?.toMillis?.() || 0 })).sort((a, b) => a.at - b.at);
  return {
    names,
    /** Photos live in one document that can only be opened by the family code, never listed. */
    async pics(code) {
      const d = await F.getDoc(F.doc(db, "bd26_pics", code));
      return d.exists() ? d.data().pics : {};
    },
    async cards() {
      return (await F.getDocs(F.collection(db, "bd26_cards"))).docs.map((d) => {
        const v = d.data(), picks = {};
        for (let n = 1; n <= 20; n++) if (v[`q${n}`] !== undefined) picks[n] = v[`q${n}`];
        return { id: d.id, name: v.name, picks };
      });
    },
    /** Replaces a card. `was` is the 20 picks it holds now: the rules refuse the change without them. */
    async edit(name, picks, code, was) {
      const list = Array.from({ length: 20 }, (_, i) => was[i + 1]);
      try { await F.setDoc(F.doc(db, "bd26_cards", slug(name)), { name, code, at: F.serverTimestamp(), was: list, ...fields(picks) }); }
      catch (e) { throw Object.assign(e, { why: e.code === "permission-denied" ? "refused" : "network" }); }
    },
    async submit(name, picks, code) {
      const id = slug(name), b = F.writeBatch(db), at = F.serverTimestamp();
      if ((await names()).some((x) => x.id === id)) throw Object.assign(new Error("taken"), { why: "taken" });
      b.set(F.doc(db, "bd26_names", id), { name, at });
      b.set(F.doc(db, "bd26_cards", id), { name, code, at, ...fields(picks) });
      try { await b.commit(); } catch (e) { throw Object.assign(e, { why: e.code === "permission-denied" ? "refused" : "network" }); }
    },
  };
}
