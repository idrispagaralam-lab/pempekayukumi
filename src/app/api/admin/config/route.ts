import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { storeConfig } from "@/db/schema";
import { verifyAdminPinValue } from "@/lib/helpers";
import { THEMES } from "@/lib/themes";

export async function PATCH(req: NextRequest) {
  try {
    const pin = req.headers.get("x-admin-pin");
    if (!(await verifyAdminPinValue(pin))) {
      return NextResponse.json({ success: false, message: "PIN Admin tidak valid." }, { status: 401 });
    }

    const body = await req.json();
    const updates: Array<{ key: string; value: string; ket: string }> = [];

    if (typeof body.activeTheme === "string") {
      const themeKey = body.activeTheme.trim();
      if (!(themeKey in THEMES)) {
        return NextResponse.json({ success: false, message: "Pilihan tema tidak valid." }, { status: 400 });
      }
      updates.push({
        key: "ACTIVE_THEME",
        value: themeKey,
        ket: "Tema musiman storefront aktif (default, idul-fitri, idul-adha, tahun-baru)",
      });
    }

    if (typeof body.adminWa === "string" && body.adminWa.trim().length >= 9) {
      updates.push({
        key: "ADMIN_WA",
        value: body.adminWa.trim().replace(/[^0-9]/g, ""),
        ket: "Nomor WhatsApp Admin format internasional tanpa tanda +",
      });
    }

    if (typeof body.storeAddress === "string" && body.storeAddress.trim().length >= 5) {
      updates.push({
        key: "STORE_ADDRESS",
        value: body.storeAddress.trim(),
        ket: "Alamat dapur untuk pengambilan langsung & tampilan header",
      });
    }

    if (updates.length === 0) {
      return NextResponse.json({ success: false, message: "Tidak ada perubahan konfigurasi." }, { status: 400 });
    }

    for (const u of updates) {
      await db
        .insert(storeConfig)
        .values({ configKey: u.key, configValue: u.value, keterangan: u.ket })
        .onConflictDoUpdate({
          target: storeConfig.configKey,
          set: { configValue: u.value },
        });
    }

    return NextResponse.json({
      success: true,
      message: "Pengaturan & tema toko berhasil diperbarui!",
      updatedKeys: updates.map((u) => u.key),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan pengaturan";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
