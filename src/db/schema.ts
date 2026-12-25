import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const menuPempek = pgTable("menu_pempek", {
  id: serial("id").primaryKey(),
  menuId: text("menu_id").notNull().unique(),
  namaMenu: text("nama_menu").notNull(),
  kategori: text("kategori").notNull(),
  harga: integer("harga").notNull(),
  satuan: text("satuan").notNull().default("pcs"),
  deskripsi: text("deskripsi").notNull().default(""),
  fotoUrl: text("foto_url").notNull().default(""),
  opsiVarian: text("opsi_varian").notNull().default("Goreng Matang,Frozen Vacuum"),
  statusStok: text("status_stok").notNull().default("Tersedia"),
  badgePromo: text("badge_promo").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderId: text("order_id").notNull().unique(),
  waktuOrder: text("waktu_order").notNull(),
  namaPelanggan: text("nama_pelanggan").notNull(),
  noWa: text("no_wa").notNull(),
  detailItemJson: text("detail_item_json").notNull(),
  ringkasanOrder: text("ringkasan_order").notNull(),
  totalItem: integer("total_item").notNull(),
  subtotal: integer("subtotal").notNull(),
  ongkir: integer("ongkir").notNull().default(0),
  totalBayar: integer("total_bayar").notNull(),
  metodeKirim: text("metode_kirim").notNull(),
  alamatKirim: text("alamat_kirim").notNull(),
  metodeBayar: text("metode_bayar").notNull(),
  catatan: text("catatan").notNull().default(""),
  statusOrder: text("status_order").notNull().default("Menunggu Konfirmasi"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const storeConfig = pgTable("store_config", {
  configKey: text("config_key").primaryKey(),
  configValue: text("config_value").notNull(),
  keterangan: text("keterangan").notNull().default(""),
});

export const galleryPhotos = pgTable("gallery_photos", {
  id: serial("id").primaryKey(),
  judul: text("judul").notNull(),
  caption: text("caption").notNull().default(""),
  imageUrl: text("image_url").notNull(),
  urutan: integer("urutan").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  nama: text("nama").notNull().default("Admin Pempek Ayuk Ummi"),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type MenuPempekRow = typeof menuPempek.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type StoreConfigRow = typeof storeConfig.$inferSelect;
export type GalleryPhotoRow = typeof galleryPhotos.$inferSelect;
export type AdminUserRow = typeof adminUsers.$inferSelect;
