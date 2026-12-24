import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { menuPempek } from "@/db/schema";
import { asc } from "drizzle-orm";
import { serializeMenuRow } from "@/lib/helpers";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = (searchParams.get("category") || "Semua Menu").trim();
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const limit = Math.max(1, Math.min(100, Number(searchParams.get("limit")) || 12));
    const offset = Math.max(0, Number(searchParams.get("offset")) || 0);
    const includeOutOfStock = searchParams.get("includeOutOfStock") !== "false";

    const allRows = await db.select().from(menuPempek).orderBy(asc(menuPempek.id));

    const catSet = new Set<string>();
    const categories = ["Semua Menu"];
    const filtered = [];

    for (const row of allRows) {
      if (!catSet.has(row.kategori)) {
        catSet.add(row.kategori);
        categories.push(row.kategori);
      }
      if (!includeOutOfStock && row.statusStok.toLowerCase() === "habis") continue;
      if (category && category !== "Semua Menu" && row.kategori.toLowerCase() !== category.toLowerCase()) continue;
      if (search) {
        const hay = `${row.menuId} ${row.namaMenu} ${row.kategori} ${row.deskripsi} ${row.badgePromo}`.toLowerCase();
        if (!hay.includes(search)) continue;
      }
      filtered.push(serializeMenuRow(row));
    }

    const total = filtered.length;
    const paged = filtered.slice(offset, offset + limit);

    return NextResponse.json({
      success: true,
      items: paged,
      total,
      hasMore: offset + paged.length < total,
      categories,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memuat katalog";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
