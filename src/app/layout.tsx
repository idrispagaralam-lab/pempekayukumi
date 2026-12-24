import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Pempek Ayuk Umi Asli Palembang Premium",
  description:
    "Katalog & pemesanan online Pempek Ayuk Umi Asli Palembang Premium — Ikan Tenggiri Asli, Frozen Vacuum Luar Kota, Hampers Palembang, dan Cuko Kental Gula Aren.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0b0f19",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${plusJakarta.variable} dark h-full antialiased`}>
      <body className="min-h-full bg-[#0b0f19] text-[#f1f5f9] font-sans selection:bg-[#00ffaa]/25 selection:text-[#00ffaa]">
        {children}
      </body>
    </html>
  );
}
