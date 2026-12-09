const SHEET_NAME = "Thuật ngữ";
const HEADERS = ["Thuật ngữ", "Tiếng Anh", "Chủ đề", "Định nghĩa", "Hiển thị", "Ví dụ thực tế (Bối cảnh Việt Nam)"];
const KEYS = ["vi", "en", "topic", "def", "show", "example"];

function output_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  return spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.insertSheet(SHEET_NAME);
}

function rows_() {
  const values = sheet_().getDataRange().getDisplayValues();
  if (values.length < 2) return [];
  return values.slice(1).filter(row => row[0] && row[0].trim()).map(row => {
    const item = {};
    KEYS.forEach((key, index) => item[key] = String(row[index] || ""));
    if (!item.show) item.show = "Hiện";
    return item;
  });
}

function doGet(event) {
  if ((event.parameter || {}).action !== "public") return output_({ error: "Action không hợp lệ." });
  return output_({ rows: rows_().filter(row => row.show !== "Ẩn") });
}

function doPost(event) {
  let body;
  try {
    body = JSON.parse(event.postData.contents);
  } catch (error) {
    return output_({ error: "JSON không hợp lệ." });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return output_({ error: "Yêu cầu không hợp lệ." });
  }
  const token = PropertiesService.getScriptProperties().getProperty("GLOSSARY_TOKEN");
  if (!token || body.token !== token) return output_({ error: "Token không hợp lệ." });
  if (body.action === "admin") return output_({ rows: rows_() });
  if (body.action !== "save" || !Array.isArray(body.rows)) {
    return output_({ error: "Yêu cầu không hợp lệ." });
  }

  const sheet = sheet_();
  const values = [HEADERS, ...body.rows.map(row => KEYS.map(key => String(row[key] || "")))];
  sheet.clearContents();
  sheet.getRange(1, 1, values.length, HEADERS.length).setValues(values);
  return output_({ ok: true, count: body.rows.length });
}
