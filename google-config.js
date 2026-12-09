export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method !== "GET") return res.status(405).json({ error: "Method không hỗ trợ" });

  const { GOOGLE_CLIENT_ID, GOOGLE_API_KEY, GOOGLE_APP_ID } = process.env;
  const configured = Boolean(GOOGLE_CLIENT_ID && GOOGLE_API_KEY && GOOGLE_APP_ID);
  return res.status(200).json({
    configured,
    clientId: GOOGLE_CLIENT_ID || null,
    apiKey: GOOGLE_API_KEY || null,
    appId: GOOGLE_APP_ID || null
  });
}
