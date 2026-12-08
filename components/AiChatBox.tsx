"use client";

import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { Lang } from "@/lib/data";

// Lazy-load Three.js + 18.6MB GLB model ONLY when user clicks [3D] toggle.
const AvatarViewer = dynamic(() => import("./AvatarViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <span className="text-[#00ff41] text-xs font-mono border border-[#00ff41] bg-black/90 px-2 py-1 animate-pulse">
        LOADING_3D...
      </span>
    </div>
  ),
});

const GREETINGS: Record<Lang, string> = {
  vi: "HỆ THỐNG ONLINE. Sẵn sàng nhận lệnh.",
  en: "SYSTEM_ONLINE. Ready for queries.",
  jp: "システム・オンライン。コマンドを入力してください。",
};

const UI_TEXT: Record<
  Lang,
  {
    placeholder: string;
    typing: string;
    networkError: string;
    fallbackReply: string;
    langChanged: string;
    openLabel: string;
    closeLabel: string;
    sendLabel: string;
    enable3D: string;
    disable3D: string;
    title3D: string;
  }
> = {
  vi: {
    placeholder: "Nhập lệnh / câu hỏi...",
    typing: "Đang xử lý...",
    networkError: "LỖI: Mất kết nối mạng.",
    fallbackReply: "HỆ THỐNG: AI không có phản hồi. Thử lại sau.",
    langChanged: "[LOG]: LANG_SWITCH_TO_[VI]",
    openLabel: "Mở hộp chat AI",
    closeLabel: "Đóng hộp chat AI",
    sendLabel: "Gửi tin nhắn",
    enable3D: "3D",
    disable3D: "2D",
    title3D: "Tải model Robot 3D (~18MB)",
  },
  en: {
    placeholder: "Execute command...",
    typing: "Processing...",
    networkError: "ERROR: Network Failure.",
    fallbackReply: "SYSTEM_NOTICE: Empty response received.",
    langChanged: "[LOG]: LANG_SWITCH_TO_[EN]",
    openLabel: "Open AI chat",
    closeLabel: "Close AI chat",
    sendLabel: "Send message",
    enable3D: "3D",
    disable3D: "2D",
    title3D: "Load 3D Robot avatar (~18MB)",
  },
  jp: {
    placeholder: "コマンドを入力...",
    typing: "処理中...",
    networkError: "エラー: ネットワーク接続に失敗しました。",
    fallbackReply: "システム通知: 応答が空でした。",
    langChanged: "[LOG]: LANG_SWITCH_TO_[JP]",
    openLabel: "AIチャットを開く",
    closeLabel: "AIチャットを閉じる",
    sendLabel: "メッセージを送信",
    enable3D: "3D",
    disable3D: "2D",
    title3D: "3Dロボットを読み込む (~18MB)",
  },
};

const HACKER_MODEL_URL = "/models/robot_hacker_portfolio.glb";
const MAX_CLIENT_HISTORY = 12;

function CyberBot2D({ isTalking }: { isTalking: boolean }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={`w-16 h-16 drop-shadow-[0_0_8px_rgba(0,255,65,0.7)] transition-transform duration-300 ${
        isTalking ? "scale-105 animate-bounce" : "hover:scale-105"
      }`}
      aria-hidden="true"
    >
      {/* Antenna */}
      <line x1="40" y1="8" x2="40" y2="18" stroke="#00ff41" strokeWidth="2.5" />
      <circle
        cx="40"
        cy="7"
        r="3.5"
        fill="#00ff41"
        className={isTalking ? "animate-ping" : ""}
      />
      {/* Head shell */}
      <rect
        x="16"
        y="18"
        width="48"
        height="36"
        rx="6"
        fill="#050a05"
        stroke="#00ff41"
        strokeWidth="2.5"
      />
      {/* Visor */}
      <rect
        x="22"
        y="25"
        width="36"
        height="16"
        rx="3"
        fill="#001a00"
        stroke="#008f11"
        strokeWidth="1.5"
      />
      {/* Glowing eyes */}
      <rect x="28" y="30" width="8" height="6" rx="1" fill="#00ff41" />
      <rect x="44" y="30" width="8" height="6" rx="1" fill="#00ff41" />
      {/* Mouth bar */}
      <rect
        x={isTalking ? "28" : "32"}
        y="46"
        width={isTalking ? "24" : "16"}
        height="3"
        rx="1"
        fill="#00ff41"
      />
      {/* Ears */}
      <rect x="11" y="29" width="5" height="12" rx="1" fill="#008f11" />
      <rect x="64" y="29" width="5" height="12" rx="1" fill="#008f11" />
      {/* Body */}
      <rect
        x="24"
        y="56"
        width="32"
        height="18"
        rx="4"
        fill="#050a05"
        stroke="#00ff41"
        strokeWidth="2"
      />
      <text
        x="40"
        y="69"
        textAnchor="middle"
        fill="#00ff41"
        fontSize="10"
        fontFamily="monospace"
        fontWeight="bold"
      >
        &gt;_
      </text>
    </svg>
  );
}

export default function AiChatBox({ currentLang }: { currentLang: Lang }) {
  const [isOpen, setIsOpen] = useState(false);
  const [show3D, setShow3D] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<
    { role: "user" | "ai"; content: string }[]
  >(() => [{ role: "ai", content: GREETINGS[currentLang] || GREETINGS.en }]);
  const [isLoading, setIsLoading] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const prevLangRef = useRef<Lang>(currentLang);
  const ui = UI_TEXT[currentLang] || UI_TEXT.en;

  useEffect(() => {
    if (prevLangRef.current === currentLang) return;
    prevLangRef.current = currentLang;

    const timer = setTimeout(() => {
      setMessages((prev) => {
        if (prev.length === 1 && prev[0]?.role === "ai") {
          return [{ role: "ai", content: GREETINGS[currentLang] || GREETINGS.en }];
        }
        return [
          ...prev,
          {
            role: "ai",
            content: (UI_TEXT[currentLang] || UI_TEXT.en).langChanged,
          },
        ];
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [currentLang]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const nextMessages: { role: "user" | "ai"; content: string }[] = [
      ...messages,
      { role: "user", content: trimmed },
    ];
    setInput("");
    setMessages(nextMessages);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.slice(-MAX_CLIENT_HISTORY),
          language: currentLang,
          theme: "hacker",
        }),
      });

      let replyText = "";
      try {
        const data = (await res.json()) as { reply?: string };
        if (typeof data.reply === "string" && data.reply.trim()) {
          replyText = data.reply;
        }
      } catch {
        replyText = "";
      }

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "ai",
            content: replyText || `ERROR ${res.status}: Request rejected.`,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          content: replyText || ui.fallbackReply,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "ai", content: ui.networkError },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* 1. Bottom-Left Assistant Avatar: ultra-light 2D SVG by default; lazy-loads 3D Robot on click */}
      {show3D ? (
        <div className="fixed bottom-0 left-4 w-40 h-52 z-40 pointer-events-auto filter drop-shadow-[0_0_10px_rgba(0,255,65,0.5)]">
          <button
            type="button"
            onClick={() => setShow3D(false)}
            title="Switch back to lightweight 2D bot"
            className="absolute top-1 right-1 z-50 text-[11px] font-mono font-bold bg-black/90 text-[#00ff41] border border-[#00ff41] px-1.5 py-0.5 rounded hover:bg-[#00ff41] hover:text-black cursor-pointer"
          >
            [{ui.disable3D}]
          </button>
          <AvatarViewer
            url={HACKER_MODEL_URL}
            isTalking={isLoading}
            theme="hacker"
          />
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-4 bg-[#00ff41]/20 blur-md rounded-full -z-10 animate-pulse" />
        </div>
      ) : (
        <div className="fixed bottom-5 left-4 z-40 hidden sm:flex flex-col items-center gap-1 font-mono">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label={isOpen ? ui.closeLabel : ui.openLabel}
            className="cursor-pointer bg-transparent border-none p-0"
          >
            <CyberBot2D isTalking={isLoading} />
          </button>
          <button
            type="button"
            onClick={() => setShow3D(true)}
            title={ui.title3D}
            className="text-xs font-bold bg-black/90 text-[#00ff41] border border-[#008f11] hover:border-[#00ff41] hover:bg-[#00ff41] hover:text-black px-2 py-0.5 rounded transition-colors cursor-pointer"
          >
            [{ui.enable3D}]
          </button>
        </div>
      )}

      {/* 2. Chat Toggle & Window - Bottom Right */}
      <div className="fixed bottom-8 right-8 z-[9999] font-mono">
        {!isOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label={ui.openLabel}
            className="group w-14 h-14 rounded-full bg-black border-2 border-[#00ff41] text-[#00ff41] text-lg font-bold shadow-[0_0_15px_#00ff41] flex items-center justify-center transition-transform hover:scale-110 active:scale-95 cursor-pointer"
          >
            <span className="group-hover:animate-pulse">AI</span>
          </button>
        )}

        {isOpen && (
          <div className="w-80 max-w-[calc(100vw-2rem)] h-[450px] bg-black/95 border border-[#00ff41] flex flex-col shadow-[0_0_30px_rgba(0,255,65,0.2)] rounded-md overflow-hidden animate-in fade-in slide-in-from-bottom-10 duration-300">
            <div className="bg-[#00ff41] text-black px-3 py-2 font-bold flex justify-between items-center text-sm tracking-wider">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-black rounded-full animate-ping" />
                <span>TERMINAL_V2</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShow3D((prev) => !prev)}
                  title={ui.title3D}
                  className="text-xs border border-black px-1.5 py-0.5 rounded hover:bg-black hover:text-[#00ff41] cursor-pointer"
                >
                  {show3D ? ui.disable3D : ui.enable3D}
                </button>
                <button
                  type="button"
                  aria-label={ui.closeLabel}
                  onClick={() => setIsOpen(false)}
                  className="hover:bg-black hover:text-[#00ff41] px-1 rounded cursor-pointer"
                >
                  &times;
                </button>
              </div>
            </div>

            <div
              ref={scrollRef}
              className="flex-1 p-3 overflow-y-auto flex flex-col gap-3 scrollbar-thin scrollbar-thumb-[#00ff41] scrollbar-track-black"
            >
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[90%] p-2 text-base leading-snug whitespace-pre-wrap break-words border ${
                    m.role === "user"
                      ? "self-end border-[#00ff41] bg-[#003300]/50 text-white"
                      : "self-start border-[#333] bg-[#111] text-gray-300"
                  }`}
                >
                  <div
                    className={`text-xs mb-1 font-bold ${
                      m.role === "user" ? "text-[#00ff41]" : "text-gray-500"
                    }`}
                  >
                    {m.role === "user" ? "> USER" : "> AI_CORE"}
                  </div>
                  {m.content}
                </div>
              ))}
              {isLoading && (
                <div className="self-start text-[#00ff41] text-sm animate-pulse">
                  {ui.typing}_
                </div>
              )}
            </div>

            <div className="p-2 border-t border-[#00ff41] flex bg-black">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                maxLength={2000}
                placeholder={ui.placeholder}
                className="flex-1 bg-transparent border-none text-[#00ff41] outline-none text-base placeholder-gray-600"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                aria-label={ui.sendLabel}
                className="text-[#00ff41] font-bold px-2 hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
              >
                &gt;&gt;
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
