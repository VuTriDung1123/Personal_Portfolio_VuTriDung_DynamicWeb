"use client";

import { useState, useRef, useEffect } from "react";
import { Lang } from "@/lib/data";
import AvatarViewer from "./AvatarViewer";

const GREETINGS: Record<Lang, string> = {
  vi: "HỆ THỐNG ONLINE. Sẵn sàng nhận lệnh.",
  en: "SYSTEM_ONLINE. Ready for queries.",
  jp: "システム・オンライン。コマンドを入力してください。",
};

const HACKER_MODEL_URL = "/models/robot_hacker_portfolio.glb";
const MAX_CLIENT_HISTORY = 12;

export default function AiChatBox({ currentLang }: { currentLang: Lang }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<
    { role: "user" | "ai"; content: string }[]
  >(() => [{ role: "ai", content: GREETINGS[currentLang] || GREETINGS.en }]);
  const [isLoading, setIsLoading] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const prevLangRef = useRef<Lang>(currentLang);

  // Only append switch log when user actually changes language after initial mount.
  useEffect(() => {
    if (prevLangRef.current === currentLang) return;
    prevLangRef.current = currentLang;
    setMessages((prev) => [
      ...prev,
      { role: "ai", content: `[LOG]: LANG_SWITCH_TO_[${currentLang.toUpperCase()}]` },
    ]);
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
          content: replyText || "SYSTEM_NOTICE: Empty response received.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "ai", content: "ERROR: Network Failure." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* 1. 3D Robot Avatar - Bottom Left (clear of GlobalAudio button) */}
      <div className="fixed bottom-0 left-4 w-40 h-52 z-40 pointer-events-auto filter drop-shadow-[0_0_10px_rgba(0,255,65,0.5)]">
        <AvatarViewer
          url={HACKER_MODEL_URL}
          isTalking={isLoading}
          theme="hacker"
        />
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-4 bg-[#00ff41]/20 blur-md rounded-full -z-10 animate-pulse" />
      </div>

      {/* 2. Chat Toggle & Window - Bottom Right */}
      <div className="fixed bottom-8 right-8 z-[9999] font-mono">
        {!isOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="Open AI chat"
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
              <button
                type="button"
                aria-label="Close AI chat"
                onClick={() => setIsOpen(false)}
                className="hover:bg-black hover:text-[#00ff41] px-1 rounded cursor-pointer"
              >
                &times;
              </button>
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
                  Processing..._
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
                placeholder="Execute command..."
                className="flex-1 bg-transparent border-none text-[#00ff41] outline-none text-base placeholder-gray-600"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={isLoading}
                aria-label="Send message"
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
