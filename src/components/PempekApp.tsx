"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ClipboardCopy,
  Flame,
  Layers,
  Lock,
  LogOut,
  Menu as MenuIcon,
  Minus,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Truck,
  X,
} from "lucide-react";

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

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "Selesai":
      return "bg-[#00ffaa]/15 text-[#00ffaa] border border-[#00ffaa]/30";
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

export default function PempekApp() {
  const [view, setView] = useState<"store" | "track" | "admin">("store");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const [config, setConfig] = useState<StoreConfigState>({
    storeName: "Pempek Ayuk Umi Asli Palembang Premium",
    adminWa: "6281234567890",
    storeAddress: "Dapur Pempek Ayuk Umi, Jl. Merdeka No. 88, Palembang",
    bankInfo: "BCA 1234567890 a.n. Pempek Ayuk Umi | QRIS tersedia via konfirmasi WA",
    ongkir: { ambil: 0, instan: 15000, ekspedisi: 35000 },
  });

  // Catalog state + client-side cache
  const [menus, setMenus] = useState<MenuItem[]>([]);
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
  const [adminSubtab, setAdminSubtab] = useState<"orders" | "menus">("orders");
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

  // Debounce catalog search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Debounce admin search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedAdminSearch(adminSearch.trim()), 280);
    return () => clearTimeout(t);
  }, [adminSearch]);

  // Load Store Config
  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && res.config) {
          setConfig(res.config);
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
        const nextItems = append ? [...menus, ...(res.items || [])] : res.items || [];
        setMenus(nextItems);
        setMenuHasMore(Boolean(res.hasMore));
        menuCacheRef.current[cacheKey] = {
          items: nextItems,
          hasMore: Boolean(res.hasMore),
        };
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

  // Open Variant Modal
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

  // Checkout Submit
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

  // Track Order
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

  // Admin: Login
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

  // Admin: Load Orders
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

  // Admin: Optimistic Status Update
  async function handleUpdateOrderStatus(orderId: string, newStatus: string) {
    const prevOrders = adminOrders;
    setAdminOrders((curr) =>
      curr.map((o) => (o.orderId === orderId ? { ...o, statusOrder: newStatus } : o))
    );
    try {
      const r = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": adminPin,
        },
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

  // Admin: Optimistic Stock Toggle
  async function handleToggleStock(menuId: string, nextStatus: string) {
    const prevMenus = adminMenus;
    setAdminMenus((curr) =>
      curr.map((m) => (m.menuId === menuId ? { ...m, statusStok: nextStatus } : m))
    );
    try {
      const r = await fetch("/api/admin/menu", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": adminPin,
        },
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
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": adminPin,
        },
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
    <div className="min-h-screen pb-28">
      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0f19]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-3 px-4">
          <button
            type="button"
            onClick={() => setView("store")}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00ffaa]/40 bg-[#00ffaa]/15 text-[#00ffaa]">
              <Layers className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold tracking-tight text-slate-100 sm:text-base">
                Pempek Ayuk Umi
              </div>
              <div className="text-[10px] font-bold tracking-wider text-[#00ffaa] uppercase">
                Asli Palembang Premium
              </div>
            </div>
          </button>

          <nav className="hidden items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 md:flex">
            {[
              { id: "store" as const, label: "Katalog Menu", icon: Store },
              { id: "track" as const, label: "Lacak Pesanan", icon: Search },
              { id: "admin" as const, label: "Admin & Dapur", icon: Lock },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = view === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setView(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-[#00ffaa]/15 text-[#00ffaa] ring-1 ring-[#00ffaa]/35"
                      : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="glass-panel inline-flex h-10 items-center gap-2 rounded-xl px-3 text-xs font-semibold text-slate-100 transition hover:border-[#00ffaa]/40 hover:text-[#00ffaa]"
              aria-label="Buka Keranjang"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00ffaa] px-1.5 text-[11px] font-extrabold text-[#04140e]">
                {cartTotals.totalQty}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="glass-panel inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-200 md:hidden"
              aria-label="Menu Navigasi"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="glass-panel-strong flex flex-col gap-1.5 border-t border-white/10 px-4 py-3 md:hidden">
            {[
              { id: "store" as const, label: "Katalog Menu" },
              { id: "track" as const, label: "Lacak Pesanan" },
              { id: "admin" as const, label: "Admin & Dapur" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setView(tab.id);
                  setMobileMenuOpen(false);
                }}
                className={`rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                  view === tab.id
                    ? "bg-[#00ffaa]/15 text-[#00ffaa] ring-1 ring-[#00ffaa]/35"
                    : "text-slate-300 hover:bg-white/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5">
        {/* ================= STOREFRONT VIEW ================= */}
        {view === "store" && (
          <div>
            {/* HERO BANNER */}
            <section className="glass-panel relative mb-6 overflow-hidden rounded-3xl p-5 shadow-2xl sm:p-8">
              <div className="grid items-center gap-6 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#00ffaa]/35 bg-[#00ffaa]/10 px-3 py-1 text-xs font-bold text-[#00ffaa]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Resep Otentik Palembang Premium
                  </div>
                  <h1 className="mb-3 text-2xl leading-tight font-extrabold tracking-tight text-white sm:text-4xl">
                    Pempek <span className="text-[#00ffaa]">Ikan Tenggiri Asli</span> &amp; Cuko Kental Gula Aren
                  </h1>
                  <p className="mb-5 max-w-xl text-sm leading-relaxed text-slate-400">
                    Kapal Selam Besar, Lenjer Jumbo, Adaan, Kulit Crispy, Pistel, Tekwan/Model, hingga Paket Hampers &amp; Frozen Vacuum kirim kilat ke seluruh Indonesia.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <a
                      href="#katalog-menu"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#00ffaa] px-5 py-2.5 text-sm font-extrabold text-[#04140e] shadow-lg shadow-[#00ffaa]/20 transition hover:bg-[#00e096]"
                    >
                      Lihat Menu Unggulan
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory("Paket Hampers/Keluarga");
                        document.getElementById("katalog-menu")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="glass-panel inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-100 transition hover:border-[#00ffaa]/40 hover:text-[#00ffaa]"
                    >
                      <Package className="h-4 w-4" />
                      Paket Hampers
                    </button>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3 lg:col-span-4 lg:grid-cols-1">
                  {[
                    { icon: CheckCircle2, title: "100% Ikan Segar", sub: "Tanpa pengawet & pemutih" },
                    { icon: Truck, title: "Instan & Vacuum", sub: "Palembang & luar kota" },
                    { icon: Flame, title: "3 Level Cuko", sub: "Pedas Mantap, Sedang, Manis" },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0b0f19]/65 px-3.5 py-3"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00ffaa]/12 text-[#00ffaa]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-100">{item.title}</div>
                          <div className="text-[11px] text-slate-400">{item.sub}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* SEARCH & CATEGORY PILLS */}
            <section id="katalog-menu" className="mb-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Cari Kapal Selam, Lenjer, Hampers, Tekwan, Cuko..."
                    className="glass-panel w-full rounded-xl py-2.5 pr-4 pl-10 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#00ffaa]/50 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    menuCacheRef.current = {};
                    fetchCatalog(false, true);
                    pushToast("Katalog menu disegarkan.");
                  }}
                  className="glass-panel inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:border-[#00ffaa]/40 hover:text-[#00ffaa]"
                  title="Refresh Katalog"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>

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
                          ? "bg-[#00ffaa] text-[#04140e]"
                          : "glass-panel text-slate-300 hover:border-[#00ffaa]/40 hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* PRODUCT GRID */}
            {menuLoading ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="glass-panel animate-pulse overflow-hidden rounded-2xl">
                    <div className="aspect-[4/3] bg-white/5" />
                    <div className="space-y-2 p-3.5">
                      <div className="h-3 w-1/2 rounded bg-white/10" />
                      <div className="h-4 w-4/5 rounded bg-white/10" />
                      <div className="h-8 w-full rounded bg-white/5" />
                    </div>
                  </div>
                ))}
              </div>
            ) : menus.length === 0 ? (
              <div className="glass-panel rounded-2xl p-10 text-center">
                <h3 className="text-base font-bold text-slate-100">Menu tidak ditemukan</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Coba kata kunci lain atau pilih kategori Semua Menu.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                  {menus.map((m) => {
                    const isOut = m.statusStok.toLowerCase() === "habis";
                    return (
                      <article
                        key={m.menuId}
                        className={`glass-panel group flex flex-col overflow-hidden rounded-2xl transition duration-200 hover:-translate-y-1 hover:border-[#00ffaa]/40 hover:shadow-[0_0_24px_rgba(0,255,170,0.12)] ${
                          isOut ? "opacity-65" : ""
                        }`}
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-slate-900">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              m.fotoUrl ||
                              "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80"
                            }
                            alt={m.nama}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                          {m.badgePromo && (
                            <span className="absolute top-2.5 left-2.5 rounded-full border border-[#00ffaa]/40 bg-[#0b0f19]/85 px-2.5 py-0.5 text-[10px] font-bold text-[#00ffaa] backdrop-blur-md">
                              {m.badgePromo}
                            </span>
                          )}
                          {isOut && (
                            <div className="absolute inset-0 flex items-center justify-center bg-[#0b0f19]/75 text-xs font-extrabold tracking-widest text-rose-400 uppercase">
                              Stok Habis
                            </div>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-3.5">
                          <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                            {m.kategori}
                          </span>
                          <h3 className="text-sm leading-snug font-bold text-slate-100">{m.nama}</h3>
                          <p className="flex-1 text-xs leading-relaxed text-slate-400">{m.deskripsi}</p>
                          <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                            <div>
                              <div className="text-sm font-extrabold text-[#00ffaa]">
                                {formatRupiah(m.harga)}
                              </div>
                              <div className="text-[10px] text-slate-500">per {m.satuan}</div>
                            </div>
                            <button
                              type="button"
                              disabled={isOut}
                              onClick={() => openVariantModal(m)}
                              className="rounded-xl bg-[#00ffaa] px-3 py-1.5 text-xs font-extrabold text-[#04140e] transition hover:bg-[#00e096] disabled:bg-white/10 disabled:text-slate-500"
                            >
                              {isOut ? "Habis" : "+ Pesan"}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {menuHasMore && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      disabled={menuLoadingMore}
                      onClick={() => fetchCatalog(true, false)}
                      className="glass-panel rounded-xl px-5 py-2.5 text-xs font-bold text-slate-200 transition hover:border-[#00ffaa]/40 hover:text-[#00ffaa] disabled:opacity-50"
                    >
                      {menuLoadingMore ? "Memuat..." : "Muat Menu Lainnya"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ================= TRACK ORDER VIEW ================= */}
        {view === "track" && (
          <section className="glass-panel mx-auto max-w-2xl rounded-3xl p-5 sm:p-7">
            <h2 className="text-xl font-extrabold text-white">Lacak Status Pesanan</h2>
            <p className="mt-1 mb-4 text-xs text-slate-400">
              Masukkan Nomor Order (contoh: <code className="text-[#00ffaa]">ORD-20261224-0001</code>) atau Nomor WhatsApp Anda.
            </p>
            <form onSubmit={handleTrackSubmit} className="flex flex-wrap gap-2.5">
              <input
                type="text"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="Ketik Nomor Order atau No WhatsApp..."
                required
                className="glass-panel min-w-[200px] flex-1 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00ffaa]/50 focus:outline-none"
              />
              <button
                type="submit"
                disabled={trackLoading}
                className="rounded-xl bg-[#00ffaa] px-5 py-2.5 text-sm font-extrabold text-[#04140e] transition hover:bg-[#00e096] disabled:opacity-50"
              >
                {trackLoading ? "Mencari..." : "Lacak Sekarang"}
              </button>
            </form>

            {trackResults !== null && (
              <div className="mt-5 space-y-3">
                {trackResults.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
                    Pesanan tidak ditemukan. Pastikan Nomor Order atau No WhatsApp sudah benar.
                  </div>
                ) : (
                  trackResults.map((o) => {
                    const curIdx = ORDER_STEPS.indexOf(o.statusOrder);
                    return (
                      <div key={o.orderId} className="rounded-2xl border border-white/10 bg-[#0b0f19]/70 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-extrabold text-[#00ffaa]">{o.orderId}</div>
                            <div className="text-xs text-slate-400">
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
                                className={`rounded-xl border px-2 py-2 text-center text-[11px] font-bold ${
                                  idx === curIdx
                                    ? "border-[#00ffaa] bg-[#00ffaa] text-[#04140e]"
                                    : idx < curIdx
                                    ? "border-[#00ffaa]/35 bg-[#00ffaa]/12 text-[#00ffaa]"
                                    : "border-white/10 bg-white/[0.02] text-slate-500"
                                }`}
                              >
                                {st}
                              </div>
                            ))}
                          </div>
                        )}

                        <p className="text-xs text-slate-300">{o.ringkasan}</p>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
                          <span className="text-slate-400">
                            {o.metodeKirim} &bull; {o.metodeBayar}
                          </span>
                          <strong className="text-sm text-[#00ffaa]">{formatRupiah(o.totalBayar)}</strong>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </section>
        )}

        {/* ================= ADMIN & DAPUR VIEW ================= */}
        {view === "admin" && (
          <section>
            {!adminLoggedIn ? (
              <div className="glass-panel mx-auto mt-6 max-w-md rounded-3xl p-6">
                <div className="mb-5 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00ffaa]/40 bg-[#00ffaa]/12 text-[#00ffaa]">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-extrabold text-white">Panel Admin &amp; Dapur</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Masukkan PIN Admin untuk mengelola pesanan dan stok menu.
                  </p>
                </div>
                <form onSubmit={handleAdminLogin} className="space-y-3">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      PIN Akses
                    </label>
                    <input
                      type="password"
                      value={adminPinInput}
                      onChange={(e) => setAdminPinInput(e.target.value)}
                      placeholder="Masukkan PIN (default: 123456)"
                      required
                      className="glass-panel w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00ffaa]/50 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={adminVerifying}
                    className="w-full rounded-xl bg-[#00ffaa] py-2.5 text-sm font-extrabold text-[#04140e] transition hover:bg-[#00e096] disabled:opacity-50"
                  >
                    {adminVerifying ? "Memverifikasi..." : "Masuk Panel Admin"}
                  </button>
                </form>
              </div>
            ) : (
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-extrabold text-white">Dashboard Dapur &amp; Admin</h2>
                    <p className="text-xs text-slate-400">Terhubung langsung ke Neon PostgreSQL Singapore</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (adminSubtab === "orders") fetchAdminOrders(false);
                        else fetchAdminMenus();
                        pushToast("Data Admin disegarkan.");
                      }}
                      className="glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-200 hover:border-[#00ffaa]/40 hover:text-[#00ffaa]"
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
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/25"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Keluar
                    </button>
                  </div>
                </div>

                {/* 3 METRIC CARDS (COMPACT 3-COLUMN GRID) */}
                <div className="mb-5 grid grid-cols-3 gap-2.5 sm:gap-4">
                  <div className="glass-panel rounded-2xl p-3 sm:p-4">
                    <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-xs">
                      Order Hari Ini
                    </div>
                    <div className="mt-1.5 text-lg font-extrabold text-white sm:text-2xl">
                      {adminSummary.todayOrders}
                    </div>
                  </div>
                  <div className="glass-panel rounded-2xl p-3 sm:p-4">
                    <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-xs">
                      Perlu Diproses
                    </div>
                    <div className="mt-1.5 text-lg font-extrabold text-amber-300 sm:text-2xl">
                      {adminSummary.pendingOrders}
                    </div>
                  </div>
                  <div className="glass-panel rounded-2xl p-3 sm:p-4">
                    <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase sm:text-xs">
                      Omzet Hari Ini
                    </div>
                    <div className="mt-1.5 break-words text-sm font-extrabold text-[#00ffaa] sm:text-2xl">
                      {formatRupiah(adminSummary.todayRevenue)}
                    </div>
                  </div>
                </div>

                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAdminSubtab("orders")}
                      className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                        adminSubtab === "orders"
                          ? "bg-[#00ffaa] text-[#04140e]"
                          : "glass-panel text-slate-300"
                      }`}
                    >
                      Pesanan Masuk
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminSubtab("menus")}
                      className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                        adminSubtab === "menus"
                          ? "bg-[#00ffaa] text-[#04140e]"
                          : "glass-panel text-slate-300"
                      }`}
                    >
                      Kelola Menu &amp; Stok
                    </button>
                  </div>
                  {adminSubtab === "menus" && (
                    <button
                      type="button"
                      onClick={() => openMenuEditor()}
                      className="rounded-xl bg-[#00ffaa] px-3.5 py-2 text-xs font-extrabold text-[#04140e] hover:bg-[#00e096]"
                    >
                      + Tambah Menu Baru
                    </button>
                  )}
                </div>

                {adminSubtab === "orders" ? (
                  <div>
                    <div className="mb-4 flex flex-wrap gap-2.5">
                      <div className="relative min-w-[200px] flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          type="search"
                          value={adminSearch}
                          onChange={(e) => setAdminSearch(e.target.value)}
                          placeholder="Cari Order ID, Nama, atau No WA..."
                          className="glass-panel w-full rounded-xl py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-[#00ffaa]/50 focus:outline-none"
                        />
                      </div>
                      <select
                        value={adminStatusFilter}
                        onChange={(e) => setAdminStatusFilter(e.target.value)}
                        className="glass-panel rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#00ffaa]/50 focus:outline-none"
                      >
                        <option value="Semua" className="bg-[#151b26]">Semua Status</option>
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-[#151b26]">
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    {adminOrdersLoading && adminOrders.length === 0 ? (
                      <div className="space-y-3">
                        <div className="glass-panel h-28 animate-pulse rounded-2xl" />
                        <div className="glass-panel h-28 animate-pulse rounded-2xl" />
                      </div>
                    ) : adminOrders.length === 0 ? (
                      <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
                        Belum ada pesanan yang sesuai filter.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {adminOrders.map((o) => (
                          <div key={o.orderId} className="glass-panel rounded-2xl p-4">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <strong className="text-sm text-[#00ffaa]">{o.orderId}</strong>
                                  <span className="text-xs text-slate-400">({o.waktuOrder})</span>
                                </div>
                                <div className="mt-0.5 text-sm font-bold text-white">
                                  {o.nama} &bull; {o.noWa}
                                </div>
                              </div>
                              <div className="text-right">
                                <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${getStatusBadgeClass(o.statusOrder)}`}>
                                  {o.statusOrder}
                                </span>
                                <div className="mt-1 text-sm font-extrabold text-[#00ffaa]">
                                  {formatRupiah(o.totalBayar)}
                                </div>
                              </div>
                            </div>
                            <p className="mt-2.5 text-xs text-slate-200">{o.ringkasan}</p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {o.metodeKirim} | {o.metodeBayar} | {o.alamat}
                              {o.catatan ? ` | Catatan: ${o.catatan}` : ""}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
                              {ALL_STATUSES.map((st) => {
                                const isCur = o.statusOrder === st;
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    disabled={isCur}
                                    onClick={() => handleUpdateOrderStatus(o.orderId, st)}
                                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                                      isCur
                                        ? "bg-[#00ffaa] text-[#04140e]"
                                        : st === "Dibatalkan"
                                        ? "border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                                        : "border border-white/10 bg-white/5 text-slate-300 hover:border-[#00ffaa]/40 hover:text-[#00ffaa]"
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
                              className="glass-panel rounded-xl px-5 py-2.5 text-xs font-bold text-slate-200 hover:border-[#00ffaa]/40 hover:text-[#00ffaa]"
                            >
                              {adminOrdersLoading ? "Memuat..." : "Muat Pesanan Lainnya"}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="glass-panel overflow-x-auto rounded-2xl">
                    <table className="w-full border-collapse text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-white/10 bg-[#0b0f19]/75 text-[11px] text-slate-400 uppercase">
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
                            <td colSpan={5} className="p-6 text-center text-slate-400">
                              Memuat daftar menu...
                            </td>
                          </tr>
                        ) : (
                          adminMenus.map((m) => {
                            const avail = m.statusStok.toLowerCase() !== "habis";
                            return (
                              <tr key={m.menuId} className="border-b border-white/5 align-top">
                                <td className="px-3.5 py-3">
                                  <div className="font-bold text-white">{m.nama}</div>
                                  <div className="text-[11px] text-slate-500">
                                    {m.menuId}
                                    {m.badgePromo ? ` • ${m.badgePromo}` : ""}
                                  </div>
                                </td>
                                <td className="px-3.5 py-3 text-slate-300">{m.kategori}</td>
                                <td className="px-3.5 py-3 whitespace-nowrap">
                                  <strong className="text-[#00ffaa]">{formatRupiah(m.harga)}</strong>
                                  <span className="text-slate-500"> / {m.satuan}</span>
                                </td>
                                <td className="px-3.5 py-3">
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                      avail
                                        ? "bg-[#00ffaa]/15 text-[#00ffaa]"
                                        : "bg-rose-500/15 text-rose-400"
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
                                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:border-[#00ffaa]/40 hover:text-[#00ffaa]"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleStock(m.menuId, avail ? "Habis" : "Tersedia")}
                                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                                        avail
                                          ? "border border-rose-500/30 bg-rose-500/15 text-rose-400"
                                          : "bg-[#00ffaa] text-[#04140e]"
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
              </div>
            )}
          </section>
        )}
      </main>

      {/* FLOATING BOTTOM CART BAR */}
      {view === "store" && cartTotals.totalQty > 0 && (
        <div className="glass-panel-strong fixed bottom-4 left-1/2 z-40 flex w-[calc(100%-32px)] max-w-lg -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border-[#00ffaa]/40 px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.6),0_0_24px_rgba(0,255,170,0.16)]">
          <div>
            <div className="text-xs font-bold text-white">{cartTotals.totalQty} item di keranjang</div>
            <div className="text-sm font-extrabold text-[#00ffaa]">{formatRupiah(cartTotals.subtotal)}</div>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="rounded-xl bg-[#00ffaa] px-4 py-2 text-xs font-extrabold text-[#04140e] hover:bg-[#00e096]"
          >
            Lihat Keranjang
          </button>
        </div>
      )}

      {/* CART DRAWER */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="flex-1" onClick={() => setCartOpen(false)} />
          <aside className="glass-panel-strong flex h-full w-full max-w-md flex-col border-l border-white/10">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="text-base font-extrabold text-white">Keranjang Belanja</h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
                  Keranjang masih kosong. Pilih pempek favorit Anda terlebih dahulu.
                </div>
              ) : (
                cart.map((it, idx) => (
                  <div key={it.key} className="rounded-2xl border border-white/10 bg-[#0b0f19]/70 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">{it.nama}</div>
                        <div className="text-xs text-slate-400">
                          {it.varian} &bull; {it.cuko}
                        </div>
                        {it.catatan && (
                          <div className="mt-0.5 text-[11px] text-[#00ffaa]">Catatan: {it.catatan}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => updateCartQty(idx, -it.qty)}
                        className="text-slate-500 hover:text-rose-400"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <strong className="text-sm text-[#00ffaa]">{formatRupiah(it.harga * it.qty)}</strong>
                      <div className="inline-flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateCartQty(idx, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 text-white hover:bg-[#00ffaa] hover:text-[#04140e]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-5 text-center text-xs font-bold">{it.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(idx, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 text-white hover:bg-[#00ffaa] hover:text-[#04140e]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-white/10 bg-[#0b0f19]/80 p-5">
              <div className="mb-1 flex justify-between text-xs text-slate-400">
                <span>Total Item</span>
                <strong className="text-slate-200">{cartTotals.totalQty} item</strong>
              </div>
              <div className="mb-4 flex justify-between text-base font-extrabold text-white">
                <span>Subtotal</span>
                <span className="text-[#00ffaa]">{formatRupiah(cartTotals.subtotal)}</span>
              </div>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  setCartOpen(false);
                  setCheckoutOpen(true);
                }}
                className="w-full rounded-xl bg-[#00ffaa] py-3 text-sm font-extrabold text-[#04140e] hover:bg-[#00e096] disabled:opacity-50"
              >
                Lanjut ke Checkout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* VARIANT & CUKO MODAL */}
      {selectedMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-panel-strong flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="text-base font-extrabold text-white">{selectedMenu.nama}</h2>
              <button
                type="button"
                onClick={() => setSelectedMenu(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs leading-relaxed text-slate-400">{selectedMenu.deskripsi}</p>
                <strong className="shrink-0 text-base text-[#00ffaa]">{formatRupiah(selectedMenu.harga)}</strong>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Pilih Penyajian
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {selectedMenu.opsiVarian.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setDraftVarian(v)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                        draftVarian === v
                          ? "border-[#00ffaa] bg-[#00ffaa]/12 text-[#00ffaa]"
                          : "border-white/10 bg-[#0b0f19]/65 text-slate-300 hover:border-[#00ffaa]/35"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Level Pedas Cuko
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {CUKO_LEVELS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDraftCuko(c)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                        draftCuko === c
                          ? "border-[#00ffaa] bg-[#00ffaa]/12 text-[#00ffaa]"
                          : "border-white/10 bg-[#0b0f19]/65 text-slate-300 hover:border-[#00ffaa]/35"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Catatan Item (Opsional)
                </label>
                <input
                  type="text"
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Contoh: potong kecil, banyakin timun..."
                  className="glass-panel w-full rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00ffaa]/50 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Jumlah Pesanan
                </span>
                <div className="inline-flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={() => setDraftQty((q) => Math.max(1, q - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-[#00ffaa] hover:text-[#04140e]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <strong className="min-w-6 text-center text-sm">{draftQty}</strong>
                  <button
                    type="button"
                    onClick={() => setDraftQty((q) => q + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-[#00ffaa] hover:text-[#04140e]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-white/10 bg-[#0b0f19]/65 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setSelectedMenu(null)}
                className="glass-panel rounded-xl px-4 py-2 text-xs font-bold text-slate-300"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={addDraftToCart}
                className="rounded-xl bg-[#00ffaa] px-5 py-2 text-xs font-extrabold text-[#04140e] hover:bg-[#00e096]"
              >
                Tambah &bull; {formatRupiah(selectedMenu.harga * draftQty)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHECKOUT MODAL */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCheckoutSubmit}
            className="glass-panel-strong flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="text-base font-extrabold text-white">Checkout Pesanan</h2>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 overflow-y-auto p-5">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">Nama Pemesan *</label>
                <input
                  type="text"
                  required
                  value={coNama}
                  onChange={(e) => setCoNama(e.target.value)}
                  placeholder="Nama lengkap penerima"
                  className="glass-panel w-full rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#00ffaa]/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">
                  Nomor WhatsApp Aktif *
                </label>
                <input
                  type="tel"
                  required
                  value={coNoWa}
                  onChange={(e) => setCoNoWa(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="glass-panel w-full rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#00ffaa]/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">
                  Metode Pengiriman *
                </label>
                <select
                  value={coMetodeKirim}
                  onChange={(e) => setCoMetodeKirim(e.target.value)}
                  className="glass-panel w-full rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#00ffaa]/50 focus:outline-none"
                >
                  <option value="Kurir Instan Palembang" className="bg-[#151b26]">
                    Kurir Instan Palembang ({formatRupiah(config.ongkir.instan)})
                  </option>
                  <option value="Ambil di Dapur Ayuk Umi" className="bg-[#151b26]">
                    Ambil di Dapur Ayuk Umi (Gratis Ongkir)
                  </option>
                  <option value="Ekspedisi Kilat Luar Kota Vacuum" className="bg-[#151b26]">
                    Ekspedisi Kilat Luar Kota Vacuum ({formatRupiah(config.ongkir.ekspedisi)})
                  </option>
                </select>
              </div>
              {!coMetodeKirim.toLowerCase().includes("ambil") && (
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">
                    Alamat Lengkap Pengiriman *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={coAlamat}
                    onChange={(e) => setCoAlamat(e.target.value)}
                    placeholder="Jalan, nomor rumah, kelurahan, kota, patokan..."
                    className="glass-panel w-full rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#00ffaa]/50 focus:outline-none"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">
                  Metode Pembayaran *
                </label>
                <select
                  value={coMetodeBayar}
                  onChange={(e) => setCoMetodeBayar(e.target.value)}
                  className="glass-panel w-full rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#00ffaa]/50 focus:outline-none"
                >
                  <option value="QRIS" className="bg-[#151b26]">QRIS (Scan Instan)</option>
                  <option value="Transfer Bank" className="bg-[#151b26]">Transfer Bank</option>
                  <option value="COD Area Palembang" className="bg-[#151b26]">COD Area Palembang</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={coCatatan}
                  onChange={(e) => setCoCatatan(e.target.value)}
                  placeholder="Contoh: Kirim sore jam 4, cuko dipisah..."
                  className="glass-panel w-full rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#00ffaa]/50 focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0b0f19]/75 p-4 text-xs">
                <div className="mb-1 flex justify-between text-slate-400">
                  <span>Subtotal Menu</span>
                  <strong className="text-slate-100">{formatRupiah(cartTotals.subtotal)}</strong>
                </div>
                <div className="mb-2 flex justify-between text-slate-400">
                  <span>Estimasi Ongkir</span>
                  <strong className="text-slate-100">
                    {currentOngkir === 0 ? "Gratis (Rp 0)" : formatRupiah(currentOngkir)}
                  </strong>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-extrabold text-white">
                  <span>Total Bayar</span>
                  <span className="text-[#00ffaa]">{formatRupiah(cartTotals.subtotal + currentOngkir)}</span>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-white/10 bg-[#0b0f19]/65 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="glass-panel rounded-xl px-4 py-2 text-xs font-bold text-slate-300"
              >
                Kembali
              </button>
              <button
                type="submit"
                disabled={submittingOrder}
                className="rounded-xl bg-[#00ffaa] px-5 py-2 text-xs font-extrabold text-[#04140e] hover:bg-[#00e096] disabled:opacity-50"
              >
                {submittingOrder ? "Memproses..." : "Buat Pesanan Sekarang"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RECEIPT MODAL (NOTA DIGITAL + SALIN + CETAK + WA) */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-panel-strong flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl">
            <div className="no-print flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="text-base font-extrabold text-white">Nota Digital Pesanan</h2>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div id="printable-receipt" className="overflow-y-auto p-5">
              <div className="rounded-2xl border border-[#00ffaa]/35 bg-[#0b0f19]/80 p-5">
                <div className="mb-3 border-b border-dashed border-white/15 pb-3 text-center">
                  <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    {config.storeName}
                  </div>
                  <div className="my-1 text-xl font-extrabold text-[#00ffaa]">{receiptOrder.orderId}</div>
                  <div className="text-xs text-slate-400">{receiptOrder.waktuOrder} WIB</div>
                </div>

                <div className="mb-3 space-y-1 text-xs text-slate-300">
                  <div>
                    <span className="text-slate-500">Pemesan:</span> <strong>{receiptOrder.nama}</strong> ({receiptOrder.noWa})
                  </div>
                  <div>
                    <span className="text-slate-500">Pengiriman:</span> {receiptOrder.metodeKirim}
                  </div>
                  <div>
                    <span className="text-slate-500">Alamat:</span> {receiptOrder.alamat}
                  </div>
                  <div>
                    <span className="text-slate-500">Pembayaran:</span> {receiptOrder.metodeBayar}
                  </div>
                  {receiptOrder.catatan && (
                    <div>
                      <span className="text-slate-500">Catatan:</span> {receiptOrder.catatan}
                    </div>
                  )}
                </div>

                <div className="my-3 space-y-2 border-y border-dashed border-white/15 py-3 text-xs">
                  {receiptOrder.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <div>
                        <strong className="text-slate-100">
                          {it.qty}x {it.nama}
                        </strong>
                        <div className="text-[11px] text-slate-400">
                          {it.varian} &bull; {it.cuko}
                          {it.catatan ? ` • ${it.catatan}` : ""}
                        </div>
                      </div>
                      <strong className="shrink-0 text-slate-100">{formatRupiah(it.lineTotal)}</strong>
                    </div>
                  ))}
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span>
                    <strong className="text-slate-100">{formatRupiah(receiptOrder.subtotal)}</strong>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Ongkir</span>
                    <strong className="text-slate-100">{formatRupiah(receiptOrder.ongkir)}</strong>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-extrabold text-white">
                    <span>Total Bayar</span>
                    <span className="text-[#00ffaa]">{formatRupiah(receiptOrder.totalBayar)}</span>
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-[#00ffaa]/10 p-3 text-[11px] text-slate-300">
                  <strong className="mb-0.5 block text-[#00ffaa]">Info Pembayaran:</strong>
                  {config.bankInfo}
                </div>
              </div>
            </div>
            <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0b0f19]/65 px-5 py-3.5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyReceiptOrderId}
                  className="glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-200 hover:border-[#00ffaa]/40 hover:text-[#00ffaa]"
                >
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  Salin No Order
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-200 hover:border-[#00ffaa]/40 hover:text-[#00ffaa]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak / Simpan
                </button>
              </div>
              <button
                type="button"
                onClick={sendReceiptToWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00ffaa] px-4 py-2 text-xs font-extrabold text-[#04140e] hover:bg-[#00e096]"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveMenuSubmit}
            className="glass-panel-strong flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="text-base font-extrabold text-white">
                {editingMenuId ? `Edit Menu (${editingMenuId})` : "Tambah Menu Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 overflow-y-auto p-5">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">Nama Menu *</label>
                <input
                  type="text"
                  required
                  value={mfNama}
                  onChange={(e) => setMfNama(e.target.value)}
                  className="glass-panel w-full rounded-xl px-3.5 py-2 text-sm text-white focus:border-[#00ffaa]/50 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">Kategori *</label>
                  <select
                    value={mfKategori}
                    onChange={(e) => setMfKategori(e.target.value)}
                    className="glass-panel w-full rounded-xl px-3 py-2 text-sm text-white"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c} className="bg-[#151b26]">{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">Harga (Rp) *</label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={mfHarga}
                    onChange={(e) => setMfHarga(e.target.value)}
                    className="glass-panel w-full rounded-xl px-3.5 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">Satuan *</label>
                  <input
                    type="text"
                    required
                    value={mfSatuan}
                    onChange={(e) => setMfSatuan(e.target.value)}
                    className="glass-panel w-full rounded-xl px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">Status Stok</label>
                  <select
                    value={mfStatusStok}
                    onChange={(e) => setMfStatusStok(e.target.value)}
                    className="glass-panel w-full rounded-xl px-3 py-2 text-sm text-white"
                  >
                    <option value="Tersedia" className="bg-[#151b26]">Tersedia</option>
                    <option value="Habis" className="bg-[#151b26]">Habis</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">Badge Promo</label>
                <input
                  type="text"
                  value={mfBadge}
                  onChange={(e) => setMfBadge(e.target.value)}
                  placeholder="Best Seller / Ikan Tenggiri Asli"
                  className="glass-panel w-full rounded-xl px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">Opsi Penyajian (CSV)</label>
                <input
                  type="text"
                  value={mfVarian}
                  onChange={(e) => setMfVarian(e.target.value)}
                  className="glass-panel w-full rounded-xl px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">URL Foto</label>
                <input
                  type="url"
                  value={mfFotoUrl}
                  onChange={(e) => setMfFotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="glass-panel w-full rounded-xl px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400 uppercase">Deskripsi</label>
                <textarea
                  rows={2}
                  value={mfDeskripsi}
                  onChange={(e) => setMfDeskripsi(e.target.value)}
                  className="glass-panel w-full rounded-xl px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-white/10 bg-[#0b0f19]/65 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="glass-panel rounded-xl px-4 py-2 text-xs font-bold text-slate-300"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingMenu}
                className="rounded-xl bg-[#00ffaa] px-5 py-2 text-xs font-extrabold text-[#04140e] hover:bg-[#00e096] disabled:opacity-50"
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
            className={`glass-panel-strong pointer-events-auto rounded-xl px-4 py-3 text-xs font-semibold shadow-2xl ${
              t.isError ? "border-rose-500/50 text-rose-200" : "border-[#00ffaa]/40 text-slate-100"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
