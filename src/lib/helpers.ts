import { db } from "@/db";
import { menuPempek, orders, storeConfig } from "@/db/schema";
import { like } from "drizzle-orm";

export const ALLOWED_STATUSES = [
  "Menunggu Konfirmasi",
  "Sedang Dipacking/Digoreng",
  "Dikirim",
  "Selesai",
  "Dibatalkan",
] as const;

export function getJakartaNow(): { ymd: string; dmy: string; display: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date());

  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;

  return {
    ymd: `${map.year}${map.month}${map.day}`,
    dmy: `${map.day}/${map.month}/${map.year}`,
    display: `${map.day}/${map.month}/${map.year} ${map.hour}:${map.minute}:${map.second}`,
  };
}

export const DEFAULT_CUKO_OPTIONS = [
  "Cuko Pedas Mantap",
  "Cuko Sedang",
  "Cuko Manis",
];

export function parseCukoOptions(raw: string | undefined | null): string[] {
  if (!raw) return [...DEFAULT_CUKO_OPTIONS];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed
        .map((s) => String(s || "").trim())
        .filter((s, idx, arr) => s.length > 0 && arr.indexOf(s) === idx);
      if (cleaned.length > 0) return cleaned.slice(0, 6);
    }
  } catch {
    const split = String(raw)
      .split(",")
      .map((s) => s.trim())
      .filter((s, idx, arr) => s.length > 0 && arr.indexOf(s) === idx);
    if (split.length > 0) return split.slice(0, 6);
  }
  return [...DEFAULT_CUKO_OPTIONS];
}

export async function readConfigMap(): Promise<Record<string, string>> {
  const rows = await db.select().from(storeConfig);
  const map: Record<string, string> = {
    STORE_NAME: "Pempek Ayuk Ummi",
    ADMIN_WA: "6282167647586",
    ADMIN_PIN: "123456",
    ONGKIR_AMBIL: "0",
    ONGKIR_INSTAN: "15000",
    ONGKIR_EKSPEDISI: "35000",
    STORE_ADDRESS: "Jl. Perumahan Duta Asri Palem 9 blok c8 no 8 Tangerang Indonesia",
    BANK_INFO: "Bank BCA 5510426781 a.n. Septia Julita | QRIS tersedia via konfirmasi WA",
    ACTIVE_THEME: "default",
    THEME_ACCENT_COLOR: "",
    THEME_BG_COLOR: "",
    CUKO_OPTIONS: JSON.stringify(DEFAULT_CUKO_OPTIONS),
  };
  for (const r of rows) {
    if (r.configKey) map[r.configKey] = r.configValue;
  }
  return map;
}

export async function verifyAdminPinValue(pinInput: string | null | undefined): Promise<boolean> {
  const cfg = await readConfigMap();
  const expected = (cfg.ADMIN_PIN || "123456").trim();
  const actual = String(pinInput || "").trim();
  return actual.length > 0 && actual === expected;
}

export function resolveOngkir(metodeKirim: string, cfg: Record<string, string>): number {
  const m = String(metodeKirim || "").toLowerCase();
  if (m.includes("ambil")) return Number(cfg.ONGKIR_AMBIL) || 0;
  if (m.includes("ekspedisi") || m.includes("luar kota")) return Number(cfg.ONGKIR_EKSPEDISI) || 35000;
  return Number(cfg.ONGKIR_INSTAN) || 15000;
}

export async function generateNextOrderId(): Promise<string> {
  const { ymd } = getJakartaNow();
  const prefix = `ORD-${ymd}-`;
  const existing = await db
    .select({ orderId: orders.orderId })
    .from(orders)
    .where(like(orders.orderId, `${prefix}%`));

  let maxSeq = 0;
  for (const row of existing) {
    const seq = parseInt(row.orderId.slice(prefix.length), 10);
    if (!Number.isNaN(seq) && seq > maxSeq) maxSeq = seq;
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

export async function generateNextMenuId(): Promise<string> {
  const prefix = "MNU-";
  const existing = await db
    .select({ menuId: menuPempek.menuId })
    .from(menuPempek)
    .where(like(menuPempek.menuId, `${prefix}%`));

  let maxSeq = 0;
  for (const row of existing) {
    const seq = parseInt(row.menuId.slice(prefix.length), 10);
    if (!Number.isNaN(seq) && seq > maxSeq) maxSeq = seq;
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

export interface OrderItemDetail {
  menuId: string;
  nama: string;
  harga: number;
  qty: number;
  varian: string;
  cuko: string;
  catatan: string;
  lineTotal: number;
}

export function serializeOrderRow(r: typeof orders.$inferSelect) {
  let items: OrderItemDetail[] = [];
  try {
    items = JSON.parse(r.detailItemJson || "[]");
  } catch {
    items = [];
  }
  return {
    orderId: r.orderId,
    waktuOrder: r.waktuOrder,
    nama: r.namaPelanggan,
    noWa: r.noWa,
    items,
    ringkasan: r.ringkasanOrder,
    totalItem: r.totalItem,
    subtotal: r.subtotal,
    ongkir: r.ongkir,
    totalBayar: r.totalBayar,
    metodeKirim: r.metodeKirim,
    alamat: r.alamatKirim,
    metodeBayar: r.metodeBayar,
    catatan: r.catatan,
    statusOrder: r.statusOrder,
  };
}

export function serializeMenuRow(m: typeof menuPempek.$inferSelect) {
  const opsiVarian = (m.opsiVarian || "Goreng Matang,Frozen Vacuum")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    menuId: m.menuId,
    nama: m.namaMenu,
    kategori: m.kategori,
    harga: m.harga,
    satuan: m.satuan,
    deskripsi: m.deskripsi,
    fotoUrl: m.fotoUrl,
    opsiVarian: opsiVarian.length > 0 ? opsiVarian : ["Goreng Matang", "Frozen Vacuum"],
    opsiVarianRaw: m.opsiVarian,
    statusStok: m.statusStok,
    badgePromo: m.badgePromo,
  };
}
