export type ThemeKey = "default" | "idul-fitri" | "idul-adha" | "tahun-baru";
export type ThemeAnimation = "none" | "snow" | "stars-moon";

export interface ThemeDefinition {
  key: ThemeKey;
  name: string;
  shortLabel: string;
  description: string;
  animation: ThemeAnimation;
  defaultAccentHex: string;
  defaultAccentDarkHex: string;
  defaultBgHex: string;
  swatches: [string, string, string];
  heroBadge: string;
  heroTitle: string;
  heroAccentWord: string;
  heroSubtitle: string;
}

export const ACCENT_COLOR_PRESETS = [
  { name: "Olive Sage", hex: "#5A7254" },
  { name: "Emerald Idul Fitri", hex: "#0F5132" },
  { name: "Merah Natal", hex: "#B91C1C" },
  { name: "Emas Mewah", hex: "#B47B17" },
  { name: "Terracotta", hex: "#9A4A24" },
  { name: "Biru Royal", hex: "#1D4ED8" },
  { name: "Ungu Elegan", hex: "#6D28D9" },
];

export const BG_COLOR_PRESETS = [
  { name: "Putih Salju", hex: "#FFFFFF" },
  { name: "Abu Lembut", hex: "#F6F7F4" },
  { name: "Krem Ivory", hex: "#FAF8F2" },
  { name: "Rose Salju", hex: "#FFF5F5" },
  { name: "Mint Tipis", hex: "#F2FBF6" },
  { name: "Sand Hangat", hex: "#FBF7F2" },
];

export const THEMES: Record<ThemeKey, ThemeDefinition> = {
  default: {
    key: "default",
    name: "Premium Clean (Default)",
    shortLabel: "Premium Clean",
    description: "Tampilan bersih modern ala aplikasi pesan-antar premium dengan nuansa putih hangat dan Olive Sage.",
    animation: "none",
    defaultAccentHex: "#5A7254",
    defaultAccentDarkHex: "#3C4F38",
    defaultBgHex: "#F6F7F4",
    swatches: ["#F6F7F4", "#5A7254", "#3C4F38"],
    heroBadge: "Asli Palembang Premium",
    heroTitle: "Pempek Ikan Tenggiri Asli &",
    heroAccentWord: "Cuko Kental Gula Aren",
    heroSubtitle:
      "Dipilih dari ikan segar berkualitas tanpa pengawet. Tersedia goreng matang & frozen vacuum siap kirim ke seluruh Indonesia.",
  },
  "idul-fitri": {
    key: "idul-fitri",
    name: "Lebaran Idul Fitri",
    shortLabel: "Idul Fitri",
    description: "Nuansa Syawal mewah Emerald & Ivory dilengkapi animasi bulan sabit mengambang dan bintang berkelip halus.",
    animation: "stars-moon",
    defaultAccentHex: "#0F5132",
    defaultAccentDarkHex: "#0A3622",
    defaultBgHex: "#FAF8F2",
    swatches: ["#FAF8F2", "#0F5132", "#C9972C"],
    heroBadge: "Edisi Spesial Idul Fitri",
    heroTitle: "Hampers Lebaran Pempek Asli &",
    heroAccentWord: "Cuko Istimewa",
    heroSubtitle:
      "Sempurnakan silaturahmi Idul Fitri bersama keluarga dengan Paket Hampers Pempek Ayuk Ummi eksklusif.",
  },
  "idul-adha": {
    key: "idul-adha",
    name: "Lebaran Idul Adha",
    shortLabel: "Idul Adha",
    description: "Nuansa hangat berkah Qurban dengan palet Sand lembut, Terracotta klasik, dan aksen hangat.",
    animation: "none",
    defaultAccentHex: "#9A4A24",
    defaultAccentDarkHex: "#692E13",
    defaultBgHex: "#FBF7F2",
    swatches: ["#FBF7F2", "#9A4A24", "#6B7A40"],
    heroBadge: "Berkah Lebaran Idul Adha",
    heroTitle: "Sajian Pempek & Tekwan untuk",
    heroAccentWord: "Kumpul Keluarga",
    heroSubtitle:
      "Lengkapi hidangan hari raya Idul Adha bersama keluarga tercinta dengan Paket Keluarga Sultan & Tekwan Kering.",
  },
  "tahun-baru": {
    key: "tahun-baru",
    name: "Natal & Tahun Baru (Merah Putih)",
    shortLabel: "Natal & Tahun Baru",
    description: "Nuansa ceria Natal & Tahun Baru Merah-Putih yang bersih dan mewah dengan animasi salju turun halus.",
    animation: "snow",
    defaultAccentHex: "#B91C1C",
    defaultAccentDarkHex: "#7F1D1D",
    defaultBgHex: "#FFF8F8",
    swatches: ["#FFFFFF", "#B91C1C", "#DC2626"],
    heroBadge: "Promo Spesial Natal & Tahun Baru",
    heroTitle: "Rayakan Natal & Tahun Baru dengan",
    heroAccentWord: "Pesta Pempek Premium",
    heroSubtitle:
      "Pesan paket kumpul Natal & Tahun Baru lebih awal! Tersedia goreng hangat & frozen vacuum siap kirim.",
  },
};

export const THEME_LIST: ThemeDefinition[] = [
  THEMES.default,
  THEMES["idul-fitri"],
  THEMES["idul-adha"],
  THEMES["tahun-baru"],
];

export function resolveTheme(key: string | undefined | null): ThemeDefinition {
  if (key && key in THEMES) {
    return THEMES[key as ThemeKey];
  }
  return THEMES.default;
}

export function isValidHexColor(val: string | undefined | null): boolean {
  return typeof val === "string" && /^#[0-9A-Fa-f]{6}$/.test(val.trim());
}

/**
 * Menghitung warna gelap (darken) sederhana untuk gradasi banner dari hex warna utama.
 */
export function darkenHex(hex: string, amount = 0.28): string {
  if (!isValidHexColor(hex)) return "#1E293B";
  const clean = hex.replace("#", "");
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - amount)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - amount)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - amount)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}
