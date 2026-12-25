import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  createSessionToken,
  getSessionCookieConfig,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    const rows = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);

    if (rows.length === 0 || !verifyPassword(password, rows[0].passwordHash)) {
      return NextResponse.json(
        { success: false, message: "Email atau password salah." },
        { status: 401 }
      );
    }

    const admin = rows[0];
    const token = createSessionToken({
      id: admin.id,
      email: admin.email,
      nama: admin.nama,
    });

    const res = NextResponse.json({
      success: true,
      message: "Login Admin berhasil.",
      admin: {
        id: admin.id,
        email: admin.email,
        nama: admin.nama,
      },
    });
    res.cookies.set(getSessionCookieConfig(token));
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memproses login";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
