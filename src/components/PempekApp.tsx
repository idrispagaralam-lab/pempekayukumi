"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ClipboardCopy,
  Clock,
  Home,
  Lock,
  LogOut,
  MapPin,
  Minus,
  Package,
  Palette,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { resolveTheme, THEME_LIST, type ThemeKey } from "@/lib/themes";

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

interface StoreConfigState {
  storeName: string;
  adminWa: string;
  storeAddress: string;
  bankInfo: string;
  activeTheme: ThemeKey;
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

function formatRupiah(num: number): string {
  return "Rp " + (Number(num) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function getStatusBadgeClass(status: string, isDark: boolean): string {
  if (isDark) {
    switch (status) {
      case "Selesai":
        return "bg-emerald-400/15 text-emerald-300 border border-emerald-400/30";
      case "Dikirim":
        return "bg-violet-400/15 text-violet-300 border border-violet-400/30";
      case "Sedang Dipacking/Digoreng":
        return "bg-sky-400/15 text-sky-300 border border-sky-400/30";
      case "Dibatalkan":
        return "bg-rose-500/15 text-rose-400 border border-rose-500/30";
      default:
        return "bg-amber-400/15 text-amber-300 border border-amber-400/30";
    }
  }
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

function ThemeOrnament({ themeKey }: { themeKey: ThemeKey }) {
  if (themeKey === "idul-fitri") {
    return (
      <svg
        className="pointer-events-none absolute -top-6 -right-6 h-44 w-44 opacity-20"
        viewBox="0 0 160 160"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M80 12L148 80L80 148L12 80L80 12Z"
          stroke="#F5D37B"
          strokeWidth="2.5"
        />
        <path
          d="M80 34L126 80L80 126L34 80L80 34Z"
          stroke="#F5D37B"
          strokeWidth="2"
        />
        <path d="M57 57L103 103M103 57L57 103" stroke="#F5D37B" strokeWidth="1.5" />
      </svg>
    );
  }
  if (themeKey === "idul-adha") {
    return (
      <svg
        className="pointer-events-none absolute -top-4 -right-4 h-44 w-44 opacity-20"
        viewBox="0 0 160 160"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M104 26A48 48 0 1 0 134 114A38 38 0 1 1 104 26Z"
          stroke="#F6D5B0"
          strokeWidth="2.5"
        />
        <circle cx="116" cy="52" r="5" fill="#F6D5B0" />
        <circle cx="96" cy="36" r="3" fill="#F6D5B0" />
      </svg>
    );
  }
  if (themeKey === "tahun-baru") {
    return (
      <svg
        className="pointer-events-none absolute -top-4 -right-4 h-48 w-48 opacity-25"
        viewBox="0 0 180 180"
        fill="none"
        aria-hidden="true"
      >
        <path d="M90 18V46M90 134V162M18 90H46M134 90H162" stroke="#F5C451" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M39 39L59 59M121 121L141 141M141 39L121 59M59 121L39 141" stroke="#00FFAA" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="90" cy="90" r="14" stroke="#F5C451" strokeWidth="2" />
      </svg>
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

export default function PempekApp() {
  const [view, setView] = useState<"store" | "track" | "admin">("store");
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const [config, setConfig] = useState<StoreConfigState>({
    storeName: "Pempek Ayuk Umi Asli Palembang Premium",
    adminWa: "6281234567890",
    storeAddress: "Dapur Pempek Ayuk Umi, Jl. Merdeka No. 88, Palembang",
    bankInfo: "BCA 1234567890 a.n. Pempek Ayuk Umi | QRIS tersedia via konfirmasi WA",
    activeTheme: "default",
    ongkir: { ambil: 0, instan: 15000, ekspedisi: 35000 },
  });

  const theme = useMemo(() => resolveTheme(config.activeTheme), [config.activeTheme]);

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
  const [coMetodeKirim, setCoMetodeKirim] = useState("Kurir Instan Palembang");
  const [coAlamat, setCoAlamat] = useState("");
  const [coMetodeBayar, setCoMetodeBayar] = useState("QRIS");
  const [coCatatan, setCoCatatan] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<OrderRecord | null>(null);

  // Tracking
  const [trackQuery, setTrackQuery] = useState("");
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackResults, setTrackResults] = useState<OrderRecord[] | null>(null);

  // Admin
  const [adminPinInput, setAdminPinInput] = useState("");
  const [adminPin, setAdminPin] = useState("");
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [adminVerifying, setAdminVerifying] = useState(false);
  const [adminSubtab, setAdminSubtab] = useState<"orders" | "menus" | "theme">("orders");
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

  // Admin Theme & Store Settings
  const [savingThemeKey, setSavingThemeKey] = useState<string>("");
  const [cfgAdminWa, setCfgAdminWa] = useState("");
  const [cfgStoreAddress, setCfgStoreAddress] = useState("");
  const [savingStoreSettings, setSavingStoreSettings] = useState(false);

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

  const pushToast = useCallback((text: string, isError = false) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text, isError }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Debounce searches
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedAdminSearch(adminSearch.trim()), 280);
    return () => clearTimeout(t);
  }, [adminSearch]);

  // Load Store Config (including activeTheme)
  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && res.config) {
          setConfig(res.config);
          setCfgAdminWa(res.config.adminWa || "");
          setCfgStoreAddress(res.config.storeAddress || "");
        }
      })
      .catch(() => {});
  }, []);

  // Load Catalog (with cache + pagination)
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

        // Populate Top Picks from initial unfiltered catalog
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

  // Cart totals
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

  function openVariantModal(m: MenuItem) {
    setSelectedMenu(m);
    setDraftVarian(m.opsiVarian[0] || "Goreng Matang");
    setDraftCuko(CUKO_LEVELS[0]);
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
    const waNum = (config.adminWa || "6281234567890").replace(/[^0-9]/g, "");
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
    if (!adminPinInput.trim()) return;
    setAdminVerifying(true);
    try {
      const r = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: adminPinInput.trim() }),
      });
      const res = await r.json();
      if (!res?.success) {
        pushToast(res?.message || "PIN tidak valid.", true);
        return;
      }
      setAdminPin(adminPinInput.trim());
      setAdminPinInput("");
      setAdminLoggedIn(true);
      pushToast("Selamat datang di Panel Admin!");
    } catch {
      pushToast("Gagal memverifikasi PIN.", true);
    } finally {
      setAdminVerifying(false);
    }
  }

  const fetchAdminOrders = useCallback(
    async (append: boolean) => {
      if (!adminLoggedIn || !adminPin) return;
      setAdminOrdersLoading(true);
      try {
        const offset = append ? adminOrders.length : 0;
        const qs = new URLSearchParams({
          search: debouncedAdminSearch,
          status: adminStatusFilter,
          limit: "10",
          offset: String(offset),
        });
        const r = await fetch(`/api/admin/orders?${qs.toString()}`, {
          headers: { "x-admin-pin": adminPin },
        });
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
    [adminLoggedIn, adminPin, adminOrders, debouncedAdminSearch, adminStatusFilter, pushToast]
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
        headers: { "Content-Type": "application/json", "x-admin-pin": adminPin },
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
        headers: { "Content-Type": "application/json", "x-admin-pin": adminPin },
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

  async function handleSelectTheme(nextTheme: ThemeKey) {
    const prevTheme = config.activeTheme;
    setSavingThemeKey(nextTheme);
    // Optimistic UI: langsung ubah tampilan seketika
    setConfig((c) => ({ ...c, activeTheme: nextTheme }));
    try {
      const r = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-pin": adminPin },
        body: JSON.stringify({ activeTheme: nextTheme }),
      });
      const res = await r.json();
      if (!res?.success) {
        setConfig((c) => ({ ...c, activeTheme: prevTheme }));
        pushToast(res?.message || "Gagal menyimpan tema.", true);
        return;
      }
      const label = resolveTheme(nextTheme).name;
      pushToast(`Tema "${label}" aktif untuk seluruh pelanggan!`);
    } catch {
      setConfig((c) => ({ ...c, activeTheme: prevTheme }));
      pushToast("Koneksi gagal saat mengganti tema.", true);
    } finally {
      setSavingThemeKey("");
    }
  }

  async function handleSaveStoreSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingStoreSettings(true);
    try {
      const r = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-pin": adminPin },
        body: JSON.stringify({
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
        adminWa: cfgAdminWa.trim().replace(/[^0-9]/g, ""),
        storeAddress: cfgStoreAddress.trim(),
      }));
      pushToast("Pengaturan toko berhasil disimpan!");
    } catch {
      pushToast("Koneksi gagal menyimpan pengaturan.", true);
    } finally {
      setSavingStoreSettings(false);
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
        headers: { "Content-Type": "application/json", "x-admin-pin": adminPin },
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

  const selectOptionBg = theme.isDark ? "bg-[#151E32] text-white" : "bg-white text-slate-900";

  return (
    <div className={`min-h-screen pb-28 transition-colors duration-300 md:pb-16 ${theme.pageBg}`}>
      {/* TOP HEADER (INSPIRASI REFERENSI: LOKASI DI KIRI + AKSI DI KANAN) */}
      <header className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors duration-300 ${theme.headerBg}`}>
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <button
            type="button"
            onClick={() => setView("store")}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${theme.accentSoftBg} ${theme.accentText}`}>
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className={`truncate text-xs font-extrabold sm:text-sm ${theme.textPrimary}`}>
                Pempek Ayuk Umi Palembang
              </div>
              <div className={`truncate text-[11px] ${theme.textMuted}`}>
                {config.storeAddress}
              </div>
            </div>
          </button>

          {/* DESKTOP TABS */}
          <nav className={`hidden items-center gap-1 rounded-full p-1 md:flex ${theme.softSurface}`}>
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
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    active
                      ? `${theme.accentBg} ${theme.accentTextOnFill} shadow-sm`
                      : `${theme.textSecondary} hover:opacity-80`
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* HEADER ACTION ICONS */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView("track")}
              className={`hidden h-10 w-10 items-center justify-center rounded-full transition sm:inline-flex md:hidden ${theme.cardBg} ${theme.cardBorder} ${theme.textPrimary}`}
              aria-label="Lacak Pesanan"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className={`relative inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-xs font-bold transition ${theme.cardBg} ${theme.cardBorder} ${theme.textPrimary} ${theme.cardHover}`}
              aria-label="Buka Keranjang"
            >
              <ShoppingBag className="h-4 w-4" />
              <span
                className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold ${theme.accentBg} ${theme.accentTextOnFill}`}
              >
                {cartTotals.totalQty}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-4">
        {/* ================= VIEW 1: STOREFRONT (REFERENSI CLEAN FOOD DELIVERY) ================= */}
        {view === "store" && (
          <div className="space-y-6">
            {/* ROUNDED PILL SEARCH BAR */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className={`pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 ${theme.textMuted}`} />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Cari Kapal Selam, Lenjer, Hampers, Tekwan..."
                  className={`w-full rounded-full py-3 pr-4 pl-11 text-sm shadow-sm transition focus:outline-none focus:ring-2 ${theme.inputBg}`}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  menuCacheRef.current = {};
                  fetchCatalog(false, true);
                  pushToast("Katalog menu disegarkan.");
                }}
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition ${theme.cardBg} ${theme.cardBorder} ${theme.textSecondary} ${theme.cardHover}`}
                title="Refresh Katalog"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>

            {/* SEASONAL HERO BANNER */}
            <section className={`relative overflow-hidden rounded-3xl p-5 shadow-lg sm:p-7 ${theme.heroBg}`}>
              <ThemeOrnament themeKey={theme.key} />
              <div className="relative z-10 max-w-xl">
                <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wide text-white backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  {theme.heroBadge}
                </span>
                <h1 className={`text-xl leading-tight font-extrabold tracking-tight sm:text-3xl ${theme.heroText}`}>
                  {theme.heroTitle}{" "}
                  <span className="underline decoration-white/40 underline-offset-4">
                    {theme.heroAccentWord}
                  </span>
                </h1>
                <p className={`mt-2 text-xs leading-relaxed sm:text-sm ${theme.heroSubText}`}>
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
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/25"
                  >
                    Frozen Luar Kota
                  </button>
                </div>
              </div>
            </section>

            {/* TOP PICKS HORIZONTAL CAROUSEL (SESUAI REFERENSI SCREENSHOT) */}
            {!debouncedSearch && topPicks.length > 0 && (
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className={`text-lg font-extrabold tracking-tight ${theme.textPrimary}`}>
                    Top Picks
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory("Semua Menu");
                      document.getElementById("rekomendasi-section")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className={`text-xs font-bold ${theme.accentText}`}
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
                        className={`flex w-[195px] shrink-0 flex-col rounded-3xl p-2.5 transition duration-200 sm:w-[215px] ${theme.cardBg} ${theme.cardBorder} ${theme.cardHover} ${
                          isOut ? "opacity-60" : ""
                        }`}
                      >
                        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-200/40">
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
                          <h3 className={`line-clamp-2 text-sm leading-snug font-bold ${theme.textPrimary}`}>
                            {m.nama}
                          </h3>
                          <p className={`mt-0.5 truncate text-[11px] ${theme.textMuted}`}>
                            {m.badgePromo || m.kategori}
                          </p>
                          <div className={`mt-1.5 flex items-center gap-1 text-[10px] ${theme.textMuted}`}>
                            <Clock className="h-3 w-3" />
                            <span>Siap 15 mnt &bull; {m.satuan}</span>
                          </div>
                          <div className="mt-auto flex items-center justify-between pt-3">
                            <strong className={`text-sm font-extrabold ${theme.textPrimary}`}>
                              {formatRupiah(m.harga)}
                            </strong>
                            <button
                              type="button"
                              disabled={isOut}
                              onClick={() => openVariantModal(m)}
                              className={`flex h-8 w-8 items-center justify-center rounded-full shadow-sm transition active:scale-95 disabled:opacity-40 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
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

            {/* CATEGORY PILLS */}
            <section id="rekomendasi-section" className="space-y-4">
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                        active
                          ? `${theme.accentBg} ${theme.accentTextOnFill} shadow-sm`
                          : `${theme.cardBg} ${theme.cardBorder} ${theme.textSecondary} ${theme.cardHover}`
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between">
                <h2 className={`text-lg font-extrabold tracking-tight ${theme.textPrimary}`}>
                  {activeCategory === "Semua Menu" ? "Rekomendasi Kami" : activeCategory}
                </h2>
                <span className={`text-xs font-semibold ${theme.textMuted}`}>
                  {menus.length} menu tampil
                </span>
              </div>

              {/* HORIZONTAL RECOMMENDATION CARDS (SESUAI REFERENSI SCREENSHOT: FOTO KIRI + BADGE, INFO & + ADD KANAN) */}
              {menuLoading ? (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className={`flex animate-pulse gap-3 rounded-3xl p-3 ${theme.cardBg} ${theme.cardBorder}`}
                    >
                      <div className="h-24 w-24 shrink-0 rounded-2xl bg-slate-300/30" />
                      <div className="flex-1 space-y-2 py-1">
                        <div className="h-4 w-3/4 rounded bg-slate-300/30" />
                        <div className="h-3 w-full rounded bg-slate-300/20" />
                        <div className="h-5 w-1/3 rounded bg-slate-300/30" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : menus.length === 0 ? (
                <div className={`rounded-3xl p-10 text-center ${theme.cardBg} ${theme.cardBorder}`}>
                  <h3 className={`text-base font-bold ${theme.textPrimary}`}>Menu tidak ditemukan</h3>
                  <p className={`mt-1 text-xs ${theme.textSecondary}`}>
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
                          className={`flex items-stretch gap-3.5 rounded-3xl p-3 transition duration-200 ${theme.cardBg} ${theme.cardBorder} ${theme.cardHover} ${
                            isOut ? "opacity-60" : ""
                          }`}
                        >
                          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-slate-200/40 sm:h-32 sm:w-32">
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
                                className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-extrabold shadow-sm ${theme.badgeOverlayBg} ${theme.badgeOverlayText}`}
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
                              <h3 className={`text-sm leading-snug font-extrabold sm:text-base ${theme.textPrimary}`}>
                                {m.nama}
                              </h3>
                              <p className={`mt-1 line-clamp-2 text-xs leading-relaxed ${theme.textSecondary}`}>
                                {m.deskripsi}
                              </p>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <div>
                                <div className={`text-sm font-extrabold sm:text-base ${theme.textPrimary}`}>
                                  {formatRupiah(m.harga)}
                                </div>
                                <div className={`text-[10px] ${theme.textMuted}`}>per {m.satuan}</div>
                              </div>
                              <button
                                type="button"
                                disabled={isOut}
                                onClick={() => openVariantModal(m)}
                                className={`inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-extrabold shadow-sm transition active:scale-95 disabled:opacity-40 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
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
                        className={`rounded-full px-6 py-2.5 text-xs font-bold transition disabled:opacity-50 ${theme.cardBg} ${theme.cardBorder} ${theme.textPrimary} ${theme.cardHover}`}
                      >
                        {menuLoadingMore ? "Memuat..." : "Muat Menu Lainnya"}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {/* ================= VIEW 2: LACAK PESANAN ================= */}
        {view === "track" && (
          <section className={`mx-auto max-w-2xl rounded-3xl p-5 sm:p-7 ${theme.cardBg} ${theme.cardBorder}`}>
            <h2 className={`text-xl font-extrabold ${theme.textPrimary}`}>Lacak Status Pesanan</h2>
            <p className={`mt-1 mb-4 text-xs ${theme.textSecondary}`}>
              Masukkan Nomor Order (contoh: <code className={theme.accentText}>ORD-20261224-0001</code>) atau Nomor WhatsApp Anda.
            </p>
            <form onSubmit={handleTrackSubmit} className="flex flex-wrap gap-2.5">
              <input
                type="text"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="Ketik Nomor Order atau No WhatsApp..."
                required
                className={`min-w-[200px] flex-1 rounded-full px-4 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
              />
              <button
                type="submit"
                disabled={trackLoading}
                className={`rounded-full px-5 py-2.5 text-sm font-extrabold transition disabled:opacity-50 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
              >
                {trackLoading ? "Mencari..." : "Lacak Sekarang"}
              </button>
            </form>

            {trackResults !== null && (
              <div className="mt-5 space-y-3">
                {trackResults.length === 0 ? (
                  <div className={`rounded-2xl border border-dashed p-8 text-center text-sm ${theme.cardBorder} ${theme.textSecondary}`}>
                    Pesanan tidak ditemukan. Pastikan Nomor Order atau No WhatsApp sudah benar.
                  </div>
                ) : (
                  trackResults.map((o) => {
                    const curIdx = ORDER_STEPS.indexOf(o.statusOrder);
                    return (
                      <div key={o.orderId} className={`rounded-2xl p-4 ${theme.softSurface} ${theme.cardBorder}`}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className={`text-sm font-extrabold ${theme.accentText}`}>{o.orderId}</div>
                            <div className={`text-xs ${theme.textSecondary}`}>
                              {o.waktuOrder} WIB &bull; {o.nama}
                            </div>
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${getStatusBadgeClass(o.statusOrder, theme.isDark)}`}>
                            {o.statusOrder}
                          </span>
                        </div>

                        {o.statusOrder !== "Dibatalkan" && (
                          <div className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {ORDER_STEPS.map((st, idx) => (
                              <div
                                key={st}
                                className={`rounded-xl border px-2 py-2 text-center text-[11px] font-bold ${
                                  idx === curIdx
                                    ? `${theme.accentBg} ${theme.accentTextOnFill} border-transparent`
                                    : idx < curIdx
                                    ? `${theme.accentSoftBg} ${theme.accentText} ${theme.accentBorder}`
                                    : `${theme.cardBg} ${theme.cardBorder} ${theme.textMuted}`
                                }`}
                              >
                                {st}
                              </div>
                            ))}
                          </div>
                        )}

                        <p className={`text-xs ${theme.textPrimary}`}>{o.ringkasan}</p>
                        <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
                          <span className={theme.textSecondary}>
                            {o.metodeKirim} &bull; {o.metodeBayar}
                          </span>
                          <strong className={`text-sm ${theme.accentText}`}>{formatRupiah(o.totalBayar)}</strong>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </section>
        )}

        {/* ================= VIEW 3: PANEL ADMIN, DAPUR & PILIHAN TEMA ================= */}
        {view === "admin" && (
          <section>
            {!adminLoggedIn ? (
              <div className={`mx-auto mt-6 max-w-md rounded-3xl p-6 ${theme.cardBg} ${theme.cardBorder}`}>
                <div className="mb-5 text-center">
                  <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl ${theme.accentSoftBg} ${theme.accentText}`}>
                    <Lock className="h-5 w-5" />
                  </div>
                  <h2 className={`text-lg font-extrabold ${theme.textPrimary}`}>Panel Admin &amp; Dapur</h2>
                  <p className={`mt-1 text-xs ${theme.textSecondary}`}>
                    Login dengan PIN Admin untuk kelola pesanan, stok menu, dan ubah tema musiman.
                  </p>
                </div>
                <form onSubmit={handleAdminLogin} className="space-y-3">
                  <div>
                    <label className={`mb-1.5 block text-[11px] font-bold tracking-wider uppercase ${theme.textSecondary}`}>
                      PIN Akses
                    </label>
                    <input
                      type="password"
                      value={adminPinInput}
                      onChange={(e) => setAdminPinInput(e.target.value)}
                      placeholder="Masukkan PIN (default: 123456)"
                      required
                      className={`w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={adminVerifying}
                    className={`w-full rounded-xl py-2.5 text-sm font-extrabold transition disabled:opacity-50 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
                  >
                    {adminVerifying ? "Memverifikasi..." : "Masuk Panel Admin"}
                  </button>
                </form>
              </div>
            ) : (
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className={`text-xl font-extrabold ${theme.textPrimary}`}>Dashboard Dapur &amp; Admin</h2>
                    <p className={`text-xs ${theme.textSecondary}`}>
                      Tema aktif: <strong>{theme.name}</strong>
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
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold ${theme.cardBg} ${theme.cardBorder} ${theme.textPrimary}`}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminLoggedIn(false);
                        setAdminPin("");
                        pushToast("Keluar dari Panel Admin.");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500/25"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Keluar
                    </button>
                  </div>
                </div>

                {/* 3 METRIC CARDS (COMPACT 3-COLUMN GRID) */}
                <div className="mb-5 grid grid-cols-3 gap-2.5 sm:gap-4">
                  <div className={`rounded-2xl p-3 sm:p-4 ${theme.cardBg} ${theme.cardBorder}`}>
                    <div className={`text-[10px] font-bold tracking-wider uppercase sm:text-xs ${theme.textMuted}`}>
                      Order Hari Ini
                    </div>
                    <div className={`mt-1 text-lg font-extrabold sm:text-2xl ${theme.textPrimary}`}>
                      {adminSummary.todayOrders}
                    </div>
                  </div>
                  <div className={`rounded-2xl p-3 sm:p-4 ${theme.cardBg} ${theme.cardBorder}`}>
                    <div className={`text-[10px] font-bold tracking-wider uppercase sm:text-xs ${theme.textMuted}`}>
                      Perlu Diproses
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-amber-500 sm:text-2xl">
                      {adminSummary.pendingOrders}
                    </div>
                  </div>
                  <div className={`rounded-2xl p-3 sm:p-4 ${theme.cardBg} ${theme.cardBorder}`}>
                    <div className={`text-[10px] font-bold tracking-wider uppercase sm:text-xs ${theme.textMuted}`}>
                      Omzet Hari Ini
                    </div>
                    <div className={`mt-1 break-words text-sm font-extrabold sm:text-2xl ${theme.accentText}`}>
                      {formatRupiah(adminSummary.todayRevenue)}
                    </div>
                  </div>
                </div>

                {/* ADMIN SUBTABS: PESANAN, MENU, TEMA & PENGATURAN */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                    {[
                      { id: "orders" as const, label: "Pesanan Masuk" },
                      { id: "menus" as const, label: "Kelola Menu & Stok" },
                      { id: "theme" as const, label: "Tema & Pengaturan" },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAdminSubtab(tab.id)}
                        className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                          adminSubtab === tab.id
                            ? `${theme.accentBg} ${theme.accentTextOnFill} shadow-sm`
                            : `${theme.cardBg} ${theme.cardBorder} ${theme.textSecondary}`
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
                      className={`rounded-full px-4 py-2 text-xs font-extrabold ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
                    >
                      + Tambah Menu
                    </button>
                  )}
                </div>

                {/* ADMIN SUBTAB 1: ORDERS */}
                {adminSubtab === "orders" && (
                  <div>
                    <div className="mb-4 flex flex-wrap gap-2.5">
                      <div className="relative min-w-[200px] flex-1">
                        <Search className={`pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 ${theme.textMuted}`} />
                        <input
                          type="search"
                          value={adminSearch}
                          onChange={(e) => setAdminSearch(e.target.value)}
                          placeholder="Cari Order ID, Nama, atau No WA..."
                          className={`w-full rounded-full py-2.5 pr-4 pl-10 text-sm focus:outline-none ${theme.inputBg}`}
                        />
                      </div>
                      <select
                        value={adminStatusFilter}
                        onChange={(e) => setAdminStatusFilter(e.target.value)}
                        className={`rounded-full px-4 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                      >
                        <option value="Semua" className={selectOptionBg}>Semua Status</option>
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st} className={selectOptionBg}>{st}</option>
                        ))}
                      </select>
                    </div>

                    {adminOrdersLoading && adminOrders.length === 0 ? (
                      <div className="space-y-3">
                        <div className={`h-28 animate-pulse rounded-2xl ${theme.cardBg}`} />
                        <div className={`h-28 animate-pulse rounded-2xl ${theme.cardBg}`} />
                      </div>
                    ) : adminOrders.length === 0 ? (
                      <div className={`rounded-2xl p-10 text-center text-sm ${theme.cardBg} ${theme.cardBorder} ${theme.textSecondary}`}>
                        Belum ada pesanan yang sesuai filter.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {adminOrders.map((o) => (
                          <div key={o.orderId} className={`rounded-2xl p-4 ${theme.cardBg} ${theme.cardBorder}`}>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <strong className={`text-sm ${theme.accentText}`}>{o.orderId}</strong>
                                  <span className={`text-xs ${theme.textMuted}`}>({o.waktuOrder})</span>
                                </div>
                                <div className={`mt-0.5 text-sm font-bold ${theme.textPrimary}`}>
                                  {o.nama} &bull; {o.noWa}
                                </div>
                              </div>
                              <div className="text-right">
                                <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${getStatusBadgeClass(o.statusOrder, theme.isDark)}`}>
                                  {o.statusOrder}
                                </span>
                                <div className={`mt-1 text-sm font-extrabold ${theme.accentText}`}>
                                  {formatRupiah(o.totalBayar)}
                                </div>
                              </div>
                            </div>
                            <p className={`mt-2.5 text-xs ${theme.textPrimary}`}>{o.ringkasan}</p>
                            <p className={`mt-1 text-[11px] ${theme.textSecondary}`}>
                              {o.metodeKirim} | {o.metodeBayar} | {o.alamat}
                              {o.catatan ? ` | Catatan: ${o.catatan}` : ""}
                            </p>
                            <div className={`mt-3 flex flex-wrap gap-1.5 border-t pt-3 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
                              {ALL_STATUSES.map((st) => {
                                const isCur = o.statusOrder === st;
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    disabled={isCur}
                                    onClick={() => handleUpdateOrderStatus(o.orderId, st)}
                                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                                      isCur
                                        ? `${theme.accentBg} ${theme.accentTextOnFill}`
                                        : st === "Dibatalkan"
                                        ? "border border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20"
                                        : `${theme.softSurface} ${theme.textSecondary} hover:opacity-80`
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
                              className={`rounded-full px-5 py-2.5 text-xs font-bold ${theme.cardBg} ${theme.cardBorder} ${theme.textPrimary}`}
                            >
                              {adminOrdersLoading ? "Memuat..." : "Muat Pesanan Lainnya"}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* ADMIN SUBTAB 2: MENUS */}
                {adminSubtab === "menus" && (
                  <div className={`overflow-x-auto rounded-2xl ${theme.cardBg} ${theme.cardBorder}`}>
                    <table className="w-full border-collapse text-left text-xs sm:text-sm">
                      <thead>
                        <tr className={`border-b text-[11px] uppercase ${theme.softSurface} ${theme.textSecondary} ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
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
                            <td colSpan={5} className={`p-6 text-center ${theme.textSecondary}`}>
                              Memuat daftar menu...
                            </td>
                          </tr>
                        ) : (
                          adminMenus.map((m) => {
                            const avail = m.statusStok.toLowerCase() !== "habis";
                            return (
                              <tr key={m.menuId} className={`border-b align-top ${theme.isDark ? "border-white/5" : "border-black/5"}`}>
                                <td className="px-3.5 py-3">
                                  <div className={`font-bold ${theme.textPrimary}`}>{m.nama}</div>
                                  <div className={`text-[11px] ${theme.textMuted}`}>
                                    {m.menuId}
                                    {m.badgePromo ? ` • ${m.badgePromo}` : ""}
                                  </div>
                                </td>
                                <td className={`px-3.5 py-3 ${theme.textSecondary}`}>{m.kategori}</td>
                                <td className="px-3.5 py-3 whitespace-nowrap">
                                  <strong className={theme.accentText}>{formatRupiah(m.harga)}</strong>
                                  <span className={theme.textMuted}> / {m.satuan}</span>
                                </td>
                                <td className="px-3.5 py-3">
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                      avail
                                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                        : "bg-rose-500/15 text-rose-500"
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
                                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${theme.softSurface} ${theme.textPrimary}`}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleStock(m.menuId, avail ? "Habis" : "Tersedia")}
                                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                                        avail
                                          ? "border border-rose-500/30 bg-rose-500/10 text-rose-500"
                                          : `${theme.accentBg} ${theme.accentTextOnFill}`
                                      }`}
                                    >
                                      {avail ? "Set Habis" : "Aktifkan"}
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

                {/* ADMIN SUBTAB 3: PILIHAN TEMA MUSIMAN & PENGATURAN TOKO */}
                {adminSubtab === "theme" && (
                  <div className="space-y-5">
                    <div className={`rounded-3xl p-5 ${theme.cardBg} ${theme.cardBorder}`}>
                      <div className="mb-4 flex items-center gap-2.5">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${theme.accentSoftBg} ${theme.accentText}`}>
                          <Palette className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className={`text-base font-extrabold ${theme.textPrimary}`}>
                            Pilih Tema Musiman Storefront
                          </h3>
                          <p className={`text-xs ${theme.textSecondary}`}>
                            Klik salah satu tema di bawah ini — perubahan langsung tersimpan di Neon PostgreSQL dan tampil untuk seluruh pelanggan.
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
                              className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                                isActive
                                  ? `${theme.accentBorder} ${theme.accentSoftBg} ring-2 ring-offset-0`
                                  : `${theme.cardBorder} ${theme.softSurface} hover:opacity-90`
                              }`}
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
                                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${theme.accentBg} ${theme.accentTextOnFill}`}>
                                      <Check className="h-3 w-3" />
                                      Aktif
                                    </span>
                                  ) : (
                                    <span className={`text-[11px] font-bold ${theme.textMuted}`}>
                                      {isSaving ? "Menyimpan..." : "Pilih Tema"}
                                    </span>
                                  )}
                                </div>
                                <div className={`text-sm font-extrabold ${theme.textPrimary}`}>{t.name}</div>
                                <p className={`mt-1 text-xs leading-relaxed ${theme.textSecondary}`}>
                                  {t.description}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* PENGATURAN KONTAK & ALAMAT DAPUR */}
                    <form
                      onSubmit={handleSaveStoreSettings}
                      className={`rounded-3xl p-5 ${theme.cardBg} ${theme.cardBorder}`}
                    >
                      <h3 className={`mb-3 text-base font-extrabold ${theme.textPrimary}`}>
                        Pengaturan Kontak &amp; Alamat Dapur
                      </h3>
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>
                            Nomor WhatsApp Admin (628xxx)
                          </label>
                          <input
                            type="tel"
                            required
                            value={cfgAdminWa}
                            onChange={(e) => setCfgAdminWa(e.target.value)}
                            className={`w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                          />
                        </div>
                        <div>
                          <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>
                            Alamat Dapur (Tampil di Header &amp; Nota)
                          </label>
                          <input
                            type="text"
                            required
                            value={cfgStoreAddress}
                            onChange={(e) => setCfgStoreAddress(e.target.value)}
                            className={`w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                          />
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end">
                        <button
                          type="submit"
                          disabled={savingStoreSettings}
                          className={`rounded-full px-5 py-2.5 text-xs font-extrabold transition disabled:opacity-50 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
                        >
                          {savingStoreSettings ? "Menyimpan..." : "Simpan Pengaturan Toko"}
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

      {/* FLOATING CART SUMMARY BAR (ABOVE MOBILE BOTTOM NAV) */}
      {view === "store" && cartTotals.totalQty > 0 && (
        <div
          className={`fixed bottom-20 left-1/2 z-40 flex w-[calc(100%-32px)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-full px-5 py-3 shadow-2xl md:bottom-5 ${theme.accentBg} ${theme.accentTextOnFill}`}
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

      {/* MOBILE BOTTOM NAVIGATION BAR (SESUAI REFERENSI SCREENSHOT) */}
      <nav
        className={`fixed right-0 bottom-0 left-0 z-40 border-t backdrop-blur-xl md:hidden ${theme.bottomNavBg}`}
        aria-label="Navigasi Bawah"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 py-2">
          <button
            type="button"
            onClick={() => setView("store")}
            className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
              view === "store" ? theme.accentText : theme.textMuted
            }`}
          >
            <Home className="h-5 w-5" />
            <span>Menu</span>
          </button>
          <button
            type="button"
            onClick={() => setView("track")}
            className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
              view === "track" ? theme.accentText : theme.textMuted
            }`}
          >
            <Search className="h-5 w-5" />
            <span>Lacak</span>
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={`relative flex flex-col items-center gap-1 text-[10px] font-bold ${theme.textMuted}`}
          >
            <ShoppingBag className="h-5 w-5" />
            {cartTotals.totalQty > 0 && (
              <span className={`absolute -top-0.5 right-5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-extrabold ${theme.accentBg} ${theme.accentTextOnFill}`}>
                {cartTotals.totalQty}
              </span>
            )}
            <span>Keranjang</span>
          </button>
          <button
            type="button"
            onClick={() => setView("admin")}
            className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
              view === "admin" ? theme.accentText : theme.textMuted
            }`}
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
          <aside className={`flex h-full w-full max-w-md flex-col shadow-2xl ${theme.modalBg}`}>
            <div className={`flex items-center justify-between border-b px-5 py-4 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
              <h2 className={`text-base font-extrabold ${theme.textPrimary}`}>Keranjang Belanja</h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className={`flex h-8 w-8 items-center justify-center rounded-full ${theme.softSurface} ${theme.textSecondary}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className={`rounded-2xl border border-dashed p-8 text-center text-sm ${theme.cardBorder} ${theme.textSecondary}`}>
                  Keranjang masih kosong. Pilih pempek favorit Anda terlebih dahulu.
                </div>
              ) : (
                cart.map((it, idx) => (
                  <div key={it.key} className={`rounded-2xl p-3.5 ${theme.softSurface} ${theme.cardBorder}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className={`text-sm font-bold ${theme.textPrimary}`}>{it.nama}</div>
                        <div className={`text-xs ${theme.textSecondary}`}>
                          {it.varian} &bull; {it.cuko}
                        </div>
                        {it.catatan && (
                          <div className={`mt-0.5 text-[11px] font-semibold ${theme.accentText}`}>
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
                      <strong className={`text-sm ${theme.accentText}`}>{formatRupiah(it.harga * it.qty)}</strong>
                      <div className={`inline-flex items-center gap-2.5 rounded-full px-2 py-1 ${theme.cardBg} ${theme.cardBorder}`}>
                        <button
                          type="button"
                          onClick={() => updateCartQty(idx, -1)}
                          className={`flex h-6 w-6 items-center justify-center rounded-full ${theme.softSurface} ${theme.textPrimary}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className={`min-w-5 text-center text-xs font-bold ${theme.textPrimary}`}>{it.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(idx, 1)}
                          className={`flex h-6 w-6 items-center justify-center rounded-full ${theme.accentBg} ${theme.accentTextOnFill}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className={`border-t p-5 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
              <div className={`mb-1 flex justify-between text-xs ${theme.textSecondary}`}>
                <span>Total Item</span>
                <strong className={theme.textPrimary}>{cartTotals.totalQty} item</strong>
              </div>
              <div className={`mb-4 flex justify-between text-base font-extrabold ${theme.textPrimary}`}>
                <span>Subtotal</span>
                <span className={theme.accentText}>{formatRupiah(cartTotals.subtotal)}</span>
              </div>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  setCartOpen(false);
                  setCheckoutOpen(true);
                }}
                className={`w-full rounded-full py-3 text-sm font-extrabold transition disabled:opacity-50 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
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
          <div className={`flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl shadow-2xl ${theme.modalBg}`}>
            <div className={`flex items-center justify-between border-b px-5 py-4 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
              <h2 className={`text-base font-extrabold ${theme.textPrimary}`}>{selectedMenu.nama}</h2>
              <button
                type="button"
                onClick={() => setSelectedMenu(null)}
                className={`flex h-8 w-8 items-center justify-center rounded-full ${theme.softSurface} ${theme.textSecondary}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto p-5">
              <div className="flex items-start justify-between gap-3">
                <p className={`text-xs leading-relaxed ${theme.textSecondary}`}>{selectedMenu.deskripsi}</p>
                <strong className={`shrink-0 text-base ${theme.accentText}`}>{formatRupiah(selectedMenu.harga)}</strong>
              </div>

              <div>
                <div className={`mb-2 text-[11px] font-bold tracking-wider uppercase ${theme.textSecondary}`}>
                  Pilih Penyajian
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {selectedMenu.opsiVarian.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setDraftVarian(v)}
                      className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                        draftVarian === v
                          ? `${theme.accentBorder} ${theme.accentSoftBg} ${theme.accentText}`
                          : `${theme.cardBorder} ${theme.softSurface} ${theme.textSecondary}`
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className={`mb-2 text-[11px] font-bold tracking-wider uppercase ${theme.textSecondary}`}>
                  Level Pedas Cuko
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {CUKO_LEVELS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDraftCuko(c)}
                      className={`rounded-2xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                        draftCuko === c
                          ? `${theme.accentBorder} ${theme.accentSoftBg} ${theme.accentText}`
                          : `${theme.cardBorder} ${theme.softSurface} ${theme.textSecondary}`
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={`mb-1.5 block text-[11px] font-bold tracking-wider uppercase ${theme.textSecondary}`}>
                  Catatan Item (Opsional)
                </label>
                <input
                  type="text"
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Contoh: potong kecil, banyakin timun..."
                  className={`w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold tracking-wider uppercase ${theme.textSecondary}`}>
                  Jumlah Pesanan
                </span>
                <div className={`inline-flex items-center gap-3 rounded-full px-2.5 py-1.5 ${theme.softSurface} ${theme.cardBorder}`}>
                  <button
                    type="button"
                    onClick={() => setDraftQty((q) => Math.max(1, q - 1))}
                    className={`flex h-7 w-7 items-center justify-center rounded-full ${theme.cardBg} ${theme.textPrimary}`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <strong className={`min-w-6 text-center text-sm ${theme.textPrimary}`}>{draftQty}</strong>
                  <button
                    type="button"
                    onClick={() => setDraftQty((q) => q + 1)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full ${theme.accentBg} ${theme.accentTextOnFill}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
            <div className={`flex justify-end gap-2.5 border-t px-5 py-3.5 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
              <button
                type="button"
                onClick={() => setSelectedMenu(null)}
                className={`rounded-full px-4 py-2 text-xs font-bold ${theme.softSurface} ${theme.textSecondary}`}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={addDraftToCart}
                className={`rounded-full px-5 py-2 text-xs font-extrabold ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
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
            className={`flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl shadow-2xl ${theme.modalBg}`}
          >
            <div className={`flex items-center justify-between border-b px-5 py-4 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
              <h2 className={`text-base font-extrabold ${theme.textPrimary}`}>Checkout Pesanan</h2>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className={`flex h-8 w-8 items-center justify-center rounded-full ${theme.softSurface} ${theme.textSecondary}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 overflow-y-auto p-5">
              <div>
                <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Nama Pemesan *</label>
                <input
                  type="text"
                  required
                  value={coNama}
                  onChange={(e) => setCoNama(e.target.value)}
                  placeholder="Nama lengkap penerima"
                  className={`w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Nomor WhatsApp Aktif *</label>
                <input
                  type="tel"
                  required
                  value={coNoWa}
                  onChange={(e) => setCoNoWa(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className={`w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Metode Pengiriman *</label>
                <select
                  value={coMetodeKirim}
                  onChange={(e) => setCoMetodeKirim(e.target.value)}
                  className={`w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                >
                  <option value="Kurir Instan Palembang" className={selectOptionBg}>
                    Kurir Instan Palembang ({formatRupiah(config.ongkir.instan)})
                  </option>
                  <option value="Ambil di Dapur Ayuk Umi" className={selectOptionBg}>
                    Ambil di Dapur Ayuk Umi (Gratis Ongkir)
                  </option>
                  <option value="Ekspedisi Kilat Luar Kota Vacuum" className={selectOptionBg}>
                    Ekspedisi Kilat Luar Kota Vacuum ({formatRupiah(config.ongkir.ekspedisi)})
                  </option>
                </select>
              </div>
              {!coMetodeKirim.toLowerCase().includes("ambil") && (
                <div>
                  <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>
                    Alamat Lengkap Pengiriman *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={coAlamat}
                    onChange={(e) => setCoAlamat(e.target.value)}
                    placeholder="Jalan, nomor rumah, kelurahan, kota, patokan..."
                    className={`w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                  />
                </div>
              )}
              <div>
                <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Metode Pembayaran *</label>
                <select
                  value={coMetodeBayar}
                  onChange={(e) => setCoMetodeBayar(e.target.value)}
                  className={`w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                >
                  <option value="QRIS" className={selectOptionBg}>QRIS (Scan Instan)</option>
                  <option value="Transfer Bank" className={selectOptionBg}>Transfer Bank</option>
                  <option value="COD Area Palembang" className={selectOptionBg}>COD Area Palembang</option>
                </select>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Catatan Tambahan (Opsional)</label>
                <input
                  type="text"
                  value={coCatatan}
                  onChange={(e) => setCoCatatan(e.target.value)}
                  placeholder="Contoh: Kirim sore jam 4, cuko dipisah..."
                  className={`w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                />
              </div>

              <div className={`rounded-2xl p-4 text-xs ${theme.softSurface} ${theme.cardBorder}`}>
                <div className={`mb-1 flex justify-between ${theme.textSecondary}`}>
                  <span>Subtotal Menu</span>
                  <strong className={theme.textPrimary}>{formatRupiah(cartTotals.subtotal)}</strong>
                </div>
                <div className={`mb-2 flex justify-between ${theme.textSecondary}`}>
                  <span>Estimasi Ongkir</span>
                  <strong className={theme.textPrimary}>
                    {currentOngkir === 0 ? "Gratis (Rp 0)" : formatRupiah(currentOngkir)}
                  </strong>
                </div>
                <div className={`flex justify-between border-t pt-2 text-sm font-extrabold ${theme.isDark ? "border-white/10" : "border-black/10"} ${theme.textPrimary}`}>
                  <span>Total Bayar</span>
                  <span className={theme.accentText}>{formatRupiah(cartTotals.subtotal + currentOngkir)}</span>
                </div>
              </div>
            </div>
            <div className={`flex justify-end gap-2.5 border-t px-5 py-3.5 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className={`rounded-full px-4 py-2 text-xs font-bold ${theme.softSurface} ${theme.textSecondary}`}
              >
                Kembali
              </button>
              <button
                type="submit"
                disabled={submittingOrder}
                className={`rounded-full px-5 py-2 text-xs font-extrabold disabled:opacity-50 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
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
          <div className={`flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl shadow-2xl ${theme.modalBg}`}>
            <div className={`no-print flex items-center justify-between border-b px-5 py-4 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
              <h2 className={`text-base font-extrabold ${theme.textPrimary}`}>Nota Digital Pesanan</h2>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className={`flex h-8 w-8 items-center justify-center rounded-full ${theme.softSurface} ${theme.textSecondary}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div id="printable-receipt" className="overflow-y-auto p-5">
              <div className={`rounded-2xl border p-5 ${theme.softSurface} ${theme.accentBorder}`}>
                <div className={`mb-3 border-b border-dashed pb-3 text-center ${theme.isDark ? "border-white/15" : "border-black/15"}`}>
                  <div className={`text-[11px] font-bold tracking-wider uppercase ${theme.textSecondary}`}>
                    {config.storeName}
                  </div>
                  <div className={`my-1 text-xl font-extrabold ${theme.accentText}`}>{receiptOrder.orderId}</div>
                  <div className={`text-xs ${theme.textMuted}`}>{receiptOrder.waktuOrder} WIB</div>
                </div>

                <div className={`mb-3 space-y-1 text-xs ${theme.textPrimary}`}>
                  <div><span className={theme.textSecondary}>Pemesan:</span> <strong>{receiptOrder.nama}</strong> ({receiptOrder.noWa})</div>
                  <div><span className={theme.textSecondary}>Pengiriman:</span> {receiptOrder.metodeKirim}</div>
                  <div><span className={theme.textSecondary}>Alamat:</span> {receiptOrder.alamat}</div>
                  <div><span className={theme.textSecondary}>Pembayaran:</span> {receiptOrder.metodeBayar}</div>
                  {receiptOrder.catatan && (
                    <div><span className={theme.textSecondary}>Catatan:</span> {receiptOrder.catatan}</div>
                  )}
                </div>

                <div className={`my-3 space-y-2 border-y border-dashed py-3 text-xs ${theme.isDark ? "border-white/15" : "border-black/15"}`}>
                  {receiptOrder.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <div>
                        <strong className={theme.textPrimary}>{it.qty}x {it.nama}</strong>
                        <div className={`text-[11px] ${theme.textSecondary}`}>
                          {it.varian} &bull; {it.cuko}
                          {it.catatan ? ` • ${it.catatan}` : ""}
                        </div>
                      </div>
                      <strong className={`shrink-0 ${theme.textPrimary}`}>{formatRupiah(it.lineTotal)}</strong>
                    </div>
                  ))}
                </div>

                <div className="space-y-1 text-xs">
                  <div className={`flex justify-between ${theme.textSecondary}`}>
                    <span>Subtotal</span>
                    <strong className={theme.textPrimary}>{formatRupiah(receiptOrder.subtotal)}</strong>
                  </div>
                  <div className={`flex justify-between ${theme.textSecondary}`}>
                    <span>Ongkir</span>
                    <strong className={theme.textPrimary}>{formatRupiah(receiptOrder.ongkir)}</strong>
                  </div>
                  <div className={`flex justify-between border-t pt-2 text-sm font-extrabold ${theme.isDark ? "border-white/10" : "border-black/10"} ${theme.textPrimary}`}>
                    <span>Total Bayar</span>
                    <span className={theme.accentText}>{formatRupiah(receiptOrder.totalBayar)}</span>
                  </div>
                </div>

                <div className={`mt-4 rounded-xl p-3 text-[11px] ${theme.accentSoftBg} ${theme.textPrimary}`}>
                  <strong className={`mb-0.5 block ${theme.accentText}`}>Info Pembayaran:</strong>
                  {config.bankInfo}
                </div>
              </div>
            </div>
            <div className={`no-print flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3.5 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyReceiptOrderId}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold ${theme.softSurface} ${theme.textPrimary}`}
                >
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  Salin No Order
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold ${theme.softSurface} ${theme.textPrimary}`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak / Simpan
                </button>
              </div>
              <button
                type="button"
                onClick={sendReceiptToWhatsApp}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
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
            className={`flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl shadow-2xl ${theme.modalBg}`}
          >
            <div className={`flex items-center justify-between border-b px-5 py-4 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
              <h2 className={`text-base font-extrabold ${theme.textPrimary}`}>
                {editingMenuId ? `Edit Menu (${editingMenuId})` : "Tambah Menu Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className={`flex h-8 w-8 items-center justify-center rounded-full ${theme.softSurface} ${theme.textSecondary}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 overflow-y-auto p-5">
              <div>
                <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Nama Menu *</label>
                <input
                  type="text"
                  required
                  value={mfNama}
                  onChange={(e) => setMfNama(e.target.value)}
                  className={`w-full rounded-xl px-3.5 py-2 text-sm focus:outline-none ${theme.inputBg}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Kategori *</label>
                  <select
                    value={mfKategori}
                    onChange={(e) => setMfKategori(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-sm ${theme.inputBg}`}
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c} className={selectOptionBg}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Harga (Rp) *</label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={mfHarga}
                    onChange={(e) => setMfHarga(e.target.value)}
                    className={`w-full rounded-xl px-3.5 py-2 text-sm ${theme.inputBg}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Satuan *</label>
                  <input
                    type="text"
                    required
                    value={mfSatuan}
                    onChange={(e) => setMfSatuan(e.target.value)}
                    className={`w-full rounded-xl px-3.5 py-2 text-sm ${theme.inputBg}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Status Stok</label>
                  <select
                    value={mfStatusStok}
                    onChange={(e) => setMfStatusStok(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-sm ${theme.inputBg}`}
                  >
                    <option value="Tersedia" className={selectOptionBg}>Tersedia</option>
                    <option value="Habis" className={selectOptionBg}>Habis</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Badge Promo</label>
                <input
                  type="text"
                  value={mfBadge}
                  onChange={(e) => setMfBadge(e.target.value)}
                  placeholder="Best Seller / Ikan Tenggiri Asli"
                  className={`w-full rounded-xl px-3.5 py-2 text-sm ${theme.inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Opsi Penyajian (CSV)</label>
                <input
                  type="text"
                  value={mfVarian}
                  onChange={(e) => setMfVarian(e.target.value)}
                  className={`w-full rounded-xl px-3.5 py-2 text-sm ${theme.inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>URL Foto</label>
                <input
                  type="url"
                  value={mfFotoUrl}
                  onChange={(e) => setMfFotoUrl(e.target.value)}
                  placeholder="https://..."
                  className={`w-full rounded-xl px-3.5 py-2 text-sm ${theme.inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textSecondary}`}>Deskripsi</label>
                <textarea
                  rows={2}
                  value={mfDeskripsi}
                  onChange={(e) => setMfDeskripsi(e.target.value)}
                  className={`w-full rounded-xl px-3.5 py-2 text-sm ${theme.inputBg}`}
                />
              </div>
            </div>
            <div className={`flex justify-end gap-2.5 border-t px-5 py-3.5 ${theme.isDark ? "border-white/10" : "border-black/10"}`}>
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className={`rounded-full px-4 py-2 text-xs font-bold ${theme.softSurface} ${theme.textSecondary}`}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingMenu}
                className={`rounded-full px-5 py-2 text-xs font-extrabold disabled:opacity-50 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentTextOnFill}`}
              >
                {savingMenu ? "Menyimpan..." : "Simpan Menu"}
              </button>
            </div>
          </form>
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
                : `${theme.modalBg} ${theme.textPrimary}`
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
