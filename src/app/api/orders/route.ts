import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { menuPempek, orders } from "@/db/schema";
import {
  generateNextOrderId,
  getJakartaNow,
  readConfigMap,
  resolveOngkir,
  serializeOrderRow,
  type OrderItemDetail,
} from "@/lib/helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const nama = String(body.nama || "").trim();
    const noWa = String(body.noWa || "").trim().replace(/[^0-9+]/g, "");
    const metodeKirim = String(body.metodeKirim || "").trim();
    const alamat = String(body.alamat || "").trim();
    const metodeBayar = String(body.metodeBayar || "").trim();
    const catatan = String(body.catatan || "").trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (nama.length < 2) {
      return NextResponse.json({ success: false, message: "Nama pemesan wajib diisi minimal 2 karakter." }, { status: 400 });
    }
    if (noWa.length < 9) {
      return NextResponse.json({ success: false, message: "Nomor WhatsApp aktif wajib diisi dengan benar." }, { status: 400 });
    }
    if (!metodeKirim) {
      return NextResponse.json({ success: false, message: "Pilih metode pengiriman terlebih dahulu." }, { status: 400 });
    }
    if (!metodeKirim.toLowerCase().includes("ambil") && alamat.length < 5) {
      return NextResponse.json({ success: false, message: "Alamat pengiriman lengkap wajib diisi." }, { status: 400 });
    }
    if (!metodeBayar) {
      return NextResponse.json({ success: false, message: "Pilih metode pembayaran terlebih dahulu." }, { status: 400 });
    }
    if (rawItems.length === 0) {
      return NextResponse.json({ success: false, message: "Keranjang belanja masih kosong." }, { status: 400 });
    }

    const [allMenus, cfg] = await Promise.all([db.select().from(menuPempek), readConfigMap()]);
    const menuMap = new Map(allMenus.map((m) => [m.menuId, m]));

    const verifiedItems: OrderItemDetail[] = [];
    const summaryParts: string[] = [];
    let totalItem = 0;
    let subtotal = 0;

    for (const raw of rawItems) {
      const menuId = String(raw.menuId || "").trim();
      const qty = Math.max(1, parseInt(String(raw.qty), 10) || 1);
      const varian = String(raw.varian || "Goreng Matang").trim();
      const cuko = String(raw.cuko || "Cuko Pedas Mantap").trim();
      const itemNote = String(raw.catatan || "").trim();

      const ref = menuMap.get(menuId);
      if (!ref) {
        return NextResponse.json({ success: false, message: `Menu ${menuId} tidak ditemukan.` }, { status: 400 });
      }
      if (ref.statusStok.toLowerCase() === "habis") {
        return NextResponse.json({ success: false, message: `Maaf, stok "${ref.namaMenu}" sedang habis.` }, { status: 400 });
      }

      const lineTotal = ref.harga * qty;
      totalItem += qty;
      subtotal += lineTotal;

      verifiedItems.push({
        menuId,
        nama: ref.namaMenu,
        harga: ref.harga,
        qty,
        varian,
        cuko,
        catatan: itemNote,
        lineTotal,
      });

      summaryParts.push(
        `${qty}x ${ref.namaMenu} (${varian}, ${cuko})${itemNote ? ` [${itemNote}]` : ""}`
      );
    }

    const ongkir = resolveOngkir(metodeKirim, cfg);
    const totalBayar = subtotal + ongkir;
    const orderId = await generateNextOrderId();
    const { display: waktuOrder } = getJakartaNow();
    const finalAlamat = alamat || cfg.STORE_ADDRESS;

    const [inserted] = await db
      .insert(orders)
      .values({
        orderId,
        waktuOrder,
        namaPelanggan: nama,
        noWa,
        detailItemJson: JSON.stringify(verifiedItems),
        ringkasanOrder: summaryParts.join("; "),
        totalItem,
        subtotal,
        ongkir,
        totalBayar,
        metodeKirim,
        alamatKirim: finalAlamat,
        metodeBayar,
        catatan,
        statusOrder: "Menunggu Konfirmasi",
      })
      .returning();

    return NextResponse.json({
      success: true,
      message: "Pesanan berhasil dibuat!",
      order: serializeOrderRow(inserted),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan pesanan";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
