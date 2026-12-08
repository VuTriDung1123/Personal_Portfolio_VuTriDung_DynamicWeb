"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";

import MatrixRain from "@/components/MatrixRain";
import HackerCursorTrail from "@/components/HackerCursorTrail";
import TopNav from "@/components/TopNav";
import AiChatBox from "@/components/AiChatBox";
import ScrollReveal from "@/components/ScrollReveal";
import TypewriterText from "@/components/TypewriterText";

import { translations, Lang } from "@/lib/data";
import { trackVisit } from "@/lib/actions";
import { formatDateStable } from "@/lib/format";
import {
  isNextImageOptimizable,
  isSingleValidEmail,
  isValidLang,
  parseJsonArray,
  parseJsonObject,
  parseSafeImageList,
  sanitizeUrl,
} from "@/lib/validation";

const SYSTEM_LOGS = [
  "INITIALIZING_CONNECTION...",
  "BYPASSING_FIREWALL_LAYER_1...",
  "DECRYPTING_USER_DATA...",
  "ACCESSING_MAINFRAME...",
  "FETCHING_PROJECT_REPOSITORIES...",
  "ROOT_ACCESS_GRANTED.",
];

const PLACEHOLDER_IMG =
  "https://placehold.co/600x400/000/00ff41?text=No+Image";
const PHONE_RE = /^[0-9+()\-\s]+$/;

export type HomePostSummary = {
  id: string;
  titleVi: string;
  titleEn: string;
  titleJp: string;
  images: string;
  createdAt: string;
  tag: string | null;
};

export type HomeSectionData = {
  contentEn: string;
  contentVi: string;
  contentJp: string;
};

export type HomeInitialData = {
  posts: HomePostSummary[];
  sections: Record<string, HomeSectionData>;
};

type BoxItem = { label: string; value: string };
type SectionBox = { id?: string; title: string; items?: BoxItem[] };
type HeroData = {
  fullName: string;
  nickName1: string;
  nickName2: string;
  avatarUrl: string;
  greeting: string;
  description: string;
  typewriter: string;
};
type GlobalConfig = {
  resumeUrl?: string;
  isOpenForWork?: boolean;
};
interface ExpItem {
  id?: string;
  time: string;
  role: string;
  details?: string[];
}
interface ExpGroup {
  id?: string;
  title: string;
  items?: ExpItem[];
}

const DEFAULT_HERO: HeroData = {
  fullName: "Vu Tri Dung",
  nickName1: "David Miller",
  nickName2: "Akina Aoi",
  avatarUrl: "/pictures/VuTriDung.jpg",
  greeting: "Hi, I am",
  description: "Software Engineer & Cyber Security Enthusiast.",
  typewriter: '["Developer", "Hacker", "Security"]',
};

const NoDataDisplay = ({ section }: { section: string }) => (
  <div className="w-full border border-dashed border-[#333] p-6 bg-[#111] text-center flex flex-col items-center justify-center gap-2">
    <span className="text-3xl">🚫</span>
    <h4 className="text-gray-500 font-bold uppercase tracking-widest text-sm">
      [SYSTEM_ERROR]: NO_DATA_FOUND
    </h4>
    <p className="text-gray-600 text-xs font-mono">
      Target: {section.toUpperCase()} table is empty.
    </p>
  </div>
);

export default function HackerHomeClient({
  initialData,
}: {
  initialData: HomeInitialData;
}) {
  const [currentLang, setCurrentLang] = useState<Lang>("en");
  // Render SSR content immediately (no blank loading blocker); intro only plays once per session with skip.
  const [showIntro, setShowIntro] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [showAccessGranted, setShowAccessGranted] = useState(false);
  const [projSort, setProjSort] = useState<"newest" | "oldest">("newest");

  const allPosts = initialData.posts;
  const dynamicSections = initialData.sections;
  const globalConfig = useMemo(
    () =>
      dynamicSections.global_config
        ? parseJsonObject<GlobalConfig>(dynamicSections.global_config.contentEn)
        : null,
    [dynamicSections]
  );

  const t = translations[currentLang];

  useEffect(() => {
    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let finishTimeoutId: ReturnType<typeof setTimeout> | null = null;

    const rawLang = localStorage.getItem("sakura_lang");
    const initialLang: Lang = isValidLang(rawLang) ? rawLang : "en";

    const initTimer = setTimeout(() => {
      if (cancelled) return;
      if (initialLang !== "en") setCurrentLang(initialLang);

      if (!sessionStorage.getItem("hacker_visit_tracked")) {
        sessionStorage.setItem("hacker_visit_tracked", "true");
        trackVisit(initialLang);
      }

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const hasVisited = sessionStorage.getItem("hacker_intro_played");
      if (hasVisited || prefersReducedMotion) return;

      setShowIntro(true);
      let logIndex = 0;
      intervalId = setInterval(() => {
        if (cancelled) return;
        if (logIndex < SYSTEM_LOGS.length) {
          const nextLine = SYSTEM_LOGS[logIndex];
          logIndex += 1;
          setLogs((prev) => [...prev, nextLine]);
        } else {
          if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
          }
          setShowAccessGranted(true);
          finishTimeoutId = setTimeout(() => {
            if (cancelled) return;
            setShowIntro(false);
            sessionStorage.setItem("hacker_intro_played", "true");
          }, 450);
        }
      }, 110);
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(initTimer);
      if (intervalId) clearInterval(intervalId);
      if (finishTimeoutId) clearTimeout(finishTimeoutId);
    };
  }, []);

  const dismissIntro = () => {
    setShowIntro(false);
    sessionStorage.setItem("hacker_intro_played", "true");
  };

  const handleSetLang = (lang: Lang) => {
    setCurrentLang(lang);
    localStorage.setItem("sakura_lang", lang);
  };

  const postsByTag = useMemo(() => {
    const groups: Record<string, HomePostSummary[]> = {};
    for (const post of allPosts) {
      const key = post.tag || "general";
      if (!groups[key]) groups[key] = [];
      groups[key].push(post);
    }
    return groups;
  }, [allPosts]);

  const dbUniProjects = postsByTag.uni_projects ?? [];
  const dbPersonalProjects = postsByTag.personal_projects ?? [];
  const dbItEvents = postsByTag.it_events ?? [];
  const dbOtherEvents = postsByTag.other_events ?? [];
  const dbLangCerts = postsByTag.lang_certs ?? [];
  const dbTechCerts = postsByTag.tech_certs ?? [];
  const dbOtherCerts = postsByTag.other_certs ?? [];
  const dbAchievements = postsByTag.achievements ?? [];
  // Parity with sakura-portfolio: show 6 latest posts
  const latestPosts = useMemo(() => allPosts.slice(0, 6), [allPosts]);

  const getLocalizedRaw = (key: string): string => {
    const d = dynamicSections[key];
    if (!d) return "";
    if (currentLang === "vi") return d.contentVi || d.contentEn || d.contentJp || "";
    if (currentLang === "jp") return d.contentJp || d.contentEn || d.contentVi || "";
    return d.contentEn || d.contentVi || d.contentJp || "";
  };

  const hero: HeroData = useMemo(() => {
    const d = dynamicSections.hero;
    const raw = !d
      ? ""
      : currentLang === "vi"
      ? d.contentVi || d.contentEn || d.contentJp || ""
      : currentLang === "jp"
      ? d.contentJp || d.contentEn || d.contentVi || ""
      : d.contentEn || d.contentVi || d.contentJp || "";
    const parsed = parseJsonObject<Partial<HeroData>>(raw);
    return parsed ? { ...DEFAULT_HERO, ...parsed } : DEFAULT_HERO;
  }, [dynamicSections, currentLang]);

  const typewriterWords = useMemo(() => {
    const parsed = parseJsonArray<unknown>(hero.typewriter).filter(
      (item): item is string => typeof item === "string" && item.trim() !== ""
    );
    return parsed.length > 0 ? parsed : ["Developer", "Hacker", "Security"];
  }, [hero.typewriter]);

  const safeAvatarUrl =
    sanitizeUrl(hero.avatarUrl, { allowRelative: true }) ||
    "/pictures/VuTriDung.jpg";
  const canOptimizeAvatar = isNextImageOptimizable(safeAvatarUrl);

  const getCoverImage = (jsonString: string) => {
    const imgs = parseSafeImageList(jsonString);
    return imgs[0] || PLACEHOLDER_IMG;
  };

  const getTitle = (p: HomePostSummary) => {
    const localized =
      currentLang === "vi"
        ? p.titleVi
        : currentLang === "jp"
        ? p.titleJp
        : p.titleEn;
    return localized || p.titleVi || p.titleEn || p.titleJp || "Untitled";
  };

  const scrollCarousel = (id: string, direction: number) => {
    const container = document.getElementById(id);
    if (container) {
      container.scrollBy({ left: direction * 300, behavior: "smooth" });
    }
  };

  const profileBoxes = parseJsonArray<SectionBox>(getLocalizedRaw("profile"));
  const contactBoxes = parseJsonArray<SectionBox>(getLocalizedRaw("contact"));
  const experienceData = parseJsonArray<ExpGroup>(
    getLocalizedRaw("experience")
  );
  const skillsBoxes = parseJsonArray<SectionBox>(getLocalizedRaw("skills"));
  const aboutText = getLocalizedRaw("about") || null;
  const careerText = getLocalizedRaw("career") || null;

  const sortProjects = (projects: HomePostSummary[]) => {
    const res = [...projects];
    res.sort((a, b) => {
      const tA = new Date(a.createdAt).getTime();
      const tB = new Date(b.createdAt).getTime();
      return projSort === "newest" ? tB - tA : tA - tB;
    });
    return res;
  };

  const renderContactValue = (rawVal: string) => {
    const val = typeof rawVal === "string" ? rawVal.trim() : "";
    const safeHttpUrl = /^https?:\/\//i.test(val) ? sanitizeUrl(val) : null;
    if (safeHttpUrl) {
      return (
        <a
          href={safeHttpUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#00ff41] hover:underline decoration-dashed break-all px-2 py-1 inline-block"
        >
          <span className="opacity-50 mr-2">[LINK]:</span>
          {val} ↗
        </a>
      );
    }

    if (isSingleValidEmail(val)) {
      return (
        <a
          href={`mailto:${val}`}
          className="text-[#00ff41] hover:bg-[#00ff41] hover:text-black transition-colors px-2 py-1 inline-block break-all"
        >
          <span className="opacity-50 mr-2">[MAIL]:</span>
          {val}
        </a>
      );
    }

    const digitCount = val.replace(/\D/g, "").length;
    if (PHONE_RE.test(val) && digitCount >= 8) {
      return (
        <a
          href={`tel:${val.replace(/[\s()-]/g, "")}`}
          className="text-[#00ff41] font-bold hover:bg-[#00ff41] hover:text-black px-2 py-1 inline-block transition-colors"
        >
          <span className="opacity-50 mr-2">[CALL]:</span>
          {val}
        </a>
      );
    }

    return (
      <span className="text-gray-300 px-2 py-1">
        <span className="text-[#00ff41] opacity-50 mr-2">&gt;</span>
        {val}
      </span>
    );
  };

  return (
    <main className="min-h-screen font-mono text-[#e0e0e0] relative bg-black">
      <div style={{ position: "fixed", inset: 0, zIndex: 0, opacity: 0.4 }}>
        <MatrixRain />
      </div>
      <HackerCursorTrail />

      <TopNav
        t={t}
        currentLang={currentLang}
        setCurrentLang={handleSetLang}
        resumeUrl={globalConfig?.resumeUrl}
      />

      {/* Quick first-visit terminal intro overlay (SSR content already rendered behind it) */}
      {showIntro && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.96)",
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
          }}
        >
          <div className="scanline" />
          <div
            style={{
              width: "100%",
              maxWidth: "560px",
              border: "1px solid #00ff41",
              padding: "20px",
              backgroundColor: "rgba(0, 20, 0, 0.94)",
              boxShadow: "0 0 20px rgba(0, 255, 65, 0.25)",
            }}
          >
            <div
              style={{
                borderBottom: "1px solid #00ff41",
                marginBottom: "10px",
                paddingBottom: "5px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                color: "#00ff41",
                fontSize: "18px",
              }}
            >
              <span>root@system:~# ./init_portfolio.sh</span>
              <button
                type="button"
                onClick={dismissIntro}
                className="text-xs border border-[#00ff41] px-2 py-0.5 hover:bg-[#00ff41] hover:text-black cursor-pointer"
              >
                [SKIP]
              </button>
            </div>
            <div
              style={{
                minHeight: "200px",
                display: "flex",
                flexDirection: "column",
                gap: "5px",
                color: "#00ff41",
                fontSize: "20px",
              }}
            >
              {logs.map((log, index) => (
                <div key={index} style={{ opacity: 0.9 }}>
                  <span style={{ color: "#008f11", marginRight: "10px" }}>
                    [SYSTEM]
                  </span>
                  {`> ${log}`}
                </div>
              ))}
              {!showAccessGranted && (
                <div style={{ color: "#00ff41" }}>
                  &gt; <span className="cursor-blink" />
                </div>
              )}
            </div>
            {showAccessGranted && (
              <div
                style={{
                  marginTop: "16px",
                  borderTop: "1px dashed #00ff41",
                  paddingTop: "12px",
                  textAlign: "center",
                  fontSize: "36px",
                  fontWeight: "bold",
                  color: "#00ff41",
                }}
                className="glitch-text"
              >
                ACCESS GRANTED
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main SSR Content */}
      <div className="relative z-10">
        <section id="home" className="hero">
          <div className="hero-text">
            <h3 className="text-[#00ff41] text-2xl mb-2">
              &gt; {hero.greeting}
            </h3>
            <h1>
              <span className="highlight">{hero.fullName}</span>
            </h1>
            <div className="alt-names">
              <p>
                <span className="sub-label">{t.lbl_en_name}</span>{" "}
                <span className="sub-value">{hero.nickName1}</span>
              </p>
              <p>
                <span className="sub-label">{t.lbl_jp_name}</span>{" "}
                <span className="sub-value">{hero.nickName2}</span>
              </p>
            </div>
            {globalConfig?.isOpenForWork && (
              <div className="mb-4 inline-flex items-center gap-2 border border-[#00ff41] px-3 py-1 bg-[#00ff41]/10">
                <span className="w-2 h-2 bg-[#00ff41] animate-pulse" />
                <span className="text-xs text-[#00ff41] font-bold uppercase tracking-wider">
                  {currentLang === "vi"
                    ? "ĐANG TÌM VIỆC"
                    : currentLang === "jp"
                    ? "求職中"
                    : "OPEN FOR WORK"}
                </span>
              </div>
            )}
            <h2
              style={{
                fontSize: "1.8rem",
                color: "#bbb",
                marginBottom: "15px",
              }}
            >
              {t.hero_iam} <TypewriterText words={typewriterWords} />
            </h2>
            <p className="description">{hero.description}</p>
            <div className="btn-group">
              <a href="#projects" className="btn btn-primary">
                {t.btn_view_project}
              </a>
              <a href="#contact" className="btn">
                {t.btn_contact}
              </a>
              <Link href="/guestbook" className="btn">
                {t.nav_guestbook.toUpperCase()}
              </Link>
              <Link href="/faq" className="btn">
                FAQ_HELP
              </Link>
            </div>
          </div>

          <div className="hero-img-large relative border-4 border-[#00ff41]">
            {canOptimizeAvatar ? (
              <Image
                src={safeAvatarUrl}
                alt={hero.fullName}
                fill
                sizes="(max-width: 900px) 250px, 300px"
                quality={75}
                priority
                fetchPriority="high"
                className="object-cover grayscale hover:grayscale-0 transition-all duration-500"
              />
            ) : (
              <img
                src={safeAvatarUrl}
                alt={hero.fullName}
                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-500"
              />
            )}
          </div>
        </section>

        <div className="max-w-[1200px] mx-auto px-5">
          {/* 01. ABOUT */}
          <section id="about" className="content-section">
            <ScrollReveal>
              <h2>{t.sec_about}</h2>
              {aboutText ? (
                <p style={{ whiteSpace: "pre-line" }}>{aboutText}</p>
              ) : (
                <NoDataDisplay section="ABOUT ME" />
              )}
            </ScrollReveal>
          </section>

          {/* 02. PROFILE */}
          <section id="profile" className="content-section">
            <ScrollReveal>
              <h2>{t.sec_profile}</h2>
              {profileBoxes.length > 0 ? (
                <div className="profile-container">
                  {profileBoxes.map((box, boxIndex) => (
                    <ScrollReveal
                      key={box.id || boxIndex}
                      delay={boxIndex * 0.1}
                    >
                      <div className="profile-box">
                        <h3>{box.title}</h3>
                        <ul className="profile-list">
                          {(Array.isArray(box.items) ? box.items : []).map(
                            (it, i) => (
                              <li key={i}>
                                <span className="label">{it.label}</span>
                                <span className="value">{it.value}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    </ScrollReveal>
                  ))}
                </div>
              ) : (
                <NoDataDisplay section="PROFILE" />
              )}
            </ScrollReveal>
          </section>

          {/* 03. CERTIFICATES */}
          <section id="certificates" className="content-section">
            <ScrollReveal>
              <h2>{t.sec_cert}</h2>
              {[
                { id: "lang-certs", title: t.cat_lang, list: dbLangCerts },
                { id: "tech-certs", title: t.cat_tech, list: dbTechCerts },
                {
                  id: "other-certs",
                  title:
                    currentLang === "vi"
                      ? "Chứng Chỉ Khác"
                      : currentLang === "jp"
                      ? "その他の証明書"
                      : "Other Certificates",
                  list: dbOtherCerts,
                },
              ].map((cat, idx) => (
                <div key={cat.id} className={idx > 0 ? "mt-10" : ""}>
                  <h3 className="carousel-title">{cat.title}</h3>
                  <div className="carousel-wrapper">
                    <button
                      type="button"
                      aria-label={`Scroll ${cat.title} left`}
                      className="nav-btn prev-btn"
                      onClick={() => scrollCarousel(cat.id, -1)}
                    >
                      &#10094;
                    </button>
                    <div className="carousel-container" id={cat.id}>
                      {cat.list.length > 0 ? (
                        cat.list.map((post) => (
                          <Link
                            key={post.id}
                            href={`/blog/${post.id}`}
                            className="card no-underline"
                          >
                            <img
                              src={getCoverImage(post.images)}
                              alt={getTitle(post)}
                              loading="lazy"
                            />
                            <div className="card-info">
                              <h4>{getTitle(post)}</h4>
                              <p className="text-[#00ff41] text-xs mt-1">
                                &gt;&gt; VIEW CERT
                              </p>
                            </div>
                          </Link>
                        ))
                      ) : (
                        <NoDataDisplay section="CERTS" />
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Scroll ${cat.title} right`}
                      className="nav-btn next-btn"
                      onClick={() => scrollCarousel(cat.id, 1)}
                    >
                      &#10095;
                    </button>
                  </div>
                </div>
              ))}
            </ScrollReveal>
          </section>

          {/* 04. CAREER */}
          <section id="career" className="content-section">
            <ScrollReveal>
              <h2>{t.sec_career}</h2>
              {careerText ? (
                <p style={{ whiteSpace: "pre-line" }}>{careerText}</p>
              ) : (
                <NoDataDisplay section="CAREER" />
              )}
            </ScrollReveal>
          </section>

          {/* 05. ACHIEVEMENTS */}
          <section id="achievements" className="content-section">
            <ScrollReveal>
              <h2>{t.sec_achievements}</h2>
              <p style={{ marginBottom: "20px", color: "#bbb" }}>
                {t.achievements_desc}
              </p>
              <div className="carousel-wrapper">
                <button
                  type="button"
                  aria-label="Scroll achievements left"
                  className="nav-btn prev-btn"
                  onClick={() => scrollCarousel("achievements-list", -1)}
                >
                  &#10094;
                </button>
                <div className="carousel-container" id="achievements-list">
                  {dbAchievements.length > 0 ? (
                    dbAchievements.map((post) => (
                      <Link
                        key={post.id}
                        href={`/blog/${post.id}`}
                        className="card no-underline"
                      >
                        <img
                          src={getCoverImage(post.images)}
                          alt={getTitle(post)}
                          loading="lazy"
                        />
                        <div className="card-info">
                          <h4>{getTitle(post)}</h4>
                          <p className="text-[#00ff41] text-xs mt-1">
                            &gt;&gt; VIEW ITEM
                          </p>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <NoDataDisplay section="ACHIEVEMENTS" />
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Scroll achievements right"
                  className="nav-btn next-btn"
                  onClick={() => scrollCarousel("achievements-list", 1)}
                >
                  &#10095;
                </button>
              </div>
            </ScrollReveal>
          </section>

          {/* 06. SKILLS */}
          <section id="skills" className="content-section">
            <ScrollReveal>
              <h2>{t.sec_skills}</h2>
              {skillsBoxes.length > 0 ? (
                <div className="profile-container">
                  {skillsBoxes.map((box, boxIndex) => (
                    <ScrollReveal
                      key={box.id || boxIndex}
                      delay={boxIndex * 0.1}
                    >
                      <div className="profile-box">
                        <h3>{box.title}</h3>
                        <ul className="profile-list">
                          {(Array.isArray(box.items) ? box.items : []).map(
                            (item, i) => (
                              <li key={i}>
                                <span className="label">{item.label}</span>
                                <span className="value">{item.value}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    </ScrollReveal>
                  ))}
                </div>
              ) : (
                <NoDataDisplay section="SKILLS" />
              )}
            </ScrollReveal>
          </section>

          {/* 07. EXPERIENCE */}
          <section id="experience" className="content-section">
            <ScrollReveal>
              <h2>{t.sec_exp}</h2>
              {experienceData.length > 0 ? (
                <div className="border-l-2 border-[#00ff41] pl-6 ml-4">
                  {experienceData.map((group, gIdx) => (
                    <div key={group.id || gIdx} className="mb-10">
                      <h3 className="text-[#00ff41] mb-5 text-2xl font-bold uppercase inline-block border-b border-[#00ff41] pb-1">
                        {group.title}
                      </h3>
                      {(Array.isArray(group.items) ? group.items : []).map(
                        (item, i) => (
                          <ScrollReveal key={item.id || i} delay={i * 0.1}>
                            <div className="relative mb-8">
                              <div className="absolute -left-[33px] top-1 w-4 h-4 bg-black border-2 border-[#00ff41]" />
                              <div className="bg-[#111] border border-[#333] p-5 hover:border-[#00ff41] transition-colors">
                                <div className="flex flex-wrap justify-between items-center mb-3 pb-2 border-b border-[#333]">
                                  <span className="text-xl font-bold text-white">
                                    {item.role}
                                  </span>
                                  <span className="bg-[#00ff41]/20 text-[#00ff41] px-3 py-1 text-sm">
                                    {item.time}
                                  </span>
                                </div>
                                <ul className="pl-5 text-gray-400 list-disc">
                                  {(Array.isArray(item.details)
                                    ? item.details
                                    : []
                                  ).map((l, idx) => (
                                    <li key={idx} className="mb-1">
                                      {l}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </ScrollReveal>
                        )
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <NoDataDisplay section="EXPERIENCE" />
              )}
            </ScrollReveal>
          </section>

          {/* 08. PROJECTS */}
          <section id="projects" className="content-section">
            <ScrollReveal>
              <h2>{t.sec_proj}</h2>
              <div className="mb-8 border border-[#00ff41] p-4 bg-[#050505] flex flex-wrap gap-4 justify-end items-center shadow-[0_0_10px_rgba(0,255,65,0.2)]">
                <button
                  type="button"
                  onClick={() =>
                    setProjSort((prev) =>
                      prev === "newest" ? "oldest" : "newest"
                    )
                  }
                  className="flex items-center gap-2 text-[#00ff41] hover:text-white transition-colors text-sm font-mono border-b border-transparent hover:border-[#00ff41] cursor-pointer"
                >
                  <span>{projSort === "newest" ? "▼" : "▲"}</span>
                  <span>
                    SORT: {projSort === "newest" ? "LATEST" : "OLDEST"}
                  </span>
                </button>
              </div>

              {[
                {
                  title: t.cat_uni_proj,
                  data: dbUniProjects,
                  id: "uni-projects",
                },
                {
                  title: t.cat_personal_proj,
                  data: dbPersonalProjects,
                  id: "personal-projects",
                },
              ].map((cat) => {
                const sorted = sortProjects(cat.data);
                return (
                  <div key={cat.id} className="mb-14 last:mb-0">
                    <h3 className="carousel-title">
                      {cat.title}{" "}
                      <span className="text-sm opacity-60">
                        ({sorted.length})
                      </span>
                    </h3>
                    <div className="carousel-wrapper">
                      <button
                        type="button"
                        aria-label={`Scroll ${cat.title} left`}
                        className="nav-btn prev-btn"
                        onClick={() => scrollCarousel(cat.id, -1)}
                      >
                        &#10094;
                      </button>
                      <div className="carousel-container" id={cat.id}>
                        {sorted.length > 0 ? (
                          sorted.map((post) => (
                            <Link
                              key={post.id}
                              href={`/blog/${post.id}`}
                              className="card no-underline"
                            >
                              <div className="relative h-40 w-full overflow-hidden border-b border-[#00ff41]">
                                <img
                                  src={getCoverImage(post.images)}
                                  alt={getTitle(post)}
                                  loading="lazy"
                                  style={{
                                    height: "100%",
                                    width: "100%",
                                    objectFit: "cover",
                                  }}
                                />
                              </div>
                              <div className="card-info">
                                <h4 className="text-xl text-white truncate">
                                  {getTitle(post)}
                                </h4>
                                <div className="flex justify-between items-center mt-2 border-t border-[#333] pt-2">
                                  <span className="text-gray-500 text-xs">
                                    {formatDateStable(
                                      post.createdAt,
                                      currentLang
                                    )}
                                  </span>
                                  <p className="text-[#00ff41] text-xs">
                                    &gt;&gt; READ
                                  </p>
                                </div>
                              </div>
                            </Link>
                          ))
                        ) : (
                          <NoDataDisplay section="PROJECTS" />
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={`Scroll ${cat.title} right`}
                        className="nav-btn next-btn"
                        onClick={() => scrollCarousel(cat.id, 1)}
                      >
                        &#10095;
                      </button>
                    </div>
                  </div>
                );
              })}
            </ScrollReveal>
          </section>

          {/* 09. BLOG (6 latest posts matching sakura-portfolio) */}
          <section id="blog" className="content-section">
            <ScrollReveal>
              <div className="flex justify-between items-end mb-5 flex-wrap gap-3">
                <h2>{t.sec_blog}</h2>
                <Link
                  href="/blog"
                  className="text-[#00ff41] text-xl hover:underline"
                >
                  View All &gt;&gt;&gt;
                </Link>
              </div>
              <div className="carousel-wrapper">
                <button
                  type="button"
                  aria-label="Scroll blog posts left"
                  className="nav-btn prev-btn"
                  onClick={() => scrollCarousel("blog-posts", -1)}
                >
                  &#10094;
                </button>
                <div className="carousel-container" id="blog-posts">
                  {latestPosts.length > 0 ? (
                    latestPosts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/blog/${post.id}`}
                        className="card no-underline"
                        style={{ minWidth: "300px" }}
                      >
                        <img
                          src={getCoverImage(post.images)}
                          alt={getTitle(post)}
                          loading="lazy"
                        />
                        <div className="card-info">
                          <h4>{getTitle(post)}</h4>
                          <p className="text-sm text-gray-400 my-2">
                            {formatDateStable(post.createdAt, currentLang)}
                          </p>
                          <p className="text-[#00ff41] text-xs">
                            &gt;&gt; ACCESS LOG
                          </p>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <NoDataDisplay section="BLOG" />
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Scroll blog posts right"
                  className="nav-btn next-btn"
                  onClick={() => scrollCarousel("blog-posts", 1)}
                >
                  &#10095;
                </button>
              </div>
            </ScrollReveal>
          </section>

          {/* 10. GALLERY */}
          <section id="gallery" className="content-section">
            <ScrollReveal>
              <h2>{t.sec_gallery}</h2>
              <h3 className="carousel-title">{t.cat_it_event}</h3>
              <div className="carousel-wrapper">
                <button
                  type="button"
                  aria-label="Scroll IT events left"
                  className="nav-btn prev-btn"
                  onClick={() => scrollCarousel("it-gallery", -1)}
                >
                  &#10094;
                </button>
                <div className="carousel-container" id="it-gallery">
                  {dbItEvents.length > 0 ? (
                    dbItEvents.map((post) => (
                      <Link
                        key={post.id}
                        href={`/blog/${post.id}`}
                        className="card no-underline"
                      >
                        <img
                          src={getCoverImage(post.images)}
                          alt={getTitle(post)}
                          loading="lazy"
                        />
                        <div className="card-info">
                          <h4>{getTitle(post)}</h4>
                          <p className="text-[#00ff41] text-xs mt-1">
                            &gt;&gt; VIEW ALBUM
                          </p>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <NoDataDisplay section="EVENTS" />
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Scroll IT events right"
                  className="nav-btn next-btn"
                  onClick={() => scrollCarousel("it-gallery", 1)}
                >
                  &#10095;
                </button>
              </div>

              <h3 className="carousel-title mt-10">
                {currentLang === "vi"
                  ? "Sự Kiện Khác"
                  : currentLang === "jp"
                  ? "その他のイベント"
                  : "Other Events"}
              </h3>
              <div className="carousel-wrapper">
                <button
                  type="button"
                  aria-label="Scroll other events left"
                  className="nav-btn prev-btn"
                  onClick={() => scrollCarousel("other-gallery", -1)}
                >
                  &#10094;
                </button>
                <div className="carousel-container" id="other-gallery">
                  {dbOtherEvents.length > 0 ? (
                    dbOtherEvents.map((post) => (
                      <Link
                        key={post.id}
                        href={`/blog/${post.id}`}
                        className="card no-underline"
                      >
                        <img
                          src={getCoverImage(post.images)}
                          alt={getTitle(post)}
                          loading="lazy"
                        />
                        <div className="card-info">
                          <h4>{getTitle(post)}</h4>
                          <p className="text-[#00ff41] text-xs mt-1">
                            &gt;&gt; VIEW ALBUM
                          </p>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <NoDataDisplay section="EVENTS" />
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Scroll other events right"
                  className="nav-btn next-btn"
                  onClick={() => scrollCarousel("other-gallery", 1)}
                >
                  &#10095;
                </button>
              </div>
            </ScrollReveal>
          </section>

          {/* 11. CONTACT */}
          <section
            id="contact"
            className="content-section"
            style={{ marginBottom: 100 }}
          >
            <ScrollReveal>
              <h2>{t.sec_contact}</h2>
              <div className="text-center mb-10">
                <p className="font-mono text-[#00ff41] text-sm md:text-base animate-pulse">
                  {currentLang === "vi"
                    ? ">> THIẾT LẬP KẾT NỐI AN TOÀN..."
                    : currentLang === "jp"
                    ? ">> 安全な接続を確立中..."
                    : ">> ESTABLISHING_SECURE_CONNECTION..."}
                </p>
                <p className="text-gray-500 text-xs mt-2">
                  {currentLang === "vi"
                    ? "[ Hãy cùng tạo ra những điều tuyệt vời! ]"
                    : currentLang === "jp"
                    ? "[ 一緒に素晴らしいものを作りましょう！ ]"
                    : "[ Let's create something beautiful together! ]"}
                </p>
              </div>

              {contactBoxes.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-6xl mx-auto">
                  {contactBoxes.map((box, boxIdx) => (
                    <div
                      key={box.id || boxIdx}
                      className="border border-[#00ff41] bg-[#050505] p-10 relative group hover:shadow-[0_0_20px_rgba(0,255,65,0.3)] transition-all duration-300"
                    >
                      <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#00ff41]" />
                      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#00ff41]" />
                      <h3 className="text-2xl font-bold text-[#00ff41] border-b border-[#00ff41] pb-4 mb-6 uppercase tracking-widest flex items-center gap-3">
                        <span className="text-sm opacity-50">
                          0x
                          {box.id
                            ? box.id.substring(0, 2)
                            : String(boxIdx + 1).padStart(2, "0")}
                        </span>{" "}
                        {box.title}
                      </h3>
                      <div className="flex flex-col gap-6 font-mono text-lg">
                        {(Array.isArray(box.items) ? box.items : []).map(
                          (item, idx) => (
                            <div
                              key={idx}
                              className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-[#00ff41]/20 pb-4 last:border-0"
                            >
                              <span className="text-gray-500 font-bold text-sm uppercase mb-2 sm:mb-0 min-w-[120px]">
                                {item.label}_
                              </span>
                              <div className="text-right">
                                {renderContactValue(item.value)}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <NoDataDisplay section="CONTACT" />
              )}

              <div className="mt-10 text-center flex flex-wrap justify-center gap-4">
                <Link href="/guestbook" className="btn">
                  &gt;{" "}
                  {currentLang === "vi"
                    ? "KÝ SỔ LƯU BÚT (7x10)"
                    : currentLang === "jp"
                    ? "掲示板に書き込む (7x10)"
                    : "SIGN_GUESTBOOK_BOARD"}
                </Link>
                <Link href="/faq" className="btn">
                  &gt;{" "}
                  {currentLang === "vi"
                    ? "GỬI EMAIL / FAQ"
                    : currentLang === "jp"
                    ? "メール送信 / FAQ"
                    : "SEND_DIRECT_EMAIL"}
                </Link>
              </div>
            </ScrollReveal>
          </section>
        </div>
      </div>

      <AiChatBox currentLang={currentLang} />
    </main>
  );
}
