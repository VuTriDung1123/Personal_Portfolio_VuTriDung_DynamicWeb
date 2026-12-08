import type { Metadata } from "next";
import { VT323, Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import GlobalAudio from "@/components/GlobalAudio";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";

const vt323 = VT323({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--font-vt323",
  display: "swap",
});

const notoSansJP = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-noto-sans-jp",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VuTriDung's Portfolio | Terminal",
  description:
    "Portfolio cá nhân của Vũ Trí Dũng - Web Developer & Cyber Security Enthusiast (Hacker Terminal Edition).",
  keywords: [
    "Vũ Trí Dũng",
    "Portfolio",
    "Hacker",
    "Fullstack Developer",
    "Next.js",
  ],
  authors: [{ name: "Vu Tri Dung" }],
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
    apple: "/icon-192x192.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${vt323.variable} ${notoSansJP.variable}`}>
      <body className="antialiased">
        <GlobalAudio />
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
