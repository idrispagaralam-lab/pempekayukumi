import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { menuPempek } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateNextMenuId, serializeMenuRow, verifyAdminPinValue } from "@/lib/helpers";

export async function POST(req: NextRequest) {
  try {
    const pin = req.headers.get("x-admin-pin");
    if (!(await verifyAdminPinValue(pin))) {
      return NextResponse.json({ success: false, message: "PIN Admin tidak valid." }, { status: 401 });
    }

    const body = await req.json();
    const menuIdInput = String(body.menuId || "").trim();
    const namaMenu = String(body.nama || "").trim();
    const kategori = String(body.kategori || "Pempek Satuan").trim();
    const harga = Math.max(0, Number(body.harga) || 0);
    const satuan = String(body.satuan || "pcs").trim();
    const deskripsi = String(body.deskripsi || "").trim();
    const fotoUrl = String(body.fotoUrl || "").trim();
    const opsiVarian = String(body.opsiVarian || "Goreng Matang,Frozen Vacuum").trim();
    const statusStok = String(body.statusStok || "Tersedia").trim();
    const badgePromo = String(body.badgePromo || "").trim();

    if (!namaMenu || harga <= 0) {
      return NextResponse.json({ success: false, message: "Nama menu dan harga (> 0) wajib diisi." }, { status: 400 });
    }

    if (menuIdInput) {
      const updated = await db
        .update(menuPempek)
        .set({
          namaMenu,
          kategori,
          harga,
          satuan,
          deskripsi,
          fotoUrl,
          opsiVarian,
          statusStok,
          badgePromo,
        })
        .where(eq(menuPempek.menuId, menuIdInput))
        .returning();

      if (updated.length > 0) {
        return NextResponse.json({
          success: true,
          message: "Perubahan menu berhasil disimpan.",
          menu: serializeMenuRow(updated[0]),
        });
      }
    }

    const newMenuId = await generateNextMenuId();
    const [inserted] = await db
      .insert(menuPempek)
      .values({
        menuId: newMenuId,
        namaMenu,
        kategori,
        harga,
        satuan,
        deskripsi,
        fotoUrl,
        opsiVarian,
        statusStok,
        badgePromo,
      })
      .returning();

    return NextResponse.json({
      success: true,
      message: "Menu baru berhasil ditambahkan.",
      menu: serializeMenuRow(inserted),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan menu";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const pin = req.headers.get("x-admin-pin");
    if (!(await verifyAdminPinValue(pin))) {
      return NextResponse.json({ success: false, message: "PIN Admin tidak valid." }, { status: 401 });
    }

    const body = await req.json();
    const menuId = String(body.menuId || "").trim();
    const statusStok = String(body.statusStok || "Tersedia").trim();

    if (!menuId) {
      return NextResponse.json({ success: false, message: "Menu ID tidak valid." }, { status: 400 });
    }

    const updated = await db
      .update(menuPempek)
      .set({ statusStok })
      .where(eq(menuPempek.menuId, menuId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ success: false, message: `Menu ${menuId} tidak ditemukan.` }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Stok ${menuId} diperbarui menjadi ${statusStok}.`,
      menuId,
      statusStok,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui stok";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const pin = req.headers.get("x-admin-pin");
    if (!(await verifyAdminPinValue(pin))) {
      return NextResponse.json({ success: false, message: "PIN Admin tidak valid." }, { status: 401 });
    }

    const body = await req.json();
    const menuId = String(body.menuId || "").trim();
    if (!menuId) {
      return NextResponse.json({ success: false, message: "Menu ID wajib diisi." }, { status: 400 });
    }

    const deleted = await db
      .delete(menuPempek)
      .where(eq(menuPempek.menuId, menuId))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ success: false, message: `Menu ${menuId} tidak ditemukan.` }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Produk ${menuId} berhasil dihapus.`,
      menuId,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus produk";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
