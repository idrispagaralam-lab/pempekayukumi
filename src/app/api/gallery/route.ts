import { NextResponse } from "next/server";
import { db } from "@/db";
import { galleryPhotos } from "@/db/schema";
import { asc, desc } from "drizzle-orm";

export async function GET() {
  try {
    const rows = await db
      .select()
      .from(galleryPhotos)
      .orderBy(asc(galleryPhotos.urutan), desc(galleryPhotos.id));

    return NextResponse.json({
      success: true,
      photos: rows.map((r) => ({
        id: r.id,
        judul: r.judul,
        caption: r.caption,
        imageUrl: r.imageUrl,
        urutan: r.urutan,
      })),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memuat galeri foto";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
