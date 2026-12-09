import { sql } from "@vercel/postgres";
import { initDb } from "./db.js";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  try {
    await initDb();
    const result = await sql`SELECT * FROM cms_history ORDER BY created_at DESC LIMIT 500`;
    return res.status(200).json(result.rows);
  } catch (error) {
    return res.status(503).json({ error: "Cơ sở dữ liệu chưa được cấu hình", detail: error.message });
  }
}
