"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useEffect, use } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import MatrixRain from "@/components/MatrixRain";
import { getPostById } from "@/lib/actions";
import { Lang } from "@/lib/data";
import { isValidLang, parseSafeImageList } from "@/lib/validation";

type Post = {
  id: string;
  titleVi: string;
  titleEn: string;
  titleJp: string;
  contentVi: string;
  contentEn: string;
  contentJp: string;
  images: string;
  createdAt: Date | string;
  tag: string | null;
};

export default function HackerBlogDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [currentLang, setCurrentLang] = useState<Lang>("en");
  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const rawLang = localStorage.getItem("sakura_lang");
    const savedLang: Lang | null = isValidLang(rawLang) ? rawLang : null;

    getPostById(id)
      .then((data) => {
        if (cancelled) return;
        if (savedLang) setCurrentLang(savedLang);
        setPost((data as Post | null) ?? null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black relative">
        <MatrixRain />
        <div className="z-10 font-mono text-2xl text-[#00ff41] border border-[#00ff41] px-6 py-4 bg-black/85">
          &gt; DECRYPTING_LOG... <span className="animate-pulse">_</span>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen flex flex-col gap-6 items-center justify-center bg-black relative px-4">
        <MatrixRain />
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
      </div>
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

      {/* Desktop Back Buttons */}
      <div className="fixed top-6 left-5 z-40 hidden md:flex flex-col gap-3">
        <Link
          href="/"
          className="bg-black/80 border border-[#00ff41] text-[#00ff41] px-4 py-2 hover:bg-[#00ff41] hover:text-black transition-all font-bold uppercase text-sm backdrop-blur-sm shadow-[0_0_10px_rgba(0,255,65,0.3)] text-center"
        >
          &lt;&lt; HOME
        </Link>
        <Link
          href="/blog"
          className="bg-black/80 border border-[#00ff41] text-[#00ff41] px-4 py-2 hover:bg-[#00ff41] hover:text-black transition-all font-bold uppercase text-sm backdrop-blur-sm shadow-[0_0_10px_rgba(0,255,65,0.3)] text-center"
        >
          &lt; BLOG LIST
        </Link>
      </div>

      {/* Mobile Top Bar */}
      <div className="fixed top-0 left-0 w-full z-40 md:hidden flex justify-between p-3 bg-black/90 border-b border-[#00ff41]">
        <Link
          href="/"
          className="text-[#00ff41] font-bold text-sm border border-[#00ff41] px-3 py-1"
        >
          &lt;&lt; HOME
        </Link>
        <Link
          href="/blog"
          className="text-[#00ff41] font-bold text-sm border border-[#00ff41] px-3 py-1"
        >
          &lt; BACK
        </Link>
      </div>

      <article className="relative z-10 w-full max-w-4xl pt-24 md:pt-16 pb-24 px-6">
        {/* Header */}
        <div className="border-l-4 border-[#00ff41] pl-6 mb-10 bg-[#050505]/90 p-6 shadow-[0_0_15px_rgba(0,255,65,0.2)]">
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 uppercase tracking-wide leading-tight">
            {displayTitle}
          </h1>
          <div className="flex flex-wrap gap-3 text-[#00ff41] text-xs md:text-sm font-mono uppercase tracking-widest">
            <span className="bg-[#111] px-2 py-1 border border-[#00ff41]">
              DATE: {new Date(post.createdAt).toLocaleDateString()}
            </span>
            <span className="bg-[#111] px-2 py-1 border border-[#00ff41]">
              TAG: {post.tag || "GENERAL"}
            </span>
            <span className="bg-[#111] px-2 py-1 border border-[#00ff41]">
              LANG: {currentLang}
            </span>
          </div>

          <div className="flex gap-2 mt-4">
            {(["en", "vi", "jp"] as const).map((lang) => (
              <button
                type="button"
                key={lang}
                onClick={() => {
                  setCurrentLang(lang);
                  localStorage.setItem("sakura_lang", lang);
                }}
                className={`px-3 py-0.5 text-xs font-bold border cursor-pointer transition-colors ${
                  currentLang === lang
                    ? "bg-[#00ff41] text-black border-[#00ff41]"
                    : "bg-black text-[#00ff41] border-[#333] hover:border-[#00ff41]"
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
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
    </main>
  );
}
