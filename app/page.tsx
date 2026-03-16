"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useEffect } from "react"; 
import Link from "next/link"; 
import Image from "next/image";

import MatrixRain from "@/components/MatrixRain"; 
import TopNav from "@/components/TopNav";
import AiChatBox from "@/components/AiChatBox";
import ScrollReveal from "@/components/ScrollReveal";
import TypewriterText from "@/components/TypewriterText";

import { translations, Lang } from "@/lib/data"; 
import { getAllPosts, getPostsByTag, getSectionContent } from "@/lib/actions";

// --- DỮ LIỆU TÊN ---
const MY_NAMES = {
    vi: "Vũ Trí Dũng",
    en: "David Miller",
    jp: "明菜青い" 
};

// --- LOGS KHỞI ĐỘNG ---
const SYSTEM_LOGS = [
    "INITIALIZING_CONNECTION...",
    "BYPASSING_FIREWALL_LAYER_1...",
    "INJECTING_PAYLOAD...",
    "DECRYPTING_USER_DATA...",
    "ACCESSING_MAINFRAME...",
    "FETCHING_PROJECT_REPOSITORIES...",
    "SYSTEM_BREACH_DETECTED...",
    "ROOT_ACCESS_GRANTED."
];

// --- TYPES ---
type Post = { id: string; title: string; images: string; createdAt: Date | string; tag?: string; language?: string; content?: string; };
type SectionData = { contentEn: string; contentVi: string; contentJp: string; };
type BoxItem = { label: string; value: string; };
type SectionBox = { id: string; title: string; items: BoxItem[]; };
type HeroData = { fullName: string; nickName1: string; nickName2: string; avatarUrl: string; greeting: string; description: string; typewriter: string; };
type ConfigData = { resumeUrl: string; isOpenForWork: boolean; };
interface ExpItem { id: string; time: string; role: string; details: string[]; }
interface ExpGroup { id: string; title: string; items: ExpItem[]; }

const NoDataDisplay = ({ section }: { section: string }) => (
    <div className="w-full border border-dashed border-[#333] p-6 bg-[#111] text-center flex flex-col items-center justify-center gap-2">
        <span className="text-3xl">🚫</span>
        <h4 className="text-gray-500 font-bold uppercase tracking-widest text-sm">[SYSTEM_ERROR]: NO_DATA_FOUND</h4>
        <p className="text-gray-600 text-xs font-mono">Target: {section.toUpperCase()} table is empty.</p>
    </div>
);

export default function HackerHome() {
  const [currentLang, setCurrentLang] = useState<Lang>("en");
  const [isLoading, setIsLoading] = useState(true);
  const [logs, setLogs] = useState<string[]>([]);
  const [showAccessGranted, setShowAccessGranted] = useState(false);

  const [dbUniProjects, setDbUniProjects] = useState<Post[]>([]);
  const [dbPersonalProjects, setDbPersonalProjects] = useState<Post[]>([]);
  const [dbItEvents, setDbItEvents] = useState<Post[]>([]);
  const [dbOtherEvents, setDbOtherEvents] = useState<Post[]>([]);
  const [dbLangCerts, setDbLangCerts] = useState<Post[]>([]);
  const [dbTechCerts, setDbTechCerts] = useState<Post[]>([]);
  const [dbOtherCerts, setDbOtherCerts] = useState<Post[]>([]);
  const [latestPosts, setLatestPosts] = useState<Post[]>([]);
  const [dbAchievements, setDbAchievements] = useState<Post[]>([]);
  const [dynamicSections, setDynamicSections] = useState<Record<string, SectionData>>({});
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [globalConfig, setGlobalConfig] = useState<any>(null);

  const [projLang, setProjLang] = useState<string>("ALL");
  const [projSort, setProjSort] = useState<"newest" | "oldest">("newest");

  const t = translations[currentLang]; 

  useEffect(() => {
    const savedLang = localStorage.getItem("sakura_lang") as Lang;
    if (savedLang && ['en', 'vi', 'jp'].includes(savedLang)) setCurrentLang(savedLang);

    Promise.all([
        getPostsByTag("uni_projects").then(d => setDbUniProjects(d as unknown as Post[])),
        getPostsByTag("personal_projects").then(d => setDbPersonalProjects(d as unknown as Post[])),
        getPostsByTag("it_events").then(d => setDbItEvents(d as unknown as Post[])),
        getPostsByTag("other_events").then(d => setDbOtherEvents(d as unknown as Post[])),
        getPostsByTag("lang_certs").then(d => setDbLangCerts(d as unknown as Post[])),
        getPostsByTag("tech_certs").then(d => setDbTechCerts(d as unknown as Post[])),
        getPostsByTag("other_certs").then(d => setDbOtherCerts(d as unknown as Post[])),
        getPostsByTag("achievements").then(d => setDbAchievements(d as unknown as Post[])),
        getAllPosts().then(d => d && setLatestPosts(d.slice(0, 3) as unknown as Post[])),
        Promise.all(["about", "career", "skills", "profile", "experience", "contact", "hero", "global_config"].map(key => getSectionContent(key)))
        .then(results => {
            const secs: Record<string, SectionData> = {};
            ["about", "career", "skills", "profile", "experience", "contact", "hero", "global_config"].forEach((key, i) => { if (results[i]) secs[key] = results[i] as unknown as SectionData; });
            setDynamicSections(secs);
            if (secs.global_config) try { setGlobalConfig(JSON.parse(secs.global_config.contentEn)); } catch { /* ignore */ }
        })
    ]);

    let logIndex = 0;
    const interval = setInterval(() => {
        if (logIndex < SYSTEM_LOGS.length) {
            setLogs(prev => [...prev, SYSTEM_LOGS[logIndex]]);
            logIndex++;
        } else {
            clearInterval(interval);
            setShowAccessGranted(true);
            setTimeout(() => setIsLoading(false), 800); 
        }
    }, 150);

    return () => clearInterval(interval);
  }, []);

  const getTxt = (key: string) => { const d = dynamicSections[key]; if(!d) return null; return (currentLang==='en'?d.contentEn:(currentLang==='vi'?d.contentVi:d.contentJp)) || null; };
  const getJson = <T,>(key: string): T | null => { const d = dynamicSections[key]; if(!d) return null; try { return JSON.parse((currentLang==='en'?d.contentEn:(currentLang==='vi'?d.contentVi:d.contentJp))); } catch { return null; } };
  
  const hero = (() => {
      const d = getJson<HeroData>('hero');
      return d || { fullName: "Vu Tri Dung", nickName1: "David Miller", nickName2: "Akina Aoi", avatarUrl: "/pictures/VuTriDung.jpg", greeting: "Hi, I am", description: "Loading...", typewriter: "[]" };
  })();

  let typewriterWords = ["Developer", "Hacker", "Security"]; 
  try { if (hero.typewriter) typewriterWords = JSON.parse(hero.typewriter);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {}
  
  const currentMainName = MY_NAMES[currentLang]; 
  const subNames = [ { lang: 'vi', label: 'VN', val: MY_NAMES.vi }, { lang: 'en', label: 'GB', val: MY_NAMES.en }, { lang: 'jp', label: 'JP', val: MY_NAMES.jp } ].filter(n => n.val !== currentMainName);

  const getCoverImage = (jsonString: string) => { try { const arr = JSON.parse(jsonString); return arr.length > 0 ? arr[0] : "https://placehold.co/600x400/000/00ff41?text=No+Image"; } catch { return "https://placehold.co/600x400/000/00ff41?text=Error"; } };
  const scrollCarousel = (id: string, direction: number) => { const container = document.getElementById(id); if (container) container.scrollBy({ left: direction * 300, behavior: 'smooth' }); };

  // --- FIX LỖI "IS NOT DEFINED" BẰNG CÁCH KHAI BÁO CÁC BIẾN NÀY ---
  const profileBoxes = getJson<SectionBox[]>('profile');
  const contactBoxes = getJson<SectionBox[]>('contact');
  const experienceData = getJson<ExpGroup[]>('experience');
  const skillsBoxes = getJson<SectionBox[]>('skills');
  const aboutText = getTxt('about');
  const careerText = getTxt('career');

  const filterProjects = (projects: Post[]) => {
      let res = [...projects];
      if (projLang !== "ALL") res = res.filter(p => p.language?.toLowerCase() === projLang.toLowerCase());
      res.sort((a, b) => { const tA = new Date(a.createdAt).getTime(); const tB = new Date(b.createdAt).getTime(); return projSort === "newest" ? tB - tA : tA - tB; });
      return res;
  };

  return (
    <>
      <main className="min-h-screen font-mono text-[#e0e0e0] relative bg-black">
          <div style={{position: 'fixed', inset: 0, zIndex: 0, opacity: 0.4}}><MatrixRain /></div>
          
          <TopNav t={t} currentLang={currentLang} setCurrentLang={(l) => {setCurrentLang(l); localStorage.setItem("sakura_lang", l);}} resumeUrl={globalConfig?.resumeUrl} />
          
          {isLoading ? (
              <div style={{ position: 'fixed', inset: 0, backgroundColor: '#000', zIndex: 9999, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
                  <div className="scanline"></div>
                  <div style={{width: '100%', maxWidth: '600px', border: '1px solid #00ff41', padding: '20px', backgroundColor: 'rgba(0, 20, 0, 0.9)', boxShadow: '0 0 20px rgba(0, 255, 65, 0.2)'}}>
                      <div style={{borderBottom: '1px solid #00ff41', marginBottom: '10px', paddingBottom: '5px', display: 'flex', justifyContent: 'space-between', color: '#00ff41', fontSize: '18px'}}>
                          <span>root@system:~# ./init_portfolio.sh</span><span>v2.0.26</span>
                      </div>
                      <div style={{height: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '5px', color: '#00ff41', fontSize: '20px'}}>
                          {logs.map((log, index) => (<div key={index} style={{opacity: 0.8}}><span style={{color: '#008f11', marginRight: '10px'}}>[SYSTEM]</span>{`> ${log}`}</div>))}
                          {!showAccessGranted && <div style={{color: '#00ff41'}}>&gt; <span className="cursor-blink">_</span></div>}
                      </div>
                      {showAccessGranted && <div style={{marginTop: '20px', borderTop: '1px dashed #00ff41', paddingTop: '15px', textAlign: 'center', fontSize: '40px', fontWeight: 'bold', color: '#00ff41'}} className="glitch-text">ACCESS GRANTED</div>}
                  </div>
              </div>
          ) : (
              <div className="relative z-10">
                  {/* --- HERO SECTION --- */}
                  <section id="home" className="hero">
                      <div className="hero-text">
                          <h3 className="text-[#00ff41] text-2xl mb-2">&gt; {hero.greeting}</h3>
                          <h1><span className="highlight">{hero.fullName}</span></h1>
                          <div className="alt-names">
                              <p><span className="sub-label">{t.lbl_en_name}</span> <span className="sub-value">{hero.nickName1}</span></p>
                              <p><span className="sub-label">{t.lbl_jp_name}</span> <span className="sub-value">{hero.nickName2}</span></p>
                          </div>
                          {globalConfig?.isOpenForWork && <div className="mb-4 inline-flex items-center gap-2 border border-[#00ff41] px-3 py-1 bg-[#00ff41]/10"><span className="w-2 h-2 bg-[#00ff41] animate-pulse"></span><span className="text-xs text-[#00ff41] font-bold uppercase tracking-wider">{currentLang === 'vi' ? 'ĐANG TÌM VIỆC' : (currentLang === 'jp' ? '求職中' : 'OPEN FOR WORK')}</span></div>}
                          <h2 style={{ fontSize: '1.8rem', color: '#bbb', marginBottom: '15px' }}>
                              {t.hero_iam} <TypewriterText words={typewriterWords} />
                          </h2>
                          <p className="description">{hero.description}</p>
                          <div className="btn-group">
                              <a href="#projects" className="btn btn-primary">{t.btn_view_project}</a>
                              <a href="#contact" className="btn">{t.btn_contact}</a>
                              <Link href="/faq" className="btn text-[#00ff41] border-[#00ff41] hover:bg-[#00ff41] hover:text-black">FAQ_HELP</Link>
                          </div>
                      </div>
                      <div className="hero-img-large relative border-4 border-[#00ff41]">
                          <Image src={hero.avatarUrl || "/pictures/VuTriDung.jpg"} alt={hero.fullName} fill sizes="(max-width: 900px) 250px, 300px" quality={75} priority fetchPriority="high" className="object-cover grayscale hover:grayscale-0 transition-all duration-500" />
                      </div>
                  </section>

                  <div className="max-w-[1200px] mx-auto px-5">
                      
                      <section id="about" className="content-section">
                        <ScrollReveal><h2>{t.sec_about}</h2>{aboutText ? <p style={{whiteSpace: 'pre-line'}}>{aboutText}</p> : <NoDataDisplay section="ABOUT ME" />}</ScrollReveal>
                      </section>

                      <section id="profile" className="content-section">
                        <ScrollReveal>
                          <h2>{t.sec_profile}</h2>
                          {profileBoxes && profileBoxes.length > 0 ? (
                              <div className="profile-container">
                                  {profileBoxes.map((box, boxIndex) => (
                                      <ScrollReveal key={box.id} delay={boxIndex * 0.1}>
                                        <div className="profile-box">
                                            <h3>{box.title}</h3>
                                            <ul className="profile-list">
                                                {box.items.map((it, i) => (<li key={i}><span className="label">{it.label}</span><span className="value">{it.value}</span></li>))}
                                            </ul>
                                        </div>
                                      </ScrollReveal>
                                  ))}
                              </div>
                          ) : <NoDataDisplay section="PROFILE" />}
                        </ScrollReveal>
                      </section>

                      <section id="certificates" className="content-section">
                        <ScrollReveal>
                          <h2>{t.sec_cert}</h2>
                          <h3 className="carousel-title">{t.cat_lang}</h3><div className="carousel-wrapper"><button className="nav-btn prev-btn" onClick={() => scrollCarousel('lang-certs', -1)}>&#10094;</button><div className="carousel-container" id="lang-certs">{dbLangCerts.length > 0 ? (dbLangCerts.map((post) => (<Link key={post.id} href={`/blog/${post.id}`} className="card block text-decoration-none"><img src={getCoverImage(post.images)} alt={post.title} loading="lazy" /><div className="card-info"><h4>{post.title}</h4><p className="text-[#00ff41] text-xs mt-1">&gt;&gt; VIEW CERT</p></div></Link>))) : <NoDataDisplay section="CERTS" />}</div><button className="nav-btn next-btn" onClick={() => scrollCarousel('lang-certs', 1)}>&#10095;</button></div>
                          <h3 className="carousel-title mt-10">{t.cat_tech}</h3><div className="carousel-wrapper"><button className="nav-btn prev-btn" onClick={() => scrollCarousel('tech-certs', -1)}>&#10094;</button><div className="carousel-container" id="tech-certs">{dbTechCerts.length > 0 ? (dbTechCerts.map((post) => (<Link key={post.id} href={`/blog/${post.id}`} className="card block text-decoration-none"><img src={getCoverImage(post.images)} alt={post.title} loading="lazy" /><div className="card-info"><h4>{post.title}</h4><p className="text-[#00ff41] text-xs mt-1">&gt;&gt; VIEW CERT</p></div></Link>))) : <NoDataDisplay section="CERTS" />}</div><button className="nav-btn next-btn" onClick={() => scrollCarousel('tech-certs', 1)}>&#10095;</button></div>
                          <h3 className="carousel-title mt-10">{currentLang === 'vi' ? 'CHỨNG CHỈ KHÁC' : (currentLang === 'jp' ? 'その他の証明書' : 'OTHER CERTS')}</h3><div className="carousel-wrapper"><button className="nav-btn prev-btn" onClick={() => scrollCarousel('other-certs', -1)}>&#10094;</button><div className="carousel-container" id="other-certs">{dbOtherCerts.length > 0 ? (dbOtherCerts.map((post) => (<Link key={post.id} href={`/blog/${post.id}`} className="card block text-decoration-none"><img src={getCoverImage(post.images)} alt={post.title} loading="lazy" /><div className="card-info"><h4>{post.title}</h4><p className="text-[#00ff41] text-xs mt-1">&gt;&gt; VIEW CERT</p></div></Link>))) : <NoDataDisplay section="CERTS" />}</div><button className="nav-btn next-btn" onClick={() => scrollCarousel('other-certs', 1)}>&#10095;</button></div>
                        </ScrollReveal>
                      </section>

                      <section id="career" className="content-section">
                        <ScrollReveal><h2>{t.sec_career}</h2>{careerText ? <p style={{whiteSpace: 'pre-line'}}>{careerText}</p> : <NoDataDisplay section="CAREER" />}</ScrollReveal>
                      </section>

                      <section id="achievements" className="content-section">
                        <ScrollReveal>
                          <h2>{t.sec_achievements}</h2><p style={{marginBottom: '20px', color: '#bbb'}}>{t.achievements_desc}</p>
                          <div className="carousel-wrapper"><button className="nav-btn prev-btn" onClick={() => scrollCarousel('achievements-list', -1)}>&#10094;</button><div className="carousel-container" id="achievements-list">{dbAchievements.length > 0 ? (dbAchievements.map((post) => (<Link key={post.id} href={`/blog/${post.id}`} className="card block text-decoration-none"><img src={getCoverImage(post.images)} alt={post.title} loading="lazy" /><div className="card-info"><h4>{post.title}</h4><p className="text-[#00ff41] text-xs mt-1">&gt;&gt; VIEW ITEM</p></div></Link>))) : <NoDataDisplay section="ACHIEVEMENTS" />}</div><button className="nav-btn next-btn" onClick={() => scrollCarousel('achievements-list', 1)}>&#10095;</button></div>
                        </ScrollReveal>
                      </section>

                      <section id="skills" className="content-section">
                        <ScrollReveal>
                          <h2>{t.sec_skills}</h2>
                          {skillsBoxes && skillsBoxes.length > 0 ? (<div className="profile-container">{skillsBoxes.map((box, boxIndex) => (<ScrollReveal key={box.id} delay={boxIndex * 0.1}><div className="profile-box"><h3>{box.title}</h3><ul className="profile-list">{box.items.map((item, i) => (<li key={i}><span className="label">{item.label}</span><span className="value">{item.value}</span></li>))}</ul></div></ScrollReveal>))}</div>) : <NoDataDisplay section="SKILLS" />}
                        </ScrollReveal>
                      </section>

                      <section id="experience" className="content-section">
                        <ScrollReveal>
                          <h2>{t.sec_exp}</h2>
                          {experienceData && experienceData.length > 0 ? (
                              <div className="border-l-2 border-[#00ff41] pl-6 ml-4">
                                  {experienceData.map((group) => (
                                      <div key={group.id} className="mb-10">
                                          <h3 className="text-[#00ff41] mb-5 text-2xl font-bold uppercase inline-block border-b border-[#00ff41] pb-1">{group.title}</h3>
                                          {group.items.map((item, i) => (
                                              <ScrollReveal key={item.id} delay={i * 0.1}>
                                                <div className="relative mb-8">
                                                    <div className="absolute -left-[33px] top-1 w-4 h-4 bg-black border-2 border-[#00ff41]"></div>
                                                    <div className="bg-[#111] border border-[#333] p-5 hover:border-[#00ff41] transition-colors">
                                                        <div className="flex flex-wrap justify-between items-center mb-3 pb-2 border-b border-[#333]">
                                                            <span className="text-xl font-bold text-white">{item.role}</span>
                                                            <span className="bg-[#00ff41]/20 text-[#00ff41] px-3 py-1 text-sm">{item.time}</span>
                                                        </div>
                                                        <ul className="pl-5 text-gray-400 list-disc">{item.details.map((l, idx) => <li key={idx} className="mb-1">{l}</li>)}</ul>
                                                    </div>
                                                </div>
                                              </ScrollReveal>
                                          ))}
                                      </div>
                                  ))}
                              </div>
                          ) : <NoDataDisplay section="EXPERIENCE" />}
                        </ScrollReveal>
                      </section>

                      <section id="projects" className="content-section">
                        <ScrollReveal>
                          <h2>{t.sec_proj}</h2>
                          <div className="mb-8 border border-[#00ff41] p-4 bg-[#050505] flex flex-wrap gap-4 justify-between items-center shadow-[0_0_10px_rgba(0,255,65,0.2)]">
                              <div className="flex gap-4 items-center flex-wrap"><span className="text-[#00ff41] font-bold text-sm tracking-widest">&gt; FILTER_LANG:</span>{[{v: "ALL", l: "ALL"}, {v: "vi", l: "VI"}, {v: "en", l: "EN"}, {v: "jp", l: "JP"}].map(opt => (<button key={opt.v} onClick={() => setProjLang(opt.v)} className={`px-3 py-1 font-mono text-sm border border-[#00ff41] transition-all hover:shadow-[0_0_5px_#00ff41] ${projLang === opt.v ? 'bg-[#00ff41] text-black font-bold' : 'bg-transparent text-[#00ff41]'}`}>[{opt.l}]</button>))}</div>
                              <button onClick={() => setProjSort(prev => prev === "newest" ? "oldest" : "newest")} className="flex items-center gap-2 text-[#00ff41] hover:text-white transition-colors text-sm font-mono border-b border-transparent hover:border-[#00ff41]"><span>{projSort === "newest" ? "▼" : "▲"}</span><span>SORT: {projSort === "newest" ? "LATEST" : "OLDEST"}</span></button>
                          </div>

                          {[{ title: t.cat_uni_proj, data: dbUniProjects, id: 'uni-projects' }, { title: t.cat_personal_proj, data: dbPersonalProjects, id: 'personal-projects' }].map((cat, idx) => {
                              const filtered = filterProjects(cat.data);
                              return (
                                  <div key={idx} className="mb-14">
                                      <h3 className="carousel-title">{cat.title} <span className="text-sm opacity-60">({filtered.length})</span></h3>
                                      <div className="carousel-wrapper">
                                          <button className="nav-btn prev-btn" onClick={() => scrollCarousel(cat.id, -1)} >&#10094;</button>
                                          <div className="carousel-container" id={cat.id}>{filtered.length > 0 ? (filtered.map((post) => (
                                              <Link key={post.id} href={`/blog/${post.id}`} className="card block text-decoration-none">
                                                  <div className="relative h-40 w-full overflow-hidden border-b border-[#00ff41]">
                                                      <img src={getCoverImage(post.images)} alt={post.title} loading="lazy" style={{height: '100%', width: '100%', objectFit: 'cover'}} />
                                                      {post.language && <div className="absolute top-0 right-0 bg-black border-l border-b border-[#00ff41] px-2 py-1 text-[10px] text-[#00ff41] font-mono font-bold">{post.language.toUpperCase()}</div>}
                                                  </div>
                                                  <div className="card-info">
                                                      <h4 className="text-xl text-white truncate">{post.title}</h4>
                                                      <div className="flex justify-between items-center mt-2 border-t border-[#333] pt-2"><span className="text-gray-500 text-xs">{new Date(post.createdAt).toLocaleDateString()}</span><p className="text-[#00ff41] text-xs">&gt;&gt; READ</p></div>
                                                  </div>
                                              </Link>
                                          ))) : <NoDataDisplay section={`PROJECTS [${projLang}]`} />}</div>
                                          <button className="nav-btn next-btn" onClick={() => scrollCarousel(cat.id, 1)} >&#10095;</button>
                                      </div>
                                  </div>
                              );
                          })}
                        </ScrollReveal>
                      </section>

                      <section id="blog" className="content-section">
                        <ScrollReveal>
                          <div className="flex justify-between items-end mb-5"><h2>09. {t.nav_blog}</h2><Link href="/blog" className="text-[#00ff41] text-xl hover:underline">View All &gt;&gt;&gt;</Link></div>
                          <div className="carousel-wrapper"><div className="carousel-container">{latestPosts.length > 0 ? (latestPosts.map((post) => (<Link key={post.id} href={`/blog/${post.id}`} className="card block text-decoration-none" style={{minWidth: '300px'}}><img src={getCoverImage(post.images)} alt={post.title} loading="lazy" /><div className="card-info"><h4>{post.title}</h4><p className="text-sm text-gray-400 my-2">{new Date(post.createdAt).toLocaleDateString()}</p><p className="text-[#00ff41] text-xs">&gt;&gt; ACCESS LOG</p></div></Link>))) : <NoDataDisplay section="BLOG" />}</div></div>
                        </ScrollReveal>
                      </section>

                      <section id="gallery" className="content-section">
                        <ScrollReveal>
                          <h2>10. GALLERY</h2> 
                          <h3 className="carousel-title">{t.cat_it_event}</h3>
                          <div className="carousel-wrapper"><button className="nav-btn prev-btn" onClick={() => scrollCarousel('it-gallery', -1)} >&#10094;</button><div className="carousel-container" id="it-gallery">{dbItEvents.length > 0 ? (dbItEvents.map((post) => (<Link key={post.id} href={`/blog/${post.id}`} className="card block text-decoration-none"><img src={getCoverImage(post.images)} alt={post.title} loading="lazy" /><div className="card-info"><h4>{post.title}</h4><p className="text-[#00ff41] text-xs mt-1">&gt;&gt; VIEW ALBUM</p></div></Link>))) : <NoDataDisplay section="EVENTS" />}</div><button className="nav-btn next-btn" onClick={() => scrollCarousel('it-gallery', 1)} >&#10095;</button></div>
                          
                          <h3 className="carousel-title mt-10">{currentLang === 'vi' ? 'SỰ KIỆN KHÁC' : (currentLang === 'jp' ? 'その他のイベント' : 'OTHER EVENTS')}</h3>
                          <div className="carousel-wrapper"><button className="nav-btn prev-btn" onClick={() => scrollCarousel('other-gallery', -1)} >&#10094;</button><div className="carousel-container" id="other-gallery">{dbOtherEvents.length > 0 ? (dbOtherEvents.map((post) => (<Link key={post.id} href={`/blog/${post.id}`} className="card block text-decoration-none"><img src={getCoverImage(post.images)} alt={post.title} loading="lazy" /><div className="card-info"><h4>{post.title}</h4><p className="text-[#00ff41] text-xs mt-1">&gt;&gt; VIEW ALBUM</p></div></Link>))) : <NoDataDisplay section="EVENTS" />}</div><button className="nav-btn next-btn" onClick={() => scrollCarousel('other-gallery', 1)} >&#10095;</button></div>
                        </ScrollReveal>
                      </section>
                      
                      <section id="contact" className="content-section" style={{marginBottom: 100}}>
                        <ScrollReveal>
                          <h2>11. CONTACT</h2>
                          <div className="text-center mb-10"><p className="font-mono text-[#00ff41] text-sm md:text-base animate-pulse">{currentLang === 'vi' ? '>> THIẾT LẬP KẾT NỐI AN TOÀN...' : (currentLang === 'jp' ? '>> 安全な接続を確立中...' : '>> ESTABLISHING_SECURE_CONNECTION...')}</p><p className="text-gray-500 text-xs mt-2">{currentLang === 'vi' ? '[ Hãy cùng tạo ra những điều tuyệt vời! ]' : (currentLang === 'jp' ? '[ 一緒に素晴らしいものを作りましょう！ ]' : '[ Let\'s create something beautiful together! ]')}</p></div>
                          {contactBoxes && contactBoxes.length > 0 ? (<div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-6xl mx-auto">{contactBoxes.map((box) => (<div key={box.id} className="border border-[#00ff41] bg-[#050505] p-10 relative group hover:shadow-[0_0_20px_rgba(0,255,65,0.3)] transition-all duration-300"><div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#00ff41]"></div><div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#00ff41]"></div><h3 className="text-2xl font-bold text-[#00ff41] border-b border-[#00ff41] pb-4 mb-6 uppercase tracking-widest flex items-center gap-3"><span className="text-sm opacity-50">0x{box.id.substring(0,2)}</span> {box.title}</h3><div className="flex flex-col gap-6 font-mono text-lg">{box.items.map((item, idx) => { let content; const val = item.value; if (val.includes('@')) { content = (<a href={`mailto:${val}`} className="text-[#00ff41] hover:bg-[#00ff41] hover:text-black transition-colors px-2 py-1 inline-block break-all"><span className="opacity-50 mr-2">[MAIL]:</span>{val}</a>); } else if (val.startsWith('http')) { content = (<a href={val} target="_blank" rel="noopener noreferrer" className="text-[#00ff41] hover:underline decoration-dashed break-all px-2 py-1 inline-block"><span className="opacity-50 mr-2">[LINK]:</span>{val} ↗</a>); } else if (val.match(/^[0-9+ ]+$/) && val.length > 8) { content = (<a href={`tel:${val.replace(/\s/g, '')}`} className="text-[#00ff41] font-bold hover:bg-[#00ff41] hover:text-black px-2 py-1 inline-block transition-colors"><span className="opacity-50 mr-2">[CALL]:</span>{val}</a>); } else { content = <span className="text-gray-300 px-2 py-1"><span className="text-[#00ff41] opacity-50 mr-2">&gt;</span>{val}</span>; } 
                          return (<div key={idx} className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-[#00ff41]/20 pb-4 last:border-0"><span className="text-gray-500 font-bold text-sm uppercase mb-2 sm:mb-0 min-w-[120px]">{item.label}_</span><div className="text-right">{content}</div></div>); })}</div></div>))}</div>) : <NoDataDisplay section="CONTACT" />}
                        </ScrollReveal>
                      </section>
                  </div>
              </div>
          )}
          
          {!isLoading && <div style={{position: 'relative', zIndex: 99999}}><AiChatBox currentLang={currentLang}/></div>}
      </main>
    </>
  );
}