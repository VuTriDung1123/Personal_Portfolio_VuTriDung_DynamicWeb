import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import GlobalAudio from "@/components/GlobalAudio";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VuTriDung's Portfolio | Terminal",
  description: "Portfolio cá nhân của Vũ Trí Dũng - Web Developer & Cyber Security Enthusiast.",
  keywords: ["Vũ Trí Dũng", "Portfolio", "Hacker", "Fullstack Developer", "Next.js"],
  authors: [{ name: "Vu Tri Dung" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <GlobalAudio />
        {children}
      </body>
    </html>
  );
}