import { getStore } from "@netlify/blobs";
import { timingSafeEqual, createHash, randomUUID } from "node:crypto";

export const config = { path: "/api/*", rateLimit: { windowLimit: 90, windowSize: 60, aggregateBy: ["ip", "domain"] } };
const json = (d, status = 200) => Response.json(d, { status, headers: { "cache-control": "no-store" } });
const clip = (v, n) => String(v ?? "").trim().slice(0, n);
const hash = v => createHash("sha256").update(v).digest();
const isAdmin = req => !!process.env.ADMIN_PASSWORD &&
  timingSafeEqual(hash(req.headers.get("x-admin") || ""), hash(process.env.ADMIN_PASSWORD));
const safeUrl = v => /^(https:\/\/|\/media\/)/.test(v || "") ? clip(v, 500) : "";

export default async req => {
  const db = getStore({ name: "portfolio", consistency: "strong" });
  const [a, b] = new URL(req.url).pathname.split("/").slice(2);
  const m = req.method;
  const all = async prefix => (await Promise.all((await db.list({ prefix })).blobs
    .map(x => db.get(x.key, { type: "json" })))).filter(Boolean).sort((x, y) => y.date - x.date);

  if (a === "data" && m === "GET") {
    const projects = await all("proj/");
    for (const p of projects) p.likes = (await db.list({ prefix: `like/${p.id}/` })).blobs.length;
    const book = (await all("book/")).filter(e => e.ok).slice(0, 40);
    const visits = (await db.get("visits", { type: "json" })) || 0;
    return json({ projects, book, visits });
  }
  const admin = isAdmin(req);
  const body = m === "POST" ? await req.json().catch(() => ({})) : {};
  const id = randomUUID(), date = Date.now();

  if (m === "POST") {
    if (a === "visit") {
      const n = ((await db.get("visits", { type: "json" })) || 0) + 1;
      await db.setJSON("visits", n);
      return json({ visits: n });
    }
    if (a === "like" && /^[\w-]{36}$/.test(b) && /^[\w-]{36}$/.test(body.visitor)) {
      if (!(await db.get("proj/" + b))) return json({}, 404);
      await db.set(`like/${b}/${body.visitor}`, "1");
      return json({ likes: (await db.list({ prefix: `like/${b}/` })).blobs.length });
    }
    if (a === "message" || a === "book") {
      if (body.site) return json({ ok: true });
      const name = clip(body.name, 60), text = clip(body.text, a === "book" ? 300 : 3000);
      if (!name || !text) return json({ error: "Nom et message requis" }, 400);
      const key = a === "book" ? "book/" : "msg/";
      await db.setJSON(key + id, { id, date, name, text, email: clip(body.email, 120), ok: false });
      return json({ ok: true });
    }
    if (!admin) return json({}, 401);
    if (a === "project") {
      const title = clip(body.title, 90);
      if (!title) return json({ error: "Titre requis" }, 400);
      await db.setJSON("proj/" + id, { id, date, title, text: clip(body.text, 600), kind: clip(body.kind, 20), when: /^\d{4}-(0[1-9]|1[0-2])$/.test(body.when) ? body.when : "", image: safeUrl(body.image), video: safeUrl(body.video) });
      return json({ ok: true });
    }
    if (a === "approve") {
      const e = await db.get("book/" + b, { type: "json" });
      if (e) await db.setJSON("book/" + b, { ...e, ok: true });
      return json({ ok: true });
    }
  }
  if (!admin) return json({}, 401);
  if (a === "inbox") return json({ messages: await all("msg/"), book: await all("book/"), projects: await all("proj/") });
  if (m === "DELETE" && ["proj", "msg", "book"].includes(a)) {
    const img = a === "proj" && (await db.get("proj/" + b, { type: "json" }))?.image;
    if (img) for (const x of (await db.list({ prefix: `img/${img.split("?")[0].split("/")[2]}/` })).blobs) await db.delete(x.key);
    await db.delete(`${a}/${b}`); return json({ ok: true }); }
  return json({}, 404);
};
