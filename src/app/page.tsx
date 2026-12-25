import PempekApp, { type StoreConfigState } from "@/components/PempekApp";
import { parseCukoOptions, readConfigMap } from "@/lib/helpers";
import { resolveTheme, type ThemeKey } from "@/lib/themes";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialConfig: StoreConfigState | undefined;

  try {
    const cfg = await readConfigMap();
    const validTheme = resolveTheme(cfg.ACTIVE_THEME).key as ThemeKey;
    initialConfig = {
      storeName: cfg.STORE_NAME || "Pempek Ayuk Ummi",
      adminWa: cfg.ADMIN_WA || "6282167647586",
      storeAddress: cfg.STORE_ADDRESS || "Jl. Perumahan Duta Asri Palem 9 blok c8 no 8 Tangerang Indonesia",
      bankInfo: cfg.BANK_INFO || "Bank BCA 5510426781 a.n. Septia Julita | QRIS tersedia via konfirmasi WA",
      activeTheme: validTheme,
      customAccentColor: cfg.THEME_ACCENT_COLOR || "",
      customBgColor: cfg.THEME_BG_COLOR || "",
      cukoOptions: parseCukoOptions(cfg.CUKO_OPTIONS),
      ongkir: {
        ambil: Number(cfg.ONGKIR_AMBIL) || 0,
        instan: Number(cfg.ONGKIR_INSTAN) || 15000,
        ekspedisi: Number(cfg.ONGKIR_EKSPEDISI) || 35000,
      },
    };
  } catch {
    initialConfig = undefined;
  }

  return <PempekApp initialConfig={initialConfig} />;
}
