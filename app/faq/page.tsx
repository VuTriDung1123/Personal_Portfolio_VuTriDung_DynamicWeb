"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import ReCAPTCHA from "react-google-recaptcha";
import MatrixRain from "@/components/MatrixRain";
import { getSectionContent } from "@/lib/actions";
import { Lang } from "@/lib/data";
import { isValidLang, parseJsonArray } from "@/lib/validation";

type FaqItem = { q: string; a: string };
type SectionData = { contentEn: string; contentVi: string; contentJp: string };

const ACCEPTED_FILE_TYPES =
  ".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.csv,.doc,.docx,.zip";
const RECAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim() || "";

export default function HackerFaqPage() {
  const [viewLang, setViewLang] = useState<Lang>("en");
  const [allFaq, setAllFaq] = useState<{
    en: FaqItem[];
    vi: FaqItem[];
    jp: FaqItem[];
  }>({ en: [], vi: [], jp: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const [isSending, setIsSending] = useState(false);
  const [sendMsg, setSendMsg] = useState<{
    text: string;
    type: "success" | "error" | "";
  }>({ text: "", type: "" });

  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const msgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadTimer: ReturnType<typeof setTimeout> | null = null;

    const rawLang = localStorage.getItem("sakura_lang");
    const savedLang: Lang | null = isValidLang(rawLang) ? rawLang : null;

    getSectionContent("faq_data").then((data) => {
      if (cancelled) return;
      if (savedLang) setViewLang(savedLang);
      if (data) {
        const sec = data as SectionData;
        setAllFaq({
          en: parseJsonArray<FaqItem>(sec.contentEn),
          vi: parseJsonArray<FaqItem>(sec.contentVi),
          jp: parseJsonArray<FaqItem>(sec.contentJp),
        });
      }
      loadTimer = setTimeout(() => {
        if (!cancelled) setIsLoading(false);
      }, 400);
    });

    return () => {
      cancelled = true;
      if (loadTimer) clearTimeout(loadTimer);
      if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
    };
  }, []);

  const handleSelectLang = (lang: Lang) => {
    setViewLang(lang);
    setExpandedIndex(null);
    localStorage.setItem("sakura_lang", lang);
  };

  const toggleFaq = (index: number) =>
    setExpandedIndex((prev) => (prev === index ? null : index));
  const currentList = allFaq[viewLang];

  const scheduleClearMsg = () => {
    if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
    msgTimerRef.current = setTimeout(() => {
      setSendMsg({ text: "", type: "" });
    }, 5000);
  };

  const handleSendMail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (msgTimerRef.current) clearTimeout(msgTimerRef.current);

    if (!RECAPTCHA_SITE_KEY) {
      setSendMsg({
        text: "[ERROR]: RECAPTCHA_NOT_CONFIGURED",
        type: "error",
      });
      return;
    }

    const token = recaptchaRef.current?.getValue();
    if (!token) {
      setSendMsg({
        text: "[ERROR]: MISSING_HUMAN_VERIFICATION",
        type: "error",
      });
      return;
    }

    // Capture form reference synchronously before awaiting fetch.
    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.append("recaptchaToken", token);

    const file = formData.get("file");
    if (file instanceof File && file.size > 4 * 1024 * 1024) {
      setSendMsg({
        text: "[ERROR]: FILE_TOO_LARGE (Max 4MB)",
        type: "error",
      });
      return;
    }

    setIsSending(true);
    setSendMsg({ text: "> UPLOADING_PAYLOAD...", type: "" });

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        setSendMsg({
          text: "[SUCCESS]: MESSAGE_TRANSMITTED_TO_OWNER",
          type: "success",
        });
        form.reset();
        recaptchaRef.current?.reset();
      } else {
        let serverError = "";
        try {
          const errorData = (await res.json()) as { error?: string };
          if (typeof errorData.error === "string") {
            serverError = errorData.error;
          }
        } catch {
          serverError = "";
        }
        setSendMsg({
          text: serverError || `[ERROR ${res.status}]: TRANSMISSION_FAILED`,
          type: "error",
        });
        recaptchaRef.current?.reset();
      }
    } catch {
      setSendMsg({ text: "[ERROR]: NETWORK_INTERFERENCE", type: "error" });
      recaptchaRef.current?.reset();
    } finally {
      setIsSending(false);
      scheduleClearMsg();
    }
  };

  return (
    <main className="min-h-screen font-mono text-[#00ff41] relative bg-black text-lg">
      <div className="fixed inset-0 z-0 opacity-40">
        <MatrixRain />
      </div>

      <div className="fixed top-5 left-5 z-50">
        <Link
          href="/"
          className="bg-black/80 border border-[#00ff41] text-[#00ff41] px-4 py-2 font-bold text-sm shadow-[0_0_10px_rgba(0,255,65,0.3)] hover:bg-[#00ff41] hover:text-black transition"
        >
          &lt;&lt; BACK_TO_ROOT
        </Link>
      </div>

      <div className="max-w-[900px] mx-auto pt-24 pb-20 px-5 relative z-10">
        <div className="border-b-2 border-dashed border-[#00ff41] pb-5 mb-10">
          <h1 className="text-4xl md:text-5xl m-0 leading-none">
            {"SYSTEM_HELP // KNOWLEDGE_BASE"}
          </h1>
          <p className="text-sm text-[#008f11] mt-3">
            &gt; Accessing frequently asked queries protocol...
          </p>
        </div>

        <div className="flex gap-4 mb-10 items-center overflow-x-auto pb-2">
          <span className="text-[#008f11] font-bold text-sm whitespace-nowrap">
            &gt; SELECT_MODULE:
          </span>
          {[
            { code: "vi" as const, label: "VI_VN" },
            { code: "en" as const, label: "EN_US" },
            { code: "jp" as const, label: "JA_JP" },
          ].map((lang) => (
            <button
              type="button"
              key={lang.code}
              onClick={() => handleSelectLang(lang.code)}
              className={`px-4 py-1 border text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                viewLang === lang.code
                  ? "bg-[#00ff41] text-black border-[#00ff41] shadow-[0_0_10px_#00ff41]"
                  : "bg-black text-[#00ff41] border-[#333] hover:border-[#00ff41]"
              }`}
            >
              [ {lang.label} ]
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="text-center text-2xl mt-20">
            DECRYPTING_DATA... <span className="animate-ping">_</span>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {currentList.length > 0 ? (
              currentList.map((item, index) => (
                <div
                  key={index}
                  className="bg-[#050505] border border-[#008f11] transition-all hover:border-[#00ff41]"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(index)}
                    className={`w-full text-left p-5 border-none text-[#00ff41] text-xl font-bold cursor-pointer flex items-center justify-between ${
                      expandedIndex === index
                        ? "bg-[#00ff41]/10"
                        : "bg-transparent"
                    }`}
                  >
                    <span className="flex gap-3 items-center">
                      <span className="text-[#008f11]">&gt;</span>
                      {`./run_query --q=`}&quot;{item.q}&quot;
                    </span>
                    <span className="text-lg">
                      {expandedIndex === index ? "[-]" : "[+]"}
                    </span>
                  </button>
                  {expandedIndex === index && (
                    <div className="p-6 border-t border-dashed border-[#008f11] text-gray-300 leading-relaxed text-base bg-black/50">
                      <div className="mb-3 text-[#008f11] text-sm">
                        [SYSTEM_OUTPUT]: Processing... Done.
                      </div>
                      <div className="animate-in fade-in slide-in-from-top-2 whitespace-pre-line">
                        &gt;&gt; {item.a}
                      </div>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center p-10 border border-dashed border-[#333] text-red-500">
                [ERROR]: NO_DATA_FOUND_FOR_THIS_LANGUAGE
              </div>
            )}
          </div>
        )}

        <div className="mt-20 border border-[#00ff41] bg-[#050505] p-8 shadow-[0_0_20px_rgba(0,255,65,0.1)] relative">
          <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#00ff41]" />
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#00ff41]" />

          <h2 className="text-2xl font-bold mb-2 border-b border-[#008f11] pb-2 inline-block">
            DIRECT_COMMUNICATION_PROTOCOL
          </h2>
          <p className="text-sm text-[#008f11] mb-6">
            &gt; Secure channel to the Admin. Allowed attachments: PDF, images,
            TXT/CSV, DOC/DOCX, ZIP (max 4MB).
          </p>

          <form onSubmit={handleSendMail} className="flex flex-col gap-5 text-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[#008f11] mb-1 font-bold">
                  &gt; YOUR_EMAIL:
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  maxLength={254}
                  placeholder="your.email@domain.com"
                  className="w-full bg-black border border-[#333] p-3 text-[#00ff41] focus:border-[#00ff41] outline-none transition"
                />
              </div>
              <div>
                <label className="block text-[#008f11] mb-1 font-bold">
                  &gt; SUBJECT:
                </label>
                <input
                  type="text"
                  name="subject"
                  required
                  maxLength={200}
                  placeholder="Reason for contact"
                  className="w-full bg-black border border-[#333] p-3 text-[#00ff41] focus:border-[#00ff41] outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-[#008f11] mb-1 font-bold">
                &gt; PAYLOAD (Message):
              </label>
              <textarea
                name="message"
                required
                maxLength={5000}
                rows={5}
                placeholder="Enter your message here..."
                className="w-full bg-black border border-[#333] p-3 text-[#00ff41] focus:border-[#00ff41] outline-none transition resize-y"
              />
            </div>

            <div>
              <label className="block text-[#008f11] mb-1 font-bold">
                &gt; ATTACH_FILE (Optional, max 4MB):
              </label>
              <input
                type="file"
                name="file"
                accept={ACCEPTED_FILE_TYPES}
                className="w-full text-gray-500 file:mr-4 file:py-2 file:px-4 file:border file:border-[#00ff41] file:bg-black file:text-[#00ff41] hover:file:bg-[#00ff41] hover:file:text-black cursor-pointer"
              />
            </div>

            <div className="flex justify-center my-2">
              {RECAPTCHA_SITE_KEY ? (
                <ReCAPTCHA
                  ref={recaptchaRef}
                  sitekey={RECAPTCHA_SITE_KEY}
                  theme="dark"
                />
              ) : (
                <div className="text-yellow-400 border border-yellow-500/50 bg-yellow-900/20 px-4 py-2 text-xs">
                  [WARNING]: NEXT_PUBLIC_RECAPTCHA_SITE_KEY is not configured.
                </div>
              )}
            </div>

            {sendMsg.text && (
              <div
                className={`p-3 font-bold border-l-4 ${
                  sendMsg.type === "error"
                    ? "text-red-500 border-red-500 bg-red-900/20"
                    : "text-[#00ff41] border-[#00ff41] bg-[#00ff41]/10"
                }`}
              >
                {sendMsg.text}
              </div>
            )}

            <button
              type="submit"
              disabled={isSending || !RECAPTCHA_SITE_KEY}
              className={`mt-2 py-3 font-bold text-lg border transition-all ${
                isSending || !RECAPTCHA_SITE_KEY
                  ? "bg-[#333] text-gray-500 border-[#333] cursor-not-allowed"
                  : "bg-black text-[#00ff41] border-[#00ff41] hover:bg-[#00ff41] hover:text-black shadow-[0_0_15px_rgba(0,255,65,0.2)] cursor-pointer"
              }`}
            >
              {isSending ? "[ TRANSMITTING... ]" : "[ EXECUTE_SEND ]"}
            </button>
          </form>
        </div>

        <div className="mt-10 pt-5 text-center text-[#008f11] text-sm">
          root@system:~# exit_
        </div>
      </div>
    </main>
  );
}
