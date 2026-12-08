"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";

import MatrixRain from "@/components/MatrixRain";
import TopNav from "@/components/TopNav";
import AiChatBox from "@/components/AiChatBox";

import { translations, Lang } from "@/lib/data";
import { formatDateStable } from "@/lib/format";
import { isValidLang, parseSafeImageList } from "@/lib/validation";

export type BlogSummary = {
  id: string;
  titleVi: string;
  titleEn: string;
  titleJp: string;
  images: string;
  createdAt: string;
  tag: string | null;
};

const PLACEHOLDER_IMG =
  "https://placehold.co/600x400/000/00ff41?text=NO_IMAGE";

const ALL_TAGS = [
  { value: "ALL", label: "ALL_LOGS" },
  { value: "my_confessions", label: "CONFESSIONS" },
  { value: "uni_projects", label: "UNI_PROJECTS" },
  { value: "personal_projects", label: "PERSONAL_CODE" },
  { value: "achievements", label: "ACHIEVEMENTS" },
  { value: "it_events", label: "IT_EVENTS" },
  { value: "other_events", label: "OTHER_EVENTS" },
  { value: "lang_certs", label: "LANG_CERTS" },
  { value: "tech_certs", label: "TECH_CERTS" },
  { value: "other_certs", label: "OTHER_CERTS" },
  { value: "general", label: "GENERAL" },
];

export default function BlogListClient({
  initialPosts,
  resumeUrl,
}: {
  initialPosts: BlogSummary[];
  resumeUrl: string;
}) {
  const [currentLang, setCurrentLang] = useState<Lang>("en");
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const t = translations[currentLang];

  useEffect(() => {
    const rawLang = localStorage.getItem("sakura_lang");
    if (!isValidLang(rawLang) || rawLang === "en") return;
    const timer = setTimeout(() => setCurrentLang(rawLang), 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSetLanguage = (lang: Lang) => {
    setCurrentLang(lang);
    localStorage.setItem("sakura_lang", lang);
  };

  const getTrans = (key: string) => {
    if (currentLang === "vi") {
      if (key === "search_ph") return "NHẬP TỪ KHÓA...";
      if (key === "no_result") return `LỖI: KHÔNG TÌM THẤY "${search}"`;
      if (key === "reset_btn") return "XÓA BỘ LỌC";
      if (key === "sort_new") return "▼ MỚI NHẤT";
      if (key === "sort_old") return "▲ CŨ NHẤT";
    } else if (currentLang === "jp") {
      if (key === "search_ph") return "キーワードを入力...";
      if (key === "no_result") return `エラー: 「${search}」が見つかりません`;
      if (key === "reset_btn") return "リセット";
      if (key === "sort_new") return "▼ 最新順";
      if (key === "sort_old") return "▲ 古い順";
    }
    if (key === "search_ph") return "[SEARCH_QUERY]...";
    if (key === "no_result") return `ERROR: NO_MATCH_FOUND_FOR "${search}"`;
    if (key === "reset_btn") return "RESET_FILTERS";
    if (key === "sort_new") return "▼ NEWEST";
    if (key === "sort_old") return "▲ OLDEST";
    return key;
  };

  const getTitle = (p: BlogSummary) => {
    const localized =
      currentLang === "vi"
        ? p.titleVi
        : currentLang === "jp"
        ? p.titleJp
        : p.titleEn;
    return localized || p.titleVi || p.titleEn || p.titleJp || "Untitled";
  };

  const filteredPosts = useMemo(() => {
    let result = [...initialPosts];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          (p.titleVi || "").toLowerCase().includes(q) ||
          (p.titleEn || "").toLowerCase().includes(q) ||
          (p.titleJp || "").toLowerCase().includes(q)
      );
    }
    if (selectedTag !== "ALL") {
      result = result.filter((p) => (p.tag || "general") === selectedTag);
    }
    result.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });
    return result;
  }, [initialPosts, search, selectedTag, sortOrder]);

  const getCover = (json: string) => {
    const imgs = parseSafeImageList(json);
    return imgs[0] || PLACEHOLDER_IMG;
  };

  return (
    <main className="min-h-screen font-mono text-[#e0e0e0] relative bg-black">
      <div style={{ position: "fixed", inset: 0, zIndex: 0, opacity: 0.4 }}>
        <MatrixRain />
      </div>
      <TopNav
        t={t}
        currentLang={currentLang}
        setCurrentLang={handleSetLanguage}
        resumeUrl={resumeUrl}
      />

      <div className="max-w-[1200px] mx-auto pt-[130px] pb-20 px-5 relative z-10">
        <div className="text-center mb-12">
          <h1 className="text-4xl text-[#00ff41] font-bold mb-2">
            {"SYSTEM_LOGS // ARCHIVE"}
          </h1>
          <p className="text-gray-500 italic">
            &lt; Accessing global database of projects &amp; activities... /&gt;
          </p>
        </div>

        <div className="bg-[#050505] border border-[#00ff41] p-6 mb-10 shadow-[0_0_15px_rgba(0,255,65,0.1)]">
          <div className="flex flex-wrap gap-4 justify-between items-center mb-4">
            <input
              type="text"
              placeholder={getTrans("search_ph")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-black border border-[#333] focus:border-[#00ff41] text-[#00ff41] p-3 outline-none"
            />
            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) =>
                  prev === "newest" ? "oldest" : "newest"
                )
              }
              className="bg-black border border-[#00ff41] text-[#00ff41] px-5 py-3 hover:bg-[#00ff41] hover:text-black font-bold cursor-pointer"
            >
              {sortOrder === "newest"
                ? getTrans("sort_new")
                : getTrans("sort_old")}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            {ALL_TAGS.map((tagItem) => (
              <button
                type="button"
                key={tagItem.value}
                onClick={() => setSelectedTag(tagItem.value)}
                className={`px-4 py-2 border text-sm transition-all cursor-pointer ${
                  selectedTag === tagItem.value
                    ? "bg-[#00ff41] text-black border-[#00ff41] font-bold shadow-[0_0_10px_#00ff41]"
                    : "bg-transparent text-[#00ff41] border-[#333] hover:border-[#00ff41]"
                }`}
              >
                [{tagItem.label}]
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredPosts.length > 0 ? (
            filteredPosts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.id}`}
                className="card no-underline group"
              >
                <div className="relative h-48 w-full overflow-hidden border-b border-[#00ff41]">
                  <img
                    src={getCover(post.images)}
                    alt={getTitle(post)}
                    loading="lazy"
                    className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                  />
                </div>
                <div className="card-info bg-[#0a0a0a] p-5 flex-1 flex flex-col justify-between">
                  <span className="text-[#008f11] text-xs font-bold mb-2">
                    {`//${
                      ALL_TAGS.find(
                        (item) => item.value === (post.tag || "general")
                      )?.label ||
                      post.tag ||
                      "GENERAL"
                    }`}
                  </span>
                  <h3 className="text-xl text-white mb-4 line-clamp-2">
                    {getTitle(post)}
                  </h3>
                  <div className="flex justify-between items-center border-t border-[#333] pt-3 mt-auto">
                    <span className="text-gray-500 text-xs">
                      {formatDateStable(post.createdAt, currentLang)}
                    </span>
                    <span className="text-[#00ff41] text-xs font-bold group-hover:underline">
                      &gt;&gt; READ
                    </span>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="col-span-full text-center py-20 bg-black border border-dashed border-[#00ff41]">
              <p className="text-red-500 text-xl mb-4">
                {getTrans("no_result")}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedTag("ALL");
                }}
                className="text-[#00ff41] hover:underline cursor-pointer"
              >
                [{getTrans("reset_btn")}]
              </button>
            </div>
          )}
        </div>
      </div>

      <AiChatBox currentLang={currentLang} />
    </main>
  );
}
