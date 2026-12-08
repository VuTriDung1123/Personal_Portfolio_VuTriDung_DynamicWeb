"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lang } from "@/lib/data";
import { sanitizeUrl } from "@/lib/validation";

const SAKURA_URL = "https://portfolio-vutridung-sakuramode.vercel.app";

interface TopNavProps {
  t: Record<string, string | string[]>;
  currentLang: Lang;
  setCurrentLang: (lang: Lang) => void;
  resumeUrl?: string;
}

const NAV_ITEMS = [
  "home",
  "about",
  "profile",
  "certificates",
  "career",
  "achievements",
  "skills",
  "experience",
  "projects",
  "blog",
  "gallery",
  "guestbook",
  "faq",
  "contact",
] as const;

const KEY_MAP: Record<string, string> = {
  certificates: "cert",
  projects: "proj",
  experience: "exp",
};

export default function TopNav({
  t,
  currentLang,
  setCurrentLang,
  resumeUrl,
}: TopNavProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const getNavText = (key: string) => {
    const val = t[key];
    return typeof val === "string" ? val : key;
  };

  const safeResumeUrl = sanitizeUrl(resumeUrl, { allowRelative: true });
  const cvLabel =
    typeof t.btn_resume === "string" && t.btn_resume ? t.btn_resume : "CV";

  const row1 = NAV_ITEMS.slice(0, 7);
  const row2 = NAV_ITEMS.slice(7);

  const renderNavLink = (item: string) => {
    let href = "";
    let label = "";
    if (item === "blog") {
      href = "/blog";
      label = getNavText("nav_blog");
    } else if (item === "guestbook") {
      href = "/guestbook";
      label = getNavText("nav_guestbook");
    } else if (item === "faq") {
      href = "/faq";
      label = "FAQ / HELP";
    } else if (item === "home") {
      href = "/";
      label = getNavText("nav_home");
    } else {
      label = getNavText(`nav_${KEY_MAP[item] || item}`);
      href = pathname === "/" ? `#${item}` : `/#${item}`;
    }

    const isActive =
      (item === "home" && pathname === "/") ||
      (item === "blog" && pathname.startsWith("/blog")) ||
      (item === "guestbook" && pathname.startsWith("/guestbook")) ||
      (item === "faq" && pathname.startsWith("/faq"));

    return (
      <Link
        key={item}
        href={href}
        onClick={() => setIsMobileMenuOpen(false)}
        className={`text-[18px] lg:text-[20px] font-bold uppercase tracking-wide transition-all duration-300 hover:text-[#00ff41] hover:drop-shadow-[0_0_5px_#00ff41] px-2 py-0.5 rounded ${
          isActive
            ? "text-[#00ff41] bg-[#00ff41]/10 border border-[#00ff41]"
            : "text-gray-400 border border-transparent"
        }`}
      >
        {isActive && <span className="mr-1">&gt;</span>}
        {label}
      </Link>
    );
  };

  return (
    <nav
      id="navbar"
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 lg:px-6 h-[90px] bg-black/95 border-b border-[#00ff41]/50 shadow-[0_0_15px_rgba(0,255,65,0.2)] transition-all duration-300"
    >
      <Link
        href="/"
        className="flex items-center gap-3 shrink-0 lg:w-[220px] no-underline"
      >
        <div className="relative w-10 h-10 lg:w-12 lg:h-12 overflow-hidden rounded-full border-2 border-[#00ff41] shadow-[0_0_10px_#00ff41] group shrink-0">
          <Image
            src="/pictures/VuTriDung.jpg"
            alt="Vũ Trí Dũng"
            fill
            sizes="48px"
            className="object-cover group-hover:scale-110 transition-transform duration-500"
          />
        </div>
        <div className="flex flex-col justify-center overflow-hidden">
          <span className="text-white font-bold text-lg lg:text-xl leading-none tracking-wide uppercase pb-1 truncate">
            Vũ Trí Dũng
          </span>
          <span className="text-[#00ff41] text-[10px] lg:text-sm mt-0.5 opacity-90 animate-pulse tracking-widest truncate">
            &lt;Dev_Portfolio /&gt;
          </span>
        </div>
      </Link>

      {/* Desktop Menu */}
      <div className="flex-1 flex-col items-center justify-center gap-1 mx-2 hidden lg:flex">
        <div className="flex flex-wrap justify-center gap-2 lg:gap-4 w-full">
          {row1.map(renderNavLink)}
        </div>
        <div className="flex flex-wrap justify-center gap-2 lg:gap-4 w-full border-t border-[#333] pt-1.5 mt-0.5">
          {row2.map(renderNavLink)}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 shrink-0 w-auto justify-end">
        <a
          href={SAKURA_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden lg:flex items-center justify-center h-9 px-2 border border-[#ff69b4] text-[#ff69b4] font-bold text-sm rounded hover:bg-[#ff69b4] hover:text-white transition-all duration-300"
        >
          🌸 SAKURA
        </a>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-expanded={isMobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="lg:hidden text-[#00ff41] border border-[#00ff41] px-2 h-9 flex items-center font-bold cursor-pointer"
        >
          {isMobileMenuOpen ? "[X]" : "[MENU]"}
        </button>

        <div className="hidden lg:flex bg-black border border-[#333] rounded overflow-hidden h-9 shadow-lg">
          {(["en", "vi", "jp"] as const).map((lang) => (
            <button
              type="button"
              key={lang}
              onClick={() => setCurrentLang(lang)}
              className={`w-10 h-full flex items-center justify-center text-sm font-bold transition-all duration-300 hover:bg-[#222] cursor-pointer ${
                currentLang === lang
                  ? "bg-[#00ff41] text-black"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {lang.toUpperCase()}
            </button>
          ))}
        </div>

        {safeResumeUrl ? (
          <a
            href={safeResumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:flex items-center justify-center gap-1 h-9 px-3 bg-[#00ff41]/10 border border-[#00ff41] text-[#00ff41] font-bold text-lg rounded hover:bg-[#00ff41] hover:text-black transition-all duration-300"
          >
            <span className="leading-none pt-[2px]">{cvLabel}</span>
          </a>
        ) : (
          <span
            title="CV link has not been configured in Admin yet"
            className="hidden lg:flex items-center justify-center h-9 px-3 bg-black border border-[#333] text-gray-600 font-bold text-lg rounded cursor-not-allowed select-none"
          >
            {cvLabel}
          </span>
        )}
      </div>

      {/* Mobile Dropdown Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-[90px] left-0 w-full max-h-[calc(100vh-90px)] overflow-y-auto bg-black/95 border-b border-[#00ff41] flex flex-col p-4 gap-2 shadow-[0_10px_20px_rgba(0,255,65,0.2)]">
          {NAV_ITEMS.map(renderNavLink)}

          <div className="flex gap-2 mt-2 pt-3 border-t border-[#333]">
            {(["en", "vi", "jp"] as const).map((lang) => (
              <button
                type="button"
                key={lang}
                onClick={() => {
                  setCurrentLang(lang);
                  setIsMobileMenuOpen(false);
                }}
                className={`flex-1 py-1.5 border font-bold cursor-pointer ${
                  currentLang === lang
                    ? "bg-[#00ff41] text-black border-[#00ff41]"
                    : "text-gray-400 border-[#333]"
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="flex gap-2 mt-1">
            <a
              href={SAKURA_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex-1 py-1.5 text-center border border-[#ff69b4] text-[#ff69b4] font-bold rounded hover:bg-[#ff69b4] hover:text-white transition-colors"
            >
              🌸 SAKURA
            </a>
            {safeResumeUrl ? (
              <a
                href={safeResumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex-1 py-1.5 text-center bg-[#00ff41]/10 border border-[#00ff41] text-[#00ff41] font-bold rounded hover:bg-[#00ff41] hover:text-black transition-colors"
              >
                {cvLabel}
              </a>
            ) : (
              <span className="flex-1 py-1.5 text-center border border-[#333] text-gray-600 font-bold rounded cursor-not-allowed">
                {cvLabel} (N/A)
              </span>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
