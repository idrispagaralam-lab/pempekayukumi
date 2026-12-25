import { NextResponse } from "next/server";
import { getClearCookieConfig } from "@/lib/auth";

export async function POST() {
  const res = NextResponse.json({ success: true, message: "Berhasil keluar dari Panel Admin." });
  res.cookies.set(getClearCookieConfig());
  return res;
}
