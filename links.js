import { sql } from "@vercel/postgres";
import { initDb } from "./db.js";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  if (req.method === "OPTIONS") return res.status(200).end();
  try {
    await initDb();
    if (req.method === "GET") {
      const result = await sql`SELECT id, data, updated_at FROM cms_links ORDER BY updated_at DESC`;
      return res.status(200).json(result.rows);
    }
    if (req.method === "POST") {
      const body = req.body || {};
      await sql`INSERT INTO cms_links (id, data) VALUES (${body.id}, ${JSON.stringify(body.data || {})}) ON CONFLICT (id) DO UPDATE SET data=${JSON.stringify(body.data || {})}, updated_at=NOW()`;
      return res.status(200).json({ ok: true });
    }
  } catch (error) {
    return res.status(503).json({ error: "Cơ sở dữ liệu chưa được cấu hình", detail: error.message });
  }
}
