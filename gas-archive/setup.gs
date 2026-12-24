/**
 * ============================================================================
 * PEMPEK AYUK UMI ASLI PALEMBANG PREMIUM
 * File: setup.gs
 * Deskripsi: Inisialisasi Google Sheets Database + Safe Migrate (Non-Destruktif)
 * Standar: ZettBOT v4.2 (Tanpa underscore pada nama tab sheet, idempoten)
 * ============================================================================
 */

var SETUP_CONFIG = {
  TZ: 'Asia/Jakarta',
  SHEETS: {
    MENU: {
      name: 'MenuPempek',
      headers: [
        'Menu_ID',
        'Nama_Menu',
        'Kategori',
        'Harga',
        'Satuan',
        'Deskripsi',
        'Foto_URL',
        'Opsi_Varian',
        'Status_Stok',
        'Badge_Promo'
      ]
    },
    ORDERS: {
      name: 'Orders',
      headers: [
        'Order_ID',
        'Waktu_Order',
        'Nama_Pelanggan',
        'No_WA',
        'Detail_Item_JSON',
        'Ringkasan_Order',
        'Total_Item',
        'Subtotal',
        'Ongkir',
        'Total_Bayar',
        'Metode_Kirim',
        'Alamat_Kirim',
        'Metode_Bayar',
        'Catatan',
        'Status_Order'
      ]
    },
    CONFIG: {
      name: 'StoreConfig',
      headers: [
        'Config_Key',
        'Config_Value',
        'Keterangan'
      ]
    }
  }
};

/**
 * Menambahkan menu kustom di Google Sheets agar mudah menjalankan Safe Migrate.
 */
function onOpen() {
  try {
    var ui = SpreadsheetApp.getUi();
    ui.createMenu('Pempek Ayuk Umi')
      .addItem('Jalankan Setup & Safe Migrate', 'setupDatabase')
      .addToUi();
  } catch (e) {
    // Abaikan jika dijalankan di luar konteks UI Spreadsheet
  }
}

/**
 * Fungsi utama inisialisasi & Safe Migrate (Non-Destruktif).
 * Aman dijalankan berulang kali:
 * - TIDAK PERNAH menghapus sheet atau memanggil clear() / clearContents() pada data eksisting.
 * - Hanya menyinkronkan header baru di kolom paling kanan jika ada pembaruan skema.
 * - Hanya mengisi data dummy awal jika sheet benar-benar kosong (baris <= 1).
 */
function setupDatabase() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Spreadsheet aktif tidak ditemukan. Pastikan script terikat pada Google Spreadsheet.');
  }

  var report = [];

  // 1. Setup & Safe Migrate Sheet MenuPempek
  var menuSheet = ensureSheetAndHeaders_(ss, SETUP_CONFIG.SHEETS.MENU.name, SETUP_CONFIG.SHEETS.MENU.headers, report);
  seedMenuPempekIfEmpty_(menuSheet, report);

  // 2. Setup & Safe Migrate Sheet Orders
  var ordersSheet = ensureSheetAndHeaders_(ss, SETUP_CONFIG.SHEETS.ORDERS.name, SETUP_CONFIG.SHEETS.ORDERS.headers, report);
  seedOrdersIfEmpty_(ordersSheet, report);

  // 3. Setup & Safe Migrate Sheet StoreConfig
  var configSheet = ensureSheetAndHeaders_(ss, SETUP_CONFIG.SHEETS.CONFIG.name, SETUP_CONFIG.SHEETS.CONFIG.headers, report);
  seedStoreConfigSafe_(configSheet, report);

  SpreadsheetApp.flush();

  var summary = 'Setup & Safe Migrate selesai:\n- ' + report.join('\n- ');
  Logger.log(summary);
  return {
    success: true,
    message: summary,
    details: report
  };
}

/**
 * Memastikan sheet ada dan menyinkronkan header tanpa merusak data lama.
 */
function ensureSheetAndHeaders_(ss, sheetName, expectedHeaders, report) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    styleHeaderRow_(sheet, expectedHeaders.length);
    sheet.setFrozenRows(1);
    report.push('Sheet "' + sheetName + '" baru dibuat dengan ' + expectedHeaders.length + ' kolom.');
    return sheet;
  }

  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();

  // Jika sheet ada tapi benar-benar kosong (0 baris / 0 kolom)
  if (lastRow === 0 || lastCol === 0) {
    sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    styleHeaderRow_(sheet, expectedHeaders.length);
    sheet.setFrozenRows(1);
    report.push('Header sheet "' + sheetName + '" diinisialisasi (' + expectedHeaders.length + ' kolom).');
    return sheet;
  }

  // Safe Migrate: cek header baris ke-1, tambahkan hanya kolom baru di sebelah kanan
  var existingHeaders = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  var existingMap = {};
  for (var i = 0; i < existingHeaders.length; i++) {
    existingMap[String(existingHeaders[i]).trim().toLowerCase()] = true;
  }

  var addedHeaders = [];
  for (var j = 0; j < expectedHeaders.length; j++) {
    var colName = expectedHeaders[j];
    if (!existingMap[colName.toLowerCase()]) {
      addedHeaders.push(colName);
    }
  }

  if (addedHeaders.length > 0) {
    var startCol = lastCol + 1;
    sheet.getRange(1, startCol, 1, addedHeaders.length).setValues([addedHeaders]);
    styleHeaderRow_(sheet, lastCol + addedHeaders.length);
    report.push('Sheet "' + sheetName + '" disinkronkan: +' + addedHeaders.length + ' kolom baru (' + addedHeaders.join(', ') + ').');
  } else {
    report.push('Sheet "' + sheetName + '" sudah sesuai (' + Math.max(0, lastRow - 1) + ' baris data aman dipertahankan).');
  }

  return sheet;
}

/**
 * Styling elegan pada baris header (Zettbos Dark Theme).
 */
function styleHeaderRow_(sheet, totalCols) {
  var headerRange = sheet.getRange(1, 1, 1, totalCols);
  headerRange
    .setBackground('#0b0f19')
    .setFontColor('#00ffaa')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 32);
}

/**
 * Mengisi 10 menu otentik Pempek Ayuk Umi HANYA jika sheet MenuPempek masih kosong.
 */
function seedMenuPempekIfEmpty_(sheet, report) {
  if (sheet.getLastRow() > 1) {
    report.push('MenuPempek sudah berisi data — dilewati (Safe Migrate).');
    return;
  }

  var initialMenus = [
    [
      'MNU-0001',
      'Pempek Kapal Selam Besar',
      'Pempek Satuan',
      28000,
      'pcs',
      'Pempek ikan tenggiri super asli Palembang dengan isian telur ayam kampung utuh segar, kenyal dan gurih.',
      'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80',
      'Goreng Matang,Frozen Vacuum',
      'Tersedia',
      'Best Seller'
    ],
    [
      'MNU-0002',
      'Pempek Lenjer Besar Potong',
      'Pempek Satuan',
      25000,
      'pcs',
      'Lenjer ukuran jumbo berbahan 100% ikan tenggiri pilihan, dipotong siap santap dengan cuko kental.',
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
      'Goreng Matang,Frozen Vacuum',
      'Tersedia',
      'Ikan Tenggiri Asli'
    ],
    [
      'MNU-0003',
      'Pempek Adaan Bulat (Isi 5)',
      'Pempek Satuan',
      32000,
      'pack',
      'Pempek bulat goreng khas Palembang dengan santan murni, bawang merah iris, dan daun bawang wangi.',
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
      'Goreng Matang,Frozen Vacuum',
      'Tersedia',
      'Best Seller'
    ],
    [
      'MNU-0004',
      'Pempek Kulit Crispy (Isi 5)',
      'Pempek Satuan',
      30000,
      'pack',
      'Olahan kulit ikan tenggiri pilihan yang renyah di luar, gurih maksimal di dalam, favorit pecinta kriuk.',
      'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=800&q=80',
      'Goreng Matang,Frozen Vacuum',
      'Tersedia',
      'Ikan Tenggiri Asli'
    ],
    [
      'MNU-0005',
      'Pempek Pistel Kates (Isi 5)',
      'Pempek Satuan',
      28000,
      'pack',
      'Pempek lembut dengan isian tumisan pepaya muda bumbu ebi halus khas Palembang yang manis gurih.',
      'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80',
      'Goreng Matang,Frozen Vacuum',
      'Tersedia',
      'Ikan Tenggiri Asli'
    ],
    [
      'MNU-0006',
      'Paket Hampers Palembang 1 Kg',
      'Paket Hampers/Keluarga',
      165000,
      'box',
      'Box eksklusif berisi 2 Kapal Selam, 2 Lenjer Besar, 5 Adaan, 5 Kulit, plus Cuko Kental 350ml & kartu ucapan.',
      'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80',
      'Frozen Vacuum,Goreng Matang',
      'Tersedia',
      'Best Seller'
    ],
    [
      'MNU-0007',
      'Paket Keluarga Sultan (25 Pcs)',
      'Paket Hampers/Keluarga',
      225000,
      'box',
      'Paket lengkap campuran pempek premium ikan belida/gabus & tenggiri, cocok untuk arisan dan kumpul keluarga.',
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
      'Goreng Matang,Frozen Vacuum',
      'Tersedia',
      'Ikan Belida/Gabus'
    ],
    [
      'MNU-0008',
      'Paket Frozen Vacuum Luar Kota 1 Kg',
      'Frozen Vacuum Luar Kota',
      155000,
      'pack',
      'Dikemas vakum kedap udara + thermal pack, tahan hingga 4 hari perjalanan ekspedisi kilat seluruh Indonesia.',
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
      'Frozen Vacuum',
      'Tersedia',
      'Tahan Kirim Luar Kota'
    ],
    [
      'MNU-0009',
      'Tekwan & Model Kering (5 Porsi)',
      'Frozen Vacuum Luar Kota',
      78000,
      'pack',
      'Pentol tekwan ikan tenggiri lengkap dengan bumbu kuah udang, jamur kuping, sedap malam, soun, dan bawang goreng.',
      'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80',
      'Frozen Vacuum',
      'Tersedia',
      'Ikan Tenggiri Asli'
    ],
    [
      'MNU-0010',
      'Botol Cuko Kental Asli 500ml',
      'Cuko & Tambahan',
      35000,
      'botol',
      'Cuko kental resep turun-temurun dari gula aren batok Lubuklinggau, asam jawa, bawang putih, dan cabai rawit.',
      'https://images.unsplash.com/photo-1472476443507-c7a5948772fc?auto=format&fit=crop&w=800&q=80',
      'Siap Saji',
      'Tersedia',
      'Gula Aren Asli'
    ]
  ];

  sheet.getRange(2, 1, initialMenus.length, initialMenus[0].length).setValues(initialMenus);
  report.push('MenuPempek diisi ' + initialMenus.length + ' menu otentik Pempek Ayuk Umi.');
}

/**
 * Mengisi 2 contoh pesanan simulasi HANYA jika sheet Orders masih kosong.
 */
function seedOrdersIfEmpty_(sheet, report) {
  if (sheet.getLastRow() > 1) {
    report.push('Orders sudah berisi data — dilewati (Safe Migrate).');
    return;
  }

  var now = new Date();
  var dateKey = Utilities.formatDate(now, SETUP_CONFIG.TZ, 'yyyyMMdd');
  var time1 = Utilities.formatDate(new Date(now.getTime() - 3600000), SETUP_CONFIG.TZ, 'dd/MM/yyyy HH:mm:ss');
  var time2 = Utilities.formatDate(new Date(now.getTime() - 900000), SETUP_CONFIG.TZ, 'dd/MM/yyyy HH:mm:ss');

  var items1 = [
    {
      menuId: 'MNU-0001',
      nama: 'Pempek Kapal Selam Besar',
      harga: 28000,
      qty: 2,
      varian: 'Goreng Matang',
      cuko: 'Cuko Pedas Mantap',
      catatan: 'Potong kecil-kecil'
    },
    {
      menuId: 'MNU-0003',
      nama: 'Pempek Adaan Bulat (Isi 5)',
      harga: 32000,
      qty: 1,
      varian: 'Goreng Matang',
      cuko: 'Cuko Sedang',
      catatan: ''
    }
  ];

  var items2 = [
    {
      menuId: 'MNU-0006',
      nama: 'Paket Hampers Palembang 1 Kg',
      harga: 165000,
      qty: 1,
      varian: 'Frozen Vacuum',
      cuko: 'Cuko Pedas Mantap',
      catatan: 'Kartu ucapan: Selamat Ulang Tahun'
    }
  ];

  var sampleOrders = [
    [
      'ORD-' + dateKey + '-0001',
      time1,
      'Rina Wulandari',
      "'081278901122",
      JSON.stringify(items1),
      '2x Pempek Kapal Selam Besar (Goreng Matang, Cuko Pedas Mantap); 1x Pempek Adaan Bulat (Isi 5) (Goreng Matang, Cuko Sedang)',
      3,
      88000,
      15000,
      103000,
      'Kurir Instan Palembang',
      'Jl. Jenderal Sudirman No. 45, Ilir Timur I, Palembang',
      'QRIS',
      'Cuko dipisah dan tambah timun ya',
      'Sedang Dipacking/Digoreng'
    ],
    [
      'ORD-' + dateKey + '-0002',
      time2,
      'Hendra Pratama',
      "'085699887766",
      JSON.stringify(items2),
      '1x Paket Hampers Palembang 1 Kg (Frozen Vacuum, Cuko Pedas Mantap)',
      1,
      165000,
      35000,
      200000,
      'Ekspedisi Kilat Luar Kota Vacuum',
      'Jl. Kemang Raya No. 18, Jakarta Selatan 12730',
      'Transfer Bank',
      'Mohon bubble wrap tebal',
      'Menunggu Konfirmasi'
    ]
  ];

  sheet.getRange(2, 1, sampleOrders.length, sampleOrders[0].length).setValues(sampleOrders);
  report.push('Orders diisi 2 contoh pesanan simulasi awal.');
}

/**
 * Mengisi konfigurasi awal StoreConfig secara aman (hanya menambahkan key yang belum ada).
 */
function seedStoreConfigSafe_(sheet, report) {
  var defaults = [
    ['STORE_NAME', 'Pempek Ayuk Umi Asli Palembang Premium', 'Nama brand yang tampil di storefront & nota digital'],
    ['ADMIN_WA', '6281234567890', 'Nomor WhatsApp Admin format internasional tanpa tanda + (contoh: 62812xxxx)'],
    ['ADMIN_PIN', '123456', 'PIN login Panel Admin & Dapur (ubah sesuai kebutuhan)'],
    ['ONGKIR_AMBIL', '0', 'Tarif ongkir untuk Ambil di Dapur Ayuk Umi (Rp)'],
    ['ONGKIR_INSTAN', '15000', 'Tarif ongkir Kurir Instan Palembang (Rp)'],
    ['ONGKIR_EKSPEDISI', '35000', 'Tarif ongkir Ekspedisi Kilat Luar Kota Vacuum (Rp)'],
    ['STORE_ADDRESS', 'Dapur Pempek Ayuk Umi, Jl. Merdeka No. 88, Palembang', 'Alamat dapur untuk pengambilan langsung'],
    ['BANK_INFO', 'BCA 1234567890 a.n. Pempek Ayuk Umi | QRIS tersedia via konfirmasi WA', 'Informasi rekening pembayaran di nota digital']
  ];

  var existingKeys = {};
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var rows = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var k = String(rows[i][0]).trim();
      if (k) {
        existingKeys[k] = true;
      }
    }
  }

  var toInsert = [];
  for (var j = 0; j < defaults.length; j++) {
    if (!existingKeys[defaults[j][0]]) {
      toInsert.push(defaults[j]);
    }
  }

  if (toInsert.length > 0) {
    sheet.getRange(lastRow + 1, 1, toInsert.length, 3).setValues(toInsert);
    report.push('StoreConfig ditambahkan ' + toInsert.length + ' konfigurasi default.');
  } else {
    report.push('StoreConfig sudah lengkap — nilai eksisting dipertahankan.');
  }
}
