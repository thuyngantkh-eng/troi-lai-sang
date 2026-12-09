import fs from "node:fs";

const required = ["index.html", "admin.html", "glossary-admin.html", "glossary.json", "vercel.json"];
for (const file of required) {
  if (!fs.existsSync(file)) throw new Error(`Missing ${file}`);
}
const html = fs.readFileSync("index.html", "utf8");
if (!html.includes("<title>") || !html.includes('id="toc"')) {
  throw new Error("Glossary page markup missing");
}
const glossary = JSON.parse(fs.readFileSync("glossary.json", "utf8"));
if (!Array.isArray(glossary.rows) || glossary.rows.length === 0) {
  throw new Error("Glossary rows missing");
}
fs.mkdirSync("public", { recursive: true });
fs.copyFileSync("index.html", "public/index.html");
fs.copyFileSync("admin.html", "public/admin.html");
fs.copyFileSync("glossary-admin.html", "public/glossary-admin.html");
fs.copyFileSync("glossary.json", "public/glossary.json");
console.log(`Static glossary site verified (${glossary.rows.length} terms and admin page)`);
