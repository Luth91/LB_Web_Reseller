export const GAS_CODE_GS_TEMPLATE = `/**
 * Multi-Tenant White-Label Storefront & Reseller SaaS Backend (Code.gs)
 * Deploy as Web App: Execute as "Me", Who has access: "Anyone".
 */

function doGet(e) {
  try {
    setupSheetsIfNeeded_();
    var slug = (e && e.parameter && e.parameter.toko ? String(e.parameter.toko) : 'pusat').trim().toLowerCase();
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // Verify reseller store is active (if not 'pusat')
    var users = sheetToObjects_(ss.getSheetByName('Users'));
    if (slug !== 'pusat') {
      var owner = users.find(function (u) {
        return String(u.slug_toko).toLowerCase() === slug;
      });
      if (!owner || String(owner.is_active).toUpperCase() !== 'TRUE') {
        return jsonResponse_({ success: false, message: 'Toko "' + slug + '" tidak ditemukan atau sedang nonaktif.' });
      }
    }

    var designs = sheetToObjects_(ss.getSheetByName('StoreDesigns'));
    var design = designs.find(function (d) { return String(d.slug_toko).toLowerCase() === slug; })
      || designs.find(function (d) { return String(d.slug_toko).toLowerCase() === 'pusat'; })
      || defaultDesign_(slug);

    var categories = sheetToObjects_(ss.getSheetByName('Categories'));
    var allProducts = sheetToObjects_(ss.getSheetByName('Products'));

    // Public storefront shows SUPER_ADMIN products + that store's own products
    var visibleProducts = allProducts.filter(function (p) {
      return p.owner_role === 'SUPER_ADMIN' || String(p.owner_slug).toLowerCase() === slug;
    });

    return jsonResponse_({
      success: true,
      design: design,
      categories: categories,
      products: visibleProducts
    });
  } catch (err) {
    return jsonResponse_({ success: false, message: err.message });
  }
}

function doPost(e) {
  try {
    setupSheetsIfNeeded_();
    var body = JSON.parse(e.postData.contents || '{}');
    var action = body.action;
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'login') {
      var user = authenticate_(ss, body.email, body.pin);
      return jsonResponse_({ success: true, user: sanitizeUser_(user) });
    }

    var authUser = authenticate_(ss, body.auth && body.auth.email, body.auth && body.auth.pin);

    if (action === 'get_dashboard_data') {
      var designs = sheetToObjects_(ss.getSheetByName('StoreDesigns'));
      var design = designs.find(function (d) { return String(d.slug_toko).toLowerCase() === String(authUser.slug_toko).toLowerCase(); })
        || defaultDesign_(authUser.slug_toko);
      var categories = sheetToObjects_(ss.getSheetByName('Categories'));
      var allProducts = sheetToObjects_(ss.getSheetByName('Products'));
      var products = authUser.role === 'SUPER_ADMIN'
        ? allProducts.filter(function (p) { return p.owner_role === 'SUPER_ADMIN'; })
        : allProducts.filter(function (p) {
            return p.owner_role === 'SUPER_ADMIN' || String(p.owner_slug).toLowerCase() === String(authUser.slug_toko).toLowerCase();
          });

      var res = { success: true, design: design, categories: categories, products: products };
      if (authUser.role === 'SUPER_ADMIN') {
        res.resellers = sheetToObjects_(ss.getSheetByName('Users')).filter(function (u) {
          return u.role === 'RESELLER';
        }).map(function (u) {
          return {
            user_id: u.user_id,
            nama: u.nama,
            email: u.email,
            pin: u.pin,
            slug_toko: u.slug_toko,
            is_active: String(u.is_active).toUpperCase() === 'TRUE',
            created_at: u.created_at || ''
          };
        });
      }
      return jsonResponse_(res);
    }

    if (action === 'save_product') {
      var p = body.product || {};
      var sheet = ss.getSheetByName('Products');
      var rows = sheetToObjects_(sheet);
      if (p.prod_id) {
        var idx = rows.findIndex(function (r) { return r.prod_id === p.prod_id; });
        if (idx === -1) throw new Error('Produk tidak ditemukan.');
        var existing = rows[idx];
        if (authUser.role !== 'SUPER_ADMIN' && (existing.owner_role === 'SUPER_ADMIN' || String(existing.owner_slug).toLowerCase() !== String(authUser.slug_toko).toLowerCase())) {
          throw new Error('Tidak memiliki izin mengedit produk ini.');
        }
        var rowNum = idx + 2;
        sheet.getRange(rowNum, 4, 1, 5).setValues([[p.kategori, p.nama_produk, p.deskripsi, p.harga_tampil, p.gambar_url]]);
        return jsonResponse_({ success: true });
      } else {
        var newId = 'PRD-' + Utilities.getUuid().slice(0, 6).toUpperCase();
        sheet.appendRow([newId, authUser.role, authUser.slug_toko, p.kategori, p.nama_produk, p.deskripsi, p.harga_tampil, p.gambar_url]);
        return jsonResponse_({ success: true });
      }
    }

    if (action === 'delete_product') {
      var sheetP = ss.getSheetByName('Products');
      var rowsP = sheetToObjects_(sheetP);
      var idxP = rowsP.findIndex(function (r) { return r.prod_id === body.prod_id; });
      if (idxP === -1) throw new Error('Produk tidak ditemukan.');
      var targetP = rowsP[idxP];
      if (authUser.role !== 'SUPER_ADMIN' && (targetP.owner_role === 'SUPER_ADMIN' || String(targetP.owner_slug).toLowerCase() !== String(authUser.slug_toko).toLowerCase())) {
        throw new Error('Tidak memiliki izin menghapus produk pusat atau toko lain.');
      }
      sheetP.deleteRow(idxP + 2);
      return jsonResponse_({ success: true });
    }

    if (action === 'save_design') {
      var d = body.design || {};
      var targetSlug = authUser.role === 'SUPER_ADMIN' ? (d.slug_toko || 'pusat') : authUser.slug_toko;
      var sheetD = ss.getSheetByName('StoreDesigns');
      var rowsD = sheetToObjects_(sheetD);
      var idxD = rowsD.findIndex(function (r) { return String(r.slug_toko).toLowerCase() === String(targetSlug).toLowerCase(); });
      var values = [targetSlug, d.nama_toko, d.tagline, d.warna_utama, d.warna_aksen, d.logo_url, d.background_url, d.no_whatsapp];
      if (idxD === -1) {
        sheetD.appendRow(values);
      } else {
        sheetD.getRange(idxD + 2, 1, 1, 8).setValues([values]);
      }
      return jsonResponse_({ success: true });
    }

    if (authUser.role !== 'SUPER_ADMIN') {
      throw new Error('Akses ditolak: khusus Super Admin.');
    }

    if (action === 'save_category') {
      var c = body.category || {};
      var sheetC = ss.getSheetByName('Categories');
      var rowsC = sheetToObjects_(sheetC);
      if (c.cat_id) {
        var idxC = rowsC.findIndex(function (r) { return r.cat_id === c.cat_id; });
        if (idxC === -1) throw new Error('Kategori tidak ditemukan.');
        sheetC.getRange(idxC + 2, 2, 1, 3).setValues([[c.nama_kategori, c.ikon_kategori, c.deskripsi_singkat]]);
      } else {
        var newCatId = 'CAT-' + Utilities.getUuid().slice(0, 5).toUpperCase();
        sheetC.appendRow([newCatId, c.nama_kategori, c.ikon_kategori, c.deskripsi_singkat]);
      }
      return jsonResponse_({ success: true });
    }

    if (action === 'delete_category') {
      var sheetCat = ss.getSheetByName('Categories');
      var rowsCat = sheetToObjects_(sheetCat);
      var idxCat = rowsCat.findIndex(function (r) { return r.cat_id === body.cat_id; });
      if (idxCat !== -1) sheetCat.deleteRow(idxCat + 2);
      return jsonResponse_({ success: true });
    }

    if (action === 'save_reseller') {
      var r = body.reseller || {};
      var sheetU = ss.getSheetByName('Users');
      var rowsU = sheetToObjects_(sheetU);
      var cleanSlug = String(r.slug_toko || '').trim().toLowerCase();
      if (r.user_id) {
        var idxU = rowsU.findIndex(function (u) { return u.user_id === r.user_id; });
        if (idxU === -1) throw new Error('Reseller tidak ditemukan.');
        sheetU.getRange(idxU + 2, 2, 1, 5).setValues([[r.nama, r.email, r.pin, cleanSlug, r.is_active ? 'TRUE' : 'FALSE']]);
      } else {
        var dup = rowsU.find(function (u) { return String(u.email).toLowerCase() === String(r.email).toLowerCase() || String(u.slug_toko).toLowerCase() === cleanSlug; });
        if (dup) throw new Error('Email atau slug toko sudah terdaftar.');
        var newUid = 'USR-' + Utilities.getUuid().slice(0, 6).toUpperCase();
        sheetU.appendRow([newUid, r.nama, r.email, r.pin, cleanSlug, r.is_active ? 'TRUE' : 'FALSE', 'RESELLER', new Date().toISOString()]);
        // Ensure default StoreDesign row for new reseller
        var sheetDes = ss.getSheetByName('StoreDesigns');
        sheetDes.appendRow([cleanSlug, r.nama + ' Store', 'Solusi Produk Digital Terpercaya', '#131B2E', '#4AF626', '', '', '628120000000']);
      }
      return jsonResponse_({ success: true });
    }

    if (action === 'toggle_reseller_status') {
      var sheetUt = ss.getSheetByName('Users');
      var rowsUt = sheetToObjects_(sheetUt);
      var idxUt = rowsUt.findIndex(function (u) { return u.user_id === body.user_id; });
      if (idxUt === -1) throw new Error('Akun reseller tidak ditemukan.');
      sheetUt.getRange(idxUt + 2, 6).setValue(body.is_active ? 'TRUE' : 'FALSE');
      return jsonResponse_({ success: true });
    }

    if (action === 'delete_reseller') {
      var sheetUd = ss.getSheetByName('Users');
      var rowsUd = sheetToObjects_(sheetUd);
      var idxUd = rowsUd.findIndex(function (u) { return u.user_id === body.user_id; });
      if (idxUd !== -1) sheetUd.deleteRow(idxUd + 2);
      return jsonResponse_({ success: true });
    }

    return jsonResponse_({ success: false, message: 'Aksi tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse_({ success: false, message: err.message });
  }
}

function authenticate_(ss, email, pin) {
  var users = sheetToObjects_(ss.getSheetByName('Users'));
  var found = users.find(function (u) {
    return String(u.email).trim().toLowerCase() === String(email || '').trim().toLowerCase()
      && String(u.pin).trim() === String(pin || '').trim();
  });
  if (!found) throw new Error('Email atau PIN salah.');
  if (String(found.is_active).toUpperCase() !== 'TRUE') throw new Error('Akun Anda sedang dinonaktifkan oleh Super Admin.');
  return found;
}

function sanitizeUser_(u) {
  return {
    user_id: u.user_id,
    nama: u.nama,
    email: u.email,
    role: u.role,
    slug_toko: u.slug_toko,
    is_active: String(u.is_active).toUpperCase() === 'TRUE'
  };
}

function defaultDesign_(slug) {
  return {
    slug_toko: slug || 'pusat',
    nama_toko: 'Digital Store',
    tagline: 'Katalog Produk Digital Resmi',
    warna_utama: '#131B2E',
    warna_aksen: '#4AF626',
    logo_url: '',
    background_url: '',
    no_whatsapp: ''
  };
}

function sheetToObjects_(sheet) {
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0];
  return values.slice(1).map(function (row) {
    var obj = {};
    headers.forEach(function (h, i) { obj[h] = row[i]; });
    return obj;
  });
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function setupSheetsIfNeeded_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(ss, 'Users', ['user_id', 'nama', 'email', 'pin', 'slug_toko', 'is_active', 'role', 'created_at'], [
    ['USR-ADMIN', 'Super Admin Pusat', 'admin@pusat.id', '123456', 'pusat', 'TRUE', 'SUPER_ADMIN', new Date().toISOString()]
  ]);
  ensureSheet_(ss, 'StoreDesigns', ['slug_toko', 'nama_toko', 'tagline', 'warna_utama', 'warna_aksen', 'logo_url', 'background_url', 'no_whatsapp'], [
    ['pusat', 'Pusat Digital Store', 'Solusi Produk Digital Praktis & Terpercaya', '#131B2E', '#4AF626', '', '', '6281234567890']
  ]);
  ensureSheet_(ss, 'Categories', ['cat_id', 'nama_kategori', 'ikon_kategori', 'deskripsi_singkat'], []);
  ensureSheet_(ss, 'Products', ['prod_id', 'owner_role', 'owner_slug', 'kategori', 'nama_produk', 'deskripsi', 'harga_tampil', 'gambar_url'], []);
}

function ensureSheet_(ss, name, headers, seedRows) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    seedRows.forEach(function (r) { sheet.appendRow(r); });
  }
}
`;
