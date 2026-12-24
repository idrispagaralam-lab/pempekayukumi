import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { desc } from "drizzle-orm";
import { serializeOrderRow } from "@/lib/helpers";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();
    if (q.length < 4) {
      return NextResponse.json(
        { success: false, message: "Masukkan Nomor Order atau Nomor WhatsApp minimal 4 digit." },
        { status: 400 }
      );
    }

    const qLower = q.toLowerCase();
    const qDigits = q.replace(/[^0-9]/g, "");

    const allOrders = await db.select().from(orders).orderBy(desc(orders.id));
    const matches = [];

    for (const row of allOrders) {
      const oidMatch = row.orderId.toLowerCase().includes(qLower);
      const waDigits = row.noWa.replace(/[^0-9]/g, "");
      const waMatch = qDigits.length >= 6 && waDigits.includes(qDigits);

      if (oidMatch || waMatch) {
        matches.push(serializeOrderRow(row));
        if (matches.length >= 10) break;
      }
    }

    return NextResponse.json({ success: true, orders: matches });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal melacak pesanan";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
