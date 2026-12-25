import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  createSessionToken,
  getAdminSession,
  getSessionCookieConfig,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Sesi tidak valid. Silakan login ulang." }, { status: 401 });
    }

    const body = await req.json();
    const currentPassword = String(body?.currentPassword || "");
    const newEmail = String(body?.email || "").trim().toLowerCase();
    const newPassword = String(body?.newPassword || "");

    if (!currentPassword) {
      return NextResponse.json({ success: false, message: "Password saat ini wajib diisi." }, { status: 400 });
    }
    if (!newEmail || !newEmail.includes("@")) {
      return NextResponse.json({ success: false, message: "Format email admin tidak valid." }, { status: 400 });
    }
    if (newPassword && newPassword.length < 8) {
      return NextResponse.json(
        { success: false, message: "Password baru minimal 8 karakter." },
        { status: 400 }
      );
    }

    const rows = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, session.uid))
      .limit(1);

    if (rows.length === 0 || !verifyPassword(currentPassword, rows[0].passwordHash)) {
      return NextResponse.json({ success: false, message: "Password saat ini salah." }, { status: 401 });
    }

    const updateFields: { email: string; passwordHash?: string } = { email: newEmail };
    if (newPassword) {
      updateFields.passwordHash = hashPassword(newPassword);
    }

    const [updated] = await db
      .update(adminUsers)
      .set(updateFields)
      .where(eq(adminUsers.id, session.uid))
      .returning();

    const freshToken = createSessionToken({
      id: updated.id,
      email: updated.email,
      nama: updated.nama,
    });

    const res = NextResponse.json({
      success: true,
      message: "Email & keamanan akun Admin berhasil diperbarui!",
      admin: {
        id: updated.id,
        email: updated.email,
        nama: updated.nama,
      },
    });
    res.cookies.set(getSessionCookieConfig(freshToken));
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui akun admin";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
