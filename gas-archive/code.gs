/**
 * ============================================================================
 * PEMPEK AYUK UMI ASLI PALEMBANG PREMIUM
 * File: code.gs
 * Deskripsi: Backend Controller Google Apps Script (CRUD, Order, Pagination, Filter)
 * Standar: ZettBOT v4.2
 *   - Index-based column mapping (kebal perubahan label header)
 *   - getDisplayValues() (bebas distorsi timezone & angka 0 depan WA)
 *   - LockService + MAX+1 sequential ID generator
 *   - SpreadsheetApp.flush() di setiap operasi tulis
 * ============================================================================
 */

var APP_TZ = 'Asia/Jakarta';
var SHEET_NAMES = {
  MENU: 'MenuPempek',
  ORDERS: 'Orders',
  CONFIG: 'StoreConfig'
};

var COL_MENU = {
  ID: 0,
  NAMA: 1,
  KATEGORI: 2,
  HARGA: 3,
  SATUAN: 4,
  DESKRIPSI: 5,
  FOTO_URL: 6,
  OPSI_VARIAN: 7,
  STATUS_STOK: 8,
  BADGE_PROMO: 9
};

var COL_ORDER = {
  ID: 0,
  WAKTU: 1,
  NAMA: 2,
  NO_WA: 3,
  DETAIL_JSON: 4,
  RINGKASAN: 5,
  TOTAL_ITEM: 6,
  SUBTOTAL: 7,
  ONGKIR: 8,
  TOTAL_BAYAR: 9,
  METODE_KIRIM: 10,
  ALAMAT: 11,
  METODE_BAYAR: 12,
  CATATAN: 13,
  STATUS: 14
};

var COL_CONFIG = {
  KEY: 0,
  VALUE: 1,
  KET: 2
};

var ALLOWED_STATUSES = [
  'Menunggu Konfirmasi',
  'Sedang Dipacking/Digoreng',
  'Dikirim',
  'Selesai',
  'Dibatalkan'
];

/**
 * Entry point Web App Google Apps Script.
 */
function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('Pempek Ayuk Umi Asli Palembang Premium')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Helper: ambil sheet atau auto-inisialisasi jika belum ada.
 */
function getSheetSafe_(sheetName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    if (typeof setupDatabase === 'function') {
      setupDatabase();
      sheet = ss.getSheetByName(sheetName);
    }
  }
  if (!sheet) {
    throw new Error('Sheet "' + sheetName + '" tidak ditemukan. Jalankan setupDatabase() di setup.gs terlebih dahulu.');
  }
  return sheet;
}

/**
 * Helper: konversi angka display string menjadi number aman.
 */
function parseNumberSafe_(val) {
  if (typeof val === 'number') {
    return isNaN(val) ? 0 : val;
  }
  var cleaned = String(val || '0').replace(/[^0-9.-]/g, '');
  var num = Number(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Helper: membaca seluruh StoreConfig sebagai map key -> value.
 */
function readConfigMap_() {
  var sheet = getSheetSafe_(SHEET_NAMES.CONFIG);
  var lastRow = sheet.getLastRow();
  var map = {
    STORE_NAME: 'Pempek Ayuk Umi Asli Palembang Premium',
    ADMIN_WA: '6281234567890',
    ADMIN_PIN: '123456',
    ONGKIR_AMBIL: '0',
    ONGKIR_INSTAN: '15000',
    ONGKIR_EKSPEDISI: '35000',
    STORE_ADDRESS: 'Dapur Pempek Ayuk Umi, Palembang',
    BANK_INFO: 'Transfer Bank / QRIS saat konfirmasi WA'
  };
  if (lastRow <= 1) {
    return map;
  }
  var rows = sheet.getRange(2, 1, lastRow - 1, 3).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var k = String(rows[i][COL_CONFIG.KEY] || '').trim();
    if (k) {
      map[k] = String(rows[i][COL_CONFIG.VALUE] || '').trim();
    }
  }
  return map;
}

/**
 * Mengembalikan konfigurasi publik toko ke frontend (tanpa mengekspos ADMIN_PIN).
 */
function getStoreConfig() {
  try {
    var cfg = readConfigMap_();
    return {
      success: true,
      config: {
        storeName: cfg.STORE_NAME,
        adminWa: cfg.ADMIN_WA,
        storeAddress: cfg.STORE_ADDRESS,
        bankInfo: cfg.BANK_INFO,
        ongkir: {
          ambil: parseNumberSafe_(cfg.ONGKIR_AMBIL),
          instan: parseNumberSafe_(cfg.ONGKIR_INSTAN),
          ekspedisi: parseNumberSafe_(cfg.ONGKIR_EKSPEDISI)
        }
      }
    };
  } catch (err) {
    return { success: false, message: 'Gagal memuat konfigurasi: ' + err.message };
  }
}

/**
 * Verifikasi PIN Admin tanpa mengirimkan PIN asli ke klien.
 */
function verifyAdminPin(pinInput) {
  try {
    var cfg = readConfigMap_();
    var expected = String(cfg.ADMIN_PIN || '123456').trim();
    var actual = String(pinInput || '').trim();
    if (actual === expected && actual.length > 0) {
      return { success: true, message: 'Akses Admin diterima.' };
    }
    return { success: false, message: 'PIN Admin tidak sesuai. Silakan coba lagi.' };
  } catch (err) {
    return { success: false, message: 'Terjadi kesalahan verifikasi: ' + err.message };
  }
}

/**
 * Mengambil katalog menu dengan Server-Side Filtering & Pagination.
 * Parameter: { category, search, limit, offset, includeOutOfStock }
 */
function getMenuCatalog(params) {
  try {
    var p = params || {};
    var category = String(p.category || 'Semua Menu').trim();
    var search = String(p.search || '').trim().toLowerCase();
    var limit = Math.max(1, Math.min(100, parseNumberSafe_(p.limit) || 12));
    var offset = Math.max(0, parseNumberSafe_(p.offset) || 0);
    var includeOutOfStock = p.includeOutOfStock !== false;

    var sheet = getSheetSafe_(SHEET_NAMES.MENU);
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return {
        success: true,
        items: [],
        total: 0,
        hasMore: false,
        categories: ['Semua Menu']
      };
    }

    var rows = sheet.getRange(2, 1, lastRow - 1, 10).getDisplayValues();
    var filtered = [];
    var catSet = {};
    var categories = ['Semua Menu'];

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var id = String(r[COL_MENU.ID] || '').trim();
      if (!id) continue;

      var cat = String(r[COL_MENU.KATEGORI] || 'Lainnya').trim();
      if (!catSet[cat]) {
        catSet[cat] = true;
        categories.push(cat);
      }

      var statusStok = String(r[COL_MENU.STATUS_STOK] || 'Tersedia').trim();
      if (!includeOutOfStock && statusStok.toLowerCase() === 'habis') {
        continue;
      }

      if (category && category !== 'Semua Menu' && cat.toLowerCase() !== category.toLowerCase()) {
        continue;
      }

      var nama = String(r[COL_MENU.NAMA] || '').trim();
      var deskripsi = String(r[COL_MENU.DESKRIPSI] || '').trim();
      var badge = String(r[COL_MENU.BADGE_PROMO] || '').trim();

      if (search) {
        var haystack = (id + ' ' + nama + ' ' + cat + ' ' + deskripsi + ' ' + badge).toLowerCase();
        if (haystack.indexOf(search) === -1) {
          continue;
        }
      }

      var varianRaw = String(r[COL_MENU.OPSI_VARIAN] || 'Goreng Matang,Frozen Vacuum');
      var varianList = [];
      var parts = varianRaw.split(',');
      for (var v = 0; v < parts.length; v++) {
        var trimmed = parts[v].trim();
        if (trimmed) varianList.push(trimmed);
      }
      if (varianList.length === 0) {
        varianList = ['Goreng Matang', 'Frozen Vacuum'];
      }

      filtered.push({
        menuId: id,
        nama: nama,
        kategori: cat,
        harga: parseNumberSafe_(r[COL_MENU.HARGA]),
        satuan: String(r[COL_MENU.SATUAN] || 'pcs').trim(),
        deskripsi: deskripsi,
        fotoUrl: String(r[COL_MENU.FOTO_URL] || '').trim(),
        opsiVarian: varianList,
        opsiVarianRaw: varianRaw,
        statusStok: statusStok,
        badgePromo: badge
      });
    }

    var total = filtered.length;
    var paged = filtered.slice(offset, offset + limit);

    return {
      success: true,
      items: paged,
      total: total,
      hasMore: (offset + paged.length) < total,
      categories: categories
    };
  } catch (err) {
    return { success: false, message: 'Gagal memuat katalog menu: ' + err.message };
  }
}

/**
 * Generator Order_ID sekuensial harian: ORD-YYYYMMDD-0001 (MAX + 1).
 * Wajib dipanggil di dalam LockService.
 */
function generateNextOrderId_(ordersSheet) {
  var dateKey = Utilities.formatDate(new Date(), APP_TZ, 'yyyyMMdd');
  var prefix = 'ORD-' + dateKey + '-';
  var maxSeq = 0;
  var lastRow = ordersSheet.getLastRow();

  if (lastRow > 1) {
    var ids = ordersSheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (var i = 0; i < ids.length; i++) {
      var id = String(ids[i][0] || '').trim();
      if (id.indexOf(prefix) === 0) {
        var seqStr = id.substring(prefix.length);
        var seq = parseInt(seqStr, 10);
        if (!isNaN(seq) && seq > maxSeq) {
          maxSeq = seq;
        }
      }
    }
  }

  var nextNum = String(maxSeq + 1);
  while (nextNum.length < 4) {
    nextNum = '0' + nextNum;
  }
  return prefix + nextNum;
}

/**
 * Generator Menu_ID sekuensial: MNU-0001 (MAX + 1).
 * Wajib dipanggil di dalam LockService.
 */
function generateNextMenuId_(menuSheet) {
  var prefix = 'MNU-';
  var maxSeq = 0;
  var lastRow = menuSheet.getLastRow();

  if (lastRow > 1) {
    var ids = menuSheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (var i = 0; i < ids.length; i++) {
      var id = String(ids[i][0] || '').trim();
      if (id.indexOf(prefix) === 0) {
        var seq = parseInt(id.substring(prefix.length), 10);
        if (!isNaN(seq) && seq > maxSeq) {
          maxSeq = seq;
        }
      }
    }
  }

  var nextNum = String(maxSeq + 1);
  while (nextNum.length < 4) {
    nextNum = '0' + nextNum;
  }
  return prefix + nextNum;
}

/**
 * Menghitung ongkir dari StoreConfig berdasarkan metode kirim.
 */
function resolveOngkir_(metodeKirim, cfg) {
  var m = String(metodeKirim || '').toLowerCase();
  if (m.indexOf('ambil') !== -1) {
    return parseNumberSafe_(cfg.ONGKIR_AMBIL);
  }
  if (m.indexOf('ekspedisi') !== -1 || m.indexOf('luar kota') !== -1) {
    return parseNumberSafe_(cfg.ONGKIR_EKSPEDISI);
  }
  return parseNumberSafe_(cfg.ONGKIR_INSTAN);
}

/**
 * Membuat pesanan baru dengan validasi harga di sisi server, LockService & flush().
 */
function createOrder(payload) {
  var lock = LockService.getScriptLock();
  try {
    if (!payload || typeof payload !== 'object') {
      return { success: false, message: 'Data pesanan tidak valid.' };
    }

    var nama = String(payload.nama || '').trim();
    var noWa = String(payload.noWa || '').trim().replace(/[^0-9+]/g, '');
    var metodeKirim = String(payload.metodeKirim || '').trim();
    var alamat = String(payload.alamat || '').trim();
    var metodeBayar = String(payload.metodeBayar || '').trim();
    var catatan = String(payload.catatan || '').trim();
    var rawItems = payload.items;

    if (!nama || nama.length < 2) {
      return { success: false, message: 'Nama pemesan wajib diisi minimal 2 karakter.' };
    }
    if (!noWa || noWa.length < 9) {
      return { success: false, message: 'Nomor WhatsApp aktif wajib diisi dengan benar.' };
    }
    if (!metodeKirim) {
      return { success: false, message: 'Pilih metode pengiriman terlebih dahulu.' };
    }
    if (metodeKirim.toLowerCase().indexOf('ambil') === -1 && alamat.length < 5) {
      return { success: false, message: 'Alamat pengiriman lengkap wajib diisi.' };
    }
    if (!metodeBayar) {
      return { success: false, message: 'Pilih metode pembayaran terlebih dahulu.' };
    }
    if (!rawItems || !Array.isArray(rawItems) || rawItems.length === 0) {
      return { success: false, message: 'Keranjang belanja masih kosong.' };
    }

    lock.waitLock(15000);

    var menuSheet = getSheetSafe_(SHEET_NAMES.MENU);
    var ordersSheet = getSheetSafe_(SHEET_NAMES.ORDERS);
    var cfg = readConfigMap_();

    // Bangun peta harga & stok resmi dari Google Sheets
    var menuMap = {};
    var menuLastRow = menuSheet.getLastRow();
    if (menuLastRow > 1) {
      var menuRows = menuSheet.getRange(2, 1, menuLastRow - 1, 10).getDisplayValues();
      for (var i = 0; i < menuRows.length; i++) {
        var r = menuRows[i];
        var mid = String(r[COL_MENU.ID] || '').trim();
        if (mid) {
          menuMap[mid] = {
            nama: String(r[COL_MENU.NAMA] || '').trim(),
            harga: parseNumberSafe_(r[COL_MENU.HARGA]),
            statusStok: String(r[COL_MENU.STATUS_STOK] || 'Tersedia').trim()
          };
        }
      }
    }

    var verifiedItems = [];
    var summaryParts = [];
    var totalItem = 0;
    var subtotal = 0;

    for (var j = 0; j < rawItems.length; j++) {
      var it = rawItems[j];
      var menuId = String(it.menuId || '').trim();
      var qty = Math.max(1, parseInt(it.qty, 10) || 1);
      var varian = String(it.varian || 'Goreng Matang').trim();
      var cuko = String(it.cuko || 'Cuko Pedas Mantap').trim();
      var itemNote = String(it.catatan || '').trim();

      var ref = menuMap[menuId];
      if (!ref) {
        return { success: false, message: 'Menu ' + menuId + ' tidak ditemukan di katalog.' };
      }
      if (ref.statusStok.toLowerCase() === 'habis') {
        return { success: false, message: 'Maaf, stok "' + ref.nama + '" sedang habis.' };
      }

      var lineTotal = ref.harga * qty;
      totalItem += qty;
      subtotal += lineTotal;

      verifiedItems.push({
        menuId: menuId,
        nama: ref.nama,
        harga: ref.harga,
        qty: qty,
        varian: varian,
        cuko: cuko,
        catatan: itemNote,
        lineTotal: lineTotal
      });

      var partText = qty + 'x ' + ref.nama + ' (' + varian + ', ' + cuko + ')';
      if (itemNote) {
        partText += ' [' + itemNote + ']';
      }
      summaryParts.push(partText);
    }

    var ongkir = resolveOngkir_(metodeKirim, cfg);
    var totalBayar = subtotal + ongkir;
    var orderId = generateNextOrderId_(ordersSheet);
    var waktuOrder = Utilities.formatDate(new Date(), APP_TZ, 'dd/MM/yyyy HH:mm:ss');
    var ringkasan = summaryParts.join('; ');
    var statusAwal = 'Menunggu Konfirmasi';

    var rowData = [
      orderId,
      waktuOrder,
      nama,
      "'" + noWa,
      JSON.stringify(verifiedItems),
      ringkasan,
      totalItem,
      subtotal,
      ongkir,
      totalBayar,
      metodeKirim,
      alamat || cfg.STORE_ADDRESS,
      metodeBayar,
      catatan,
      statusAwal
    ];

    ordersSheet.appendRow(rowData);
    SpreadsheetApp.flush();

    return {
      success: true,
      message: 'Pesanan berhasil dibuat!',
      order: {
        orderId: orderId,
        waktuOrder: waktuOrder,
        nama: nama,
        noWa: noWa,
        items: verifiedItems,
        ringkasan: ringkasan,
        totalItem: totalItem,
        subtotal: subtotal,
        ongkir: ongkir,
        totalBayar: totalBayar,
        metodeKirim: metodeKirim,
        alamat: alamat || cfg.STORE_ADDRESS,
        metodeBayar: metodeBayar,
        catatan: catatan,
        statusOrder: statusAwal
      }
    };
  } catch (err) {
    return { success: false, message: 'Gagal menyimpan pesanan: ' + err.message };
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}

/**
 * Helper: parsing satu baris Orders menjadi objek terstruktur.
 */
function mapOrderRow_(r) {
  var items = [];
  try {
    items = JSON.parse(String(r[COL_ORDER.DETAIL_JSON] || '[]'));
  } catch (e) {
    items = [];
  }
  return {
    orderId: String(r[COL_ORDER.ID] || '').trim(),
    waktuOrder: String(r[COL_ORDER.WAKTU] || '').trim(),
    nama: String(r[COL_ORDER.NAMA] || '').trim(),
    noWa: String(r[COL_ORDER.NO_WA] || '').replace(/^'/, '').trim(),
    items: items,
    ringkasan: String(r[COL_ORDER.RINGKASAN] || '').trim(),
    totalItem: parseNumberSafe_(r[COL_ORDER.TOTAL_ITEM]),
    subtotal: parseNumberSafe_(r[COL_ORDER.SUBTOTAL]),
    ongkir: parseNumberSafe_(r[COL_ORDER.ONGKIR]),
    totalBayar: parseNumberSafe_(r[COL_ORDER.TOTAL_BAYAR]),
    metodeKirim: String(r[COL_ORDER.METODE_KIRIM] || '').trim(),
    alamat: String(r[COL_ORDER.ALAMAT] || '').trim(),
    metodeBayar: String(r[COL_ORDER.METODE_BAYAR] || '').trim(),
    catatan: String(r[COL_ORDER.CATATAN] || '').trim(),
    statusOrder: String(r[COL_ORDER.STATUS] || 'Menunggu Konfirmasi').trim()
  };
}

/**
 * Melacak pesanan pelanggan berdasarkan Order_ID atau Nomor WhatsApp (batch in-memory).
 */
function trackOrder(query) {
  try {
    var q = String(query || '').trim();
    if (!q || q.length < 4) {
      return { success: false, message: 'Masukkan Nomor Order (contoh: ORD-...) atau Nomor WhatsApp minimal 4 digit.' };
    }

    var qLower = q.toLowerCase();
    var qDigits = q.replace(/[^0-9]/g, '');

    var sheet = getSheetSafe_(SHEET_NAMES.ORDERS);
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return { success: true, orders: [] };
    }

    var rows = sheet.getRange(2, 1, lastRow - 1, 15).getDisplayValues();
    var matches = [];

    // Iterasi dari paling baru ke paling lama
    for (var i = rows.length - 1; i >= 0; i--) {
      var r = rows[i];
      var oid = String(r[COL_ORDER.ID] || '').trim();
      var wa = String(r[COL_ORDER.NO_WA] || '').replace(/^'/, '').replace(/[^0-9]/g, '');

      var matchId = oid.toLowerCase() === qLower || oid.toLowerCase().indexOf(qLower) !== -1;
      var matchWa = qDigits.length >= 6 && wa && wa.indexOf(qDigits) !== -1;

      if (matchId || matchWa) {
        matches.push(mapOrderRow_(r));
        if (matches.length >= 10) break;
      }
    }

    return {
      success: true,
      orders: matches
    };
  } catch (err) {
    return { success: false, message: 'Gagal melacak pesanan: ' + err.message };
  }
}

/**
 * Mengambil daftar pesanan untuk Panel Admin dengan Pagination, Filter Status & Search di Backend.
 * Sekaligus mengembalikan metrik ringkasan harian agar efisien (1x round-trip).
 */
function getOrdersAdmin(pinInput, params) {
  try {
    var auth = verifyAdminPin(pinInput);
    if (!auth.success) {
      return { success: false, message: auth.message, unauthorized: true };
    }

    var p = params || {};
    var search = String(p.search || '').trim().toLowerCase();
    var statusFilter = String(p.status || 'Semua').trim();
    var limit = Math.max(1, Math.min(100, parseNumberSafe_(p.limit) || 15));
    var offset = Math.max(0, parseNumberSafe_(p.offset) || 0);

    var sheet = getSheetSafe_(SHEET_NAMES.ORDERS);
    var lastRow = sheet.getLastRow();
    var todayPrefix = Utilities.formatDate(new Date(), APP_TZ, 'dd/MM/yyyy');

    var summary = {
      todayOrders: 0,
      pendingOrders: 0,
      todayRevenue: 0,
      totalAllOrders: 0
    };

    if (lastRow <= 1) {
      return {
        success: true,
        orders: [],
        total: 0,
        hasMore: false,
        summary: summary
      };
    }

    var rows = sheet.getRange(2, 1, lastRow - 1, 15).getDisplayValues();
    var filtered = [];

    // Iterasi dari baris terbaru ke terlama
    for (var i = rows.length - 1; i >= 0; i--) {
      var r = rows[i];
      var oid = String(r[COL_ORDER.ID] || '').trim();
      if (!oid) continue;

      summary.totalAllOrders++;
      var waktu = String(r[COL_ORDER.WAKTU] || '').trim();
      var status = String(r[COL_ORDER.STATUS] || 'Menunggu Konfirmasi').trim();
      var totalBayar = parseNumberSafe_(r[COL_ORDER.TOTAL_BAYAR]);

      if (waktu.indexOf(todayPrefix) === 0) {
        summary.todayOrders++;
        if (status !== 'Dibatalkan') {
          summary.todayRevenue += totalBayar;
        }
      }
      if (status === 'Menunggu Konfirmasi' || status === 'Sedang Dipacking/Digoreng') {
        summary.pendingOrders++;
      }

      if (statusFilter && statusFilter !== 'Semua' && status.toLowerCase() !== statusFilter.toLowerCase()) {
        continue;
      }

      if (search) {
        var nama = String(r[COL_ORDER.NAMA] || '').toLowerCase();
        var wa = String(r[COL_ORDER.NO_WA] || '').toLowerCase();
        var ringkasan = String(r[COL_ORDER.RINGKASAN] || '').toLowerCase();
        var hay = oid.toLowerCase() + ' ' + nama + ' ' + wa + ' ' + ringkasan;
        if (hay.indexOf(search) === -1) {
          continue;
        }
      }

      filtered.push(mapOrderRow_(r));
    }

    var total = filtered.length;
    var paged = filtered.slice(offset, offset + limit);

    return {
      success: true,
      orders: paged,
      total: total,
      hasMore: (offset + paged.length) < total,
      summary: summary
    };
  } catch (err) {
    return { success: false, message: 'Gagal memuat pesanan Admin: ' + err.message };
  }
}

/**
 * Mengubah status pesanan di sheet Orders (dengan LockService & SpreadsheetApp.flush()).
 */
function updateOrderStatus(pinInput, orderId, newStatus) {
  var lock = LockService.getScriptLock();
  try {
    var auth = verifyAdminPin(pinInput);
    if (!auth.success) {
      return { success: false, message: auth.message, unauthorized: true };
    }

    var oid = String(orderId || '').trim();
    var status = String(newStatus || '').trim();

    if (!oid) {
      return { success: false, message: 'Order ID wajib diisi.' };
    }
    if (ALLOWED_STATUSES.indexOf(status) === -1) {
      return { success: false, message: 'Status pesanan tidak valid: ' + status };
    }

    lock.waitLock(15000);
    var sheet = getSheetSafe_(SHEET_NAMES.ORDERS);
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return { success: false, message: 'Data pesanan kosong.' };
    }

    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    var targetRow = -1;
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim() === oid) {
        targetRow = i + 2;
        break;
      }
    }

    if (targetRow === -1) {
      return { success: false, message: 'Order ID ' + oid + ' tidak ditemukan.' };
    }

    sheet.getRange(targetRow, COL_ORDER.STATUS + 1).setValue(status);
    SpreadsheetApp.flush();

    return {
      success: true,
      message: 'Status pesanan ' + oid + ' diperbarui menjadi "' + status + '".',
      orderId: oid,
      statusOrder: status
    };
  } catch (err) {
    return { success: false, message: 'Gagal memperbarui status: ' + err.message };
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}

/**
 * Menambah atau mengubah item menu pempek di sheet MenuPempek.
 */
function saveMenu(pinInput, payload) {
  var lock = LockService.getScriptLock();
  try {
    var auth = verifyAdminPin(pinInput);
    if (!auth.success) {
      return { success: false, message: auth.message, unauthorized: true };
    }
    if (!payload || typeof payload !== 'object') {
      return { success: false, message: 'Data menu tidak valid.' };
    }

    var nama = String(payload.nama || '').trim();
    var kategori = String(payload.kategori || 'Pempek Satuan').trim();
    var harga = parseNumberSafe_(payload.harga);
    var satuan = String(payload.satuan || 'pcs').trim();
    var deskripsi = String(payload.deskripsi || '').trim();
    var fotoUrl = String(payload.fotoUrl || '').trim();
    var opsiVarian = String(payload.opsiVarian || 'Goreng Matang,Frozen Vacuum').trim();
    var statusStok = String(payload.statusStok || 'Tersedia').trim();
    var badgePromo = String(payload.badgePromo || '').trim();
    var menuId = String(payload.menuId || '').trim();

    if (!nama || harga <= 0) {
      return { success: false, message: 'Nama menu dan harga (> 0) wajib diisi.' };
    }

    lock.waitLock(15000);
    var sheet = getSheetSafe_(SHEET_NAMES.MENU);
    var lastRow = sheet.getLastRow();

    var targetRow = -1;
    if (menuId && lastRow > 1) {
      var ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0] || '').trim() === menuId) {
          targetRow = i + 2;
          break;
        }
      }
    }

    if (targetRow === -1) {
      menuId = generateNextMenuId_(sheet);
      var newRow = [menuId, nama, kategori, harga, satuan, deskripsi, fotoUrl, opsiVarian, statusStok, badgePromo];
      sheet.appendRow(newRow);
    } else {
      var updateRow = [menuId, nama, kategori, harga, satuan, deskripsi, fotoUrl, opsiVarian, statusStok, badgePromo];
      sheet.getRange(targetRow, 1, 1, 10).setValues([updateRow]);
    }

    SpreadsheetApp.flush();

    var varianList = [];
    var parts = opsiVarian.split(',');
    for (var v = 0; v < parts.length; v++) {
      var tv = parts[v].trim();
      if (tv) varianList.push(tv);
    }

    return {
      success: true,
      message: (targetRow === -1 ? 'Menu baru berhasil ditambahkan.' : 'Perubahan menu berhasil disimpan.'),
      menu: {
        menuId: menuId,
        nama: nama,
        kategori: kategori,
        harga: harga,
        satuan: satuan,
        deskripsi: deskripsi,
        fotoUrl: fotoUrl,
        opsiVarian: varianList,
        opsiVarianRaw: opsiVarian,
        statusStok: statusStok,
        badgePromo: badgePromo
      }
    };
  } catch (err) {
    return { success: false, message: 'Gagal menyimpan menu: ' + err.message };
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}

/**
 * Toggle cepat status stok menu (Tersedia / Habis) dari Panel Admin.
 */
function toggleMenuStock(pinInput, menuId, newStatus) {
  var lock = LockService.getScriptLock();
  try {
    var auth = verifyAdminPin(pinInput);
    if (!auth.success) {
      return { success: false, message: auth.message, unauthorized: true };
    }

    var mid = String(menuId || '').trim();
    var status = String(newStatus || 'Tersedia').trim();
    if (!mid) {
      return { success: false, message: 'Menu ID tidak valid.' };
    }

    lock.waitLock(15000);
    var sheet = getSheetSafe_(SHEET_NAMES.MENU);
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return { success: false, message: 'Daftar menu kosong.' };
    }

    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    var targetRow = -1;
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim() === mid) {
        targetRow = i + 2;
        break;
      }
    }

    if (targetRow === -1) {
      return { success: false, message: 'Menu ' + mid + ' tidak ditemukan.' };
    }

    sheet.getRange(targetRow, COL_MENU.STATUS_STOK + 1).setValue(status);
    SpreadsheetApp.flush();

    return {
      success: true,
      message: 'Stok ' + mid + ' diperbarui menjadi ' + status + '.',
      menuId: mid,
      statusStok: status
    };
  } catch (err) {
    return { success: false, message: 'Gagal memperbarui stok: ' + err.message };
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}
