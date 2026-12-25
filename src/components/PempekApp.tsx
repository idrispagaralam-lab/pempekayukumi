"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ClipboardCopy,
  Clock,
  Eye,
  EyeOff,
  Home,
  Image as ImageIcon,
  Lock,
  LogOut,
  MapPin,
  Minus,
  Package,
  Palette,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  ACCENT_COLOR_PRESETS,
  BG_COLOR_PRESETS,
  darkenHex,
  isValidHexColor,
  resolveTheme,
  THEME_LIST,
  type ThemeAnimation,
  type ThemeKey,
} from "@/lib/themes";

interface MenuItem {
  menuId: string;
  nama: string;
  kategori: string;
  harga: number;
  satuan: string;
  deskripsi: string;
  fotoUrl: string;
  opsiVarian: string[];
  opsiVarianRaw: string;
  statusStok: string;
  badgePromo: string;
}

interface CartItem {
  key: string;
  menuId: string;
  nama: string;
  harga: number;
  varian: string;
  cuko: string;
  catatan: string;
  qty: number;
}

interface OrderItemDetail {
  menuId: string;
  nama: string;
  harga: number;
  qty: number;
  varian: string;
  cuko: string;
  catatan: string;
  lineTotal: number;
}

interface OrderRecord {
  orderId: string;
  waktuOrder: string;
  nama: string;
  noWa: string;
  items: OrderItemDetail[];
  ringkasan: string;
  totalItem: number;
  subtotal: number;
  ongkir: number;
  totalBayar: number;
  metodeKirim: string;
  alamat: string;
  metodeBayar: string;
  catatan: string;
  statusOrder: string;
}

export interface StoreConfigState {
  storeName: string;
  adminWa: string;
  storeAddress: string;
  bankInfo: string;
  activeTheme: ThemeKey;
  customAccentColor: string;
  customBgColor: string;
  cukoOptions: string[];
  ongkir: {
    ambil: number;
    instan: number;
    ekspedisi: number;
  };
}

interface ToastMsg {
  id: number;
  text: string;
  isError?: boolean;
}

interface GalleryPhoto {
  id: number;
  judul: string;
  caption: string;
  imageUrl: string;
  urutan: number;
}

function compressImageFile(file: File, maxWidth = 900, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Format gambar tidak didukung."));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Browser tidak mendukung kompresi gambar."));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

const CUKO_LEVELS = ["Cuko Pedas Mantap", "Cuko Sedang", "Cuko Manis"];
const ORDER_STEPS = ["Menunggu Konfirmasi", "Sedang Dipacking/Digoreng", "Dikirim", "Selesai"];
const ALL_STATUSES = [
  "Menunggu Konfirmasi",
  "Sedang Dipacking/Digoreng",
  "Dikirim",
  "Selesai",
  "Dibatalkan",
];
const MENU_CATEGORIES = [
  "Pempek Satuan",
  "Paket Hampers/Keluarga",
  "Frozen Vacuum Luar Kota",
  "Cuko & Tambahan",
];

// Deterministic snowflake positions (no hydration mismatch)
const SNOWFLAKES = [
  { left: "4%", size: 12, duration: "9s", delay: "0s" },
  { left: "11%", size: 16, duration: "12s", delay: "1.8s" },
  { left: "19%", size: 10, duration: "8.5s", delay: "3.2s" },
  { left: "27%", size: 14, duration: "11s", delay: "0.7s" },
  { left: "35%", size: 18, duration: "13s", delay: "2.4s" },
  { left: "43%", size: 11, duration: "9.5s", delay: "4.1s" },
  { left: "51%", size: 15, duration: "10.5s", delay: "1.2s" },
  { left: "59%", size: 13, duration: "12.5s", delay: "3.7s" },
  { left: "67%", size: 17, duration: "9.8s", delay: "0.4s" },
  { left: "75%", size: 11, duration: "11.5s", delay: "2.9s" },
  { left: "83%", size: 15, duration: "10.2s", delay: "1.5s" },
  { left: "91%", size: 13, duration: "12.8s", delay: "4.5s" },
  { left: "96%", size: 10, duration: "8.8s", delay: "2.1s" },
];

const STARS_POSITIONS = [
  { top: "14%", right: "18%", size: 14, duration: "2.4s", delay: "0s" },
  { top: "28%", right: "32%", size: 10, duration: "3.1s", delay: "0.6s" },
  { top: "58%", right: "26%", size: 12, duration: "2.7s", delay: "1.2s" },
  { top: "20%", right: "8%", size: 11, duration: "3.4s", delay: "0.4s" },
  { top: "68%", right: "10%", size: 15, duration: "2.2s", delay: "0.9s" },
  { top: "42%", right: "40%", size: 9, duration: "2.9s", delay: "1.5s" },
];

function formatRupiah(num: number): string {
  return "Rp " + (Number(num) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "Selesai":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "Dikirim":
      return "bg-violet-50 text-violet-700 border border-violet-200";
    case "Sedang Dipacking/Digoreng":
      return "bg-sky-50 text-sky-700 border border-sky-200";
    case "Dibatalkan":
      return "bg-rose-50 text-rose-700 border border-rose-200";
    default:
      return "bg-amber-50 text-amber-700 border border-amber-200";
  }
}

/**
 * Overlay animasi salju halus seluruh layar khusus tema Natal & Tahun Baru.
 */
function SnowfallOverlay({ active, accentHex }: { active: boolean; accentHex: string }) {
  if (!active) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
      {SNOWFLAKES.map((f, idx) => (
        <svg
          key={idx}
          className="animate-snowfall absolute -top-6"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            animationDuration: f.duration,
            animationDelay: f.delay,
          }}
          viewBox="0 0 24 24"
          fill="none"
        >
          <path
            d="M12 2V22M2 12H22M4.93 4.93L19.07 19.07M19.07 4.93L4.93 19.07"
            stroke={idx % 3 === 0 ? accentHex : "#FFFFFF"}
            strokeOpacity={idx % 3 === 0 ? "0.45" : "0.95"}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle
            cx="12"
            cy="12"
            r="2.4"
            fill={idx % 3 === 0 ? accentHex : "#FFFFFF"}
            fillOpacity={idx % 3 === 0 ? "0.4" : "0.95"}
          />
        </svg>
      ))}
    </div>
  );
}

/**
 * Ornamen & animasi di dalam Hero Banner sesuai tema aktif.
 */
function HeroThemeDecoration({ animation }: { animation: ThemeAnimation }) {
  if (animation === "stars-moon") {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Bulan Sabit Mengambang Halus */}
        <svg
          className="animate-float-slow absolute top-4 right-5 h-24 w-24 opacity-90 sm:top-5 sm:right-8 sm:h-32 sm:w-32"
          viewBox="0 0 120 120"
          fill="none"
        >
          <path
            d="M78 18A42 42 0 1 0 104 88A33 33 0 1 1 78 18Z"
            fill="#FDE68A"
            fillOpacity="0.9"
          />
        </svg>
        {/* Bintang-bintang Berkelip */}
        {STARS_POSITIONS.map((s, idx) => (
          <svg
            key={idx}
            className="animate-twinkle absolute"
            style={{
              top: s.top,
              right: s.right,
              width: s.size,
              height: s.size,
              animationDuration: s.duration,
              animationDelay: s.delay,
            }}
            viewBox="0 0 24 24"
            fill="#FEF08A"
          >
            <path d="M12 2L14.4 9.2L22 12L14.4 14.8L12 22L9.6 14.8L2 12L9.6 9.2L12 2Z" />
          </svg>
        ))}
      </div>
    );
  }

  if (animation === "snow") {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <svg
          className="animate-float-slow absolute -top-3 -right-3 h-36 w-36 opacity-25"
          viewBox="0 0 120 120"
          fill="none"
        >
          <path
            d="M60 10V110M10 60H110M24 24L96 96M96 24L24 96"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="60" cy="60" r="14" stroke="#FFFFFF" strokeWidth="2.5" />
        </svg>
      </div>
    );
  }

  return (
    <svg
      className="pointer-events-none absolute -right-8 -bottom-8 h-44 w-44 opacity-15"
      viewBox="0 0 160 160"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="80" cy="80" r="68" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="80" cy="80" r="44" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="6 6" />
    </svg>
  );
}

const DEFAULT_STORE_CONFIG: StoreConfigState = {
  storeName: "Pempek Ayuk Ummi",
  adminWa: "6282167647586",
  storeAddress: "Jl. Perumahan Duta Asri Palem 9 blok c8 no 8 Tangerang Indonesia",
  bankInfo: "Bank BCA 5510426781 a.n. Septia Julita | QRIS tersedia via konfirmasi WA",
  activeTheme: "default",
  customAccentColor: "",
  customBgColor: "",
  cukoOptions: [...CUKO_LEVELS],
  ongkir: { ambil: 0, instan: 15000, ekspedisi: 35000 },
};

export default function PempekApp({ initialConfig }: { initialConfig?: StoreConfigState }) {
  const [view, setView] = useState<"store" | "track" | "admin">("store");
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const [config, setConfig] = useState<StoreConfigState>(initialConfig || DEFAULT_STORE_CONFIG);

  const theme = useMemo(() => resolveTheme(config.activeTheme), [config.activeTheme]);
  const accentHex = useMemo(
    () => (isValidHexColor(config.customAccentColor) ? config.customAccentColor : theme.defaultAccentHex),
    [config.customAccentColor, theme.defaultAccentHex]
  );
  const accentDarkHex = useMemo(() => darkenHex(accentHex, 0.3), [accentHex]);
  const bgHex = useMemo(
    () => (isValidHexColor(config.customBgColor) ? config.customBgColor : theme.defaultBgHex),
    [config.customBgColor, theme.defaultBgHex]
  );

  // Catalog state + client-side cache
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [topPicks, setTopPicks] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<string[]>(["Semua Menu", ...MENU_CATEGORIES]);
  const [activeCategory, setActiveCategory] = useState("Semua Menu");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [menuHasMore, setMenuHasMore] = useState(false);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuLoadingMore, setMenuLoadingMore] = useState(false);
  const menuCacheRef = useRef<Record<string, { items: MenuItem[]; hasMore: boolean }>>({});

  // Cart & Modals
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<MenuItem | null>(null);
  const [draftVarian, setDraftVarian] = useState("Goreng Matang");
  const [draftCuko, setDraftCuko] = useState(CUKO_LEVELS[0]);
  const [draftQty, setDraftQty] = useState(1);
  const [draftNote, setDraftNote] = useState("");

  // Checkout & Receipt
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [coNama, setCoNama] = useState("");
  const [coNoWa, setCoNoWa] = useState("");
  const [coMetodeKirim, setCoMetodeKirim] = useState("Kurir Instan");
  const [coAlamat, setCoAlamat] = useState("");
  const [coMetodeBayar, setCoMetodeBayar] = useState("QRIS");
  const [coCatatan, setCoCatatan] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<OrderRecord | null>(null);

  // Tracking
  const [trackQuery, setTrackQuery] = useState("");
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackResults, setTrackResults] = useState<OrderRecord[] | null>(null);

  // Admin (Email + Password + HttpOnly Session Cookie)
  const [adminEmailInput, setAdminEmailInput] = useState("");
  const [adminPasswordInput, setAdminPasswordInput] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [adminUser, setAdminUser] = useState<{ id: number; email: string; nama: string } | null>(null);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [adminVerifying, setAdminVerifying] = useState(false);

  // Admin Account Security Form (Change Email / Password)
  const [accEmail, setAccEmail] = useState("");
  const [accCurrentPassword, setAccCurrentPassword] = useState("");
  const [accNewPassword, setAccNewPassword] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);
  const [adminSubtab, setAdminSubtab] = useState<"orders" | "menus" | "gallery" | "theme">("orders");
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>([]);
  const [adminOrdersHasMore, setAdminOrdersHasMore] = useState(false);
  const [adminOrdersLoading, setAdminOrdersLoading] = useState(false);
  const [adminSearch, setAdminSearch] = useState("");
  const [debouncedAdminSearch, setDebouncedAdminSearch] = useState("");
  const [adminStatusFilter, setAdminStatusFilter] = useState("Semua");
  const [adminSummary, setAdminSummary] = useState({
    todayOrders: 0,
    pendingOrders: 0,
    todayRevenue: 0,
  });
  const [adminMenus, setAdminMenus] = useState<MenuItem[]>([]);
  const [adminMenusLoading, setAdminMenusLoading] = useState(false);

  // Admin Theme, Color & Store Settings
  const [savingThemeKey, setSavingThemeKey] = useState<string>("");
  const [savingColors, setSavingColors] = useState(false);
  const [cfgStoreName, setCfgStoreName] = useState(
    (initialConfig || DEFAULT_STORE_CONFIG).storeName
  );
  const [cfgAdminWa, setCfgAdminWa] = useState(
    (initialConfig || DEFAULT_STORE_CONFIG).adminWa
  );
  const [cfgStoreAddress, setCfgStoreAddress] = useState(
    (initialConfig || DEFAULT_STORE_CONFIG).storeAddress
  );
  const [savingStoreSettings, setSavingStoreSettings] = useState(false);

  // CMS Pilihan Level Cuko
  const [cfgCukoOptions, setCfgCukoOptions] = useState<string[]>(
    (initialConfig || DEFAULT_STORE_CONFIG).cukoOptions?.length
      ? (initialConfig || DEFAULT_STORE_CONFIG).cukoOptions
      : [...CUKO_LEVELS]
  );
  const [newCukoInput, setNewCukoInput] = useState("");
  const [savingCuko, setSavingCuko] = useState(false);

  // Menu Form Modal (Admin)
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingMenuId, setEditingMenuId] = useState("");
  const [mfNama, setMfNama] = useState("");
  const [mfKategori, setMfKategori] = useState("Pempek Satuan");
  const [mfHarga, setMfHarga] = useState("");
  const [mfSatuan, setMfSatuan] = useState("pcs");
  const [mfStatusStok, setMfStatusStok] = useState("Tersedia");
  const [mfBadge, setMfBadge] = useState("");
  const [mfVarian, setMfVarian] = useState("Goreng Matang,Frozen Vacuum");
  const [mfFotoUrl, setMfFotoUrl] = useState("");
  const [mfDeskripsi, setMfDeskripsi] = useState("");
  const [savingMenu, setSavingMenu] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Gallery Storefront & CMS
  const [gallery, setGallery] = useState<GalleryPhoto[]>([]);
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [editingGalleryId, setEditingGalleryId] = useState<number | null>(null);
  const [gfJudul, setGfJudul] = useState("");
  const [gfCaption, setGfCaption] = useState("");
  const [gfImageUrl, setGfImageUrl] = useState("");
  const [savingGallery, setSavingGallery] = useState(false);

  // Custom Confirm Delete Modal (Anti window.confirm)
  const [confirmDelete, setConfirmDelete] = useState<{
    type: "menu" | "gallery";
    id: string | number;
    label: string;
  } | null>(null);
  const [deletingItem, setDeletingItem] = useState(false);

  const pushToast = useCallback((text: string, isError = false) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text, isError }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedAdminSearch(adminSearch.trim()), 280);
    return () => clearTimeout(t);
  }, [adminSearch]);

  // Load Store Config & Gallery Photos
  const fetchGallery = useCallback(async () => {
    try {
      const r = await fetch("/api/gallery");
      const res = await r.json();
      if (res?.success && Array.isArray(res.photos)) {
        setGallery(res.photos);
      }
    } catch {
      // Abaikan jika gagal awal
    }
  }, []);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && res.config) {
          setConfig(res.config);
          setCfgStoreName(res.config.storeName || "Pempek Ayuk Ummi");
          setCfgAdminWa(res.config.adminWa || "");
          setCfgStoreAddress(res.config.storeAddress || "");
          if (Array.isArray(res.config.cukoOptions) && res.config.cukoOptions.length > 0) {
            setCfgCukoOptions(res.config.cukoOptions);
          }
        }
      })
      .catch(() => {});
    fetchGallery();
    // Auto-restore sesi Admin dari HttpOnly cookie
    fetch("/api/admin/me")
      .then((r) => r.json())
      .then((res) => {
        if (res?.authenticated && res.admin) {
          setAdminUser(res.admin);
          setAccEmail(res.admin.email || "");
          setAdminLoggedIn(true);
        }
      })
      .catch(() => {});
  }, [fetchGallery]);

  const fetchCatalog = useCallback(
    async (append: boolean, forceRefresh = false) => {
      const cacheKey = `${activeCategory}||${debouncedSearch}`;
      if (!append && !forceRefresh && menuCacheRef.current[cacheKey]) {
        const cached = menuCacheRef.current[cacheKey];
        setMenus(cached.items);
        setMenuHasMore(cached.hasMore);
        setMenuLoading(false);
        return;
      }

      const offset = append ? menus.length : 0;
      if (append) setMenuLoadingMore(true);
      else setMenuLoading(true);

      try {
        const qs = new URLSearchParams({
          category: activeCategory,
          search: debouncedSearch,
          limit: "8",
          offset: String(offset),
          includeOutOfStock: "true",
        });
        const r = await fetch(`/api/menu?${qs.toString()}`);
        const res = await r.json();
        if (!res?.success) {
          pushToast(res?.message || "Gagal memuat katalog menu.", true);
          return;
        }
        if (Array.isArray(res.categories) && res.categories.length > 1) {
          setCategories(res.categories);
        }
        const nextItems: MenuItem[] = append ? [...menus, ...(res.items || [])] : res.items || [];
        setMenus(nextItems);
        setMenuHasMore(Boolean(res.hasMore));
        menuCacheRef.current[cacheKey] = {
          items: nextItems,
          hasMore: Boolean(res.hasMore),
        };

        if (!append && activeCategory === "Semua Menu" && !debouncedSearch && nextItems.length > 0) {
          const featured = nextItems.filter(
            (x) => x.badgePromo.toLowerCase().includes("best") || x.kategori.includes("Hampers")
          );
          setTopPicks(featured.length >= 3 ? featured.slice(0, 6) : nextItems.slice(0, 5));
        }
      } catch {
        pushToast("Koneksi gagal saat memuat katalog.", true);
      } finally {
        setMenuLoading(false);
        setMenuLoadingMore(false);
      }
    },
    [activeCategory, debouncedSearch, menus, pushToast]
  );

  useEffect(() => {
    fetchCatalog(false, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory, debouncedSearch]);

  const cartTotals = useMemo(() => {
    let totalQty = 0;
    let subtotal = 0;
    for (const item of cart) {
      totalQty += item.qty;
      subtotal += item.harga * item.qty;
    }
    return { totalQty, subtotal };
  }, [cart]);

  const currentOngkir = useMemo(() => {
    const m = coMetodeKirim.toLowerCase();
    if (m.includes("ambil")) return config.ongkir.ambil;
    if (m.includes("ekspedisi") || m.includes("luar kota")) return config.ongkir.ekspedisi;
    return config.ongkir.instan;
  }, [coMetodeKirim, config.ongkir]);

  const activeCukoList = useMemo(
    () => (config.cukoOptions && config.cukoOptions.length > 0 ? config.cukoOptions : CUKO_LEVELS),
    [config.cukoOptions]
  );

  function openVariantModal(m: MenuItem) {
    setSelectedMenu(m);
    setDraftVarian(m.opsiVarian[0] || "Goreng Matang");
    setDraftCuko(activeCukoList[0] || CUKO_LEVELS[0]);
    setDraftQty(1);
    setDraftNote("");
  }

  function addDraftToCart() {
    if (!selectedMenu) return;
    const note = draftNote.trim();
    const key = `${selectedMenu.menuId}|${draftVarian}|${draftCuko}|${note}`;
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.key === key);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + draftQty };
        return copy;
      }
      return [
        ...prev,
        {
          key,
          menuId: selectedMenu.menuId,
          nama: selectedMenu.nama,
          harga: selectedMenu.harga,
          varian: draftVarian,
          cuko: draftCuko,
          catatan: note,
          qty: draftQty,
        },
      ];
    });
    pushToast(`${selectedMenu.nama} ditambahkan ke keranjang.`);
    setSelectedMenu(null);
  }

  function updateCartQty(idx: number, delta: number) {
    setCart((prev) => {
      const copy = [...prev];
      const next = copy[idx].qty + delta;
      if (next <= 0) copy.splice(idx, 1);
      else copy[idx] = { ...copy[idx], qty: next };
      return copy;
    });
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;

    setSubmittingOrder(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: coNama.trim(),
          noWa: coNoWa.trim(),
          metodeKirim: coMetodeKirim,
          alamat: coAlamat.trim(),
          metodeBayar: coMetodeBayar,
          catatan: coCatatan.trim(),
          items: cart.map((c) => ({
            menuId: c.menuId,
            qty: c.qty,
            varian: c.varian,
            cuko: c.cuko,
            catatan: c.catatan,
          })),
        }),
      });
      const data = await res.json();
      if (!data?.success) {
        pushToast(data?.message || "Gagal membuat pesanan.", true);
        return;
      }
      setCart([]);
      setCheckoutOpen(false);
      setCoNama("");
      setCoNoWa("");
      setCoAlamat("");
      setCoCatatan("");
      setReceiptOrder(data.order);
      pushToast(`Pesanan ${data.order.orderId} berhasil dibuat!`);
    } catch {
      pushToast("Koneksi gagal saat mengirim pesanan.", true);
    } finally {
      setSubmittingOrder(false);
    }
  }

  function copyReceiptOrderId() {
    if (!receiptOrder) return;
    navigator.clipboard?.writeText(receiptOrder.orderId).then(
      () => pushToast(`Nomor Order ${receiptOrder.orderId} disalin.`),
      () => pushToast(`Salin manual: ${receiptOrder.orderId}`, true)
    );
  }

  function sendReceiptToWhatsApp() {
    if (!receiptOrder) return;
    const o = receiptOrder;
    const waNum = (config.adminWa || "6282167647586").replace(/[^0-9]/g, "");
    const lines = [
      `Halo Admin *${config.storeName}*,`,
      "Saya ingin konfirmasi pesanan:",
      "",
      `*No. Order:* ${o.orderId}`,
      `*Nama:* ${o.nama}`,
      `*No. WA:* ${o.noWa}`,
      `*Pesanan:* ${o.ringkasan}`,
      `*Pengiriman:* ${o.metodeKirim}`,
      `*Alamat:* ${o.alamat}`,
      `*Pembayaran:* ${o.metodeBayar}`,
      `*Total Bayar:* ${formatRupiah(o.totalBayar)}`,
      o.catatan ? `*Catatan:* ${o.catatan}` : "",
      "",
      "Mohon diproses ya, terima kasih!",
    ].filter(Boolean);
    window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank");
  }

  async function handleTrackSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (trackQuery.trim().length < 4) {
      pushToast("Masukkan minimal 4 karakter Nomor Order atau No WA.", true);
      return;
    }
    setTrackLoading(true);
    try {
      const r = await fetch(`/api/track?q=${encodeURIComponent(trackQuery.trim())}`);
      const res = await r.json();
      if (!res?.success) {
        pushToast(res?.message || "Gagal melacak pesanan.", true);
        return;
      }
      setTrackResults(res.orders || []);
    } catch {
      pushToast("Koneksi gagal saat melacak pesanan.", true);
    } finally {
      setTrackLoading(false);
    }
  }

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!adminEmailInput.trim() || !adminPasswordInput) return;
    setAdminVerifying(true);
    try {
      const r = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: adminEmailInput.trim(),
          password: adminPasswordInput,
        }),
      });
      const res = await r.json();
      if (!res?.success) {
        pushToast(res?.message || "Email atau password salah.", true);
        return;
      }
      setAdminUser(res.admin);
      setAccEmail(res.admin?.email || adminEmailInput.trim());
      setAdminPasswordInput("");
      setAdminLoggedIn(true);
      pushToast("Login berhasil! Selamat datang di Panel Admin.");
    } catch {
      pushToast("Gagal memproses login.", true);
    } finally {
      setAdminVerifying(false);
    }
  }

  async function handleAdminLogout() {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // tetap reset state lokal
    }
    setAdminLoggedIn(false);
    setAdminUser(null);
    pushToast("Anda telah keluar dari Panel Admin.");
  }

  async function handleSaveAccountSecurity(e: React.FormEvent) {
    e.preventDefault();
    if (!accCurrentPassword) {
      pushToast("Masukkan password saat ini untuk verifikasi.", true);
      return;
    }
    if (accNewPassword && accNewPassword.length < 8) {
      pushToast("Password baru minimal 8 karakter.", true);
      return;
    }
    setSavingAccount(true);
    try {
      const r = await fetch("/api/admin/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: accEmail.trim(),
          currentPassword: accCurrentPassword,
          newPassword: accNewPassword,
        }),
      });
      const res = await r.json();
      if (!res?.success) {
        pushToast(res?.message || "Gagal memperbarui akun admin.", true);
        return;
      }
      if (res.admin) {
        setAdminUser(res.admin);
        setAccEmail(res.admin.email);
      }
      setAccCurrentPassword("");
      setAccNewPassword("");
      pushToast(res.message || "Email & password admin berhasil diperbarui!");
    } catch {
      pushToast("Koneksi gagal saat memperbarui akun.", true);
    } finally {
      setSavingAccount(false);
    }
  }

  const fetchAdminOrders = useCallback(
    async (append: boolean) => {
      if (!adminLoggedIn) return;
      setAdminOrdersLoading(true);
      try {
        const offset = append ? adminOrders.length : 0;
        const qs = new URLSearchParams({
          search: debouncedAdminSearch,
          status: adminStatusFilter,
          limit: "10",
          offset: String(offset),
        });
        const r = await fetch(`/api/admin/orders?${qs.toString()}`);
        const res = await r.json();
        if (!res?.success) {
          pushToast(res?.message || "Gagal memuat pesanan admin.", true);
          return;
        }
        if (res.summary) setAdminSummary(res.summary);
        setAdminOrders(append ? [...adminOrders, ...(res.orders || [])] : res.orders || []);
        setAdminOrdersHasMore(Boolean(res.hasMore));
      } catch {
        pushToast("Koneksi gagal memuat pesanan admin.", true);
      } finally {
        setAdminOrdersLoading(false);
      }
    },
    [adminLoggedIn, adminOrders, debouncedAdminSearch, adminStatusFilter, pushToast]
  );

  const fetchAdminMenus = useCallback(async () => {
    setAdminMenusLoading(true);
    try {
      const r = await fetch("/api/menu?limit=100&offset=0&includeOutOfStock=true");
      const res = await r.json();
      if (res?.success) setAdminMenus(res.items || []);
    } catch {
      pushToast("Gagal memuat daftar menu.", true);
    } finally {
      setAdminMenusLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    if (adminLoggedIn && adminSubtab === "orders") {
      fetchAdminOrders(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminLoggedIn, adminSubtab, debouncedAdminSearch, adminStatusFilter]);

  useEffect(() => {
    if (adminLoggedIn && adminSubtab === "menus") {
      fetchAdminMenus();
    }
  }, [adminLoggedIn, adminSubtab, fetchAdminMenus]);

  async function handleUpdateOrderStatus(orderId: string, newStatus: string) {
    const prevOrders = adminOrders;
    setAdminOrders((curr) =>
      curr.map((o) => (o.orderId === orderId ? { ...o, statusOrder: newStatus } : o))
    );
    try {
      const r = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, statusOrder: newStatus }),
      });
      const res = await r.json();
      if (!res?.success) {
        setAdminOrders(prevOrders);
        pushToast(res?.message || "Gagal mengubah status.", true);
        return;
      }
      pushToast(`Order ${orderId} -> ${newStatus}`);
    } catch {
      setAdminOrders(prevOrders);
      pushToast("Koneksi gagal mengubah status.", true);
    }
  }

  async function handleToggleStock(menuId: string, nextStatus: string) {
    const prevMenus = adminMenus;
    setAdminMenus((curr) =>
      curr.map((m) => (m.menuId === menuId ? { ...m, statusStok: nextStatus } : m))
    );
    try {
      const r = await fetch("/api/admin/menu", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ menuId, statusStok: nextStatus }),
      });
      const res = await r.json();
      if (!res?.success) {
        setAdminMenus(prevMenus);
        pushToast(res?.message || "Gagal mengubah stok.", true);
        return;
      }
      menuCacheRef.current = {};
      fetchCatalog(false, true);
      pushToast(`Stok ${menuId} -> ${nextStatus}`);
    } catch {
      setAdminMenus(prevMenus);
      pushToast("Koneksi gagal mengubah stok.", true);
    }
  }

  // Select seasonal theme (resets custom colors to that theme's fresh default palette so switching themes feels instant!)
  async function handleSelectTheme(nextTheme: ThemeKey) {
    const prevState = {
      activeTheme: config.activeTheme,
      customAccentColor: config.customAccentColor,
      customBgColor: config.customBgColor,
    };
    setSavingThemeKey(nextTheme);
    setConfig((c) => ({
      ...c,
      activeTheme: nextTheme,
      customAccentColor: "",
      customBgColor: "",
    }));
    try {
      const r = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activeTheme: nextTheme,
          customAccentColor: "",
          customBgColor: "",
        }),
      });
      const res = await r.json();
      if (!res?.success) {
        setConfig((c) => ({ ...c, ...prevState }));
        pushToast(res?.message || "Gagal menyimpan tema.", true);
        return;
      }
      pushToast(`Tema "${resolveTheme(nextTheme).name}" aktif untuk seluruh pelanggan!`);
    } catch {
      setConfig((c) => ({ ...c, ...prevState }));
      pushToast("Koneksi gagal saat mengganti tema.", true);
    } finally {
      setSavingThemeKey("");
    }
  }

  // Save custom accent/background color to Neon PostgreSQL
  async function handleSaveCustomColors(nextAccent: string, nextBg: string, toastLabel?: string) {
    const prevAccent = config.customAccentColor;
    const prevBg = config.customBgColor;
    setSavingColors(true);
    setConfig((c) => ({
      ...c,
      customAccentColor: nextAccent,
      customBgColor: nextBg,
    }));
    try {
      const r = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customAccentColor: nextAccent,
          customBgColor: nextBg,
        }),
      });
      const res = await r.json();
      if (!res?.success) {
        setConfig((c) => ({ ...c, customAccentColor: prevAccent, customBgColor: prevBg }));
        pushToast(res?.message || "Gagal menyimpan warna tema.", true);
        return;
      }
      pushToast(toastLabel || "Warna tema kustom berhasil disimpan!");
    } catch {
      setConfig((c) => ({ ...c, customAccentColor: prevAccent, customBgColor: prevBg }));
      pushToast("Koneksi gagal menyimpan warna tema.", true);
    } finally {
      setSavingColors(false);
    }
  }

  async function handleSaveCukoOptions(overrideList?: string[]) {
    const source = overrideList ?? cfgCukoOptions;
    const cleaned = source
      .map((s) => s.trim())
      .filter((s, idx, arr) => s.length > 0 && arr.indexOf(s) === idx)
      .slice(0, 6);

    if (cleaned.length === 0) {
      pushToast("Minimal harus ada 1 pilihan Cuko yang aktif.", true);
      return;
    }

    setSavingCuko(true);
    try {
      const r = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cukoOptions: cleaned }),
      });
      const res = await r.json();
      if (!res?.success) {
        pushToast(res?.message || "Gagal menyimpan pilihan Cuko.", true);
        return;
      }
      setCfgCukoOptions(cleaned);
      setConfig((c) => ({ ...c, cukoOptions: cleaned }));
      pushToast(`Pilihan Cuko (${cleaned.length} jenis) berhasil disimpan!`);
    } catch {
      pushToast("Koneksi gagal menyimpan pilihan Cuko.", true);
    } finally {
      setSavingCuko(false);
    }
  }

  async function handleSaveStoreSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingStoreSettings(true);
    try {
      const r = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName: cfgStoreName.trim(),
          adminWa: cfgAdminWa.trim(),
          storeAddress: cfgStoreAddress.trim(),
        }),
      });
      const res = await r.json();
      if (!res?.success) {
        pushToast(res?.message || "Gagal menyimpan pengaturan toko.", true);
        return;
      }
      setConfig((c) => ({
        ...c,
        storeName: cfgStoreName.trim(),
        adminWa: cfgAdminWa.trim().replace(/[^0-9]/g, ""),
        storeAddress: cfgStoreAddress.trim(),
      }));
      pushToast("Identitas & alamat toko berhasil disimpan!");
    } catch {
      pushToast("Koneksi gagal menyimpan pengaturan.", true);
    } finally {
      setSavingStoreSettings(false);
    }
  }

  async function handlePhotoUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    onResult: (dataUrl: string) => void
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast("Pilih file gambar (JPG, PNG, atau WebP).", true);
      return;
    }
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 900, 0.8);
      onResult(compressed);
      pushToast("Foto berhasil diproses & siap disimpan!");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Gagal memproses foto.", true);
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  function openGalleryEditor(p?: GalleryPhoto) {
    setEditingGalleryId(p ? p.id : null);
    setGfJudul(p?.judul || "");
    setGfCaption(p?.caption || "");
    setGfImageUrl(p?.imageUrl || "");
    setGalleryModalOpen(true);
  }

  async function handleSaveGallerySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!gfJudul.trim() || !gfImageUrl.trim()) {
      pushToast("Judul dan foto galeri wajib diisi.", true);
      return;
    }
    setSavingGallery(true);
    try {
      const isEdit = editingGalleryId !== null;
      const r = await fetch("/api/admin/gallery", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingGalleryId,
          judul: gfJudul.trim(),
          caption: gfCaption.trim(),
          imageUrl: gfImageUrl.trim(),
          urutan: gallery.length + 1,
        }),
      });
      const res = await r.json();
      if (!res?.success) {
        pushToast(res?.message || "Gagal menyimpan foto galeri.", true);
        return;
      }
      setGalleryModalOpen(false);
      await fetchGallery();
      pushToast(res.message || "Foto galeri tersimpan!");
    } catch {
      pushToast("Koneksi gagal menyimpan foto galeri.", true);
    } finally {
      setSavingGallery(false);
    }
  }

  async function handleConfirmDeleteExecute() {
    if (!confirmDelete) return;
    setDeletingItem(true);
    try {
      if (confirmDelete.type === "menu") {
        const r = await fetch("/api/admin/menu", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ menuId: confirmDelete.id }),
        });
        const res = await r.json();
        if (!res?.success) {
          pushToast(res?.message || "Gagal menghapus produk.", true);
          return;
        }
        menuCacheRef.current = {};
        fetchAdminMenus();
        fetchCatalog(false, true);
        pushToast(res.message || "Produk dihapus.");
      } else {
        const r = await fetch("/api/admin/gallery", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: confirmDelete.id }),
        });
        const res = await r.json();
        if (!res?.success) {
          pushToast(res?.message || "Gagal menghapus foto galeri.", true);
          return;
        }
        await fetchGallery();
        pushToast(res.message || "Foto galeri dihapus.");
      }
      setConfirmDelete(null);
    } catch {
      pushToast("Koneksi gagal saat menghapus data.", true);
    } finally {
      setDeletingItem(false);
    }
  }

  function openMenuEditor(m?: MenuItem) {
    setEditingMenuId(m?.menuId || "");
    setMfNama(m?.nama || "");
    setMfKategori(m?.kategori || "Pempek Satuan");
    setMfHarga(m ? String(m.harga) : "");
    setMfSatuan(m?.satuan || "pcs");
    setMfStatusStok(m?.statusStok || "Tersedia");
    setMfBadge(m?.badgePromo || "");
    setMfVarian(m?.opsiVarianRaw || "Goreng Matang,Frozen Vacuum");
    setMfFotoUrl(m?.fotoUrl || "");
    setMfDeskripsi(m?.deskripsi || "");
    setMenuModalOpen(true);
  }

  async function handleSaveMenuSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingMenu(true);
    try {
      const r = await fetch("/api/admin/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuId: editingMenuId,
          nama: mfNama.trim(),
          kategori: mfKategori,
          harga: Number(mfHarga) || 0,
          satuan: mfSatuan.trim() || "pcs",
          statusStok: mfStatusStok,
          badgePromo: mfBadge.trim(),
          opsiVarian: mfVarian.trim() || "Goreng Matang,Frozen Vacuum",
          fotoUrl: mfFotoUrl.trim(),
          deskripsi: mfDeskripsi.trim(),
        }),
      });
      const res = await r.json();
      if (!res?.success) {
        pushToast(res?.message || "Gagal menyimpan menu.", true);
        return;
      }
      setMenuModalOpen(false);
      menuCacheRef.current = {};
      fetchAdminMenus();
      fetchCatalog(false, true);
      pushToast(res.message || "Menu tersimpan.");
    } catch {
      pushToast("Koneksi gagal menyimpan menu.", true);
    } finally {
      setSavingMenu(false);
    }
  }

  return (
    <div
      className="min-h-screen pb-28 text-[#1A202C] transition-colors duration-300 md:pb-16"
      style={{ backgroundColor: bgHex }}
    >
      {/* ANIMASI SALJU HALUS (AKTIF SAAT TEMA NATAL & TAHUN BARU) */}
      <SnowfallOverlay active={theme.animation === "snow"} accentHex={accentHex} />

      {/* TOP HEADER */}
      <header
        className="sticky top-0 z-40 border-b border-black/[0.06] backdrop-blur-xl transition-colors duration-300"
        style={{ backgroundColor: `${bgHex}E8` }}
      >
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <button
            type="button"
            onClick={() => setView("store")}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: `${accentHex}1A`, color: accentHex }}
            >
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-[#1A202C] sm:text-sm">
                {config.storeName}
              </div>
              <div className="truncate text-[11px] text-[#64748B]">
                {config.storeAddress}
              </div>
            </div>
          </button>

          {/* DESKTOP TABS */}
          <nav className="hidden items-center gap-1 rounded-full bg-black/[0.05] p-1 md:flex">
            {[
              { id: "store" as const, label: "Menu", icon: Store },
              { id: "track" as const, label: "Lacak Pesanan", icon: Search },
              { id: "admin" as const, label: "Admin & Tema", icon: Lock },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = view === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setView(tab.id)}
                  style={active ? { backgroundColor: accentHex, color: "#FFFFFF" } : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    active ? "shadow-sm" : "text-[#475569] hover:text-[#1A202C]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* HEADER CART ICON */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex h-10 items-center gap-2 rounded-full border border-black/[0.07] bg-white px-3.5 text-xs font-bold text-[#1A202C] shadow-sm transition hover:shadow-md"
              aria-label="Buka Keranjang"
            >
              <ShoppingBag className="h-4 w-4" />
              <span
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold text-white"
                style={{ backgroundColor: accentHex }}
              >
                {cartTotals.totalQty}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 pt-4">
        {/* ================= VIEW 1: STOREFRONT ================= */}
        {view === "store" && (
          <div className="space-y-6">
            {/* ROUNDED PILL SEARCH BAR */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Cari Kapal Selam, Lenjer, Hampers, Tekwan..."
                  className="w-full rounded-full border border-black/[0.07] bg-white py-3 pr-4 pl-11 text-sm text-[#1A202C] shadow-sm placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  menuCacheRef.current = {};
                  fetchCatalog(false, true);
                  pushToast("Katalog menu disegarkan.");
                }}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/[0.07] bg-white text-slate-600 shadow-sm transition hover:shadow-md"
                title="Refresh Katalog"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>

            {/* SEASONAL HERO BANNER (DYNAMIC COLOR + ANIMASI BULAN BINTANG / SALJU) */}
            <section
              className="relative overflow-hidden rounded-3xl p-5 text-white shadow-lg sm:p-7"
              style={{
                background: `linear-gradient(135deg, ${accentDarkHex} 0%, ${accentHex} 100%)`,
              }}
            >
              <HeroThemeDecoration animation={theme.animation} />
              <div className="relative z-10 max-w-xl">
                <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold tracking-wide text-white backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  {theme.heroBadge}
                </span>
                <h1 className="text-xl leading-tight font-extrabold tracking-tight text-white sm:text-3xl">
                  {theme.heroTitle}{" "}
                  <span className="underline decoration-white/45 underline-offset-4">
                    {theme.heroAccentWord}
                  </span>
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-white/90 sm:text-sm">
                  {theme.heroSubtitle}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory("Paket Hampers/Keluarga");
                      document.getElementById("rekomendasi-section")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-slate-900 shadow-sm transition hover:bg-white/90"
                  >
                    <Package className="h-3.5 w-3.5" />
                    Paket Hampers &amp; Keluarga
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory("Frozen Vacuum Luar Kota");
                      document.getElementById("rekomendasi-section")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-4 py-2 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/30"
                  >
                    Frozen Luar Kota
                  </button>
                </div>
              </div>
            </section>

            {/* TOP PICKS HORIZONTAL CAROUSEL */}
            {!debouncedSearch && topPicks.length > 0 && (
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-lg font-extrabold tracking-tight text-[#1A202C]">Top Picks</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory("Semua Menu");
                      document.getElementById("rekomendasi-section")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="text-xs font-bold"
                    style={{ color: accentHex }}
                  >
                    Lihat Semua
                  </button>
                </div>

                <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-2">
                  {topPicks.map((m) => {
                    const isOut = m.statusStok.toLowerCase() === "habis";
                    return (
                      <article
                        key={m.menuId}
                        className={`flex w-[195px] shrink-0 flex-col rounded-3xl border border-black/[0.06] bg-white p-2.5 shadow-[0_4px_20px_rgba(15,23,42,0.05)] transition duration-200 hover:shadow-lg sm:w-[215px] ${
                          isOut ? "opacity-60" : ""
                        }`}
                      >
                        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              m.fotoUrl ||
                              "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80"
                            }
                            alt={m.nama}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-extrabold text-slate-800 shadow-sm">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            4.9
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col px-1 pt-2.5">
                          <h3 className="line-clamp-2 text-sm leading-snug font-bold text-[#1A202C]">
                            {m.nama}
                          </h3>
                          <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                            {m.badgePromo || m.kategori}
                          </p>
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-[#94A3B8]">
                            <Clock className="h-3 w-3" />
                            <span>Siap 15 mnt &bull; {m.satuan}</span>
                          </div>
                          <div className="mt-auto flex items-center justify-between pt-3">
                            <strong className="text-sm font-extrabold text-[#1A202C]">
                              {formatRupiah(m.harga)}
                            </strong>
                            <button
                              type="button"
                              disabled={isOut}
                              onClick={() => openVariantModal(m)}
                              style={{ backgroundColor: accentHex }}
                              className="flex h-8 w-8 items-center justify-center rounded-full text-white shadow-sm transition active:scale-95 disabled:opacity-40"
                              aria-label={`Pesan ${m.nama}`}
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* CATEGORY PILLS & REKOMENDASI KAMI */}
            <section id="rekomendasi-section" className="space-y-4">
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      style={active ? { backgroundColor: accentHex, color: "#FFFFFF" } : undefined}
                      className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                        active
                          ? "shadow-sm"
                          : "border border-black/[0.06] bg-white text-[#475569] shadow-sm hover:text-[#1A202C]"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold tracking-tight text-[#1A202C]">
                  {activeCategory === "Semua Menu" ? "Rekomendasi Kami" : activeCategory}
                </h2>
                <span className="text-xs font-semibold text-[#64748B]">
                  {menus.length} menu tampil
                </span>
              </div>

              {menuLoading ? (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="flex animate-pulse gap-3 rounded-3xl border border-black/[0.05] bg-white p-3"
                    >
                      <div className="h-24 w-24 shrink-0 rounded-2xl bg-slate-200" />
                      <div className="flex-1 space-y-2 py-1">
                        <div className="h-4 w-3/4 rounded bg-slate-200" />
                        <div className="h-3 w-full rounded bg-slate-100" />
                        <div className="h-5 w-1/3 rounded bg-slate-200" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : menus.length === 0 ? (
                <div className="rounded-3xl border border-black/[0.06] bg-white p-10 text-center shadow-sm">
                  <h3 className="text-base font-bold text-[#1A202C]">Menu tidak ditemukan</h3>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Coba kata kunci lain atau pilih kategori Semua Menu.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {menus.map((m) => {
                      const isOut = m.statusStok.toLowerCase() === "habis";
                      return (
                        <article
                          key={m.menuId}
                          className={`flex items-stretch gap-3.5 rounded-3xl border border-black/[0.06] bg-white p-3 shadow-[0_4px_20px_rgba(15,23,42,0.05)] transition duration-200 hover:shadow-lg ${
                            isOut ? "opacity-60" : ""
                          }`}
                        >
                          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-slate-100 sm:h-32 sm:w-32">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                m.fotoUrl ||
                                "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80"
                              }
                              alt={m.nama}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                            {m.badgePromo && (
                              <span
                                className="absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white shadow-sm"
                                style={{ backgroundColor: accentHex }}
                              >
                                {m.badgePromo}
                              </span>
                            )}
                            {isOut && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/65 text-[11px] font-extrabold tracking-wider text-white uppercase">
                                Habis
                              </div>
                            )}
                          </div>

                          <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                            <div>
                              <h3 className="text-sm leading-snug font-extrabold text-[#1A202C] sm:text-base">
                                {m.nama}
                              </h3>
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#64748B]">
                                {m.deskripsi}
                              </p>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <div>
                                <div className="text-sm font-extrabold text-[#1A202C] sm:text-base">
                                  {formatRupiah(m.harga)}
                                </div>
                                <div className="text-[10px] text-[#94A3B8]">per {m.satuan}</div>
                              </div>
                              <button
                                type="button"
                                disabled={isOut}
                                onClick={() => openVariantModal(m)}
                                style={{ backgroundColor: accentHex }}
                                className="inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition active:scale-95 disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                {isOut ? "Habis" : "Pesan"}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {menuHasMore && (
                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        disabled={menuLoadingMore}
                        onClick={() => fetchCatalog(true, false)}
                        className="rounded-full border border-black/[0.07] bg-white px-6 py-2.5 text-xs font-bold text-[#1A202C] shadow-sm transition hover:shadow-md disabled:opacity-50"
                      >
                        {menuLoadingMore ? "Memuat..." : "Muat Menu Lainnya"}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* GALERI PRODUK ASLI PEMPEK AYUK UMMI */}
            {gallery.length > 0 && (
              <section className="space-y-3.5 pt-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold tracking-tight text-[#1A202C]">
                      Galeri {config.storeName}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Foto asli hasil produksi dapur kami — klik foto untuk memperbesar
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#475569] shadow-sm">
                    <ImageIcon className="h-3.5 w-3.5" style={{ color: accentHex }} />
                    {gallery.length} Foto
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {gallery.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setLightboxPhoto(g)}
                      className="group relative aspect-square overflow-hidden rounded-2xl border border-black/[0.06] bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={g.imageUrl}
                        alt={g.judul}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2.5 pt-8">
                        <div className="line-clamp-1 text-xs font-bold text-white">{g.judul}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* ================= VIEW 2: LACAK PESANAN ================= */}
        {view === "track" && (
          <section className="mx-auto max-w-2xl rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-xl font-extrabold text-[#1A202C]">Lacak Status Pesanan</h2>
            <p className="mt-1 mb-4 text-xs text-[#64748B]">
              Masukkan Nomor Order (contoh: <code style={{ color: accentHex }}>ORD-20261224-0001</code>) atau Nomor WhatsApp Anda.
            </p>
            <form onSubmit={handleTrackSubmit} className="flex flex-wrap gap-2.5">
              <input
                type="text"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="Ketik Nomor Order atau No WhatsApp..."
                required
                className="min-w-[200px] flex-1 rounded-full border border-black/[0.08] bg-slate-50 px-4 py-2.5 text-sm text-[#1A202C] focus:outline-none"
              />
              <button
                type="submit"
                disabled={trackLoading}
                style={{ backgroundColor: accentHex }}
                className="rounded-full px-5 py-2.5 text-sm font-extrabold text-white transition disabled:opacity-50"
              >
                {trackLoading ? "Mencari..." : "Lacak Sekarang"}
              </button>
            </form>

            {trackResults !== null && (
              <div className="mt-5 space-y-3">
                {trackResults.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-[#64748B]">
                    Pesanan tidak ditemukan. Pastikan Nomor Order atau No WhatsApp sudah benar.
                  </div>
                ) : (
                  trackResults.map((o) => {
                    const curIdx = ORDER_STEPS.indexOf(o.statusOrder);
                    return (
                      <div key={o.orderId} className="rounded-2xl border border-black/[0.06] bg-slate-50 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-extrabold" style={{ color: accentHex }}>
                              {o.orderId}
                            </div>
                            <div className="text-xs text-[#64748B]">
                              {o.waktuOrder} WIB &bull; {o.nama}
                            </div>
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${getStatusBadgeClass(o.statusOrder)}`}>
                            {o.statusOrder}
                          </span>
                        </div>

                        {o.statusOrder !== "Dibatalkan" && (
                          <div className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {ORDER_STEPS.map((st, idx) => (
                              <div
                                key={st}
                                style={
                                  idx === curIdx
                                    ? { backgroundColor: accentHex, color: "#FFFFFF", borderColor: accentHex }
                                    : idx < curIdx
                                    ? { backgroundColor: `${accentHex}1A`, color: accentHex, borderColor: `${accentHex}40` }
                                    : undefined
                                }
                                className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-center text-[11px] font-bold text-slate-400"
                              >
                                {st}
                              </div>
                            ))}
                          </div>
                        )}

                        <p className="text-xs text-[#1A202C]">{o.ringkasan}</p>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5 text-xs">
                          <span className="text-[#64748B]">
                            {o.metodeKirim} &bull; {o.metodeBayar}
                          </span>
                          <strong className="text-sm" style={{ color: accentHex }}>
                            {formatRupiah(o.totalBayar)}
                          </strong>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </section>
        )}

        {/* ================= VIEW 3: PANEL ADMIN, DAPUR & PILIHAN TEMA/WARNA ================= */}
        {view === "admin" && (
          <section>
            {!adminLoggedIn ? (
              <div className="mx-auto mt-6 max-w-md rounded-3xl border border-black/[0.06] bg-white p-6 shadow-sm">
                <div className="mb-5 text-center">
                  <div
                    className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: `${accentHex}1A`, color: accentHex }}
                  >
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <h2 className="text-lg font-extrabold text-[#1A202C]">Panel Admin &amp; Dapur</h2>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Masuk menggunakan Email dan Password Admin yang terdaftar.
                  </p>
                </div>
                <form onSubmit={handleAdminLogin} className="space-y-3.5">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                      Email Admin
                    </label>
                    <input
                      type="email"
                      value={adminEmailInput}
                      onChange={(e) => setAdminEmailInput(e.target.value)}
                      placeholder="Masukkan email admin"
                      autoComplete="username"
                      required
                      className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-4 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showLoginPassword ? "text" : "password"}
                        value={adminPasswordInput}
                        onChange={(e) => setAdminPasswordInput(e.target.value)}
                        placeholder="Masukkan password admin"
                        autoComplete="current-password"
                        required
                        className="w-full rounded-xl border border-black/[0.08] bg-slate-50 py-2.5 pr-11 pl-4 text-sm text-[#1A202C] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((v) => !v)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label="Tampilkan atau sembunyikan password"
                      >
                        {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={adminVerifying}
                    style={{ backgroundColor: accentHex }}
                    className="w-full rounded-xl py-2.5 text-sm font-extrabold text-white shadow-sm transition disabled:opacity-50"
                  >
                    {adminVerifying ? "Memverifikasi..." : "Masuk Panel Admin"}
                  </button>
                </form>
              </div>
            ) : (
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#1A202C]">Dashboard Dapur &amp; Admin</h2>
                    <p className="text-xs text-[#64748B]">
                      Login sebagai <strong>{adminUser?.email || "Admin"}</strong> &bull; Tema aktif: <strong>{theme.name}</strong>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (adminSubtab === "orders") fetchAdminOrders(false);
                        else if (adminSubtab === "menus") fetchAdminMenus();
                        pushToast("Data Admin disegarkan.");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.07] bg-white px-3.5 py-2 text-xs font-bold text-[#1A202C] shadow-sm"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={handleAdminLogout}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Keluar
                    </button>
                  </div>
                </div>

                {/* 3 METRIC CARDS */}
                <div className="mb-5 grid grid-cols-3 gap-2.5 sm:gap-4">
                  <div className="rounded-2xl border border-black/[0.06] bg-white p-3 shadow-sm sm:p-4">
                    <div className="text-[10px] font-bold tracking-wider text-[#64748B] uppercase sm:text-xs">
                      Order Hari Ini
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-[#1A202C] sm:text-2xl">
                      {adminSummary.todayOrders}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-black/[0.06] bg-white p-3 shadow-sm sm:p-4">
                    <div className="text-[10px] font-bold tracking-wider text-[#64748B] uppercase sm:text-xs">
                      Perlu Diproses
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-amber-500 sm:text-2xl">
                      {adminSummary.pendingOrders}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-black/[0.06] bg-white p-3 shadow-sm sm:p-4">
                    <div className="text-[10px] font-bold tracking-wider text-[#64748B] uppercase sm:text-xs">
                      Omzet Hari Ini
                    </div>
                    <div className="mt-1 break-words text-sm font-extrabold sm:text-2xl" style={{ color: accentHex }}>
                      {formatRupiah(adminSummary.todayRevenue)}
                    </div>
                  </div>
                </div>

                {/* ADMIN SUBTABS */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                    {[
                      { id: "orders" as const, label: "Pesanan Masuk" },
                      { id: "menus" as const, label: "CMS Produk" },
                      { id: "gallery" as const, label: "CMS Galeri" },
                      { id: "theme" as const, label: "Tema & Pengaturan" },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAdminSubtab(tab.id)}
                        style={adminSubtab === tab.id ? { backgroundColor: accentHex, color: "#FFFFFF" } : undefined}
                        className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                          adminSubtab === tab.id
                            ? "shadow-sm"
                            : "border border-black/[0.06] bg-white text-[#475569] shadow-sm"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {adminSubtab === "menus" && (
                    <button
                      type="button"
                      onClick={() => openMenuEditor()}
                      style={{ backgroundColor: accentHex }}
                      className="rounded-full px-4 py-2 text-xs font-extrabold text-white shadow-sm"
                    >
                      + Tambah Produk
                    </button>
                  )}
                  {adminSubtab === "gallery" && (
                    <button
                      type="button"
                      onClick={() => openGalleryEditor()}
                      style={{ backgroundColor: accentHex }}
                      className="rounded-full px-4 py-2 text-xs font-extrabold text-white shadow-sm"
                    >
                      + Tambah Foto Galeri
                    </button>
                  )}
                </div>

                {/* SUBTAB 1: ORDERS */}
                {adminSubtab === "orders" && (
                  <div>
                    <div className="mb-4 flex flex-wrap gap-2.5">
                      <div className="relative min-w-[200px] flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="search"
                          value={adminSearch}
                          onChange={(e) => setAdminSearch(e.target.value)}
                          placeholder="Cari Order ID, Nama, atau No WA..."
                          className="w-full rounded-full border border-black/[0.07] bg-white py-2.5 pr-4 pl-10 text-sm text-[#1A202C] shadow-sm focus:outline-none"
                        />
                      </div>
                      <select
                        value={adminStatusFilter}
                        onChange={(e) => setAdminStatusFilter(e.target.value)}
                        className="rounded-full border border-black/[0.07] bg-white px-4 py-2.5 text-sm text-[#1A202C] shadow-sm focus:outline-none"
                      >
                        <option value="Semua">Semua Status</option>
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    {adminOrdersLoading && adminOrders.length === 0 ? (
                      <div className="space-y-3">
                        <div className="h-28 animate-pulse rounded-2xl bg-white" />
                        <div className="h-28 animate-pulse rounded-2xl bg-white" />
                      </div>
                    ) : adminOrders.length === 0 ? (
                      <div className="rounded-2xl border border-black/[0.06] bg-white p-10 text-center text-sm text-[#64748B]">
                        Belum ada pesanan yang sesuai filter.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {adminOrders.map((o) => (
                          <div key={o.orderId} className="rounded-2xl border border-black/[0.06] bg-white p-4 shadow-sm">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <strong className="text-sm" style={{ color: accentHex }}>{o.orderId}</strong>
                                  <span className="text-xs text-[#64748B]">({o.waktuOrder})</span>
                                </div>
                                <div className="mt-0.5 text-sm font-bold text-[#1A202C]">
                                  {o.nama} &bull; {o.noWa}
                                </div>
                              </div>
                              <div className="text-right">
                                <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${getStatusBadgeClass(o.statusOrder)}`}>
                                  {o.statusOrder}
                                </span>
                                <div className="mt-1 text-sm font-extrabold" style={{ color: accentHex }}>
                                  {formatRupiah(o.totalBayar)}
                                </div>
                              </div>
                            </div>
                            <p className="mt-2.5 text-xs text-[#1A202C]">{o.ringkasan}</p>
                            <p className="mt-1 text-[11px] text-[#64748B]">
                              {o.metodeKirim} | {o.metodeBayar} | {o.alamat}
                              {o.catatan ? ` | Catatan: ${o.catatan}` : ""}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-black/[0.06] pt-3">
                              {ALL_STATUSES.map((st) => {
                                const isCur = o.statusOrder === st;
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    disabled={isCur}
                                    onClick={() => handleUpdateOrderStatus(o.orderId, st)}
                                    style={isCur ? { backgroundColor: accentHex, color: "#FFFFFF" } : undefined}
                                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                                      isCur
                                        ? "shadow-sm"
                                        : st === "Dibatalkan"
                                        ? "border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                    }`}
                                  >
                                    {st}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                        {adminOrdersHasMore && (
                          <div className="pt-2 text-center">
                            <button
                              type="button"
                              disabled={adminOrdersLoading}
                              onClick={() => fetchAdminOrders(true)}
                              className="rounded-full border border-black/[0.07] bg-white px-5 py-2.5 text-xs font-bold text-[#1A202C] shadow-sm"
                            >
                              {adminOrdersLoading ? "Memuat..." : "Muat Pesanan Lainnya"}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* SUBTAB 2: MENUS */}
                {adminSubtab === "menus" && (
                  <div className="overflow-x-auto rounded-2xl border border-black/[0.06] bg-white shadow-sm">
                    <table className="w-full border-collapse text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-black/[0.06] bg-slate-50 text-[11px] text-[#64748B] uppercase">
                          <th className="px-3.5 py-3">ID &amp; Menu</th>
                          <th className="px-3.5 py-3">Kategori</th>
                          <th className="px-3.5 py-3">Harga</th>
                          <th className="px-3.5 py-3">Stok</th>
                          <th className="px-3.5 py-3">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminMenusLoading ? (
                          <tr>
                            <td colSpan={5} className="p-6 text-center text-[#64748B]">
                              Memuat daftar menu...
                            </td>
                          </tr>
                        ) : (
                          adminMenus.map((m) => {
                            const avail = m.statusStok.toLowerCase() !== "habis";
                            return (
                              <tr key={m.menuId} className="border-b border-black/[0.04] align-top">
                                <td className="px-3.5 py-3">
                                  <div className="flex items-center gap-2.5">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={m.fotoUrl || "/images/products/hampers-emas-1.jpg"}
                                      alt={m.nama}
                                      className="h-11 w-11 shrink-0 rounded-xl border border-black/[0.06] object-cover"
                                    />
                                    <div>
                                      <div className="font-bold text-[#1A202C]">{m.nama}</div>
                                      <div className="text-[11px] text-[#94A3B8]">
                                        {m.menuId}
                                        {m.badgePromo ? ` • ${m.badgePromo}` : ""}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-3.5 py-3 text-[#64748B]">{m.kategori}</td>
                                <td className="px-3.5 py-3 whitespace-nowrap">
                                  <strong style={{ color: accentHex }}>{formatRupiah(m.harga)}</strong>
                                  <span className="text-[#94A3B8]"> / {m.satuan}</span>
                                </td>
                                <td className="px-3.5 py-3">
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                      avail
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-rose-50 text-rose-600"
                                    }`}
                                  >
                                    {m.statusStok}
                                  </span>
                                </td>
                                <td className="px-3.5 py-3 whitespace-nowrap">
                                  <div className="flex gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openMenuEditor(m)}
                                      className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#1A202C] hover:bg-slate-200"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleStock(m.menuId, avail ? "Habis" : "Tersedia")}
                                      style={!avail ? { backgroundColor: accentHex, color: "#FFFFFF" } : undefined}
                                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                                        avail
                                          ? "border border-amber-200 bg-amber-50 text-amber-700"
                                          : ""
                                      }`}
                                    >
                                      {avail ? "Set Habis" : "Aktifkan"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDelete({ type: "menu", id: m.menuId, label: m.nama })
                                      }
                                      className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100"
                                      aria-label={`Hapus ${m.nama}`}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* SUBTAB 2B: CMS GALERI FOTO */}
                {adminSubtab === "gallery" && (
                  <div className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm">
                    <div className="mb-4">
                      <h3 className="text-base font-extrabold text-[#1A202C]">
                        CMS Galeri Foto ({gallery.length} Foto)
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        Upload foto baru langsung dari HP/Laptop, edit judul &amp; keterangan, atau hapus foto dari galeri halaman depan.
                      </p>
                    </div>
                    {gallery.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-[#64748B]">
                        Belum ada foto galeri. Klik &quot;+ Tambah Foto Galeri&quot; untuk mulai menambahkan.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3">
                        {gallery.map((g) => (
                          <div
                            key={g.id}
                            className="flex flex-col overflow-hidden rounded-2xl border border-black/[0.06] bg-slate-50/70"
                          >
                            <div className="aspect-[4/3] overflow-hidden bg-slate-200">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={g.imageUrl}
                                alt={g.judul}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="flex flex-1 flex-col p-3">
                              <div className="text-sm font-bold text-[#1A202C]">{g.judul}</div>
                              <p className="mt-1 line-clamp-2 flex-1 text-xs text-[#64748B]">
                                {g.caption || "Tanpa keterangan"}
                              </p>
                              <div className="mt-3 flex gap-2 border-t border-black/[0.05] pt-2.5">
                                <button
                                  type="button"
                                  onClick={() => openGalleryEditor(g)}
                                  className="flex-1 rounded-full bg-white py-1.5 text-xs font-bold text-[#1A202C] shadow-sm hover:bg-slate-100"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDelete({ type: "gallery", id: g.id, label: g.judul })
                                  }
                                  className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100"
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* SUBTAB 3: PILIH TEMA MUSIMAN + KUSTOMISASI WARNA BEBAS + PENGATURAN TOKO */}
                {adminSubtab === "theme" && (
                  <div className="space-y-5">
                    {/* 1. PILIH TEMA MUSIMAN */}
                    <div className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm">
                      <div className="mb-4 flex items-center gap-2.5">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-xl"
                          style={{ backgroundColor: `${accentHex}1A`, color: accentHex }}
                        >
                          <Palette className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-base font-extrabold text-[#1A202C]">
                            Pilih Tema Musiman Storefront
                          </h3>
                          <p className="text-xs text-[#64748B]">
                            Pilih tema musiman lengkap dengan animasinya (Salju untuk Natal &amp; Tahun Baru, Bulan Bintang untuk Idul Fitri).
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        {THEME_LIST.map((t) => {
                          const isActive = config.activeTheme === t.key;
                          const isSaving = savingThemeKey === t.key;
                          return (
                            <button
                              key={t.key}
                              type="button"
                              disabled={Boolean(savingThemeKey)}
                              onClick={() => handleSelectTheme(t.key)}
                              style={
                                isActive
                                  ? {
                                      borderColor: accentHex,
                                      backgroundColor: `${accentHex}0D`,
                                      boxShadow: `0 0 0 2px ${accentHex}`,
                                    }
                                  : undefined
                              }
                              className="flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-slate-50/70 p-4 text-left transition hover:bg-slate-50"
                            >
                              <div>
                                <div className="mb-2.5 flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    {t.swatches.map((hex, i) => (
                                      <span
                                        key={i}
                                        className="h-5 w-5 rounded-full border border-black/15 shadow-sm"
                                        style={{ backgroundColor: hex }}
                                      />
                                    ))}
                                  </div>
                                  {isActive ? (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                                      style={{ backgroundColor: accentHex }}
                                    >
                                      <Check className="h-3 w-3" />
                                      Aktif
                                    </span>
                                  ) : (
                                    <span className="text-[11px] font-bold text-[#64748B]">
                                      {isSaving ? "Menyimpan..." : "Pilih Tema"}
                                    </span>
                                  )}
                                </div>
                                <div className="text-sm font-extrabold text-[#1A202C]">{t.name}</div>
                                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                                  {t.description}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. KUSTOMISASI WARNA TEMA BEBAS */}
                    <div className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-extrabold text-[#1A202C]">
                            Kustomisasi Warna Tema (Bisa Diubah-Ubah)
                          </h3>
                          <p className="text-xs text-[#64748B]">
                            Ubah warna tombol, banner, dan warna latar sesuka Anda. Perubahan langsung tersimpan ke database.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={savingColors}
                          onClick={() =>
                            handleSaveCustomColors("", "", "Warna dikembalikan ke bawaan tema!")
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-[#475569] hover:bg-slate-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset Bawaan
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        {/* WARNA AKSEN UTAMA */}
                        <div className="rounded-2xl border border-black/[0.06] bg-slate-50/70 p-4">
                          <div className="mb-2.5 flex items-center justify-between">
                            <span className="text-xs font-extrabold text-[#1A202C]">
                              Warna Utama / Aksen
                            </span>
                            <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-600 shadow-sm">
                              {accentHex.toUpperCase()}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {ACCENT_COLOR_PRESETS.map((p) => {
                              const selected = accentHex.toLowerCase() === p.hex.toLowerCase();
                              return (
                                <button
                                  key={p.hex}
                                  type="button"
                                  disabled={savingColors}
                                  onClick={() => handleSaveCustomColors(p.hex, config.customBgColor)}
                                  title={p.name}
                                  className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-sm transition hover:scale-105"
                                  style={{
                                    backgroundColor: p.hex,
                                    borderColor: selected ? "#1A202C" : "#FFFFFF",
                                  }}
                                >
                                  {selected && <Check className="h-4 w-4 text-white" />}
                                </button>
                              );
                            })}
                            <label
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-3 py-1.5 text-[11px] font-bold text-[#1A202C] shadow-sm hover:bg-slate-50"
                              title="Pilih warna kustom bebas"
                            >
                              <input
                                type="color"
                                value={accentHex}
                                onChange={(e) =>
                                  setConfig((c) => ({ ...c, customAccentColor: e.target.value }))
                                }
                                onBlur={(e) =>
                                  handleSaveCustomColors(e.target.value, config.customBgColor)
                                }
                                className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                              />
                              Pilih Bebas
                            </label>
                          </div>
                        </div>

                        {/* WARNA LATAR HALAMAN */}
                        <div className="rounded-2xl border border-black/[0.06] bg-slate-50/70 p-4">
                          <div className="mb-2.5 flex items-center justify-between">
                            <span className="text-xs font-extrabold text-[#1A202C]">
                              Warna Latar Halaman
                            </span>
                            <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-600 shadow-sm">
                              {bgHex.toUpperCase()}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {BG_COLOR_PRESETS.map((p) => {
                              const selected = bgHex.toLowerCase() === p.hex.toLowerCase();
                              return (
                                <button
                                  key={p.hex}
                                  type="button"
                                  disabled={savingColors}
                                  onClick={() => handleSaveCustomColors(config.customAccentColor, p.hex)}
                                  title={p.name}
                                  className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-sm transition hover:scale-105"
                                  style={{
                                    backgroundColor: p.hex,
                                    borderColor: selected ? accentHex : "#CBD5E1",
                                  }}
                                >
                                  {selected && <Check className="h-4 w-4 text-slate-800" />}
                                </button>
                              );
                            })}
                            <label
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-3 py-1.5 text-[11px] font-bold text-[#1A202C] shadow-sm hover:bg-slate-50"
                              title="Pilih warna latar bebas"
                            >
                              <input
                                type="color"
                                value={bgHex}
                                onChange={(e) =>
                                  setConfig((c) => ({ ...c, customBgColor: e.target.value }))
                                }
                                onBlur={(e) =>
                                  handleSaveCustomColors(config.customAccentColor, e.target.value)
                                }
                                className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                              />
                              Pilih Bebas
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 2B. CMS PILIHAN LEVEL CUKO (BISA 2 JENIS, 3 JENIS, ATAU BEBAS) */}
                    <div className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-extrabold text-[#1A202C]">
                            CMS Pilihan Level Cuko ({cfgCukoOptions.length} Jenis Aktif)
                          </h3>
                          <p className="text-xs text-[#64748B]">
                            Atur jenis Cuko yang ditampilkan ke pelanggan di modal pemesanan (bisa 2 jenis, 3 jenis, atau bebas).
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={savingCuko}
                            onClick={() => handleSaveCukoOptions(["Cuko Pedas", "Cuko Manis"])}
                            className="rounded-full border border-black/[0.08] bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-[#1A202C] hover:bg-slate-100"
                          >
                            Preset 2 Jenis
                          </button>
                          <button
                            type="button"
                            disabled={savingCuko}
                            onClick={() =>
                              handleSaveCukoOptions(["Cuko Pedas Mantap", "Cuko Sedang", "Cuko Manis"])
                            }
                            className="rounded-full border border-black/[0.08] bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-[#1A202C] hover:bg-slate-100"
                          >
                            Preset 3 Jenis
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        {cfgCukoOptions.map((label, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white"
                              style={{ backgroundColor: accentHex }}
                            >
                              {idx + 1}
                            </span>
                            <input
                              type="text"
                              value={label}
                              onChange={(e) => {
                                const val = e.target.value;
                                setCfgCukoOptions((prev) =>
                                  prev.map((item, i) => (i === idx ? val : item))
                                );
                              }}
                              className="flex-1 rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2 text-sm text-[#1A202C] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={cfgCukoOptions.length <= 1}
                              onClick={() =>
                                setCfgCukoOptions((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-35"
                              aria-label="Hapus pilihan cuko"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>

                      {cfgCukoOptions.length < 6 && (
                        <div className="mt-3 flex gap-2">
                          <input
                            type="text"
                            value={newCukoInput}
                            onChange={(e) => setNewCukoInput(e.target.value)}
                            placeholder="Tambah jenis Cuko baru (misal: Cuko Ekstra Pedas)..."
                            className="flex-1 rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2 text-sm text-[#1A202C] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const trimmed = newCukoInput.trim();
                              if (!trimmed) return;
                              if (cfgCukoOptions.some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
                                pushToast("Pilihan Cuko tersebut sudah ada.", true);
                                return;
                              }
                              setCfgCukoOptions((prev) => [...prev, trimmed]);
                              setNewCukoInput("");
                            }}
                            className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-[#1A202C] hover:bg-slate-200"
                          >
                            + Tambah
                          </button>
                        </div>
                      )}

                      <div className="mt-4 flex justify-end">
                        <button
                          type="button"
                          disabled={savingCuko}
                          onClick={() => handleSaveCukoOptions()}
                          style={{ backgroundColor: accentHex }}
                          className="rounded-full px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition disabled:opacity-50"
                        >
                          {savingCuko ? "Menyimpan..." : "Simpan Pilihan Cuko"}
                        </button>
                      </div>
                    </div>

                    {/* 3. PENGATURAN IDENTITAS & ALAMAT DAPUR */}
                    <form
                      onSubmit={handleSaveStoreSettings}
                      className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm"
                    >
                      <h3 className="mb-3 text-base font-extrabold text-[#1A202C]">
                        Pengaturan Identitas &amp; Alamat Dapur
                      </h3>
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">
                            Nama Toko / Brand
                          </label>
                          <input
                            type="text"
                            required
                            value={cfgStoreName}
                            onChange={(e) => setCfgStoreName(e.target.value)}
                            className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">
                            Nomor WhatsApp Admin (628xxx)
                          </label>
                          <input
                            type="tel"
                            required
                            value={cfgAdminWa}
                            onChange={(e) => setCfgAdminWa(e.target.value)}
                            className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">
                            Alamat Dapur (Tampil di Header &amp; Nota)
                          </label>
                          <input
                            type="text"
                            required
                            value={cfgStoreAddress}
                            onChange={(e) => setCfgStoreAddress(e.target.value)}
                            className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end">
                        <button
                          type="submit"
                          disabled={savingStoreSettings}
                          style={{ backgroundColor: accentHex }}
                          className="rounded-full px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition disabled:opacity-50"
                        >
                          {savingStoreSettings ? "Menyimpan..." : "Simpan Pengaturan Toko"}
                        </button>
                      </div>
                    </form>

                    {/* 4. KEAMANAN AKUN ADMIN (GANTI EMAIL & PASSWORD) */}
                    <form
                      onSubmit={handleSaveAccountSecurity}
                      className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm"
                    >
                      <div className="mb-3 flex items-center gap-2.5">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-xl"
                          style={{ backgroundColor: `${accentHex}1A`, color: accentHex }}
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-base font-extrabold text-[#1A202C]">
                            Keamanan Akun Admin (Ganti Email &amp; Password)
                          </h3>
                          <p className="text-xs text-[#64748B]">
                            Password dienkripsi aman dengan scrypt + sesi HttpOnly cookie.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">
                            Email Admin *
                          </label>
                          <input
                            type="email"
                            required
                            value={accEmail}
                            onChange={(e) => setAccEmail(e.target.value)}
                            className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">
                            Password Saat Ini *
                          </label>
                          <input
                            type="password"
                            required
                            value={accCurrentPassword}
                            onChange={(e) => setAccCurrentPassword(e.target.value)}
                            placeholder="Wajib diisi untuk verifikasi"
                            className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">
                            Password Baru (Opsional, min 8)
                          </label>
                          <input
                            type="password"
                            minLength={8}
                            value={accNewPassword}
                            onChange={(e) => setAccNewPassword(e.target.value)}
                            placeholder="Kosongkan jika tidak diubah"
                            className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end">
                        <button
                          type="submit"
                          disabled={savingAccount}
                          style={{ backgroundColor: accentHex }}
                          className="rounded-full px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition disabled:opacity-50"
                        >
                          {savingAccount ? "Menyimpan..." : "Simpan Email & Password"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>

      {/* FLOATING CART SUMMARY BAR */}
      {view === "store" && cartTotals.totalQty > 0 && (
        <div
          className="fixed bottom-20 left-1/2 z-40 flex w-[calc(100%-32px)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-full px-5 py-3 text-white shadow-2xl md:bottom-5"
          style={{ backgroundColor: accentHex }}
        >
          <div>
            <div className="text-[11px] font-semibold opacity-90">{cartTotals.totalQty} item di keranjang</div>
            <div className="text-sm font-extrabold">{formatRupiah(cartTotals.subtotal)}</div>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-slate-900 shadow-sm hover:bg-white/90"
          >
            Checkout
          </button>
        </div>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-black/[0.07] bg-white/95 backdrop-blur-xl md:hidden"
        aria-label="Navigasi Bawah"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 py-2">
          <button
            type="button"
            onClick={() => setView("store")}
            style={view === "store" ? { color: accentHex } : undefined}
            className="flex flex-col items-center gap-1 text-[10px] font-bold text-[#94A3B8]"
          >
            <Home className="h-5 w-5" />
            <span>Menu</span>
          </button>
          <button
            type="button"
            onClick={() => setView("track")}
            style={view === "track" ? { color: accentHex } : undefined}
            className="flex flex-col items-center gap-1 text-[10px] font-bold text-[#94A3B8]"
          >
            <Search className="h-5 w-5" />
            <span>Lacak</span>
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex flex-col items-center gap-1 text-[10px] font-bold text-[#94A3B8]"
          >
            <ShoppingBag className="h-5 w-5" />
            {cartTotals.totalQty > 0 && (
              <span
                className="absolute -top-0.5 right-5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-extrabold text-white"
                style={{ backgroundColor: accentHex }}
              >
                {cartTotals.totalQty}
              </span>
            )}
            <span>Keranjang</span>
          </button>
          <button
            type="button"
            onClick={() => setView("admin")}
            style={view === "admin" ? { color: accentHex } : undefined}
            className="flex flex-col items-center gap-1 text-[10px] font-bold text-[#94A3B8]"
          >
            <Lock className="h-5 w-5" />
            <span>Admin</span>
          </button>
        </div>
      </nav>

      {/* CART DRAWER */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm">
          <div className="flex-1" onClick={() => setCartOpen(false)} />
          <aside className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/[0.07] px-5 py-4">
              <h2 className="text-base font-extrabold text-[#1A202C]">Keranjang Belanja</h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-[#64748B]">
                  Keranjang masih kosong. Pilih pempek favorit Anda terlebih dahulu.
                </div>
              ) : (
                cart.map((it, idx) => (
                  <div key={it.key} className="rounded-2xl border border-black/[0.06] bg-slate-50 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#1A202C]">{it.nama}</div>
                        <div className="text-xs text-[#64748B]">
                          {it.varian} &bull; {it.cuko}
                        </div>
                        {it.catatan && (
                          <div className="mt-0.5 text-[11px] font-semibold" style={{ color: accentHex }}>
                            Catatan: {it.catatan}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => updateCartQty(idx, -it.qty)}
                        className="text-slate-400 hover:text-rose-500"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <strong className="text-sm" style={{ color: accentHex }}>
                        {formatRupiah(it.harga * it.qty)}
                      </strong>
                      <div className="inline-flex items-center gap-2.5 rounded-full border border-black/[0.07] bg-white px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateCartQty(idx, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[#1A202C]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-5 text-center text-xs font-bold text-[#1A202C]">{it.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(idx, 1)}
                          style={{ backgroundColor: accentHex }}
                          className="flex h-6 w-6 items-center justify-center rounded-full text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-black/[0.07] p-5">
              <div className="mb-1 flex justify-between text-xs text-[#64748B]">
                <span>Total Item</span>
                <strong className="text-[#1A202C]">{cartTotals.totalQty} item</strong>
              </div>
              <div className="mb-4 flex justify-between text-base font-extrabold text-[#1A202C]">
                <span>Subtotal</span>
                <span style={{ color: accentHex }}>{formatRupiah(cartTotals.subtotal)}</span>
              </div>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  setCartOpen(false);
                  setCheckoutOpen(true);
                }}
                style={{ backgroundColor: accentHex }}
                className="w-full rounded-full py-3 text-sm font-extrabold text-white transition disabled:opacity-50"
              >
                Lanjut ke Checkout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* VARIANT & CUKO MODAL */}
      {selectedMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/[0.07] px-5 py-4">
              <h2 className="text-base font-extrabold text-[#1A202C]">{selectedMenu.nama}</h2>
              <button
                type="button"
                onClick={() => setSelectedMenu(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs leading-relaxed text-[#64748B]">{selectedMenu.deskripsi}</p>
                <strong className="shrink-0 text-base" style={{ color: accentHex }}>
                  {formatRupiah(selectedMenu.harga)}
                </strong>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  Pilih Penyajian
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {selectedMenu.opsiVarian.map((v) => {
                    const sel = draftVarian === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setDraftVarian(v)}
                        style={
                          sel
                            ? { borderColor: accentHex, backgroundColor: `${accentHex}14`, color: accentHex }
                            : undefined
                        }
                        className="rounded-2xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-left text-xs font-bold text-[#475569] transition"
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  Level Pedas Cuko
                </div>
                <div
                  className={`grid gap-2 ${
                    activeCukoList.length === 1
                      ? "grid-cols-1"
                      : activeCukoList.length === 2
                      ? "grid-cols-2"
                      : "grid-cols-1 sm:grid-cols-3"
                  }`}
                >
                  {activeCukoList.map((c) => {
                    const sel = draftCuko === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setDraftCuko(c)}
                        style={
                          sel
                            ? { borderColor: accentHex, backgroundColor: `${accentHex}14`, color: accentHex }
                            : undefined
                        }
                        className="rounded-2xl border border-black/[0.08] bg-slate-50 px-3 py-2.5 text-left text-xs font-bold text-[#475569] transition"
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  Catatan Item (Opsional)
                </label>
                <input
                  type="text"
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Contoh: potong kecil, banyakin timun..."
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  Jumlah Pesanan
                </span>
                <div className="inline-flex items-center gap-3 rounded-full border border-black/[0.07] bg-slate-50 px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={() => setDraftQty((q) => Math.max(1, q - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#1A202C] shadow-sm"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <strong className="min-w-6 text-center text-sm text-[#1A202C]">{draftQty}</strong>
                  <button
                    type="button"
                    onClick={() => setDraftQty((q) => q + 1)}
                    style={{ backgroundColor: accentHex }}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-black/[0.07] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setSelectedMenu(null)}
                className="rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-[#475569]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={addDraftToCart}
                style={{ backgroundColor: accentHex }}
                className="rounded-full px-5 py-2 text-xs font-extrabold text-white"
              >
                Tambah &bull; {formatRupiah(selectedMenu.harga * draftQty)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHECKOUT MODAL */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCheckoutSubmit}
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-black/[0.07] px-5 py-4">
              <h2 className="text-base font-extrabold text-[#1A202C]">Checkout Pesanan</h2>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 overflow-y-auto p-5">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Nama Pemesan *</label>
                <input
                  type="text"
                  required
                  value={coNama}
                  onChange={(e) => setCoNama(e.target.value)}
                  placeholder="Nama lengkap penerima"
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Nomor WhatsApp Aktif *</label>
                <input
                  type="tel"
                  required
                  value={coNoWa}
                  onChange={(e) => setCoNoWa(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Metode Pengiriman *</label>
                <select
                  value={coMetodeKirim}
                  onChange={(e) => setCoMetodeKirim(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                >
                  <option value="Kurir Instan">
                    Kurir Instan Tangerang ({formatRupiah(config.ongkir.instan)})
                  </option>
                  <option value="Ambil di Dapur Pempek Ayuk Ummi">
                    Ambil di Dapur {config.storeName} (Gratis Ongkir)
                  </option>
                  <option value="Ekspedisi Kilat Luar Kota Vacuum">
                    Ekspedisi Kilat Luar Kota Vacuum ({formatRupiah(config.ongkir.ekspedisi)})
                  </option>
                </select>
              </div>
              {!coMetodeKirim.toLowerCase().includes("ambil") && (
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">
                    Alamat Lengkap Pengiriman *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={coAlamat}
                    onChange={(e) => setCoAlamat(e.target.value)}
                    placeholder="Jalan, nomor rumah, kelurahan, kota, patokan..."
                    className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Metode Pembayaran *</label>
                <select
                  value={coMetodeBayar}
                  onChange={(e) => setCoMetodeBayar(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                >
                  <option value="QRIS">QRIS (Scan Instan)</option>
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="COD Area Tangerang">COD Area Tangerang</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Catatan Tambahan (Opsional)</label>
                <input
                  type="text"
                  value={coCatatan}
                  onChange={(e) => setCoCatatan(e.target.value)}
                  placeholder="Contoh: Kirim sore jam 4, cuko dipisah..."
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-black/[0.06] bg-slate-50 p-4 text-xs">
                <div className="mb-1 flex justify-between text-[#64748B]">
                  <span>Subtotal Menu</span>
                  <strong className="text-[#1A202C]">{formatRupiah(cartTotals.subtotal)}</strong>
                </div>
                <div className="mb-2 flex justify-between text-[#64748B]">
                  <span>Estimasi Ongkir</span>
                  <strong className="text-[#1A202C]">
                    {currentOngkir === 0 ? "Gratis (Rp 0)" : formatRupiah(currentOngkir)}
                  </strong>
                </div>
                <div className="flex justify-between border-t border-black/[0.07] pt-2 text-sm font-extrabold text-[#1A202C]">
                  <span>Total Bayar</span>
                  <span style={{ color: accentHex }}>{formatRupiah(cartTotals.subtotal + currentOngkir)}</span>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-black/[0.07] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-[#475569]"
              >
                Kembali
              </button>
              <button
                type="submit"
                disabled={submittingOrder}
                style={{ backgroundColor: accentHex }}
                className="rounded-full px-5 py-2 text-xs font-extrabold text-white disabled:opacity-50"
              >
                {submittingOrder ? "Memproses..." : "Buat Pesanan Sekarang"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RECEIPT MODAL (NOTA DIGITAL) */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="no-print flex items-center justify-between border-b border-black/[0.07] px-5 py-4">
              <h2 className="text-base font-extrabold text-[#1A202C]">Nota Digital Pesanan</h2>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div id="printable-receipt" className="overflow-y-auto p-5">
              <div className="rounded-2xl border p-5" style={{ borderColor: `${accentHex}55`, backgroundColor: "#FAFAFA" }}>
                <div className="mb-3 border-b border-dashed border-slate-300 pb-3 text-center">
                  <div className="text-xs font-extrabold tracking-wider text-[#1A202C] uppercase">
                    {config.storeName}
                  </div>
                  <div className="text-[10px] text-[#64748B]">{config.storeAddress}</div>
                  <div className="my-1.5 text-xl font-extrabold" style={{ color: accentHex }}>
                    {receiptOrder.orderId}
                  </div>
                  <div className="text-xs text-[#64748B]">{receiptOrder.waktuOrder} WIB</div>
                </div>

                <div className="mb-3 space-y-1 text-xs text-[#1A202C]">
                  <div><span className="text-[#64748B]">Pemesan:</span> <strong>{receiptOrder.nama}</strong> ({receiptOrder.noWa})</div>
                  <div><span className="text-[#64748B]">Pengiriman:</span> {receiptOrder.metodeKirim}</div>
                  <div><span className="text-[#64748B]">Alamat:</span> {receiptOrder.alamat}</div>
                  <div><span className="text-[#64748B]">Pembayaran:</span> {receiptOrder.metodeBayar}</div>
                  {receiptOrder.catatan && (
                    <div><span className="text-[#64748B]">Catatan:</span> {receiptOrder.catatan}</div>
                  )}
                </div>

                <div className="my-3 space-y-2 border-y border-dashed border-slate-300 py-3 text-xs">
                  {receiptOrder.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <div>
                        <strong className="text-[#1A202C]">{it.qty}x {it.nama}</strong>
                        <div className="text-[11px] text-[#64748B]">
                          {it.varian} &bull; {it.cuko}
                          {it.catatan ? ` • ${it.catatan}` : ""}
                        </div>
                      </div>
                      <strong className="shrink-0 text-[#1A202C]">{formatRupiah(it.lineTotal)}</strong>
                    </div>
                  ))}
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-[#64748B]">
                    <span>Subtotal</span>
                    <strong className="text-[#1A202C]">{formatRupiah(receiptOrder.subtotal)}</strong>
                  </div>
                  <div className="flex justify-between text-[#64748B]">
                    <span>Ongkir</span>
                    <strong className="text-[#1A202C]">{formatRupiah(receiptOrder.ongkir)}</strong>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-[#1A202C]">
                    <span>Total Bayar</span>
                    <span style={{ color: accentHex }}>{formatRupiah(receiptOrder.totalBayar)}</span>
                  </div>
                </div>

                <div className="mt-4 rounded-xl p-3 text-[11px] text-[#1A202C]" style={{ backgroundColor: `${accentHex}14` }}>
                  <strong className="mb-0.5 block" style={{ color: accentHex }}>Info Pembayaran:</strong>
                  {config.bankInfo}
                </div>
              </div>
            </div>
            <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.07] px-5 py-3.5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyReceiptOrderId}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-2 text-xs font-bold text-[#1A202C]"
                >
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  Salin No Order
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-2 text-xs font-bold text-[#1A202C]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak / Simpan
                </button>
              </div>
              <button
                type="button"
                onClick={sendReceiptToWhatsApp}
                style={{ backgroundColor: accentHex }}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold text-white"
              >
                <Send className="h-3.5 w-3.5" />
                Kirim ke WA Admin
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN MENU FORM MODAL */}
      {menuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveMenuSubmit}
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-black/[0.07] px-5 py-4">
              <h2 className="text-base font-extrabold text-[#1A202C]">
                {editingMenuId ? `Edit Menu (${editingMenuId})` : "Tambah Menu Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 overflow-y-auto p-5">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Nama Menu *</label>
                <input
                  type="text"
                  required
                  value={mfNama}
                  onChange={(e) => setMfNama(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2 text-sm text-[#1A202C] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Kategori *</label>
                  <select
                    value={mfKategori}
                    onChange={(e) => setMfKategori(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3 py-2 text-sm text-[#1A202C]"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Harga (Rp) *</label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={mfHarga}
                    onChange={(e) => setMfHarga(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2 text-sm text-[#1A202C]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Satuan *</label>
                  <input
                    type="text"
                    required
                    value={mfSatuan}
                    onChange={(e) => setMfSatuan(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2 text-sm text-[#1A202C]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Status Stok</label>
                  <select
                    value={mfStatusStok}
                    onChange={(e) => setMfStatusStok(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3 py-2 text-sm text-[#1A202C]"
                  >
                    <option value="Tersedia">Tersedia</option>
                    <option value="Habis">Habis</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Badge Promo</label>
                <input
                  type="text"
                  value={mfBadge}
                  onChange={(e) => setMfBadge(e.target.value)}
                  placeholder="Best Seller / Ikan Tenggiri Asli"
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2 text-sm text-[#1A202C]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Opsi Penyajian (CSV)</label>
                <input
                  type="text"
                  value={mfVarian}
                  onChange={(e) => setMfVarian(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2 text-sm text-[#1A202C]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-[#64748B] uppercase">
                  Foto Produk (Upload dari HP/Laptop atau URL)
                </label>
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mfFotoUrl || "/images/products/hampers-emas-1.jpg"}
                    alt="Preview produk"
                    className="h-16 w-16 shrink-0 rounded-2xl border border-black/[0.08] object-cover"
                  />
                  <div className="flex-1 space-y-2">
                    <label
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold text-white shadow-sm"
                      style={{ backgroundColor: accentHex }}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingPhoto ? "Memproses..." : "Upload Foto dari Perangkat"}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPhoto}
                        onChange={(e) => handlePhotoUpload(e, (url) => setMfFotoUrl(url))}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={mfFotoUrl.startsWith("data:") ? "(Foto ter-upload dari perangkat)" : mfFotoUrl}
                      onChange={(e) => setMfFotoUrl(e.target.value)}
                      placeholder="/images/products/... atau https://..."
                      className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3 py-1.5 text-xs text-[#1A202C]"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Deskripsi</label>
                <textarea
                  rows={2}
                  value={mfDeskripsi}
                  onChange={(e) => setMfDeskripsi(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2 text-sm text-[#1A202C]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-black/[0.07] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-[#475569]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingMenu}
                style={{ backgroundColor: accentHex }}
                className="rounded-full px-5 py-2 text-xs font-extrabold text-white disabled:opacity-50"
              >
                {savingMenu ? "Menyimpan..." : "Simpan Menu"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* LIGHTBOX MODAL (GALERI STOREFRONT) */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="max-h-[68vh] overflow-hidden bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.judul}
                className="h-full max-h-[68vh] w-full object-contain"
              />
            </div>
            <div className="p-4 sm:p-5">
              <h3 className="text-base font-extrabold text-[#1A202C]">{lightboxPhoto.judul}</h3>
              {lightboxPhoto.caption && (
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{lightboxPhoto.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN GALLERY FORM MODAL */}
      {galleryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveGallerySubmit}
            className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-black/[0.07] px-5 py-4">
              <h2 className="text-base font-extrabold text-[#1A202C]">
                {editingGalleryId ? "Edit Foto Galeri" : "Tambah Foto Galeri"}
              </h2>
              <button
                type="button"
                onClick={() => setGalleryModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 overflow-y-auto p-5">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-[#64748B] uppercase">
                  Foto Galeri *
                </label>
                {gfImageUrl && (
                  <div className="mb-2.5 aspect-[4/3] overflow-hidden rounded-2xl border border-black/[0.08] bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={gfImageUrl} alt="Preview" className="h-full w-full object-cover" />
                  </div>
                )}
                <label
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold text-white shadow-sm"
                  style={{ backgroundColor: accentHex }}
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingPhoto ? "Memproses..." : "Upload Foto dari HP/Laptop"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingPhoto}
                    onChange={(e) => handlePhotoUpload(e, (url) => setGfImageUrl(url))}
                    className="hidden"
                  />
                </label>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Judul Foto *</label>
                <input
                  type="text"
                  required
                  value={gfJudul}
                  onChange={(e) => setGfJudul(e.target.value)}
                  placeholder="Contoh: Hampers Pempek Pita Emas"
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#64748B] uppercase">Keterangan / Caption</label>
                <textarea
                  rows={2}
                  value={gfCaption}
                  onChange={(e) => setGfCaption(e.target.value)}
                  placeholder="Deskripsi singkat tentang foto ini..."
                  className="w-full rounded-xl border border-black/[0.08] bg-slate-50 px-3.5 py-2.5 text-sm text-[#1A202C]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-black/[0.07] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setGalleryModalOpen(false)}
                className="rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-[#475569]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingGallery || uploadingPhoto}
                style={{ backgroundColor: accentHex }}
                className="rounded-full px-5 py-2 text-xs font-extrabold text-white disabled:opacity-50"
              >
                {savingGallery ? "Menyimpan..." : "Simpan Foto"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CUSTOM CONFIRM DELETE MODAL (ANTI WINDOW.CONFIRM) */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#1A202C]">Konfirmasi Hapus</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
              Anda yakin ingin menghapus <strong>{confirmDelete.label}</strong>? Tindakan ini tidak bisa dibatalkan.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deletingItem}
                onClick={() => setConfirmDelete(null)}
                className="rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-[#475569]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingItem}
                onClick={handleConfirmDeleteExecute}
                className="rounded-full bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingItem ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOASTS */}
      <div className="pointer-events-none fixed top-20 right-4 z-50 flex w-[calc(100%-32px)] max-w-xs flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-2xl border px-4 py-3 text-xs font-bold shadow-xl ${
              t.isError
                ? "border-rose-500/40 bg-rose-600 text-white"
                : "border-black/[0.08] bg-white text-[#1A202C]"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
