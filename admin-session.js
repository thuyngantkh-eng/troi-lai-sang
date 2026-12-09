import {
  adminAuthConfigured,
  clearAdminSession,
  setAdminSession,
  verifyAdminPassword
} from "../lib/adminAuth.js";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "DELETE") {
    clearAdminSession(res);
    return res.status(200).json({ ok: true });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, DELETE, OPTIONS");
    return res.status(405).json({ error: "Method không hỗ trợ" });
  }
  if (!adminAuthConfigured()) {
    return res.status(503).json({ error: "Chưa cấu hình đăng nhập quản trị trên máy chủ." });
  }
  if (!verifyAdminPassword(req.body?.password)) {
    return res.status(401).json({ error: "Mật khẩu quản trị không đúng." });
  }
  setAdminSession(res);
  return res.status(200).json({ ok: true });
}
