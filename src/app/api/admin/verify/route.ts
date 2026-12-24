import { NextRequest, NextResponse } from "next/server";
import { verifyAdminPinValue } from "@/lib/helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ok = await verifyAdminPinValue(body?.pin);
    if (!ok) {
      return NextResponse.json(
        { success: false, message: "PIN Admin tidak sesuai. Silakan coba lagi." },
        { status: 401 }
      );
    }
    return NextResponse.json({ success: true, message: "Akses Admin diterima." });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal verifikasi PIN";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
