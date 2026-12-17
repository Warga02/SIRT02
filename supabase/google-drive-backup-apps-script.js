/**
 * Google Apps Script Web App untuk menerima Backup Otomatis JSON dari Sistem RT 02.
 *
 * Cara Deploy:
 * 1. Buka https://script.google.com -> Project Baru -> Tempel kode ini.
 * 2. Klik Deploy -> New deployment -> pilih jenis "Web app".
 * 3. Execute as: "Me" | Who has access: "Anyone".
 * 4. Klik Deploy, izinkan akses Google Drive, lalu salin URL Web App (.../exec).
 * 5. Tempel URL tersebut di halaman "Pengaturan & User" -> "Sinkronisasi Backup ke Google Drive".
 */
function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var folderName = "Backup-Sistem-RT02";
    var folders = DriveApp.getFoldersByName(folderName);
    var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);

    var filename = body.filename || ("backup-sistem-rt02-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json");
    var content = typeof body.data === "string" ? body.data : JSON.stringify(body.data, null, 2);

    var file = folder.createFile(filename, content, MimeType.PLAIN_TEXT);
    return ContentService.createTextOutput(JSON.stringify({
      status: "ok",
      fileId: file.getId(),
      name: file.getName()
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
