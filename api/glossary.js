import { adminAuthConfigured, hasAdminSession } from "../lib/adminAuth.js";

const fields = ["vi", "en", "topic", "def", "show", "example"];

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function scriptUrl() {
  const value = process.env.GOOGLE_APPS_SCRIPT_URL;
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== "script.google.com" || !url.pathname.includes("/macros/s/")) {
    throw new Error("GOOGLE_APPS_SCRIPT_URL phải là URL HTTPS của Apps Script.");
  }
  return url;
}

function normalizeRows(rows) {
  if (!Array.isArray(rows) || rows.length > 2000) return null;
  const result = [];
  const seenVi = new Set();
  const seenEn = new Set();
  for (const row of rows) {
    if (!isObject(row)) return null;
    const item = Object.fromEntries(fields.map(field => [field, typeof row[field] === "string" ? row[field].trim() : ""]));
    if (!item.vi || !item.en || !item.topic || !item.def) return null;
    const vi = item.vi.toLocaleLowerCase();
    const en = item.en.toLocaleLowerCase();
    if (seenVi.has(vi) || seenEn.has(en)) return null;
    seenVi.add(vi);
    seenEn.add(en);
    item.show = item.show === "Ẩn" ? "Ẩn" : "Hiện";
    result.push(item);
  }
  return result;
}

async function callAppsScript(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "follow"
  });
  if (!response.ok) throw new Error(`Apps Script trả về ${response.status}.`);
  const result = await response.json();
  if (!isObject(result) || result.error) throw new Error(result?.error || "Phản hồi Apps Script không hợp lệ.");
  return result;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();

  const isAdmin = req.query?.admin === "1" || req.method === "POST";
  if (isAdmin && !adminAuthConfigured()) {
    return res.status(503).json({ error: "Chưa cấu hình đăng nhập quản trị trên máy chủ." });
  }
  if (isAdmin && !hasAdminSession(req)) {
    return res.status(401).json({ error: "Vui lòng đăng nhập để quản lý thuật ngữ." });
  }

  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    return res.status(405).json({ error: "Method không hỗ trợ." });
  }

  let url;
  try {
    url = scriptUrl();
  } catch (error) {
    return res.status(503).json({ error: error.message });
  }
  const token = process.env.GOOGLE_APPS_SCRIPT_TOKEN;
  if (!url || !token) {
    return res.status(503).json({ error: "Chưa cấu hình Google Sheets cho từ điển." });
  }

  try {
    if (req.method === "GET" && !isAdmin) {
      url.searchParams.set("action", "public");
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error(`Apps Script trả về ${response.status}.`);
      const result = await response.json();
      if (!Array.isArray(result?.rows)) throw new Error(result?.error || "Dữ liệu thuật ngữ không hợp lệ.");
      return res.status(200).json({ rows: result.rows });
    }

    if (req.method === "GET") {
      const result = await callAppsScript(url, { action: "admin", token });
      if (!Array.isArray(result.rows)) throw new Error("Dữ liệu thuật ngữ không hợp lệ.");
      return res.status(200).json({ rows: result.rows });
    }

    const rows = normalizeRows(req.body?.rows);
    if (!rows) return res.status(400).json({ error: "Danh sách thuật ngữ không hợp lệ hoặc có thuật ngữ trùng." });
    const result = await callAppsScript(url, { action: "save", token, rows });
    return res.status(200).json({ ok: true, count: result.count });
  } catch (error) {
    console.error("Glossary sync failed:", error);
    return res.status(502).json({ error: "Không thể đồng bộ Google Sheets. Kiểm tra cấu hình Apps Script." });
  }
}
