/**
 * Clean air survey: Google Sheets receiver.
 * Paste this into Extensions → Apps Script of the Google Sheet that should
 * hold the responses, then deploy it as a Web app (see README, step 1).
 * Each submission becomes one row on the "Responses" tab. The header row is
 * written automatically from the first submission.
 */
const SHEET_NAME = 'Responses';

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

    const keys = ['received_at'].concat(Object.keys(data));
    let headers = sh.getLastColumn() > 0
      ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String)
      : [];
    if (!headers.length || !headers[0]) {
      headers = keys;
      sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
      sh.setFrozenRows(1);
    } else {
      const missing = keys.filter(function (k) { return headers.indexOf(k) < 0; });
      if (missing.length) {
        sh.getRange(1, headers.length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
        headers = headers.concat(missing);
      }
    }

    // Ignore a resend of a response that is already stored.
    const idCol = headers.indexOf('response_id') + 1;
    if (idCol > 0 && data.response_id && sh.getLastRow() > 1) {
      const found = sh.getRange(2, idCol, sh.getLastRow() - 1, 1)
        .createTextFinder(String(data.response_id)).matchEntireCell(true).findNext();
      if (found) return json_({ ok: true, duplicate: true });
    }

    data.received_at = new Date();
    const row = headers.map(function (h) { return h in data ? clean_(data[h]) : ''; });
    sh.appendRow(row);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('Survey endpoint is live. Responses go to the "' + SHEET_NAME + '" tab.');
}

// Stop typed text such as "=HYPERLINK(...)" from running as a formula.
function clean_(v) {
  if (typeof v === 'string' && /^[=+\-@]/.test(v)) return "'" + v;
  return v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
