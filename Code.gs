/**
 * LB_Web_Reseller — Google Apps Script Backend (Code.gs)
 * ======================================================
 * Arsitektur: Google Sheets sebagai Database REST JSON API + Autentikasi Peran
 *
 * Peran Pengguna:
 * 1. Super Admin: Pembuat awal akun & login Admin Toko, pengelola Master_Products & seluruh Tenants.
 * 2. Admin Toko: Mengelola produk custom, pembeli CRM, testimoni, profil brand, & password sendiri.
 *
 * Cara Setup:
 * 1. Buka Google Sheets baru, klik Ekstensi -> Apps Script.
 * 2. Tempel seluruh kode ini ke file Code.gs, lalu Simpan.
 * 3. Jalankan fungsi `setupSheets` sekali untuk membuat 5 tab & header otomatis.
 * 4. Klik Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 * 5. Salin URL Web App (.../exec) ke menu Pengaturan API di aplikasi web.
 * 6. Saat pertama kali masuk sebagai Super Admin, lakukan Aktivasi Super Admin untuk membuat email & password awal.
 */

var SHEET_SCHEMA = {
  Tenants: [
    'tenant_id',
    'slug',
    'email_owner',
    'pin_akses',
    'brand_name',
    'tagline',
    'wa_number',
    'status',
    'expired_at',
  ],
  Master_Products: [
    'prod_id',
    'kategori',
    'nama_produk',
    'ikon_url',
    'gdrive_url',
    'is_active',
  ],
  Tenant_Products: [
    'custom_id',
    'tenant_id',
    'kategori',
    'nama_produk',
    'gdrive_url',
    'harga',
  ],
  Buyers_CRM: [
    'trx_id',
    'tenant_id',
    'email_pembeli',
    'prod_id',
    'token_akses',
    'created_at',
  ],
  Testimonials: [
    'testi_id',
    'tenant_id',
    'nama_pembeli',
    'isi_testimoni',
    'tanggal',
  ],
};

var PRIMARY_KEYS = {
  Tenants: 'tenant_id',
  Master_Products: 'prod_id',
  Tenant_Products: 'custom_id',
  Buyers_CRM: 'trx_id',
  Testimonials: 'testi_id',
};

var PROP_SUPER_EMAIL = 'LB_SUPER_ADMIN_EMAIL';
var PROP_SUPER_HASH = 'LB_SUPER_ADMIN_HASH';

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEET_SCHEMA).forEach(function (name) {
    var headers = SHEET_SCHEMA[name];
    var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  });

  var tenantsSheet = ss.getSheetByName('Tenants');
  if (tenantsSheet && tenantsSheet.getLastRow() <= 1) {
    tenantsSheet.appendRow([
      'T-01',
      'demo',
      'emailanda@gmail.com',
      hashPassword('123456'),
      'Toko Digital',
      'Pusat Aset Digital',
      628123456789,
      'ACTIVE',
      '',
    ]);
  }

  var masterSheet = ss.getSheetByName('Master_Products');
  if (masterSheet && masterSheet.getLastRow() <= 1) {
    masterSheet.appendRow([
      'M-001',
      'Media Interaktif',
      'Kuis Cerdas Cermat & Spin Wheel',
      'https://cdn-icons-png.flaticon.com/128/2641/2641457.png',
      'https://sites.google.com/view/kuis-interaktif-spin/',
      true,
    ]);
    masterSheet.appendRow([
      'M-002',
      'Media Interaktif',
      'Sains dan Matematika',
      'https://cdn-icons-png.flaticon.com/128/2249/2249539.png',
      'https://sites.google.com/view/sain-mat',
      true,
    ]);
  }
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function bytesToHex(bytes) {
  return bytes
    .map(function (b) {
      var v = (b < 0 ? b + 256 : b).toString(16);
      return v.length === 1 ? '0' + v : v;
    })
    .join('');
}

function generateRandomHex(lengthBytes) {
  var seed = Utilities.getUuid() + ':' + Date.now() + ':' + Math.random();
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, seed);
  return bytesToHex(digest).slice(0, (lengthBytes || 16) * 2);
}

function hashPassword(plainPassword, existingSalt) {
  var salt = existingSalt || generateRandomHex(8);
  var raw = salt + ':' + String(plainPassword);
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    raw,
    Utilities.Charset.UTF_8
  );
  return 'sha256$' + salt + '$' + bytesToHex(digest);
}

function verifyPassword(plainPassword, storedValue) {
  var stored = String(storedValue || '').trim();
  if (!stored) return false;
  if (stored.indexOf('sha256$') === 0) {
    var parts = stored.split('$');
    if (parts.length !== 3) return false;
    var candidate = hashPassword(plainPassword, parts[1]);
    return candidate === stored;
  }
  return String(plainPassword) === stored;
}

function createSessionToken(sessionObj) {
  var token = generateRandomHex(24);
  var cache = CacheService.getScriptCache();
  cache.put('LB_SESS_' + token, JSON.stringify(sessionObj), 21600); // 6 jam
  return token;
}

function getSessionFromToken(token) {
  if (!token) return null;
  var cache = CacheService.getScriptCache();
  var raw = cache.get('LB_SESS_' + String(token));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (err) {
    return null;
  }
}

function isSuperAdminConfigured() {
  var props = PropertiesService.getScriptProperties();
  return Boolean(props.getProperty(PROP_SUPER_HASH));
}

function ensureSheet(ss, sheetName) {
  if (!SHEET_SCHEMA[sheetName]) {
    throw new Error('Nama tab tidak valid: ' + sheetName);
  }
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    var headers = SHEET_SCHEMA[sheetName];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function readSheetRows(ss, sheetName, maskSensitive) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  var rawValues = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var sheetHeaders = rawValues[0].map(function (h) {
    return String(h || '').trim();
  });
  var expectedHeaders = SHEET_SCHEMA[sheetName];
  var rows = [];

  for (var r = 1; r < rawValues.length; r++) {
    var rowArr = rawValues[r];
    var isBlank = rowArr.every(function (cell) {
      return cell === '' || cell === null || typeof cell === 'undefined';
    });
    if (isBlank) continue;

    var obj = {};
    expectedHeaders.forEach(function (key) {
      obj[key] = '';
    });

    for (var c = 0; c < sheetHeaders.length; c++) {
      var colName = sheetHeaders[c];
      if (!colName) continue;
      var val = rowArr[c];
      if (colName === 'pin_akses' && maskSensitive) {
        obj[colName] = val ? '******' : '';
      } else if (val instanceof Date) {
        obj[colName] = Utilities.formatDate(
          val,
          Session.getScriptTimeZone() || 'Asia/Jakarta',
          'yyyy-MM-dd'
        );
      } else if (colName === 'is_active') {
        if (typeof val === 'boolean') {
          obj[colName] = val;
        } else {
          var normalized = String(val).trim().toLowerCase();
          obj[colName] =
            normalized === 'true' || normalized === '1' || normalized === 'yes';
        }
      } else {
        obj[colName] = val === null || typeof val === 'undefined' ? '' : val;
      }
    }
    obj._rowIndex = r + 1;
    rows.push(obj);
  }

  return rows;
}

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = params.action || 'getAllData';

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        message: 'LB_Web_Reseller Apps Script aktif.',
        superAdminConfigured: isSuperAdminConfigured(),
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'authStatus') {
      return jsonResponse({
        ok: true,
        superAdminConfigured: isSuperAdminConfigured(),
      });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    return jsonResponse({
      Tenants: readSheetRows(ss, 'Tenants', true),
      Master_Products: readSheetRows(ss, 'Master_Products', false),
      Tenant_Products: readSheetRows(ss, 'Tenant_Products', false),
      Buyers_CRM: readSheetRows(ss, 'Buyers_CRM', false),
      Testimonials: readSheetRows(ss, 'Testimonials', false),
      _auth: {
        superAdminConfigured: isSuperAdminConfigured(),
      },
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function resolveTargetRowIndex(sheet, sheetName, rowIndex, data) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;

  var pkColName = PRIMARY_KEYS[sheetName];
  var headers = sheet
    .getRange(1, 1, 1, sheet.getLastColumn())
    .getValues()[0]
    .map(function (h) {
      return String(h || '').trim();
    });
  var pkColIndex = headers.indexOf(pkColName);

  var parsedIdx = Number(rowIndex);
  if (!isNaN(parsedIdx) && parsedIdx >= 2 && parsedIdx <= lastRow) {
    if (
      pkColIndex === -1 ||
      !data ||
      !data[pkColName] ||
      String(sheet.getRange(parsedIdx, pkColIndex + 1).getValue()) ===
        String(data[pkColName])
    ) {
      return parsedIdx;
    }
  }

  if (pkColIndex !== -1 && data && data[pkColName]) {
    var targetId = String(data[pkColName]).trim();
    var ids = sheet.getRange(2, pkColIndex + 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === targetId) {
        return i + 2;
      }
    }
  }

  return -1;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return jsonResponse({
      ok: false,
      error: 'Server sedang sibuk. Silakan coba lagi.',
    });
  }

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Payload POST kosong.' });
    }

    var body = JSON.parse(e.postData.contents);
    var action = String(body.action || '').trim();
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // 1. Setup Awal Super Admin (Hanya bisa 1x jika belum ada)
    if (action === 'claimSuperAdmin') {
      if (isSuperAdminConfigured()) {
        return jsonResponse({
          ok: false,
          error: 'Super Admin sudah dikonfigurasi. Silakan login.',
        });
      }
      var claimEmail = String(body.email || '').trim().toLowerCase();
      var claimPassword = String(body.password || '');
      if (!claimEmail || claimPassword.length < 6) {
        return jsonResponse({
          ok: false,
          error: 'Email wajib diisi dan password minimal 6 karakter.',
        });
      }
      var props = PropertiesService.getScriptProperties();
      props.setProperty(PROP_SUPER_EMAIL, claimEmail);
      props.setProperty(PROP_SUPER_HASH, hashPassword(claimPassword));

      var claimSess = { role: 'super_admin', email: claimEmail };
      return jsonResponse({
        ok: true,
        sessionToken: createSessionToken(claimSess),
        role: 'super_admin',
        email: claimEmail,
      });
    }

    // 2. Login Super Admin
    if (action === 'loginSuperAdmin') {
      var propsLogin = PropertiesService.getScriptProperties();
      var storedEmail = String(propsLogin.getProperty(PROP_SUPER_EMAIL) || '').toLowerCase();
      var storedHash = propsLogin.getProperty(PROP_SUPER_HASH);
      if (!storedHash) {
        return jsonResponse({
          ok: false,
          error: 'Akun Super Admin belum diaktivasi.',
        });
      }
      var inputEmail = String(body.email || '').trim().toLowerCase();
      var inputPassword = String(body.password || '');
      if (inputEmail !== storedEmail || !verifyPassword(inputPassword, storedHash)) {
        return jsonResponse({
          ok: false,
          error: 'Email atau password Super Admin salah.',
        });
      }
      var superSess = { role: 'super_admin', email: storedEmail };
      return jsonResponse({
        ok: true,
        sessionToken: createSessionToken(superSess),
        role: 'super_admin',
        email: storedEmail,
      });
    }

    // 3. Ubah Password Super Admin
    if (action === 'changeSuperAdminPassword') {
      var superSession = getSessionFromToken(body.sessionToken);
      if (!superSession || superSession.role !== 'super_admin') {
        return jsonResponse({ ok: false, error: 'Sesi Super Admin tidak valid.' });
      }
      var propsChange = PropertiesService.getScriptProperties();
      var curHash = propsChange.getProperty(PROP_SUPER_HASH);
      if (!verifyPassword(String(body.currentPassword || ''), curHash)) {
        return jsonResponse({ ok: false, error: 'Password saat ini tidak sesuai.' });
      }
      var newSuperPass = String(body.newPassword || '');
      if (newSuperPass.length < 6) {
        return jsonResponse({ ok: false, error: 'Password baru minimal 6 karakter.' });
      }
      propsChange.setProperty(PROP_SUPER_HASH, hashPassword(newSuperPass));
      return jsonResponse({ ok: true, message: 'Password Super Admin berhasil diperbarui.' });
    }

    // 4. Login Admin Toko (berdasarkan slug atau email_owner + pin_akses/password)
    if (action === 'loginTenantAdmin') {
      var identifier = String(body.identifier || '').trim().toLowerCase();
      var tenantPass = String(body.password || '');
      if (!identifier || !tenantPass) {
        return jsonResponse({
          ok: false,
          error: 'Slug/Email dan password wajib diisi.',
        });
      }
      var tenants = readSheetRows(ss, 'Tenants', false);
      var matchedTenant = null;
      for (var t = 0; t < tenants.length; t++) {
        var row = tenants[t];
        var slugMatch = String(row.slug || '').trim().toLowerCase() === identifier;
        var emailMatch = String(row.email_owner || '').trim().toLowerCase() === identifier;
        if (slugMatch || emailMatch) {
          matchedTenant = row;
          break;
        }
      }
      if (!matchedTenant) {
        return jsonResponse({ ok: false, error: 'Akun toko tidak ditemukan.' });
      }
      if (String(matchedTenant.status || '').toUpperCase() === 'INACTIVE') {
        return jsonResponse({
          ok: false,
          error: 'Status toko sedang nonaktif. Hubungi Super Admin.',
        });
      }
      if (!verifyPassword(tenantPass, matchedTenant.pin_akses)) {
        return jsonResponse({ ok: false, error: 'Password / PIN akses salah.' });
      }

      var tenantSess = {
        role: 'tenant_admin',
        tenant_id: matchedTenant.tenant_id,
        email: matchedTenant.email_owner,
      };
      return jsonResponse({
        ok: true,
        sessionToken: createSessionToken(tenantSess),
        role: 'tenant_admin',
        tenant_id: matchedTenant.tenant_id,
        email: matchedTenant.email_owner,
        brand_name: matchedTenant.brand_name,
      });
    }

    // 5. Ubah Password Admin Toko Sendiri
    if (action === 'changeTenantPassword') {
      var sess = getSessionFromToken(body.sessionToken);
      var targetTenantId = String(body.tenant_id || '');
      if (
        !sess ||
        (sess.role !== 'super_admin' &&
          !(sess.role === 'tenant_admin' && sess.tenant_id === targetTenantId))
      ) {
        return jsonResponse({ ok: false, error: 'Akses ditolak untuk mengubah password toko.' });
      }

      var newTenantPass = String(body.newPassword || '');
      if (newTenantPass.length < 4) {
        return jsonResponse({ ok: false, error: 'Password baru minimal 4 karakter.' });
      }

      var tSheet = ensureSheet(ss, 'Tenants');
      var tRows = readSheetRows(ss, 'Tenants', false);
      var targetRowObj = null;
      for (var i = 0; i < tRows.length; i++) {
        if (String(tRows[i].tenant_id) === targetTenantId) {
          targetRowObj = tRows[i];
          break;
        }
      }
      if (!targetRowObj) {
        return jsonResponse({ ok: false, error: 'Toko tidak ditemukan.' });
      }

      if (sess.role === 'tenant_admin') {
        if (!verifyPassword(String(body.currentPassword || ''), targetRowObj.pin_akses)) {
          return jsonResponse({ ok: false, error: 'Password saat ini salah.' });
        }
      }

      var tHeaders = tSheet
        .getRange(1, 1, 1, tSheet.getLastColumn())
        .getValues()[0]
        .map(function (h) {
          return String(h || '').trim();
        });
      var pinColIdx = tHeaders.indexOf('pin_akses');
      if (pinColIdx === -1) {
        return jsonResponse({ ok: false, error: 'Kolom pin_akses tidak ditemukan.' });
      }

      tSheet
        .getRange(targetRowObj._rowIndex, pinColIdx + 1)
        .setValue(hashPassword(newTenantPass));
      return jsonResponse({ ok: true, message: 'Password toko berhasil diubah.' });
    }

    // 6. Operasi CRUD Standar (create / update / delete) dengan Verifikasi Sesi & Otorisasi Peran
    var actionLower = action.toLowerCase();
    var sheetName = String(body.sheet || '');
    var data = body.data || {};
    var rowIndex = body._rowIndex || data._rowIndex;

    if (!SHEET_SCHEMA[sheetName]) {
      return jsonResponse({ ok: false, error: 'Tab sheet tidak dikenal: ' + sheetName });
    }

    var activeSession = getSessionFromToken(body.sessionToken);
    if (!activeSession) {
      return jsonResponse({
        ok: false,
        error: 'Sesi login telah berakhir atau tidak valid. Silakan login kembali.',
      });
    }

    // Pembatasan otorisasi Admin Toko:
    if (activeSession.role === 'tenant_admin') {
      if (sheetName === 'Master_Products') {
        return jsonResponse({
          ok: false,
          error: 'Hanya Super Admin yang dapat mengubah Master_Products.',
        });
      }
      if (sheetName === 'Tenants') {
        if (actionLower !== 'update' || String(data.tenant_id) !== String(activeSession.tenant_id)) {
          return jsonResponse({
            ok: false,
            error: 'Admin Toko hanya dapat memperbarui profil tokonya sendiri.',
          });
        }
      } else {
        if (String(data.tenant_id) !== String(activeSession.tenant_id)) {
          return jsonResponse({
            ok: false,
            error: 'Admin Toko hanya dapat mengelola data milik tokonya sendiri.',
          });
        }
      }
    }

    var sheet = ensureSheet(ss, sheetName);
    var schemaHeaders = SHEET_SCHEMA[sheetName];
    var lastCol = Math.max(sheet.getLastColumn(), schemaHeaders.length);
    var currentHeaders = sheet
      .getRange(1, 1, 1, lastCol)
      .getValues()[0]
      .map(function (h) {
        return String(h || '').trim();
      });
    var activeHeaders = currentHeaders.some(function (h) {
      return h !== '';
    })
      ? currentHeaders
      : schemaHeaders;

    if (actionLower === 'create') {
      var newRow = activeHeaders.map(function (col) {
        if (!col) return '';
        var val = data[col];
        if (col === 'is_active') return Boolean(val);
        if (col === 'pin_akses' && sheetName === 'Tenants') {
          var plain = String(val || '').trim();
          if (!plain || plain === '******') return '';
          return plain.indexOf('sha256$') === 0 ? plain : hashPassword(plain);
        }
        return val === null || typeof val === 'undefined' ? '' : val;
      });
      sheet.appendRow(newRow);
      return jsonResponse({
        ok: true,
        action: 'create',
        sheet: sheetName,
        _rowIndex: sheet.getLastRow(),
        data: data,
      });
    }

    if (actionLower === 'update') {
      var targetRow = resolveTargetRowIndex(sheet, sheetName, rowIndex, data);
      if (targetRow === -1) {
        return jsonResponse({ ok: false, error: 'Baris tidak ditemukan di ' + sheetName });
      }
      var existingRow = sheet
        .getRange(targetRow, 1, 1, activeHeaders.length)
        .getValues()[0];

      var updatedRow = activeHeaders.map(function (col, idx) {
        if (!col) return existingRow[idx];
        if (Object.prototype.hasOwnProperty.call(data, col)) {
          if (col === 'is_active') return Boolean(data[col]);
          if (col === 'pin_akses' && sheetName === 'Tenants') {
            var nextPin = String(data[col] || '').trim();
            if (!nextPin || nextPin === '******') return existingRow[idx];
            return nextPin.indexOf('sha256$') === 0 ? nextPin : hashPassword(nextPin);
          }
          return data[col] === null || typeof data[col] === 'undefined' ? '' : data[col];
        }
        return existingRow[idx];
      });
      sheet.getRange(targetRow, 1, 1, activeHeaders.length).setValues([updatedRow]);
      return jsonResponse({
        ok: true,
        action: 'update',
        sheet: sheetName,
        _rowIndex: targetRow,
        data: data,
      });
    }

    if (actionLower === 'delete') {
      var deleteRowIdx = resolveTargetRowIndex(sheet, sheetName, rowIndex, data);
      if (deleteRowIdx === -1) {
        return jsonResponse({ ok: false, error: 'Baris tidak ditemukan di ' + sheetName });
      }
      sheet.deleteRow(deleteRowIdx);
      return jsonResponse({
        ok: true,
        action: 'delete',
        sheet: sheetName,
        _rowIndex: deleteRowIdx,
      });
    }

    return jsonResponse({ ok: false, error: 'Aksi tidak didukung: ' + action });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  } finally {
    lock.releaseLock();
  }
}
