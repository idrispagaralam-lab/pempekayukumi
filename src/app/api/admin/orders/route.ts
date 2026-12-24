import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import {
  ALLOWED_STATUSES,
  getJakartaNow,
  serializeOrderRow,
  verifyAdminPinValue,
} from "@/lib/helpers";

export async function GET(req: NextRequest) {
  try {
    const pin = req.headers.get("x-admin-pin");
    if (!(await verifyAdminPinValue(pin))) {
      return NextResponse.json({ success: false, message: "PIN Admin tidak valid." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const statusFilter = (searchParams.get("status") || "Semua").trim();
    const limit = Math.max(1, Math.min(100, Number(searchParams.get("limit")) || 10));
    const offset = Math.max(0, Number(searchParams.get("offset")) || 0);

    const allOrders = await db.select().from(orders).orderBy(desc(orders.id));
    const { dmy: todayPrefix } = getJakartaNow();

    const summary = {
      todayOrders: 0,
      pendingOrders: 0,
      todayRevenue: 0,
      totalAllOrders: allOrders.length,
    };

    const filtered = [];
    for (const row of allOrders) {
      if (row.waktuOrder.startsWith(todayPrefix)) {
        summary.todayOrders++;
        if (row.statusOrder !== "Dibatalkan") {
          summary.todayRevenue += row.totalBayar;
        }
      }
      if (row.statusOrder === "Menunggu Konfirmasi" || row.statusOrder === "Sedang Dipacking/Digoreng") {
        summary.pendingOrders++;
      }

      if (statusFilter && statusFilter !== "Semua" && row.statusOrder.toLowerCase() !== statusFilter.toLowerCase()) {
        continue;
      }
      if (search) {
        const hay = `${row.orderId} ${row.namaPelanggan} ${row.noWa} ${row.ringkasanOrder}`.toLowerCase();
        if (!hay.includes(search)) continue;
      }

      filtered.push(serializeOrderRow(row));
    }

    const total = filtered.length;
    const paged = filtered.slice(offset, offset + limit);

    return NextResponse.json({
      success: true,
      orders: paged,
      total,
      hasMore: offset + paged.length < total,
      summary,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memuat pesanan admin";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const pin = req.headers.get("x-admin-pin");
    if (!(await verifyAdminPinValue(pin))) {
      return NextResponse.json({ success: false, message: "PIN Admin tidak valid." }, { status: 401 });
    }

    const body = await req.json();
    const orderId = String(body.orderId || "").trim();
    const statusOrder = String(body.statusOrder || "").trim();

    if (!orderId) {
      return NextResponse.json({ success: false, message: "Order ID wajib diisi." }, { status: 400 });
    }
    if (!ALLOWED_STATUSES.includes(statusOrder as (typeof ALLOWED_STATUSES)[number])) {
      return NextResponse.json({ success: false, message: "Status pesanan tidak valid." }, { status: 400 });
    }

    const updated = await db
      .update(orders)
      .set({ statusOrder })
      .where(eq(orders.orderId, orderId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ success: false, message: `Order ${orderId} tidak ditemukan.` }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Status ${orderId} diperbarui menjadi "${statusOrder}".`,
      orderId,
      statusOrder,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui status pesanan";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
