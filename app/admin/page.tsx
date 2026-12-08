"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import MatrixRain from "@/components/MatrixRain";
import {
  checkAdmin,
  logoutAdmin,
  getAdminSession,
  createPost,
  deletePost,
  getAllPosts,
  updatePost,
  getSectionContent,
  saveSectionContent,
  getAnalyticsData,
  getGuestbookEntries,
  deleteGuestbookEntry,
} from "@/lib/actions";
import { formatDateStable, formatDateTimeStable } from "@/lib/format";
import { parseJsonArray, parseJsonObject } from "@/lib/validation";
import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

// --- TYPES ---
interface Post {
  id: string;
  titleVi: string;
  titleEn: string;
  titleJp: string;
  tag: string | null;
  contentVi: string;
  contentEn: string;
  contentJp: string;
  images: string;
  createdAt: Date | string;
}

interface SectionBox {
  id: string;
  title: string;
  items: { label: string; value: string }[];
}

interface SectionData {
  contentEn: string;
  contentVi: string;
  contentJp: string;
}

interface HeroData {
  fullName: string;
  nickName1: string;
  nickName2: string;
  avatarUrl: string;
  greeting: string;
  description: string;
  typewriter: string;
}

interface ConfigData {
  resumeUrl: string;
  isOpenForWork: boolean;
}

interface ExpItem {
  id: string;
  time: string;
  role: string;
  details: string[];
}

interface ExpGroup {
  id: string;
  title: string;
  items: ExpItem[];
}

interface FaqItem {
  q: string;
  a: string;
}

interface AiProfile {
  roleName: string;
  tone: string;
  customStory: string;
  systemPromptOverride: string;
}

interface AiConfigData {
  hacker: AiProfile;
  sakura: AiProfile;
}

interface ChatLog {
  id: string;
  mode: string;
  message: string;
  response: string;
  createdAt: Date | string;
}

interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  icon: string;
  row: number;
  col: number;
  createdAt: string;
}

interface StatusBanner {
  text: string;
  type: "success" | "error" | "info";
}

const DEFAULT_HERO: HeroData = {
  fullName: "Vũ Trí Dũng",
  nickName1: "David Miller",
  nickName2: "Akina Aoi",
  avatarUrl: "",
  greeting: "Hi, I am",
  description: "",
  typewriter: '["Developer", "Student"]',
};

const DEFAULT_AI_CONFIG: AiConfigData = {
  hacker: {
    roleName: "System Administrator",
    tone: "Logical, Cool, Concise",
    customStory: "",
    systemPromptOverride: "",
  },
  sakura: {
    roleName: "Sakura Assistant",
    tone: "Friendly, Cute, Helpful",
    customStory: "",
    systemPromptOverride: "",
  },
};

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// --- UNIFIED HACKER STYLES ---
const s = {
  layout: {
    display: "flex",
    minHeight: "100vh",
    height: "100vh",
    overflow: "hidden",
    background: "#050505",
    color: "#e0e0e0",
  },
  sidebar: {
    width: "250px",
    flexShrink: 0,
    background: "linear-gradient(180deg, #001800 0%, #000000 100%)",
    color: "#00ff41",
    display: "flex",
    flexDirection: "column" as const,
    padding: "24px 18px",
    boxShadow: "4px 0 20px rgba(0, 255, 65, 0.15)",
    zIndex: 10,
    borderRight: "1px solid #00ff41",
  },
  mainContent: {
    flex: 1,
    overflowY: "auto" as const,
    padding: "32px 40px",
    color: "#e0e0e0",
    position: "relative" as const,
    zIndex: 5,
  },
  card: {
    background: "rgba(5, 10, 5, 0.96)",
    padding: "26px",
    borderRadius: "8px",
    boxShadow: "0 0 24px rgba(0, 255, 65, 0.08)",
    marginBottom: "28px",
    border: "1px solid #008f11",
  },
  title: {
    fontSize: "2rem",
    color: "#00ff41",
    fontWeight: 700,
    margin: 0,
    letterSpacing: "1px",
  },
  subTitle: {
    fontSize: "1.35rem",
    color: "#00ff41",
    fontWeight: "bold",
    marginBottom: "18px",
    borderLeft: "4px solid #00ff41",
    paddingLeft: "12px",
  },
  input: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: "4px",
    border: "1px solid #008f11",
    background: "#0a0a0a",
    outline: "none",
    marginBottom: "14px",
    fontSize: "1.05rem",
    color: "#00ff41",
  },
  label: {
    display: "block",
    marginBottom: "6px",
    fontWeight: "bold",
    color: "#00ff41",
    fontSize: "0.95rem",
    textTransform: "uppercase" as const,
    letterSpacing: "1px",
  },
  btnPrimary: {
    background: "#00ff41",
    color: "#000000",
    padding: "11px 22px",
    borderRadius: "4px",
    border: "1px solid #00ff41",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "1.1rem",
    boxShadow: "0 0 12px rgba(0, 255, 65, 0.35)",
  },
  btnSecondary: {
    background: "#050505",
    color: "#00ff41",
    border: "1px solid #00ff41",
    padding: "9px 18px",
    borderRadius: "4px",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "1rem",
  },
  btnDelete: {
    background: "#1a0000",
    color: "#ff4d4f",
    border: "1px solid #ff4d4f",
    padding: "6px 12px",
    borderRadius: "4px",
    cursor: "pointer",
    fontSize: "0.95rem",
    fontWeight: "bold",
  },
  btnDashed: {
    width: "100%",
    padding: "10px",
    border: "1px dashed #00ff41",
    background: "rgba(0, 255, 65, 0.04)",
    color: "#00ff41",
    borderRadius: "4px",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "1rem",
  },
  btnInlineAdd: {
    fontSize: "1rem",
    color: "#00ff41",
    background: "none",
    border: "none",
    cursor: "pointer",
    fontWeight: "bold",
    padding: "4px 0",
  },
  grid2: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: "24px",
  },
  grid3: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: "20px",
  },
  itemBox: {
    background: "#070c07",
    padding: "16px",
    borderRadius: "6px",
    marginBottom: "14px",
    border: "1px dashed #008f11",
  },
  navBtn: {
    width: "100%",
    padding: "11px 14px",
    marginBottom: "10px",
    borderRadius: "4px",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "1.1rem",
    textAlign: "left" as const,
  },
};

function bannerStyle(type: StatusBanner["type"]) {
  if (type === "error") {
    return {
      color: "#ff6b6b",
      border: "1px solid #ff4d4f",
      background: "rgba(120, 0, 0, 0.25)",
      padding: "10px 14px",
      borderRadius: "4px",
      marginBottom: "16px",
      fontWeight: "bold",
    };
  }
  if (type === "success") {
    return {
      color: "#00ff41",
      border: "1px solid #00ff41",
      background: "rgba(0, 255, 65, 0.1)",
      padding: "10px 14px",
      borderRadius: "4px",
      marginBottom: "16px",
      fontWeight: "bold",
    };
  }
  return {
    color: "#9ef0b5",
    border: "1px solid #008f11",
    background: "rgba(0, 143, 17, 0.15)",
    padding: "10px 14px",
    borderRadius: "4px",
    marginBottom: "16px",
  };
}

// --- SUB-COMPONENTS (Immutable state updates) ---
function BoxEditor({
  lang,
  data,
  onUpdate,
  titleLabel,
}: {
  lang: string;
  data: SectionBox[];
  onUpdate: (d: SectionBox[]) => void;
  titleLabel: string;
}) {
  return (
    <div style={s.card}>
      <h3 style={s.subTitle}>
        {titleLabel} ({lang.toUpperCase()})
      </h3>
      {data.map((box, bIdx) => (
        <div key={box.id || bIdx} style={s.itemBox}>
          <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
            <input
              value={box.title}
              onChange={(e) =>
                onUpdate(
                  data.map((b, i) =>
                    i === bIdx ? { ...b, title: e.target.value } : b
                  )
                )
              }
              style={{ ...s.input, fontWeight: "bold", marginBottom: 0 }}
              placeholder="Group Title"
            />
            <button
              type="button"
              onClick={() => onUpdate(data.filter((_, i) => i !== bIdx))}
              style={s.btnDelete}
            >
              DEL
            </button>
          </div>
          {(Array.isArray(box.items) ? box.items : []).map((it, iIdx) => (
            <div
              key={iIdx}
              style={{ display: "flex", gap: "8px", marginBottom: "8px" }}
            >
              <input
                value={it.label}
                onChange={(e) =>
                  onUpdate(
                    data.map((b, i) =>
                      i === bIdx
                        ? {
                            ...b,
                            items: b.items.map((item, j) =>
                              j === iIdx
                                ? { ...item, label: e.target.value }
                                : item
                            ),
                          }
                        : b
                    )
                  )
                }
                style={{ ...s.input, flex: 1, marginBottom: 0, color: "#fff" }}
                placeholder="Label"
              />
              <input
                value={it.value}
                onChange={(e) =>
                  onUpdate(
                    data.map((b, i) =>
                      i === bIdx
                        ? {
                            ...b,
                            items: b.items.map((item, j) =>
                              j === iIdx
                                ? { ...item, value: e.target.value }
                                : item
                            ),
                          }
                        : b
                    )
                  )
                }
                style={{ ...s.input, flex: 2, marginBottom: 0 }}
                placeholder="Value"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdate(
                    data.map((b, i) =>
                      i === bIdx
                        ? {
                            ...b,
                            items: b.items.filter((_, j) => j !== iIdx),
                          }
                        : b
                    )
                  )
                }
                style={s.btnDelete}
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onUpdate(
                data.map((b, i) =>
                  i === bIdx
                    ? {
                        ...b,
                        items: [
                          ...(Array.isArray(b.items) ? b.items : []),
                          { label: "", value: "" },
                        ],
                      }
                    : b
                )
              )
            }
            style={s.btnInlineAdd}
          >
            + ADD_ITEM
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          onUpdate([...data, { id: makeId(), title: "New Group", items: [] }])
        }
        style={s.btnDashed}
      >
        + ADD_GROUP
      </button>
    </div>
  );
}

function ExpEditor({
  lang,
  data,
  onUpdate,
}: {
  lang: string;
  data: ExpGroup[];
  onUpdate: (d: ExpGroup[]) => void;
}) {
  return (
    <div style={s.card}>
      <h3 style={s.subTitle}>EXPERIENCE ({lang.toUpperCase()})</h3>
      {data.map((g, gIdx) => (
        <div
          key={g.id || gIdx}
          style={{
            marginBottom: "22px",
            borderLeft: "3px solid #00ff41",
            paddingLeft: "16px",
          }}
        >
          <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
            <input
              value={g.title}
              onChange={(e) =>
                onUpdate(
                  data.map((grp, i) =>
                    i === gIdx ? { ...grp, title: e.target.value } : grp
                  )
                )
              }
              style={{ ...s.input, fontWeight: "bold", marginBottom: 0 }}
              placeholder="Category"
            />
            <button
              type="button"
              onClick={() => onUpdate(data.filter((_, i) => i !== gIdx))}
              style={s.btnDelete}
            >
              DEL
            </button>
          </div>
          {(Array.isArray(g.items) ? g.items : []).map((it, iIdx) => (
            <div key={it.id || iIdx} style={s.itemBox}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 2fr",
                  gap: "10px",
                }}
              >
                <input
                  value={it.time}
                  onChange={(e) =>
                    onUpdate(
                      data.map((grp, i) =>
                        i === gIdx
                          ? {
                              ...grp,
                              items: grp.items.map((item, j) =>
                                j === iIdx
                                  ? { ...item, time: e.target.value }
                                  : item
                              ),
                            }
                          : grp
                      )
                    )
                  }
                  style={s.input}
                  placeholder="Time"
                />
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    value={it.role}
                    onChange={(e) =>
                      onUpdate(
                        data.map((grp, i) =>
                          i === gIdx
                            ? {
                                ...grp,
                                items: grp.items.map((item, j) =>
                                  j === iIdx
                                    ? { ...item, role: e.target.value }
                                    : item
                                ),
                              }
                            : grp
                        )
                      )
                    }
                    style={{ ...s.input, fontWeight: "bold", color: "#fff" }}
                    placeholder="Role"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate(
                        data.map((grp, i) =>
                          i === gIdx
                            ? {
                                ...grp,
                                items: grp.items.filter((_, j) => j !== iIdx),
                              }
                            : grp
                        )
                      )
                    }
                    style={{ ...s.btnDelete, height: "42px" }}
                  >
                    ×
                  </button>
                </div>
              </div>
              <textarea
                value={(Array.isArray(it.details) ? it.details : []).join("\n")}
                onChange={(e) =>
                  onUpdate(
                    data.map((grp, i) =>
                      i === gIdx
                        ? {
                            ...grp,
                            items: grp.items.map((item, j) =>
                              j === iIdx
                                ? {
                                    ...item,
                                    details: e.target.value.split("\n"),
                                  }
                                : item
                            ),
                          }
                        : grp
                    )
                  )
                }
                style={{ ...s.input, height: "96px", marginBottom: 0 }}
                placeholder="One detail per line..."
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onUpdate(
                data.map((grp, i) =>
                  i === gIdx
                    ? {
                        ...grp,
                        items: [
                          ...(Array.isArray(grp.items) ? grp.items : []),
                          { id: makeId(), time: "", role: "", details: [] },
                        ],
                      }
                    : grp
                )
              )
            }
            style={s.btnInlineAdd}
          >
            + ADD_JOB
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          onUpdate([...data, { id: makeId(), title: "New Category", items: [] }])
        }
        style={s.btnDashed}
      >
        + ADD_CATEGORY
      </button>
    </div>
  );
}

function FaqEditor({
  lang,
  data,
  onUpdate,
}: {
  lang: string;
  data: FaqItem[];
  onUpdate: (d: FaqItem[]) => void;
}) {
  return (
    <div style={s.card}>
      <h3 style={s.subTitle}>FAQ ({lang.toUpperCase()})</h3>
      {data.map((it, idx) => (
        <div key={idx} style={s.itemBox}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "6px",
            }}
          >
            <label style={{ ...s.label, marginBottom: 0 }}>Q_{idx + 1}</label>
            <button
              type="button"
              onClick={() => onUpdate(data.filter((_, i) => i !== idx))}
              style={s.btnDelete}
            >
              ×
            </button>
          </div>
          <input
            value={it.q}
            onChange={(e) =>
              onUpdate(
                data.map((item, i) =>
                  i === idx ? { ...item, q: e.target.value } : item
                )
              )
            }
            style={{ ...s.input, fontWeight: "bold", color: "#fff" }}
            placeholder="Question..."
          />
          <label style={s.label}>ANSWER</label>
          <textarea
            value={it.a}
            onChange={(e) =>
              onUpdate(
                data.map((item, i) =>
                  i === idx ? { ...item, a: e.target.value } : item
                )
              )
            }
            style={{ ...s.input, height: "80px", marginBottom: 0 }}
            placeholder="Answer..."
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => onUpdate([...data, { q: "", a: "" }])}
        style={s.btnDashed}
      >
        + ADD_QUESTION
      </button>
    </div>
  );
}

function HeroEditor({
  lang,
  data,
  onUpdate,
}: {
  lang: string;
  data: HeroData;
  onUpdate: (field: keyof HeroData, val: string) => void;
}) {
  return (
    <div style={s.card}>
      <h3 style={s.subTitle}>HERO ({lang.toUpperCase()})</h3>
      <div>
        <label style={s.label}>Greeting</label>
        <input
          value={data.greeting}
          onChange={(e) => onUpdate("greeting", e.target.value)}
          style={s.input}
        />
      </div>
      <div>
        <label style={s.label}>Full Name</label>
        <input
          value={data.fullName}
          onChange={(e) => onUpdate("fullName", e.target.value)}
          style={s.input}
        />
      </div>
      <div style={{ display: "flex", gap: "12px" }}>
        <div style={{ flex: 1 }}>
          <label style={s.label}>Nick 1</label>
          <input
            value={data.nickName1}
            onChange={(e) => onUpdate("nickName1", e.target.value)}
            style={s.input}
          />
        </div>
        <div style={{ flex: 1 }}>
          <label style={s.label}>Nick 2</label>
          <input
            value={data.nickName2}
            onChange={(e) => onUpdate("nickName2", e.target.value)}
            style={s.input}
          />
        </div>
      </div>
      <div>
        <label style={s.label}>Typewriter (JSON Array of strings)</label>
        <input
          value={data.typewriter}
          onChange={(e) => onUpdate("typewriter", e.target.value)}
          style={s.input}
          placeholder='["Dev", "Student"]'
        />
      </div>
      <div>
        <label style={s.label}>Description</label>
        <textarea
          value={data.description}
          onChange={(e) => onUpdate("description", e.target.value)}
          style={{ ...s.input, height: "96px" }}
        />
      </div>
      <div>
        <label style={s.label}>Avatar URL (https:// or /path)</label>
        <input
          value={data.avatarUrl}
          onChange={(e) => onUpdate("avatarUrl", e.target.value)}
          style={s.input}
          placeholder="/pictures/VuTriDung.jpg"
        />
      </div>
    </div>
  );
}

function AiConfigEditor({
  data,
  onUpdate,
}: {
  data: AiConfigData;
  onUpdate: (theme: "hacker" | "sakura", f: keyof AiProfile, v: string) => void;
}) {
  return (
    <div style={s.card}>
      <div
        style={{
          marginBottom: "22px",
          borderBottom: "1px dashed #008f11",
          paddingBottom: "12px",
        }}
      >
        <h3 style={s.title}>&gt; DUAL_CORE_AI_CONFIG</h3>
        <p style={{ color: "#888", margin: "6px 0 0 0", fontSize: "0.95rem" }}>
          Warning: Do not put real secrets/passwords in AI prompts (LLMs can be
          prompt-injected).
        </p>
      </div>
      <div style={s.grid2}>
        <div style={s.itemBox}>
          <h4 style={s.subTitle}>[ HACKER_MODE ]</h4>
          <label style={s.label}>ROLE NAME</label>
          <input
            value={data.hacker.roleName}
            onChange={(e) => onUpdate("hacker", "roleName", e.target.value)}
            style={s.input}
            placeholder="e.g. Cyber Security AI"
          />
          <label style={s.label}>TONE</label>
          <input
            value={data.hacker.tone}
            onChange={(e) => onUpdate("hacker", "tone", e.target.value)}
            style={s.input}
            placeholder="e.g. Cold, Logical"
          />
          <label style={s.label}>PERSONA CONTEXT / STORY</label>
          <textarea
            value={data.hacker.customStory}
            onChange={(e) => onUpdate("hacker", "customStory", e.target.value)}
            style={{ ...s.input, height: "110px" }}
            placeholder="Additional public persona background..."
          />
          <label style={s.label}>SPECIAL INSTRUCTIONS / OVERRIDE</label>
          <textarea
            value={data.hacker.systemPromptOverride}
            onChange={(e) =>
              onUpdate("hacker", "systemPromptOverride", e.target.value)
            }
            style={{ ...s.input, height: "100px", marginBottom: 0 }}
            placeholder="Optional extra instructions..."
          />
        </div>
        <div style={s.itemBox}>
          <h4
            style={{
              ...s.subTitle,
              color: "#ff85c0",
              borderLeft: "4px solid #ff85c0",
            }}
          >
            [ SAKURA_MODE ]
          </h4>
          <label style={s.label}>ROLE NAME</label>
          <input
            value={data.sakura.roleName}
            onChange={(e) => onUpdate("sakura", "roleName", e.target.value)}
            style={s.input}
            placeholder="e.g. Sakura Assistant"
          />
          <label style={s.label}>TONE</label>
          <input
            value={data.sakura.tone}
            onChange={(e) => onUpdate("sakura", "tone", e.target.value)}
            style={s.input}
            placeholder="e.g. Cute, Friendly"
          />
          <label style={s.label}>PERSONA CONTEXT / STORY</label>
          <textarea
            value={data.sakura.customStory}
            onChange={(e) => onUpdate("sakura", "customStory", e.target.value)}
            style={{ ...s.input, height: "110px" }}
            placeholder="Additional public persona background..."
          />
          <label style={s.label}>SPECIAL INSTRUCTIONS / OVERRIDE</label>
          <textarea
            value={data.sakura.systemPromptOverride}
            onChange={(e) =>
              onUpdate("sakura", "systemPromptOverride", e.target.value)
            }
            style={{ ...s.input, height: "100px", marginBottom: 0 }}
            placeholder="Optional extra instructions..."
          />
        </div>
      </div>
    </div>
  );
}

// --- MAIN PAGE ---
export default function AdminPage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [isAuth, setIsAuth] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "blog" | "content" | "guestbook" | "analytics"
  >("blog");

  // BLOG STATES (fully controlled)
  const [posts, setPosts] = useState<Post[]>([]);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [titleVi, setTitleVi] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [titleJp, setTitleJp] = useState("");
  const [tag, setTag] = useState("my_confessions");
  const [images, setImages] = useState<string[]>([]);
  const [blogContentVi, setBlogContentVi] = useState("");
  const [blogContentEn, setBlogContentEn] = useState("");
  const [blogContentJp, setBlogContentJp] = useState("");
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);
  const [blogBanner, setBlogBanner] = useState<StatusBanner | null>(null);

  // SECTION STATES
  const [sectionKey, setSectionKey] = useState("about");
  const [secBanner, setSecBanner] = useState<StatusBanner | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [secEn, setSecEn] = useState("");
  const [secVi, setSecVi] = useState("");
  const [secJp, setSecJp] = useState("");

  const [boxesEn, setBoxesEn] = useState<SectionBox[]>([]);
  const [boxesVi, setBoxesVi] = useState<SectionBox[]>([]);
  const [boxesJp, setBoxesJp] = useState<SectionBox[]>([]);

  const [heroEn, setHeroEn] = useState<HeroData>(DEFAULT_HERO);
  const [heroVi, setHeroVi] = useState<HeroData>(DEFAULT_HERO);
  const [heroJp, setHeroJp] = useState<HeroData>(DEFAULT_HERO);
  const [config, setConfig] = useState<ConfigData>({
    resumeUrl: "",
    isOpenForWork: true,
  });
  const [expEn, setExpEn] = useState<ExpGroup[]>([]);
  const [expVi, setExpVi] = useState<ExpGroup[]>([]);
  const [expJp, setExpJp] = useState<ExpGroup[]>([]);
  const [faqEn, setFaqEn] = useState<FaqItem[]>([]);
  const [faqVi, setFaqVi] = useState<FaqItem[]>([]);
  const [faqJp, setFaqJp] = useState<FaqItem[]>([]);
  const [aiConfig, setAiConfig] = useState<AiConfigData>(DEFAULT_AI_CONFIG);

  // ANALYTICS STATES
  const [totalVisits, setTotalVisits] = useState(0);
  const [langCount, setLangCount] = useState<Record<string, number>>({});
  const [chatLogs, setChatLogs] = useState<ChatLog[]>([]);
  const [analyticsError, setAnalyticsError] = useState("");

  // GUESTBOOK MODERATION STATES
  const [guestbookEntries, setGuestbookEntries] = useState<GuestbookEntry[]>(
    []
  );
  const [guestbookBanner, setGuestbookBanner] = useState<StatusBanner | null>(
    null
  );

  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isBoxSection = ["profile", "contact", "skills"].includes(sectionKey);
  const isExpSection = sectionKey === "experience";
  const isHeroSection = sectionKey === "hero";
  const isConfigSection = sectionKey === "global_config";
  const isFaqSection = sectionKey === "faq_data";
  const isAiConfigSection = sectionKey === "ai_config";

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  // Verify existing HttpOnly admin cookie session on mount.
  useEffect(() => {
    let cancelled = false;
    getAdminSession()
      .then((res) => {
        if (!cancelled) {
          setIsAuth(res.authenticated);
        }
      })
      .catch(() => {
        if (!cancelled) setIsAuth(false);
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load posts only after authentication.
  useEffect(() => {
    if (!isAuth) return;
    let cancelled = false;
    getAllPosts().then((data) => {
      if (!cancelled) setPosts(data as Post[]);
    });
    return () => {
      cancelled = true;
    };
  }, [isAuth]);

  // Load analytics only when authenticated and analytics tab active.
  useEffect(() => {
    if (!isAuth || activeTab !== "analytics") return;
    let cancelled = false;
    getAnalyticsData().then((data) => {
      if (cancelled) return;
      if (!data.success) {
        if (data.error === "Unauthorized.") {
          setIsAuth(false);
          setAuthError("Session expired. Please log in again.");
          return;
        }
        setAnalyticsError(data.error || "Failed to load analytics.");
        return;
      }
      setAnalyticsError("");
      setTotalVisits(data.totalVisits);
      setLangCount(data.langCount);
      setChatLogs(data.chatLogs);
    });
    return () => {
      cancelled = true;
    };
  }, [isAuth, activeTab]);

  // Load guestbook entries for moderation tab.
  useEffect(() => {
    if (!isAuth || activeTab !== "guestbook") return;
    let cancelled = false;
    getGuestbookEntries().then((rows) => {
      if (!cancelled) setGuestbookEntries(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [isAuth, activeTab]);

  // Load section content with cancellation guard against fast switching.
  useEffect(() => {
    if (!isAuth || activeTab !== "content") return;
    let cancelled = false;

    const fetchSection = async () => {
      setSecBanner({ text: "> LOADING_SECTION_DATA...", type: "info" });
      try {
        const data = await getSectionContent(sectionKey);
        if (cancelled) return;

        if (data) {
          const typedData = data as SectionData;
          if (isExpSection) {
            setExpEn(parseJsonArray<ExpGroup>(typedData.contentEn));
            setExpVi(parseJsonArray<ExpGroup>(typedData.contentVi));
            setExpJp(parseJsonArray<ExpGroup>(typedData.contentJp));
          } else if (isBoxSection) {
            setBoxesEn(parseJsonArray<SectionBox>(typedData.contentEn));
            setBoxesVi(parseJsonArray<SectionBox>(typedData.contentVi));
            setBoxesJp(parseJsonArray<SectionBox>(typedData.contentJp));
          } else if (isHeroSection) {
            setHeroEn({
              ...DEFAULT_HERO,
              ...(parseJsonObject<Partial<HeroData>>(typedData.contentEn) ?? {}),
            });
            setHeroVi({
              ...DEFAULT_HERO,
              ...(parseJsonObject<Partial<HeroData>>(typedData.contentVi) ?? {}),
            });
            setHeroJp({
              ...DEFAULT_HERO,
              ...(parseJsonObject<Partial<HeroData>>(typedData.contentJp) ?? {}),
            });
          } else if (isConfigSection) {
            const parsed = parseJsonObject<Partial<ConfigData>>(
              typedData.contentEn
            );
            setConfig({
              resumeUrl: parsed?.resumeUrl || "",
              isOpenForWork: parsed?.isOpenForWork ?? true,
            });
          } else if (isFaqSection) {
            setFaqEn(parseJsonArray<FaqItem>(typedData.contentEn));
            setFaqVi(parseJsonArray<FaqItem>(typedData.contentVi));
            setFaqJp(parseJsonArray<FaqItem>(typedData.contentJp));
          } else if (isAiConfigSection) {
            const parsed = parseJsonObject<{
              hacker?: Partial<AiProfile>;
              sakura?: Partial<AiProfile>;
            }>(typedData.contentEn);
            setAiConfig({
              hacker: { ...DEFAULT_AI_CONFIG.hacker, ...(parsed?.hacker ?? {}) },
              sakura: { ...DEFAULT_AI_CONFIG.sakura, ...(parsed?.sakura ?? {}) },
            });
          } else {
            setSecEn(typedData.contentEn || "");
            setSecVi(typedData.contentVi || "");
            setSecJp(typedData.contentJp || "");
          }
        } else {
          setSecEn("");
          setSecVi("");
          setSecJp("");
          setBoxesEn([]);
          setBoxesVi([]);
          setBoxesJp([]);
          setExpEn([]);
          setExpVi([]);
          setExpJp([]);
          setFaqEn([]);
          setFaqVi([]);
          setFaqJp([]);
          setHeroEn(DEFAULT_HERO);
          setHeroVi(DEFAULT_HERO);
          setHeroJp(DEFAULT_HERO);
          setConfig({ resumeUrl: "", isOpenForWork: true });
          setAiConfig(DEFAULT_AI_CONFIG);
        }
        setSecBanner(null);
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setSecBanner({ text: "[ERROR]: FAILED_TO_LOAD_DATA", type: "error" });
        }
      }
    };

    fetchSection();
    return () => {
      cancelled = true;
    };
  }, [
    isAuth,
    sectionKey,
    activeTab,
    isBoxSection,
    isHeroSection,
    isConfigSection,
    isExpSection,
    isFaqSection,
    isAiConfigSection,
  ]);

  function resetBlogForm() {
    setEditingPost(null);
    setTitleVi("");
    setTitleEn("");
    setTitleJp("");
    setTag("my_confessions");
    setImages([]);
    setBlogContentVi("");
    setBlogContentEn("");
    setBlogContentJp("");
  }

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    setAuthError("");

    const formData = new FormData(e.currentTarget);
    try {
      const res = await checkAdmin(formData);
      if (res.success) {
        setIsAuth(true);
      } else {
        setAuthError(res.error || "Access denied.");
      }
    } catch {
      setAuthError("Network error during login.");
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function handleLogout() {
    await logoutAdmin();
    setIsAuth(false);
    setPosts([]);
    setGuestbookEntries([]);
    setChatLogs([]);
    setTotalVisits(0);
    setLangCount({});
    resetBlogForm();
  }

  const addLinkField = () => setImages((prev) => [...prev, ""]);
  const removeLinkField = (index: number) =>
    setImages((prev) => prev.filter((_, i) => i !== index));
  const updateLinkField = (index: number, val: string) =>
    setImages((prev) => prev.map((item, i) => (i === index ? val : item)));

  async function handleBlogSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmittingPost) return;
    setIsSubmittingPost(true);
    setBlogBanner({ text: "> SAVING_POST...", type: "info" });

    const formData = new FormData();
    if (editingPost) formData.set("id", editingPost.id);
    formData.set("titleVi", titleVi);
    formData.set("titleEn", titleEn);
    formData.set("titleJp", titleJp);
    formData.set("tag", tag);
    formData.set("contentVi", blogContentVi);
    formData.set("contentEn", blogContentEn);
    formData.set("contentJp", blogContentJp);
    formData.set(
      "images",
      JSON.stringify(images.map((img) => img.trim()).filter(Boolean))
    );

    try {
      const res = editingPost
        ? await updatePost(formData)
        : await createPost(formData);

      if (!res.success) {
        if (res.error === "Unauthorized.") {
          setIsAuth(false);
          setAuthError("Session expired. Please log in again.");
          return;
        }
        setBlogBanner({
          text: `[ERROR]: ${res.error || "FAILED_TO_SAVE_POST"}`,
          type: "error",
        });
        return;
      }

      const wasEdit = Boolean(editingPost);
      resetBlogForm();
      setPosts((await getAllPosts()) as Post[]);
      setBlogBanner({
        text: wasEdit ? "[OK]: POST_UPDATED" : "[OK]: POST_PUBLISHED",
        type: "success",
      });
    } catch {
      setBlogBanner({ text: "[ERROR]: NETWORK_FAILURE", type: "error" });
    } finally {
      setIsSubmittingPost(false);
    }
  }

  function startEdit(post: Post) {
    setBlogBanner(null);
    setEditingPost(post);
    setTitleVi(post.titleVi || "");
    setTitleEn(post.titleEn || "");
    setTitleJp(post.titleJp || "");
    setTag(post.tag || "my_confessions");
    setBlogContentVi(post.contentVi || "");
    setBlogContentEn(post.contentEn || "");
    setBlogContentJp(post.contentJp || "");
    setImages(
      parseJsonArray<unknown>(post.images).filter(
        (v): v is string => typeof v === "string"
      )
    );
    document
      .querySelector(".main-scroll-area")
      ?.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this post permanently?")) return;
    const res = await deletePost(id);
    if (!res.success) {
      if (res.error === "Unauthorized.") {
        setIsAuth(false);
        setAuthError("Session expired. Please log in again.");
        return;
      }
      setBlogBanner({
        text: `[ERROR]: ${res.error || "DELETE_FAILED"}`,
        type: "error",
      });
      return;
    }
    if (editingPost?.id === id) resetBlogForm();
    setPosts((await getAllPosts()) as Post[]);
    setBlogBanner({ text: "[OK]: POST_DELETED", type: "success" });
  }

  const updateHero = (
    lang: "en" | "vi" | "jp",
    field: keyof HeroData,
    val: string
  ) => {
    const setter =
      lang === "en" ? setHeroEn : lang === "vi" ? setHeroVi : setHeroJp;
    setter((prev) => ({ ...prev, [field]: val }));
  };

  const updateAiConfig = (
    theme: "hacker" | "sakura",
    field: keyof AiProfile,
    val: string
  ) => {
    setAiConfig((prev) => ({
      ...prev,
      [theme]: { ...prev[theme], [field]: val },
    }));
  };

  async function handleSectionSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setSecBanner({ text: "> COMMITTING_CHANGES...", type: "info" });

    const formData = new FormData();
    formData.set("sectionKey", sectionKey);

    if (isExpSection) {
      formData.set("contentEn", JSON.stringify(expEn));
      formData.set("contentVi", JSON.stringify(expVi));
      formData.set("contentJp", JSON.stringify(expJp));
    } else if (isBoxSection) {
      formData.set("contentEn", JSON.stringify(boxesEn));
      formData.set("contentVi", JSON.stringify(boxesVi));
      formData.set("contentJp", JSON.stringify(boxesJp));
    } else if (isHeroSection) {
      formData.set("contentEn", JSON.stringify(heroEn));
      formData.set("contentVi", JSON.stringify(heroVi));
      formData.set("contentJp", JSON.stringify(heroJp));
    } else if (isConfigSection) {
      formData.set("contentEn", JSON.stringify(config));
      formData.set("contentVi", "");
      formData.set("contentJp", "");
    } else if (isFaqSection) {
      formData.set("contentEn", JSON.stringify(faqEn));
      formData.set("contentVi", JSON.stringify(faqVi));
      formData.set("contentJp", JSON.stringify(faqJp));
    } else if (isAiConfigSection) {
      formData.set("contentEn", JSON.stringify(aiConfig));
      formData.set("contentVi", "");
      formData.set("contentJp", "");
    } else {
      formData.set("contentEn", secEn);
      formData.set("contentVi", secVi);
      formData.set("contentJp", secJp);
    }

    try {
      const res = await saveSectionContent(formData);
      if (res.success) {
        setSecBanner({ text: "[OK]: SECTION_SAVED", type: "success" });
        if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = setTimeout(() => setSecBanner(null), 3500);
      } else {
        if (res.error === "Unauthorized.") {
          setIsAuth(false);
          setAuthError("Session expired. Please log in again.");
          return;
        }
        setSecBanner({
          text: `[ERROR]: ${res.error || "SAVE_FAILED"}`,
          type: "error",
        });
      }
    } catch {
      setSecBanner({ text: "[ERROR]: NETWORK_FAILURE", type: "error" });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteGuestbook(id: string) {
    if (!confirm("Delete this guestbook message permanently?")) return;
    const res = await deleteGuestbookEntry(id);
    if (!res.success) {
      if (res.error === "Unauthorized.") {
        setIsAuth(false);
        setAuthError("Session expired. Please log in again.");
        return;
      }
      setGuestbookBanner({
        text: `[ERROR]: ${res.error || "DELETE_FAILED"}`,
        type: "error",
      });
      return;
    }
    setGuestbookEntries((prev) => prev.filter((item) => item.id !== id));
    setGuestbookBanner({ text: "[OK]: GUESTBOOK_ENTRY_DELETED", type: "success" });
  }

  async function refreshAnalytics() {
    const data = await getAnalyticsData();
    if (!data.success) {
      setAnalyticsError(data.error || "Failed to refresh.");
      return;
    }
    setAnalyticsError("");
    setTotalVisits(data.totalVisits);
    setLangCount(data.langCount);
    setChatLogs(data.chatLogs);
  }

  if (authChecking) {
    return (
      <div
        style={{
          display: "flex",
          height: "100vh",
          justifyContent: "center",
          alignItems: "center",
          background: "#000",
          color: "#00ff41",
          fontSize: "1.6rem",
        }}
      >
        <MatrixRain />
        <span style={{ position: "relative", zIndex: 10 }}>
          &gt; VERIFYING_SESSION...
        </span>
      </div>
    );
  }

  if (!isAuth) {
    return (
      <div
        style={{
          display: "flex",
          height: "100vh",
          justifyContent: "center",
          alignItems: "center",
          background: "#020502",
          padding: "20px",
          position: "relative",
        }}
      >
        <MatrixRain />
        <form
          onSubmit={handleLogin}
          style={{
            ...s.card,
            width: "100%",
            maxWidth: "420px",
            textAlign: "center",
            border: "1px solid #00ff41",
            boxShadow: "0 0 30px rgba(0, 255, 65, 0.2)",
            position: "relative",
            zIndex: 10,
          }}
        >
          <div style={{ color: "#008f11", fontSize: "0.95rem", marginBottom: "6px" }}>
            root@portfolio:~# sudo login
          </div>
          <h1 style={{ ...s.title, marginBottom: "22px" }}>
            [ ADMIN_ACCESS ]
          </h1>

          {authError && <div style={bannerStyle("error")}>{authError}</div>}

          <input
            name="username"
            placeholder="Username"
            autoComplete="username"
            required
            style={s.input}
          />
          <input
            name="password"
            type="password"
            placeholder="Password"
            autoComplete="current-password"
            required
            style={s.input}
          />
          <button
            type="submit"
            disabled={isLoggingIn}
            style={{
              ...s.btnPrimary,
              width: "100%",
              marginTop: "10px",
              opacity: isLoggingIn ? 0.6 : 1,
            }}
          >
            {isLoggingIn ? "[ AUTHENTICATING... ]" : "[ EXECUTE_LOGIN ]"}
          </button>
          <div style={{ marginTop: "18px" }}>
            <Link
              href="/"
              style={{ color: "#008f11", textDecoration: "none", fontSize: "1rem" }}
            >
              &lt;&lt; BACK_TO_PORTFOLIO
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div style={s.layout}>
      <MatrixRain />

      {/* --- SIDEBAR --- */}
      <aside style={s.sidebar}>
        <div
          style={{
            textAlign: "center",
            marginBottom: "32px",
            borderBottom: "1px dashed #008f11",
            paddingBottom: "18px",
          }}
        >
          <div style={{ fontSize: "2.4rem", color: "#00ff41", marginBottom: "6px" }}>
            &gt;_
          </div>
          <h2
            style={{
              margin: 0,
              fontSize: "1.4rem",
              letterSpacing: "2px",
              fontWeight: 700,
              color: "#00ff41",
            }}
          >
            ROOT_CONSOLE
          </h2>
          <span style={{ fontSize: "0.85rem", color: "#008f11" }}>
            v2 // SECURE_SESSION
          </span>
        </div>

        <nav style={{ flex: 1 }}>
          <button
            type="button"
            onClick={() => setActiveTab("blog")}
            style={{
              ...s.navBtn,
              background:
                activeTab === "blog" ? "#00ff41" : "rgba(0, 255, 65, 0.05)",
              color: activeTab === "blog" ? "#000" : "#00ff41",
              border: "1px solid #00ff41",
            }}
          >
            &gt; BLOG &amp; PROJECTS
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("content")}
            style={{
              ...s.navBtn,
              background:
                activeTab === "content" ? "#00ff41" : "rgba(0, 255, 65, 0.05)",
              color: activeTab === "content" ? "#000" : "#00ff41",
              border: "1px solid #00ff41",
            }}
          >
            &gt; WEB_SECTIONS
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("guestbook")}
            style={{
              ...s.navBtn,
              background:
                activeTab === "guestbook"
                  ? "#00ff41"
                  : "rgba(0, 255, 65, 0.05)",
              color: activeTab === "guestbook" ? "#000" : "#00ff41",
              border: "1px solid #00ff41",
            }}
          >
            &gt; GUESTBOOK
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            style={{
              ...s.navBtn,
              background:
                activeTab === "analytics" ? "#00ff41" : "rgba(0, 255, 65, 0.05)",
              color: activeTab === "analytics" ? "#000" : "#00ff41",
              border: "1px solid #00ff41",
            }}
          >
            &gt; ANALYTICS
          </button>
        </nav>

        <Link
          href="/"
          style={{
            ...s.navBtn,
            display: "block",
            textAlign: "center",
            textDecoration: "none",
            background: "transparent",
            color: "#9ef0b5",
            border: "1px solid #008f11",
          }}
        >
          &lt;&lt; VIEW_SITE
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          style={{
            ...s.navBtn,
            background: "#1a0000",
            color: "#ff4d4f",
            border: "1px solid #ff4d4f",
            textAlign: "center",
            marginBottom: 0,
          }}
        >
          [ LOGOUT ]
        </button>
      </aside>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="main-scroll-area" style={s.mainContent}>
        {/* --- BLOG TAB --- */}
        {activeTab === "blog" && (
          <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
            <div style={{ ...s.card, borderTop: "3px solid #00ff41" }}>
              <h2 style={s.title}>
                {editingPost ? "> EDIT_POST" : "> NEW_POST"}
              </h2>
              <p style={{ color: "#888", margin: "6px 0 22px 0" }}>
                Manage portfolio projects, certificates, and blog entries in
                Markdown.
              </p>

              {blogBanner && (
                <div style={bannerStyle(blogBanner.type)}>{blogBanner.text}</div>
              )}

              <form
                key={editingPost?.id ?? "new"}
                onSubmit={handleBlogSubmit}
              >
                <div style={s.grid3}>
                  <div>
                    <label style={s.label}>TITLE (VI)</label>
                    <input
                      value={titleVi}
                      onChange={(e) => setTitleVi(e.target.value)}
                      placeholder="At least 1 language required"
                      style={s.input}
                    />
                  </div>
                  <div>
                    <label style={s.label}>TITLE (EN)</label>
                    <input
                      value={titleEn}
                      onChange={(e) => setTitleEn(e.target.value)}
                      placeholder="At least 1 language required"
                      style={s.input}
                    />
                  </div>
                  <div>
                    <label style={s.label}>TITLE (JP)</label>
                    <input
                      value={titleJp}
                      onChange={(e) => setTitleJp(e.target.value)}
                      placeholder="At least 1 language required"
                      style={s.input}
                    />
                  </div>
                </div>

                <label style={s.label}>TAG</label>
                <select
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  style={{ ...s.input, marginBottom: "22px", padding: "12px" }}
                >
                  <option value="my_confessions">My Confessions</option>
                  <option value="uni_projects">University Projects</option>
                  <option value="personal_projects">Personal Projects</option>
                  <option value="achievements">Achievements</option>
                  <option value="it_events">IT Events</option>
                  <option value="other_events">Other Events</option>
                  <option value="lang_certs">Language Certs</option>
                  <option value="tech_certs">Tech Certs</option>
                  <option value="other_certs">Other Certs</option>
                  <option value="general">General</option>
                </select>

                <div style={{ marginBottom: "22px" }} data-color-mode="dark">
                  <label style={s.label}>CONTENT (VI) - Markdown</label>
                  <MDEditor
                    value={blogContentVi}
                    onChange={(val?: string) => setBlogContentVi(val ?? "")}
                    height={280}
                  />
                </div>
                <div style={{ marginBottom: "22px" }} data-color-mode="dark">
                  <label style={s.label}>CONTENT (EN) - Markdown</label>
                  <MDEditor
                    value={blogContentEn}
                    onChange={(val?: string) => setBlogContentEn(val ?? "")}
                    height={280}
                  />
                </div>
                <div style={{ marginBottom: "22px" }} data-color-mode="dark">
                  <label style={s.label}>CONTENT (JP) - Markdown</label>
                  <MDEditor
                    value={blogContentJp}
                    onChange={(val?: string) => setBlogContentJp(val ?? "")}
                    height={280}
                  />
                </div>

                <div style={s.itemBox}>
                  <label style={s.label}>IMAGES (https:// or /path URLs)</label>
                  {images.map((link, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        gap: "8px",
                        marginBottom: "8px",
                      }}
                    >
                      <input
                        value={link}
                        onChange={(e) => updateLinkField(i, e.target.value)}
                        style={{ ...s.input, marginBottom: 0 }}
                        placeholder="https://i.imgur.com/..."
                      />
                      <button
                        type="button"
                        onClick={() => removeLinkField(i)}
                        style={s.btnDelete}
                      >
                        X
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addLinkField}
                    style={s.btnInlineAdd}
                  >
                    + ADD_IMAGE_LINK
                  </button>
                </div>

                <div style={{ display: "flex", gap: "12px", marginTop: "18px" }}>
                  <button
                    type="submit"
                    disabled={isSubmittingPost}
                    style={{
                      ...s.btnPrimary,
                      flex: 1,
                      opacity: isSubmittingPost ? 0.6 : 1,
                    }}
                  >
                    {isSubmittingPost
                      ? "[ PROCESSING... ]"
                      : editingPost
                      ? "[ UPDATE_POST ]"
                      : "[ PUBLISH_POST ]"}
                  </button>
                  {editingPost && (
                    <button
                      type="button"
                      onClick={() => {
                        resetBlogForm();
                        setBlogBanner(null);
                      }}
                      style={{ ...s.btnSecondary, flex: 1 }}
                    >
                      [ CANCEL_EDIT ]
                    </button>
                  )}
                </div>
              </form>
            </div>

            <h2 style={{ ...s.title, marginBottom: "16px" }}>
              &gt; ALL_POSTS ({posts.length})
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {posts.map((post) => (
                <div
                  key={post.id}
                  style={{
                    background: "rgba(10, 15, 10, 0.96)",
                    padding: "18px 22px",
                    borderRadius: "6px",
                    border: "1px solid #008f11",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "16px",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <h3
                      style={{
                        margin: "0 0 6px 0",
                        color: "#ffffff",
                        fontSize: "1.25rem",
                      }}
                    >
                      {post.titleVi}{" "}
                      <span style={{ color: "#008f11" }}>|</span> {post.titleEn}
                    </h3>
                    <span
                      style={{
                        fontSize: "0.9rem",
                        background: "rgba(0, 255, 65, 0.12)",
                        border: "1px solid #008f11",
                        padding: "2px 10px",
                        borderRadius: "4px",
                        color: "#00ff41",
                        fontWeight: "bold",
                      }}
                    >
                      {post.tag || "general"}
                    </span>
                    <span
                      style={{
                        fontSize: "0.9rem",
                        color: "#888",
                        marginLeft: "10px",
                      }}
                    >
                      {formatDateStable(post.createdAt, "vi")}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                      type="button"
                      onClick={() => startEdit(post)}
                      style={s.btnSecondary}
                    >
                      EDIT
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id)}
                      style={{ ...s.btnDelete, padding: "9px 18px" }}
                    >
                      DEL
                    </button>
                  </div>
                </div>
              ))}
              {posts.length === 0 && (
                <div style={{ ...s.card, color: "#888", textAlign: "center" }}>
                  No posts found.
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- CONTENT TAB --- */}
        {activeTab === "content" && (
          <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
            <div style={{ ...s.card, borderTop: "3px solid #00ff41" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "20px",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <h2 style={s.title}>&gt; EDIT_SECTIONS</h2>
              </div>

              {secBanner && (
                <div style={bannerStyle(secBanner.type)}>{secBanner.text}</div>
              )}

              <form onSubmit={handleSectionSubmit}>
                <div style={{ marginBottom: "24px" }}>
                  <label style={s.label}>SELECT SECTION</label>
                  <select
                    value={sectionKey}
                    onChange={(e) => setSectionKey(e.target.value)}
                    style={{ ...s.input, fontSize: "1.15rem", padding: "12px" }}
                  >
                    <option value="global_config">
                      ★ GLOBAL CONFIG (Resume, Status)
                    </option>
                    <option value="ai_config">
                      ★ AI BRAIN CONFIG (Dual Core)
                    </option>
                    <option value="hero">★ HERO SECTION (Main Info)</option>
                    <option value="about">01. ABOUT ME (Text)</option>
                    <option value="profile">02. PROFILE (Boxes)</option>
                    <option value="career">04. CAREER GOALS (Text)</option>
                    <option value="skills">06. SKILLS (Boxes)</option>
                    <option value="experience">07. EXPERIENCE (CV Style)</option>
                    <option value="contact">11. CONTACT (Boxes)</option>
                    <option value="faq_data">12. FAQ (Q&amp;A)</option>
                  </select>
                </div>

                {isHeroSection ? (
                  <div style={s.grid3}>
                    <HeroEditor
                      lang="en"
                      data={heroEn}
                      onUpdate={(f, v) => updateHero("en", f, v)}
                    />
                    <HeroEditor
                      lang="vi"
                      data={heroVi}
                      onUpdate={(f, v) => updateHero("vi", f, v)}
                    />
                    <HeroEditor
                      lang="jp"
                      data={heroJp}
                      onUpdate={(f, v) => updateHero("jp", f, v)}
                    />
                  </div>
                ) : isConfigSection ? (
                  <div style={s.itemBox}>
                    <h3 style={s.subTitle}>GLOBAL CONFIG</h3>
                    <label style={s.label}>
                      Resume URL (https:// or /path)
                    </label>
                    <input
                      value={config.resumeUrl}
                      onChange={(e) =>
                        setConfig({ ...config, resumeUrl: e.target.value })
                      }
                      style={s.input}
                      placeholder="https://drive.google.com/..."
                    />
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        marginTop: "10px",
                      }}
                    >
                      <label style={{ ...s.label, marginBottom: 0 }}>
                        Open For Work?
                      </label>
                      <input
                        type="checkbox"
                        checked={Boolean(config.isOpenForWork)}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            isOpenForWork: e.target.checked,
                          })
                        }
                        style={{
                          width: "20px",
                          height: "20px",
                          accentColor: "#00ff41",
                        }}
                      />
                    </div>
                  </div>
                ) : isAiConfigSection ? (
                  <AiConfigEditor data={aiConfig} onUpdate={updateAiConfig} />
                ) : isExpSection ? (
                  <div style={s.grid3}>
                    <ExpEditor lang="en" data={expEn} onUpdate={setExpEn} />
                    <ExpEditor lang="vi" data={expVi} onUpdate={setExpVi} />
                    <ExpEditor lang="jp" data={expJp} onUpdate={setExpJp} />
                  </div>
                ) : isBoxSection ? (
                  <div style={s.grid3}>
                    <BoxEditor
                      lang="en"
                      data={boxesEn}
                      onUpdate={setBoxesEn}
                      titleLabel={sectionKey.toUpperCase()}
                    />
                    <BoxEditor
                      lang="vi"
                      data={boxesVi}
                      onUpdate={setBoxesVi}
                      titleLabel={sectionKey.toUpperCase()}
                    />
                    <BoxEditor
                      lang="jp"
                      data={boxesJp}
                      onUpdate={setBoxesJp}
                      titleLabel={sectionKey.toUpperCase()}
                    />
                  </div>
                ) : isFaqSection ? (
                  <div style={s.grid3}>
                    <FaqEditor lang="en" data={faqEn} onUpdate={setFaqEn} />
                    <FaqEditor lang="vi" data={faqVi} onUpdate={setFaqVi} />
                    <FaqEditor lang="jp" data={faqJp} onUpdate={setFaqJp} />
                  </div>
                ) : (
                  <div style={s.grid3}>
                    <div style={s.itemBox}>
                      <label style={s.label}>ENGLISH</label>
                      <textarea
                        value={secEn}
                        onChange={(e) => setSecEn(e.target.value)}
                        style={{ ...s.input, height: "280px", marginBottom: 0 }}
                      />
                    </div>
                    <div style={s.itemBox}>
                      <label style={s.label}>VIETNAMESE</label>
                      <textarea
                        value={secVi}
                        onChange={(e) => setSecVi(e.target.value)}
                        style={{ ...s.input, height: "280px", marginBottom: 0 }}
                      />
                    </div>
                    <div style={s.itemBox}>
                      <label style={s.label}>JAPANESE</label>
                      <textarea
                        value={secJp}
                        onChange={(e) => setSecJp(e.target.value)}
                        style={{ ...s.input, height: "280px", marginBottom: 0 }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    ...s.btnPrimary,
                    width: "100%",
                    fontSize: "1.2rem",
                    marginTop: "24px",
                    padding: "14px",
                    opacity: isSaving ? 0.6 : 1,
                  }}
                >
                  {isSaving ? "[ SAVING... ]" : "[ SAVE_CHANGES ]"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* --- GUESTBOOK MODERATION TAB --- */}
        {activeTab === "guestbook" && (
          <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <h2 style={s.title}>
                &gt; GUESTBOOK_MODERATION ({guestbookEntries.length})
              </h2>
              <button
                type="button"
                onClick={async () =>
                  setGuestbookEntries(await getGuestbookEntries())
                }
                style={s.btnSecondary}
              >
                [ REFRESH ]
              </button>
            </div>
            <p style={{ color: "#888", marginBottom: "18px" }}>
              Shared with Sakura Mode Ema Board. Deleting an entry removes it on
              both sites.
            </p>

            {guestbookBanner && (
              <div style={bannerStyle(guestbookBanner.type)}>
                {guestbookBanner.text}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {guestbookEntries.length === 0 ? (
                <div style={{ ...s.card, color: "#888", textAlign: "center" }}>
                  No guestbook entries found.
                </div>
              ) : (
                guestbookEntries.map((entry) => (
                  <div
                    key={entry.id}
                    style={{
                      background: "rgba(10, 15, 10, 0.96)",
                      padding: "16px 20px",
                      borderRadius: "6px",
                      border: "1px solid #008f11",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "16px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ flex: 1, minWidth: "240px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          marginBottom: "6px",
                        }}
                      >
                        <span style={{ fontSize: "1.4rem" }}>{entry.icon}</span>
                        <strong style={{ color: "#00ff41", fontSize: "1.15rem" }}>
                          {entry.name}
                        </strong>
                        <span style={{ color: "#888", fontSize: "0.85rem" }}>
                          {`[${entry.row + 1},${entry.col + 1}] · ${formatDateTimeStable(
                            entry.createdAt
                          )}`}
                        </span>
                      </div>
                      <p
                        style={{
                          margin: 0,
                          color: "#e0e0e0",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-word",
                        }}
                      >
                        {entry.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteGuestbook(entry.id)}
                      style={{ ...s.btnDelete, padding: "8px 16px" }}
                    >
                      DEL
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* --- ANALYTICS TAB --- */}
        {activeTab === "analytics" && (
          <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "24px",
              }}
            >
              <h2 style={s.title}>&gt; ANALYTICS_DASHBOARD</h2>
              <button
                type="button"
                onClick={refreshAnalytics}
                style={s.btnSecondary}
              >
                [ REFRESH ]
              </button>
            </div>

            {analyticsError && (
              <div style={bannerStyle("error")}>{analyticsError}</div>
            )}

            <div style={s.grid2}>
              <div
                style={{
                  ...s.card,
                  textAlign: "center",
                  borderTop: "3px solid #00ff41",
                }}
              >
                <div style={{ color: "#008f11", fontSize: "1rem" }}>
                  TOTAL_VISITS (ALL TIME)
                </div>
                <div
                  style={{
                    fontSize: "3.8rem",
                    fontWeight: 700,
                    color: "#00ff41",
                    lineHeight: 1.2,
                    marginTop: "8px",
                  }}
                >
                  {totalVisits}
                </div>
              </div>

              <div style={{ ...s.card, borderTop: "3px solid #00ff41" }}>
                <h3 style={s.subTitle}>LANGUAGE_DISTRIBUTION</h3>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-around",
                    alignItems: "center",
                    paddingTop: "12px",
                  }}
                >
                  {["vi", "en", "jp"].map((l) => (
                    <div key={l} style={{ textAlign: "center" }}>
                      <div
                        style={{
                          fontSize: "2.4rem",
                          fontWeight: "bold",
                          color: "#00ff41",
                        }}
                      >
                        {langCount[l] || 0}
                      </div>
                      <div
                        style={{
                          color: "#aaa",
                          textTransform: "uppercase",
                          fontWeight: "bold",
                        }}
                      >
                        {l}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ ...s.card, borderTop: "3px solid #00ff41" }}>
              <h3 style={s.subTitle}>
                RECENT_AI_CHAT_LOGS (LATEST {chatLogs.length})
              </h3>
              <div
                style={{
                  background: "#020502",
                  border: "1px solid #008f11",
                  borderRadius: "6px",
                  padding: "18px",
                  maxHeight: "520px",
                  overflowY: "auto",
                }}
              >
                {chatLogs.length === 0 ? (
                  <p style={{ textAlign: "center", color: "#666" }}>
                    No chat logs recorded yet.
                  </p>
                ) : (
                  chatLogs.map((log) => (
                    <div
                      key={log.id}
                      style={{
                        marginBottom: "18px",
                        paddingBottom: "18px",
                        borderBottom: "1px dashed #1f3d1f",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: "10px",
                          fontSize: "0.9rem",
                        }}
                      >
                        <span
                          style={{
                            background:
                              log.mode === "sakura"
                                ? "rgba(255, 105, 180, 0.15)"
                                : "rgba(0, 255, 65, 0.12)",
                            color:
                              log.mode === "sakura" ? "#ff85c0" : "#00ff41",
                            border:
                              log.mode === "sakura"
                                ? "1px solid #ff85c0"
                                : "1px solid #00ff41",
                            padding: "2px 10px",
                            borderRadius: "4px",
                            fontWeight: "bold",
                            textTransform: "uppercase",
                          }}
                        >
                          {log.mode}
                        </span>
                        <span style={{ color: "#888" }}>
                          {formatDateTimeStable(log.createdAt)}
                        </span>
                      </div>

                      <div
                        style={{
                          background: "#121212",
                          color: "#f0f0f0",
                          padding: "10px 14px",
                          borderRadius: "4px",
                          border: "1px solid #333",
                          marginBottom: "8px",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-word",
                        }}
                      >
                        <strong
                          style={{
                            display: "block",
                            fontSize: "0.85rem",
                            color: "#aaa",
                            marginBottom: "4px",
                          }}
                        >
                          &gt; USER:
                        </strong>
                        {log.message}
                      </div>

                      <div
                        style={{
                          background:
                            log.mode === "sakura" ? "#1a0a14" : "#001400",
                          color: log.mode === "sakura" ? "#ffd6e7" : "#00ff41",
                          padding: "10px 14px",
                          borderRadius: "4px",
                          border:
                            log.mode === "sakura"
                              ? "1px solid #ff85c0"
                              : "1px solid #008f11",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-word",
                        }}
                      >
                        <strong
                          style={{
                            display: "block",
                            fontSize: "0.85rem",
                            color:
                              log.mode === "sakura" ? "#ff85c0" : "#008f11",
                            marginBottom: "4px",
                          }}
                        >
                          &gt; AI_CORE:
                        </strong>
                        {log.response}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
