import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { galleryPhotos } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyAdminPinValue } from "@/lib/helpers";

export async function POST(req: NextRequest) {
  try {
    const pin = req.headers.get("x-admin-pin");
    if (!(await verifyAdminPinValue(pin))) {
      return NextResponse.json({ success: false, message: "PIN Admin tidak valid." }, { status: 401 });
    }

    const body = await req.json();
    const judul = String(body.judul || "").trim();
    const caption = String(body.caption || "").trim();
    const imageUrl = String(body.imageUrl || "").trim();
    const urutan = Number(body.urutan) || 0;

    if (!judul || !imageUrl) {
      return NextResponse.json({ success: false, message: "Judul dan foto galeri wajib diisi." }, { status: 400 });
    }

    const [inserted] = await db
      .insert(galleryPhotos)
      .values({ judul, caption, imageUrl, urutan })
      .returning();

    return NextResponse.json({
      success: true,
      message: "Foto galeri berhasil ditambahkan!",
      photo: {
        id: inserted.id,
        judul: inserted.judul,
        caption: inserted.caption,
        imageUrl: inserted.imageUrl,
        urutan: inserted.urutan,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menambah foto galeri";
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
    const id = Number(body.id);
    const judul = String(body.judul || "").trim();
    const caption = String(body.caption || "").trim();
    const imageUrl = String(body.imageUrl || "").trim();

    if (!id || !judul) {
      return NextResponse.json({ success: false, message: "ID dan judul foto wajib diisi." }, { status: 400 });
    }

    const updateSet: { judul: string; caption: string; imageUrl?: string } = { judul, caption };
    if (imageUrl) updateSet.imageUrl = imageUrl;

    const updated = await db
      .update(galleryPhotos)
      .set(updateSet)
      .where(eq(galleryPhotos.id, id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ success: false, message: "Foto galeri tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Foto galeri berhasil diperbarui!",
      photo: {
        id: updated[0].id,
        judul: updated[0].judul,
        caption: updated[0].caption,
        imageUrl: updated[0].imageUrl,
        urutan: updated[0].urutan,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui foto galeri";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const pin = req.headers.get("x-admin-pin");
    if (!(await verifyAdminPinValue(pin))) {
      return NextResponse.json({ success: false, message: "PIN Admin tidak valid." }, { status: 401 });
    }

    const body = await req.json();
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ success: false, message: "ID foto tidak valid." }, { status: 400 });
    }

    const deleted = await db
      .delete(galleryPhotos)
      .where(eq(galleryPhotos.id, id))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ success: false, message: "Foto galeri tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Foto galeri berhasil dihapus.",
      id,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus foto galeri";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
