"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useEffect } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import MatrixRain from "@/components/MatrixRain";
import TopNav from "@/components/TopNav";
import AiChatBox from "@/components/AiChatBox";
import { translations, Lang } from "@/lib/data";
import { formatDateStable } from "@/lib/format";
import { isValidLang, parseSafeImageList } from "@/lib/validation";

export type BlogDetailPost = {
  id: string;
  titleVi: string;
  titleEn: string;
  titleJp: string;
  contentVi: string;
  contentEn: string;
  contentJp: string;
  images: string;
  createdAt: string;
  tag: string | null;
};

export default function BlogPostClient({
  post,
  resumeUrl,
}: {
  post: BlogDetailPost | null;
  resumeUrl: string;
}) {
  const [currentLang, setCurrentLang] = useState<Lang>("en");
  const t = translations[currentLang];

  useEffect(() => {
    const rawLang = localStorage.getItem("sakura_lang");
    if (!isValidLang(rawLang) || rawLang === "en") return;
    const timer = setTimeout(() => setCurrentLang(rawLang), 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSetLang = (lang: Lang) => {
    setCurrentLang(lang);
    localStorage.setItem("sakura_lang", lang);
  };

  if (!post) {
    return (
      <main className="min-h-screen flex flex-col gap-6 items-center justify-center bg-black relative px-4">
        <MatrixRain />
        <TopNav
          t={t}
          currentLang={currentLang}
          setCurrentLang={handleSetLang}
          resumeUrl={resumeUrl}
        />
        <div className="z-10 font-mono text-2xl text-red-500 border border-red-500 px-6 py-4 bg-black/85 text-center">
          ERROR 404: DATA NOT FOUND
        </div>
        <div className="z-10 flex gap-4 font-mono">
          <Link
            href="/blog"
            className="bg-black border border-[#00ff41] text-[#00ff41] px-4 py-2 hover:bg-[#00ff41] hover:text-black transition-all font-bold"
          >
            &lt; BLOG LIST
          </Link>
          <Link
            href="/"
            className="bg-black border border-[#00ff41] text-[#00ff41] px-4 py-2 hover:bg-[#00ff41] hover:text-black transition-all font-bold"
          >
            &lt;&lt; HOME
          </Link>
        </div>
      </main>
    );
  }

  const displayTitle =
    (currentLang === "vi"
      ? post.titleVi
      : currentLang === "jp"
      ? post.titleJp
      : post.titleEn) ||
    post.titleVi ||
    post.titleEn ||
    post.titleJp ||
    "Untitled";

  const displayContent =
    (currentLang === "vi"
      ? post.contentVi
      : currentLang === "jp"
      ? post.contentJp
      : post.contentEn) ||
    post.contentVi ||
    post.contentEn ||
    post.contentJp ||
    "";

  const images = parseSafeImageList(post.images);

  return (
    <main className="min-h-screen relative font-mono text-[#e0e0e0] flex flex-col items-center bg-black">
      <div className="fixed inset-0 z-0 opacity-40">
        <MatrixRain />
      </div>

      <TopNav
        t={t}
        currentLang={currentLang}
        setCurrentLang={handleSetLang}
        resumeUrl={resumeUrl}
      />

      <article className="relative z-10 w-full max-w-4xl pt-[130px] pb-24 px-6">
        <div className="flex gap-3 mb-6">
          <Link
            href="/blog"
            className="bg-black/80 border border-[#00ff41] text-[#00ff41] px-4 py-1.5 hover:bg-[#00ff41] hover:text-black transition-all font-bold uppercase text-sm"
          >
            &lt; BLOG LIST
          </Link>
          <Link
            href="/"
            className="bg-black/80 border border-[#008f11] text-[#00ff41] px-4 py-1.5 hover:border-[#00ff41] hover:bg-[#00ff41] hover:text-black transition-all font-bold uppercase text-sm"
          >
            &lt;&lt; HOME
          </Link>
        </div>

        {/* Header */}
        <div className="border-l-4 border-[#00ff41] pl-6 mb-10 bg-[#050505]/90 p-6 shadow-[0_0_15px_rgba(0,255,65,0.2)]">
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 uppercase tracking-wide leading-tight">
            {displayTitle}
          </h1>
          <div className="flex flex-wrap gap-3 text-[#00ff41] text-xs md:text-sm font-mono uppercase tracking-widest">
            <span className="bg-[#111] px-2 py-1 border border-[#00ff41]">
              DATE: {formatDateStable(post.createdAt, currentLang)}
            </span>
            <span className="bg-[#111] px-2 py-1 border border-[#00ff41]">
              TAG: {post.tag || "GENERAL"}
            </span>
            <span className="bg-[#111] px-2 py-1 border border-[#00ff41]">
              LANG: {currentLang}
            </span>
          </div>
        </div>

        {/* Markdown Content */}
        <div className="bg-[#0a0a0a]/95 p-8 border border-[#333] mb-12 shadow-2xl">
          <div
            className="prose prose-lg max-w-none prose-invert
              prose-headings:text-[#00ff41] prose-headings:border-b prose-headings:border-[#333] prose-headings:pb-2
              prose-a:text-[#00ff41] hover:prose-a:text-white
              prose-strong:text-white
              prose-code:text-[#00ff41] prose-code:bg-[#111] prose-code:px-1 prose-code:border prose-code:border-[#333]
              prose-pre:bg-[#050505] prose-pre:border prose-pre:border-[#333]
              prose-blockquote:border-[#00ff41] prose-blockquote:bg-[#111] prose-blockquote:text-gray-300"
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {displayContent}
            </ReactMarkdown>
          </div>
        </div>

        {/* Evidence Images */}
        {images.length > 0 && (
          <div className="space-y-8">
            <h3 className="text-2xl text-[#00ff41] border-b border-[#008f11] pb-2 mb-6 inline-block font-mono">
              {`// EVIDENCE_FILES (${images.length})`}
            </h3>
            <div className="grid grid-cols-1 gap-8">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className="group border border-[#00ff41] p-1 bg-black hover:shadow-[0_0_20px_rgba(0,255,65,0.4)] transition-all"
                >
                  <img
                    src={img}
                    alt={`Evidence ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-auto object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                  />
                  <div className="text-right text-[#00ff41] text-xs mt-2 font-mono p-2 bg-[#111]">
                    {`FIG_${String(idx + 1).padStart(2, "0")}.DAT`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </article>

      <AiChatBox currentLang={currentLang} />
    </main>
  );
}
