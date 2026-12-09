import { randomUUID } from "node:crypto";
import { sql } from "@vercel/postgres";
import { adminAuthConfigured, hasAdminSession } from "../lib/adminAuth.js";
import { initDb } from "./db.js";

const statuses = new Set(["NHÁP", "CHỜ DUYỆT", "ĐANG KIỂM TRA", "YÊU CẦU SỬA", "ĐÃ DUYỆT", "TỪ CHỐI", "Đã xuất bản", "ĐÃ XUẤT BẢN"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (!adminAuthConfigured()) {
    return res.status(503).json({ error: "Chưa cấu hình đăng nhập quản trị trên máy chủ." });
  }
  if (!hasAdminSession(req)) {
    return res.status(401).json({ error: "Cần đăng nhập quản trị để truy cập nội dung." });
  }

  try {
    await initDb();
    if (req.method === "GET") {
      const result = await sql`SELECT id, code, data, status, created_by, created_at, updated_at FROM cms_content ORDER BY updated_at DESC`;
      return res.status(200).json(result.rows);
    }

    if (req.method === "POST") {
      const body = req.body || {};
      if (typeof body.id !== "string" || !body.id.trim() || typeof body.code !== "string" || !body.code.trim() || !isObject(body.data)) {
        return res.status(400).json({ error: "Thiếu mã, ID hoặc dữ liệu nội dung không hợp lệ." });
      }

      const id = body.id.trim();
      const code = body.code.trim();
      const data = { ...body.data, code, status: "CHỜ DUYỆT", stage: "qtv", createdBy: "Admin" };
      const result = await sql`
        WITH inserted AS (
          INSERT INTO cms_content (id, code, data, status, created_by)
          VALUES (${id}, ${code}, ${JSON.stringify(data)}, 'CHỜ DUYỆT', 'Admin')
          ON CONFLICT DO NOTHING
          RETURNING id
        ), logged AS (
          INSERT INTO cms_history (id, entity_type, entity_id, action, actor, after_data)
          SELECT ${id + ":create"}, 'content', inserted.id, 'TẠO', 'Admin', ${JSON.stringify(data)}
          FROM inserted
        )
        SELECT id FROM inserted
      `;
      if (!result.rows.length) return res.status(409).json({ error: "Mã hoặc ID nội dung đã tồn tại." });
      return res.status(201).json({ ok: true });
    }

    if (req.method === "PATCH") {
      const body = req.body || {};
      if (typeof body.id !== "string" || !body.id.trim() || !isObject(body.data) || !statuses.has(body.status)) {
        return res.status(400).json({ error: "ID, trạng thái hoặc dữ liệu nội dung không hợp lệ." });
      }

      const data = { ...body.data, status: body.status };
      const result = await sql`
        WITH updated AS (
          UPDATE cms_content
          SET data=${JSON.stringify(data)}, status=${body.status}, updated_at=NOW()
          WHERE id=${body.id.trim()}
          RETURNING id
        ), logged AS (
          INSERT INTO cms_history (id, entity_type, entity_id, action, actor, before_data, after_data)
          SELECT ${randomUUID()}, 'content', updated.id,
                 ${typeof body.action === "string" ? body.action : "CẬP NHẬT"},
                 'Admin', ${isObject(body.before) ? JSON.stringify(body.before) : null}, ${JSON.stringify(data)}
          FROM updated
        )
        SELECT id FROM updated
      `;
      if (!result.rows.length) return res.status(404).json({ error: "Không tìm thấy nội dung." });
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST, PATCH, OPTIONS");
    return res.status(405).json({ error: "Method không hỗ trợ" });
  } catch (error) {
    console.error("Content API failed:", error);
    return res.status(503).json({ error: "Không thể truy cập cơ sở dữ liệu nội dung." });
  }
}
