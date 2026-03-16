"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation"; 
import { Lang } from "@/lib/data";

interface TopNavProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: any;
  currentLang: Lang;
  setCurrentLang: (lang: Lang) => void;
  resumeUrl?: string; 
}

export default function TopNav({ t, currentLang, setCurrentLang, resumeUrl }: TopNavProps) {
  const getNavText = (key: string) => t[key] || key;
  const pathname = usePathname();
  const finalResumeUrl = resumeUrl || "/files/resume.pdf";
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = ['home', 'about', 'profile', 'certificates', 'career', 'achievements', 'skills', 'experience', 'projects', 'blog', 'gallery', 'faq', 'contact'];
  const row1 = navItems.slice(0, 7);
  const row2 = navItems.slice(7, 13);

  const NavLink = ({ item }: { item: string }) => {
    let href = ""; let label = "";
    if (item === 'blog') { href = "/blog"; label = getNavText('nav_blog'); } 
    else if (item === 'faq') { href = "/faq"; label = "FAQ / HELP"; }
    else if (item === 'home') { href = "/"; label = getNavText('nav_home'); } 
    else {
        const keyMap: Record<string, string> = { certificates: 'cert', projects: 'proj', experience: 'exp' };
        label = getNavText(`nav_${keyMap[item] || item}`);
        href = pathname === "/" ? `#${item}` : `/#${item}`;
    }
    
    const isActive = (item === 'home' && pathname === '/') || (item === 'blog' && pathname.includes('/blog')) || (item === 'faq' && pathname.includes('/faq'));

    return (
        <Link 
            href={href} 
            onClick={() => setIsMobileMenuOpen(false)}
            className={`text-[18px] lg:text-[20px] font-bold uppercase tracking-wide transition-all duration-300 hover:text-[#00ff41] hover:drop-shadow-[0_0_5px_#00ff41] px-2 py-0.5 rounded
                ${isActive ? 'text-[#00ff41] bg-[#00ff41]/10 border border-[#00ff41]' : 'text-gray-400 border border-transparent'}
            `}
        >
            {isActive && <span className="mr-1">&gt;</span>}{label}
        </Link>
    );
  };

  return (
    <nav id="navbar" className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 lg:px-6 h-[90px] bg-black/95 border-b border-[#00ff41]/50 shadow-[0_0_15px_rgba(0,255,65,0.2)] transition-all duration-300">
      
      <div className="flex items-center gap-3 shrink-0 lg:w-[220px]">
        <div className="relative w-10 h-10 lg:w-12 lg:h-12 overflow-hidden rounded-full border-2 border-[#00ff41] shadow-[0_0_10px_#00ff41] group cursor-pointer shrink-0">
          <Image src="/pictures/VuTriDung.jpg" alt="Vũ Trí Dũng" fill className="object-cover group-hover:scale-110 transition-transform duration-500" />
        </div>
        <div className="flex flex-col justify-center overflow-hidden">
          <span className="text-white font-bold text-lg lg:text-xl leading-none tracking-wide uppercase pb-1 truncate">Vũ Trí Dũng</span>
          <span className="text-[#00ff41] text-[10px] lg:text-sm mt-0.5 opacity-90 animate-pulse tracking-widest truncate">&lt;Dev_Portfolio /&gt;</span>
        </div>
      </div>

      {/* Menu PC */}
      <div className="flex-1 flex-col items-center justify-center gap-1 mx-2 hidden lg:flex">
          <div className="flex flex-wrap justify-center gap-2 lg:gap-4 w-full">{row1.map(i => <NavLink key={i} item={i} />)}</div>
          <div className="flex flex-wrap justify-center gap-2 lg:gap-4 w-full border-t border-[#333] pt-1.5 mt-0.5">{row2.map(i => <NavLink key={i} item={i} />)}</div>
      </div>

      {/* Nút bên phải */}
      <div className="flex items-center gap-2 shrink-0 w-auto justify-end">
        <a href="https://personal-portfolio-vu-tri-dung-saku.vercel.app" target="_blank" className="hidden lg:flex items-center justify-center h-9 px-2 border border-[#ff69b4] text-[#ff69b4] font-bold text-sm rounded hover:bg-[#ff69b4] hover:text-white transition-all duration-300">
           🌸 SAKURA
        </a>

        {/* Nút Mobile Hamburger */}
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="lg:hidden text-[#00ff41] border border-[#00ff41] px-2 h-9 flex items-center font-bold">
            {isMobileMenuOpen ? '[X]' : '[MENU]'}
        </button>

        <div className="hidden lg:flex bg-black border border-[#333] rounded overflow-hidden h-9 shadow-lg">
          {(['en', 'vi', 'jp'] as const).map(lang => (
            <button key={lang} onClick={() => setCurrentLang(lang)} className={`w-10 h-full flex items-center justify-center text-sm font-bold transition-all duration-300 hover:bg-[#222] ${currentLang === lang ? 'bg-[#00ff41] text-black' : 'text-gray-400 hover:text-white'}`}>{lang.toUpperCase()}</button>
          ))}
        </div>

        <a href={finalResumeUrl} target="_blank" className="hidden lg:flex items-center justify-center gap-1 h-9 px-3 bg-[#00ff41]/10 border border-[#00ff41] text-[#00ff41] font-bold text-lg rounded hover:bg-[#00ff41] hover:text-black transition-all duration-300">
            <span className="leading-none pt-[3px]">{t.btn_resume || "CV"}</span>
        </a>
      </div>

      {/* Menu Mobile thả xuống */}
      {isMobileMenuOpen && (
          <div className="lg:hidden absolute top-[90px] left-0 w-full bg-black/95 border-b border-[#00ff41] flex flex-col p-4 gap-3 shadow-[0_10px_20px_rgba(0,255,65,0.2)]">
              {navItems.map(item => <NavLink key={item} item={item} />)}
              <div className="flex gap-2 mt-2 pt-2 border-t border-[#333]">
                  {(['en', 'vi', 'jp'] as const).map(lang => (
                      <button key={lang} onClick={() => {setCurrentLang(lang); setIsMobileMenuOpen(false);}} className={`flex-1 py-1 border ${currentLang === lang ? 'bg-[#00ff41] text-black border-[#00ff41]' : 'text-gray-400 border-[#333]'}`}>{lang.toUpperCase()}</button>
                  ))}
              </div>
          </div>
      )}
    </nav>
  );
}