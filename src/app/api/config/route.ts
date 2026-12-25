import { NextResponse } from "next/server";
import { parseCukoOptions, readConfigMap } from "@/lib/helpers";

export async function GET() {
  try {
    const cfg = await readConfigMap();
    return NextResponse.json({
      success: true,
      config: {
        storeName: cfg.STORE_NAME,
        adminWa: cfg.ADMIN_WA,
        storeAddress: cfg.STORE_ADDRESS,
        bankInfo: cfg.BANK_INFO,
        activeTheme: cfg.ACTIVE_THEME || "default",
        customAccentColor: cfg.THEME_ACCENT_COLOR || "",
        customBgColor: cfg.THEME_BG_COLOR || "",
        cukoOptions: parseCukoOptions(cfg.CUKO_OPTIONS),
        ongkir: {
          ambil: Number(cfg.ONGKIR_AMBIL) || 0,
          instan: Number(cfg.ONGKIR_INSTAN) || 15000,
          ekspedisi: Number(cfg.ONGKIR_EKSPEDISI) || 35000,
        },
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memuat konfigurasi";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
