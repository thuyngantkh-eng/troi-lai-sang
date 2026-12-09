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
      const result = await sql`SELECT * FROM cms_users ORDER BY created_at`;
      return res.status(200).json(result.rows);
    }
    if (req.method === "POST") {
      const body = req.body || {};
      await sql`INSERT INTO cms_users (id, name, role, email) VALUES (${body.id}, ${body.name}, ${body.role}, ${body.email}) ON CONFLICT (id) DO UPDATE SET name=${body.name}, role=${body.role}, email=${body.email}`;
      return res.status(200).json({ ok: true });
    }
  } catch (error) {
    return res.status(503).json({ error: "Cơ sở dữ liệu chưa được cấu hình", detail: error.message });
  }
}
