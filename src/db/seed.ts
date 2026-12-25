import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db } from "./index";
import { adminUsers, galleryPhotos, menuPempek, orders, storeConfig } from "./schema";
import { count } from "drizzle-orm";
import { hashPassword } from "../lib/auth";

function formatJakartaDate(date: Date): { ymd: string; display: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return {
    ymd: `${map.year}${map.month}${map.day}`,
    display: `${map.day}/${map.month}/${map.year} ${map.hour}:${map.minute}:${map.second}`,
  };
}

export async function runSafeSeed() {
  // 1. Safe seed StoreConfig (insert missing keys only, never overwrite user values)
  const defaultConfigs = [
    {
      configKey: "STORE_NAME",
      configValue: "Pempek Ayuk Ummi",
      keterangan: "Nama brand di storefront & nota digital",
    },
    {
      configKey: "ADMIN_WA",
      configValue: "6282167647586",
      keterangan: "Nomor WhatsApp Admin format internasional tanpa tanda +",
    },
    {
      configKey: "ADMIN_PIN",
      configValue: "123456",
      keterangan: "PIN akses Panel Admin & Dapur",
    },
    {
      configKey: "ONGKIR_AMBIL",
      configValue: "0",
      keterangan: "Tarif ongkir Ambil di Dapur Ayuk Umi (Rp)",
    },
    {
      configKey: "ONGKIR_INSTAN",
      configValue: "15000",
      keterangan: "Tarif ongkir Kurir Instan Palembang (Rp)",
    },
    {
      configKey: "ONGKIR_EKSPEDISI",
      configValue: "35000",
      keterangan: "Tarif ongkir Ekspedisi Kilat Luar Kota Vacuum (Rp)",
    },
    {
      configKey: "STORE_ADDRESS",
      configValue: "Jl. Perumahan Duta Asri Palem 9 blok c8 no 8 Tangerang Indonesia",
      keterangan: "Alamat dapur untuk pengambilan langsung",
    },
    {
      configKey: "BANK_INFO",
      configValue: "Bank BCA 5510426781 a.n. Septia Julita | QRIS tersedia via konfirmasi WA",
      keterangan: "Info pembayaran di nota digital",
    },
    {
      configKey: "ACTIVE_THEME",
      configValue: "default",
      keterangan: "Tema musiman storefront aktif (default, idul-fitri, idul-adha, tahun-baru)",
    },
    {
      configKey: "CUKO_OPTIONS",
      configValue: JSON.stringify(["Cuko Pedas Mantap", "Cuko Sedang", "Cuko Manis"]),
      keterangan: "Daftar pilihan level pedas Cuko yang tampil ke pelanggan",
    },
  ];

  for (const cfg of defaultConfigs) {
    await db.insert(storeConfig).values(cfg).onConflictDoNothing();
  }

  // 2. Safe seed MenuPempek ONLY if empty
  const [{ value: menuCount }] = await db.select({ value: count() }).from(menuPempek);
  if (menuCount === 0) {
    await db.insert(menuPempek).values([
      {
        menuId: "MNU-0001",
        namaMenu: "Pempek Kapal Selam Besar",
        kategori: "Pempek Satuan",
        harga: 28000,
        satuan: "pcs",
        deskripsi: "Pempek ikan tenggiri super asli Palembang dengan isian telur ayam kampung utuh segar, kenyal dan gurih.",
        fotoUrl: "/images/products/frozen-cuko-2.jpg",
        opsiVarian: "Goreng Matang,Frozen Vacuum",
        statusStok: "Tersedia",
        badgePromo: "Best Seller",
      },
      {
        menuId: "MNU-0002",
        namaMenu: "Pempek Lenjer Besar Potong",
        kategori: "Pempek Satuan",
        harga: 25000,
        satuan: "pcs",
        deskripsi: "Lenjer ukuran jumbo berbahan 100% ikan tenggiri pilihan, dipotong siap santap dengan cuko kental.",
        fotoUrl: "/images/products/frozen-cuko-1.jpg",
        opsiVarian: "Goreng Matang,Frozen Vacuum",
        statusStok: "Tersedia",
        badgePromo: "Ikan Tenggiri Asli",
      },
      {
        menuId: "MNU-0003",
        namaMenu: "Pempek Adaan Bulat (Isi 5)",
        kategori: "Pempek Satuan",
        harga: 32000,
        satuan: "pack",
        deskripsi: "Pempek bulat goreng khas Palembang dengan santan murni, bawang merah iris, dan daun bawang wangi.",
        fotoUrl: "/images/products/adaan-tekwan.jpg",
        opsiVarian: "Goreng Matang,Frozen Vacuum",
        statusStok: "Tersedia",
        badgePromo: "Best Seller",
      },
      {
        menuId: "MNU-0004",
        namaMenu: "Pempek Kulit Crispy (Isi 5)",
        kategori: "Pempek Satuan",
        harga: 30000,
        satuan: "pack",
        deskripsi: "Olahan kulit ikan tenggiri pilihan yang renyah di luar, gurih maksimal di dalam, favorit pecinta kriuk.",
        fotoUrl: "/images/products/hampers-emas-2.jpg",
        opsiVarian: "Goreng Matang,Frozen Vacuum",
        statusStok: "Tersedia",
        badgePromo: "Ikan Tenggiri Asli",
      },
      {
        menuId: "MNU-0005",
        namaMenu: "Pempek Pistel Kates (Isi 5)",
        kategori: "Pempek Satuan",
        harga: 28000,
        satuan: "pack",
        deskripsi: "Pempek lembut dengan isian tumisan pepaya muda bumbu ebi halus khas Palembang yang manis gurih.",
        fotoUrl: "/images/products/tekwan-lengkap.jpg",
        opsiVarian: "Goreng Matang,Frozen Vacuum",
        statusStok: "Tersedia",
        badgePromo: "Ikan Tenggiri Asli",
      },
      {
        menuId: "MNU-0006",
        namaMenu: "Paket Hampers Palembang 1 Kg",
        kategori: "Paket Hampers/Keluarga",
        harga: 165000,
        satuan: "box",
        deskripsi: "Tampah / Box eksklusif pita emas berisi Kapal Selam, Lenjer, Adaan, Kulit, timun segar, plus Cuko Kental.",
        fotoUrl: "/images/products/hampers-emas-1.jpg",
        opsiVarian: "Frozen Vacuum,Goreng Matang",
        statusStok: "Tersedia",
        badgePromo: "Best Seller",
      },
      {
        menuId: "MNU-0007",
        namaMenu: "Paket Keluarga Sultan (25 Pcs)",
        kategori: "Paket Hampers/Keluarga",
        harga: 225000,
        satuan: "box",
        deskripsi: "Paket lengkap campuran pempek premium ikan belida/gabus & tenggiri, cocok untuk arisan dan kumpul keluarga.",
        fotoUrl: "/images/products/hampers-emas-2.jpg",
        opsiVarian: "Goreng Matang,Frozen Vacuum",
        statusStok: "Tersedia",
        badgePromo: "Ikan Belida/Gabus",
      },
      {
        menuId: "MNU-0008",
        namaMenu: "Paket Frozen Vacuum Luar Kota 1 Kg",
        kategori: "Frozen Vacuum Luar Kota",
        harga: 155000,
        satuan: "pack",
        deskripsi: "Dikemas vakum kedap udara + thermal pack, tahan hingga 4 hari perjalanan ekspedisi kilat seluruh Indonesia.",
        fotoUrl: "/images/products/produksi-vakum.jpg",
        opsiVarian: "Frozen Vacuum",
        statusStok: "Tersedia",
        badgePromo: "Tahan Kirim Luar Kota",
      },
      {
        menuId: "MNU-0009",
        namaMenu: "Tekwan & Model Kering (5 Porsi)",
        kategori: "Frozen Vacuum Luar Kota",
        harga: 78000,
        satuan: "pack",
        deskripsi: "Pentol tekwan ikan tenggiri lengkap dengan bumbu kuah udang, jamur kuping, sedap malam, soun, dan bawang goreng.",
        fotoUrl: "/images/products/tekwan-lengkap.jpg",
        opsiVarian: "Frozen Vacuum",
        statusStok: "Tersedia",
        badgePromo: "Ikan Tenggiri Asli",
      },
      {
        menuId: "MNU-0010",
        namaMenu: "Botol Cuko Kental Asli 500ml",
        kategori: "Cuko & Tambahan",
        harga: 35000,
        satuan: "botol",
        deskripsi: "Cuko kental resep turun-temurun dari gula aren batok Lubuklinggau, asam jawa, bawang putih, dan cabai rawit.",
        fotoUrl: "/images/products/frozen-cuko-1.jpg",
        opsiVarian: "Siap Saji",
        statusStok: "Tersedia",
        badgePromo: "Gula Aren Asli",
      },
    ]);
  }

  // 3. Safe seed Orders ONLY if empty
  const [{ value: orderCount }] = await db.select({ value: count() }).from(orders);
  if (orderCount === 0) {
    const now = new Date();
    const t1 = formatJakartaDate(new Date(now.getTime() - 3600000));
    const t2 = formatJakartaDate(new Date(now.getTime() - 900000));

    const items1 = [
      {
        menuId: "MNU-0001",
        nama: "Pempek Kapal Selam Besar",
        harga: 28000,
        qty: 2,
        varian: "Goreng Matang",
        cuko: "Cuko Pedas Mantap",
        catatan: "Potong kecil-kecil",
        lineTotal: 56000,
      },
      {
        menuId: "MNU-0003",
        nama: "Pempek Adaan Bulat (Isi 5)",
        harga: 32000,
        qty: 1,
        varian: "Goreng Matang",
        cuko: "Cuko Sedang",
        catatan: "",
        lineTotal: 32000,
      },
    ];

    const items2 = [
      {
        menuId: "MNU-0006",
        nama: "Paket Hampers Palembang 1 Kg",
        harga: 165000,
        qty: 1,
        varian: "Frozen Vacuum",
        cuko: "Cuko Pedas Mantap",
        catatan: "Kartu ucapan: Selamat Ulang Tahun",
        lineTotal: 165000,
      },
    ];

    await db.insert(orders).values([
      {
        orderId: `ORD-${t1.ymd}-0001`,
        waktuOrder: t1.display,
        namaPelanggan: "Rina Wulandari",
        noWa: "081278901122",
        detailItemJson: JSON.stringify(items1),
        ringkasanOrder:
          "2x Pempek Kapal Selam Besar (Goreng Matang, Cuko Pedas Mantap); 1x Pempek Adaan Bulat (Isi 5) (Goreng Matang, Cuko Sedang)",
        totalItem: 3,
        subtotal: 88000,
        ongkir: 15000,
        totalBayar: 103000,
        metodeKirim: "Kurir Instan Palembang",
        alamatKirim: "Jl. Jenderal Sudirman No. 45, Ilir Timur I, Palembang",
        metodeBayar: "QRIS",
        catatan: "Cuko dipisah dan tambah timun ya",
        statusOrder: "Sedang Dipacking/Digoreng",
      },
      {
        orderId: `ORD-${t2.ymd}-0002`,
        waktuOrder: t2.display,
        namaPelanggan: "Hendra Pratama",
        noWa: "085699887766",
        detailItemJson: JSON.stringify(items2),
        ringkasanOrder: "1x Paket Hampers Palembang 1 Kg (Frozen Vacuum, Cuko Pedas Mantap)",
        totalItem: 1,
        subtotal: 165000,
        ongkir: 35000,
        totalBayar: 200000,
        metodeKirim: "Ekspedisi Kilat Luar Kota Vacuum",
        alamatKirim: "Jl. Kemang Raya No. 18, Jakarta Selatan 12730",
        metodeBayar: "Transfer Bank",
        catatan: "Mohon bubble wrap tebal",
        statusOrder: "Menunggu Konfirmasi",
      },
    ]);
  }

  // 4. Safe seed GalleryPhotos ONLY if empty
  const [{ value: galleryCount }] = await db.select({ value: count() }).from(galleryPhotos);
  if (galleryCount === 0) {
    await db.insert(galleryPhotos).values([
      {
        judul: "Tampah Hampers Pita Emas",
        caption: "Paket Hampers spesial Pempek Ayuk Ummi lengkap dengan potongan timun segar & botol cuko kental.",
        imageUrl: "/images/products/hampers-emas-1.jpg",
        urutan: 1,
      },
      {
        judul: "Detail Isi Hampers Sultan",
        caption: "Kombinasi Pempek Kulit Crispy, Lenjer, Kapal Selam, dan Adaan 100% Ikan Tenggiri Homemade.",
        imageUrl: "/images/products/hampers-emas-2.jpg",
        urutan: 2,
      },
      {
        judul: "Kemasan Frozen Vacuum & Cuko",
        caption: "Dikemas vakum higienis lengkap dengan Cuko Kental botolan, aman dikirim ke luar kota.",
        imageUrl: "/images/products/frozen-cuko-1.jpg",
        urutan: 3,
      },
      {
        judul: "Paket Pempek & Botol Cuko Kental",
        caption: "Cuko gula aren asli pekat dan gurih, berpadu sempurna dengan pempek tenggiri.",
        imageUrl: "/images/products/frozen-cuko-2.jpg",
        urutan: 4,
      },
      {
        judul: "Tekwan Frozen & Bumbu Kuah Lengkap",
        caption: "Lengkap dengan pentol tekwan tenggiri, jamur kuping, sedap malam, soun, sambal & bawang goreng.",
        imageUrl: "/images/products/tekwan-lengkap.jpg",
        urutan: 5,
      },
      {
        judul: "Pempek Adaan Fresh & Paket Tekwan",
        caption: "Pempek Adaan bulat keemasan baru diangkat dari dapur, gurih dan wangi bawang.",
        imageUrl: "/images/products/adaan-tekwan.jpg",
        urutan: 6,
      },
      {
        judul: "Stok Produksi Harian Dapur Tangerang",
        caption: "Diproduksi fresh setiap hari di Dapur Pempek Ayuk Ummi Tangerang siap kirim instan & ekspedisi.",
        imageUrl: "/images/products/produksi-vakum.jpg",
        urutan: 7,
      },
    ]);
  }

  // 5. Safe seed AdminUsers ONLY if empty
  const [{ value: adminCount }] = await db.select({ value: count() }).from(adminUsers);
  if (adminCount === 0) {
    await db.insert(adminUsers).values({
      email: "admin@pempekayukummi.com",
      nama: "Admin Pempek Ayuk Ummi",
      passwordHash: hashPassword("AyukUmmi2026!"),
    });
  }

  console.log("Safe seed selesai: StoreConfig, MenuPempek, Orders, GalleryPhotos, dan AdminUsers siap.");
}

if (require.main === module) {
  runSafeSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed error:", err);
      process.exit(1);
    });
}
