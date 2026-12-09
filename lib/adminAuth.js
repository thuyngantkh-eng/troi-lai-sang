import { createHmac, createHash, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "tls_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

function authConfig() {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!password || password.length < 12 || !secret || secret.length < 32) return null;
  return { password, secret };
}
function signature(payload, secret) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function secureCookie() {
  return process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
}

function cookieOptions(maxAge) {
  return `Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secureCookie() ? "; Secure" : ""}`;
}

export function adminAuthConfigured() {
  return authConfig() !== null;
}

export function verifyAdminPassword(password) {
  const config = authConfig();
  if (!config || typeof password !== "string") return false;
  const candidate = createHash("sha256").update(password).digest();
  const expected = createHash("sha256").update(config.password).digest();
  return timingSafeEqual(candidate, expected);
}

export function setAdminSession(res) {
  const config = authConfig();
  if (!config) throw new Error("Admin authentication is not configured.");
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = String(expiresAt);
  const value = `${payload}.${signature(payload, config.secret)}`;
  res.setHeader("Set-Cookie", `${COOKIE_NAME}=${value}; ${cookieOptions(SESSION_TTL_SECONDS)}`);
}

export function clearAdminSession(res) {
  res.setHeader("Set-Cookie", `${COOKIE_NAME}=; ${cookieOptions(0)}`);
}

export function hasAdminSession(req) {
  const config = authConfig();
  if (!config) return false;
  const cookies = String(req.headers.cookie || "").split(";");
  const cookie = cookies.map(value => value.trim()).find(value => value.startsWith(`${COOKIE_NAME}=`));
  if (!cookie) return false;
  const token = cookie.slice(COOKIE_NAME.length + 1);
  const separator = token.indexOf(".");
  if (separator < 1) return false;
  const payload = token.slice(0, separator);
  const providedSignature = token.slice(separator + 1);
  if (!/^\d+$/.test(payload) || !/^[a-f0-9]{64}$/.test(providedSignature)) return false;
  const expectedSignature = signature(payload, config.secret);
  const provided = Buffer.from(providedSignature, "hex");
  const expected = Buffer.from(expectedSignature, "hex");
  if (!timingSafeEqual(provided, expected)) return false;
  return Number(payload) > Math.floor(Date.now() / 1000);
}
