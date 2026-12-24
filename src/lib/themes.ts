export type ThemeKey = "default" | "idul-fitri" | "idul-adha" | "tahun-baru";

export interface ThemeDefinition {
  key: ThemeKey;
  name: string;
  shortLabel: string;
  description: string;
  isDark: boolean;
  swatches: [string, string, string];
  heroBadge: string;
  heroTitle: string;
  heroAccentWord: string;
  heroSubtitle: string;
  // Tailwind semantic token classes
  pageBg: string;
  headerBg: string;
  cardBg: string;
  cardBorder: string;
  cardHover: string;
  softSurface: string;
  inputBg: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentBg: string;
  accentBgHover: string;
  accentTextOnFill: string;
  accentText: string;
  accentSoftBg: string;
  accentBorder: string;
  heroBg: string;
  heroText: string;
  heroSubText: string;
  badgeOverlayBg: string;
  badgeOverlayText: string;
  bottomNavBg: string;
  modalBg: string;
}

export const THEMES: Record<ThemeKey, ThemeDefinition> = {
  default: {
    key: "default",
    name: "Premium Clean (Default)",
    shortLabel: "Premium Clean",
    description: "Tampilan bersih modern ala aplikasi pesan-antar premium dengan nuansa putih hangat dan Olive Sage.",
    isDark: false,
    swatches: ["#F6F7F4", "#5A7254", "#1C241E"],
    heroBadge: "Asli Palembang Premium",
    heroTitle: "Pempek Ikan Tenggiri Asli &",
    heroAccentWord: "Cuko Kental Gula Aren",
    heroSubtitle:
      "Dipilih dari ikan segar berkualitas tanpa pengawet. Tersedia goreng matang instan Palembang & frozen vacuum kirim luar kota.",
    pageBg: "bg-[#F6F7F4] text-[#1A202C]",
    headerBg: "bg-[#F6F7F4]/90 border-black/[0.06]",
    cardBg: "bg-white shadow-[0_4px_20px_rgba(15,23,42,0.05)]",
    cardBorder: "border border-black/[0.06]",
    cardHover: "hover:shadow-[0_10px_28px_rgba(90,114,84,0.14)] hover:border-[#5A7254]/35",
    softSurface: "bg-[#EEF1EC]",
    inputBg: "bg-white border border-black/[0.08] text-[#1A202C] placeholder:text-slate-400",
    textPrimary: "text-[#1A202C]",
    textSecondary: "text-[#5A6577]",
    textMuted: "text-[#8A94A6]",
    accentBg: "bg-[#5A7254]",
    accentBgHover: "hover:bg-[#495E44]",
    accentTextOnFill: "text-white",
    accentText: "text-[#495E44]",
    accentSoftBg: "bg-[#5A7254]/10",
    accentBorder: "border-[#5A7254]/30",
    heroBg: "bg-gradient-to-br from-[#2B3A29] via-[#3B4E38] to-[#5A7254]",
    heroText: "text-white",
    heroSubText: "text-white/80",
    badgeOverlayBg: "bg-[#5A7254]/95",
    badgeOverlayText: "text-white",
    bottomNavBg: "bg-white/95 border-black/[0.08]",
    modalBg: "bg-white border border-black/[0.08]",
  },
  "idul-fitri": {
    key: "idul-fitri",
    name: "Lebaran Idul Fitri",
    shortLabel: "Idul Fitri",
    description: "Nuansa Syawal mewah dengan perpaduan Ivory hangat, Deep Emerald, dan aksen Emas Hampers Lebaran.",
    isDark: false,
    swatches: ["#FAF8F2", "#0F5132", "#C9972C"],
    heroBadge: "Edisi Spesial Idul Fitri 1447 H",
    heroTitle: "Hampers Lebaran Pempek Asli &",
    heroAccentWord: "Cuko Istimewa",
    heroSubtitle:
      "Sempurnakan silaturahmi Idul Fitri dengan Paket Hampers Palembang eksklusif lengkap kartu ucapan & kirim kilat luar kota.",
    pageBg: "bg-[#FAF8F2] text-[#14261C]",
    headerBg: "bg-[#FAF8F2]/92 border-[#C9972C]/20",
    cardBg: "bg-white shadow-[0_4px_20px_rgba(15,81,50,0.06)]",
    cardBorder: "border border-[#C9972C]/20",
    cardHover: "hover:shadow-[0_10px_28px_rgba(15,81,50,0.14)] hover:border-[#0F5132]/40",
    softSurface: "bg-[#F1EDE0]",
    inputBg: "bg-white border border-[#C9972C]/30 text-[#14261C] placeholder:text-[#7D8576]",
    textPrimary: "text-[#14261C]",
    textSecondary: "text-[#4C5E53]",
    textMuted: "text-[#7D8A82]",
    accentBg: "bg-[#0F5132]",
    accentBgHover: "hover:bg-[#0B3D26]",
    accentTextOnFill: "text-white",
    accentText: "text-[#0F5132]",
    accentSoftBg: "bg-[#0F5132]/10",
    accentBorder: "border-[#C9972C]/45",
    heroBg: "bg-gradient-to-br from-[#0A3622] via-[#0F5132] to-[#1D6B45]",
    heroText: "text-[#FFFDF7]",
    heroSubText: "text-[#E6EFE9]",
    badgeOverlayBg: "bg-[#C9972C]",
    badgeOverlayText: "text-[#14261C]",
    bottomNavBg: "bg-[#FFFDF8]/95 border-[#C9972C]/25",
    modalBg: "bg-[#FFFDF9] border border-[#C9972C]/25",
  },
  "idul-adha": {
    key: "idul-adha",
    name: "Lebaran Idul Adha",
    shortLabel: "Idul Adha",
    description: "Nuansa hangat berkah Qurban dengan palet Sand lembut, Terracotta klasik, dan Olive Gold.",
    isDark: false,
    swatches: ["#FBF7F2", "#9A4A24", "#6B7A40"],
    heroBadge: "Berkah Lebaran Idul Adha",
    heroTitle: "Sajian Pempek & Tekwan untuk",
    heroAccentWord: "Kumpul Keluarga",
    heroSubtitle:
      "Lengkapi hidangan hari raya Idul Adha bersama keluarga tercinta dengan Paket Keluarga Sultan & Tekwan Kering Palembang.",
    pageBg: "bg-[#FBF7F2] text-[#281A12]",
    headerBg: "bg-[#FBF7F2]/92 border-[#9A4A24]/15",
    cardBg: "bg-white shadow-[0_4px_20px_rgba(154,74,36,0.06)]",
    cardBorder: "border border-[#9A4A24]/15",
    cardHover: "hover:shadow-[0_10px_28px_rgba(154,74,36,0.14)] hover:border-[#9A4A24]/40",
    softSurface: "bg-[#F3EAE0]",
    inputBg: "bg-white border border-[#9A4A24]/25 text-[#281A12] placeholder:text-[#8E7A6D]",
    textPrimary: "text-[#281A12]",
    textSecondary: "text-[#634E41]",
    textMuted: "text-[#948073]",
    accentBg: "bg-[#9A4A24]",
    accentBgHover: "hover:bg-[#7D3A1B]",
    accentTextOnFill: "text-white",
    accentText: "text-[#9A4A24]",
    accentSoftBg: "bg-[#9A4A24]/10",
    accentBorder: "border-[#9A4A24]/35",
    heroBg: "bg-gradient-to-br from-[#5C2912] via-[#853D1C] to-[#A6562E]",
    heroText: "text-[#FFFBF7]",
    heroSubText: "text-[#F7E8DE]",
    badgeOverlayBg: "bg-[#6B7A40]",
    badgeOverlayText: "text-white",
    bottomNavBg: "bg-[#FFFDFB]/95 border-[#9A4A24]/20",
    modalBg: "bg-[#FFFDFB] border border-[#9A4A24]/20",
  },
  "tahun-baru": {
    key: "tahun-baru",
    name: "Tahun Baru (Festive Dark)",
    shortLabel: "Tahun Baru",
    description: "Nuansa malam perayaan Tahun Baru elegan dengan Midnight Navy, Glassmorphism, dan Champagne Gold.",
    isDark: true,
    swatches: ["#0B1120", "#151E32", "#F5C451"],
    heroBadge: "Promo Spesial Tahun Baru 2027",
    heroTitle: "Rayakan Malam Tahun Baru dengan",
    heroAccentWord: "Pesta Pempek Premium",
    heroSubtitle:
      "Pesan paket kumpul tahun baru lebih awal! Tersedia goreng hangat untuk pesta rumah & frozen vacuum tahan kirim.",
    pageBg: "bg-[#0B1120] text-[#F1F5F9]",
    headerBg: "bg-[#0B1120]/90 border-white/10",
    cardBg: "bg-[#151E32]/90 shadow-[0_8px_28px_rgba(0,0,0,0.35)] backdrop-blur-md",
    cardBorder: "border border-white/10",
    cardHover: "hover:border-[#F5C451]/45 hover:shadow-[0_0_24px_rgba(245,196,81,0.16)]",
    softSurface: "bg-[#1C2740]",
    inputBg: "bg-[#151E32] border border-white/15 text-white placeholder:text-slate-400",
    textPrimary: "text-[#F8FAFC]",
    textSecondary: "text-[#94A3B8]",
    textMuted: "text-[#64748B]",
    accentBg: "bg-[#F5C451]",
    accentBgHover: "hover:bg-[#E5B23E]",
    accentTextOnFill: "text-[#0B1120]",
    accentText: "text-[#F5C451]",
    accentSoftBg: "bg-[#F5C451]/15",
    accentBorder: "border-[#F5C451]/40",
    heroBg: "bg-gradient-to-br from-[#0F172A] via-[#1B2747] to-[#2B2344] border border-[#F5C451]/30",
    heroText: "text-white",
    heroSubText: "text-slate-300",
    badgeOverlayBg: "bg-[#F5C451]",
    badgeOverlayText: "text-[#0B1120]",
    bottomNavBg: "bg-[#11192C]/95 border-white/10",
    modalBg: "bg-[#151E32] border border-white/15",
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
