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
  themeColor: "#F6F7F4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${plusJakarta.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#F6F7F4] text-[#1A202C] font-sans">
        {children}
      </body>
    </html>
  );
}
