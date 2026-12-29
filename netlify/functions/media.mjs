import { getStore } from "@netlify/blobs";
import { timingSafeEqual, createHash } from "node:crypto";

export const config = { path: "/media/:id/:part" };
const hash = v => createHash("sha256").update(v).digest();

export default async (req, { params: { id, part } }) => {
  if (!/^[\w-]{36}$/.test(id) || !/^\d{1,4}$/.test(part)) return new Response(null, { status: 404 });
  const db = getStore({ name: "portfolio", consistency: "strong" });
  const key = `img/${id}/${part}`;
  if (req.method === "POST") {
    const pw = process.env.ADMIN_PASSWORD;
    if (!pw || !timingSafeEqual(hash(req.headers.get("x-admin") || ""), hash(pw))) return new Response(null, { status: 401 });
    await db.set(key, await req.arrayBuffer());
    return Response.json({ ok: true });
  }
  const data = await db.get(key, { type: "arrayBuffer" });
  return data ? new Response(data, { headers: { "content-type": "application/octet-stream", "x-content-type-options": "nosniff", "cache-control": "public, max-age=31536000, immutable" } }) : new Response(null, { status: 404 });
};
