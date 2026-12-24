import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db } from "./index";
import { menuPempek, orders, storeConfig } from "./schema";
import { count } from "drizzle-orm";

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
      configValue: "Pempek Ayuk Umi Asli Palembang Premium",
      keterangan: "Nama brand di storefront & nota digital",
    },
    {
      configKey: "ADMIN_WA",
      configValue: "6281234567890",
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
      configValue: "Dapur Pempek Ayuk Umi, Jl. Merdeka No. 88, Palembang",
      keterangan: "Alamat dapur untuk pengambilan langsung",
    },
    {
      configKey: "BANK_INFO",
      configValue: "BCA 1234567890 a.n. Pempek Ayuk Umi | QRIS tersedia via konfirmasi WA",
      keterangan: "Info pembayaran di nota digital",
    },
    {
      configKey: "ACTIVE_THEME",
      configValue: "default",
      keterangan: "Tema musiman storefront aktif (default, idul-fitri, idul-adha, tahun-baru)",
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
        fotoUrl: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80",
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
        fotoUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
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
        fotoUrl: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80",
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
        fotoUrl: "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=800&q=80",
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
        fotoUrl: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80",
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
        deskripsi: "Box eksklusif berisi 2 Kapal Selam, 2 Lenjer Besar, 5 Adaan, 5 Kulit, plus Cuko Kental 350ml & kartu ucapan.",
        fotoUrl: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80",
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
        fotoUrl: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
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
        fotoUrl: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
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
        fotoUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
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
        fotoUrl: "https://images.unsplash.com/photo-1472476443507-c7a5948772fc?auto=format&fit=crop&w=800&q=80",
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

  console.log("Safe seed selesai: StoreConfig, MenuPempek, dan Orders siap.");
}

if (require.main === module) {
  runSafeSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed error:", err);
      process.exit(1);
    });
}
