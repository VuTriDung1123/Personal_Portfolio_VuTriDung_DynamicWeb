"use client";

import { useState, useEffect, useMemo } from "react";
import MatrixRain from "@/components/MatrixRain";
import TopNav from "@/components/TopNav";
import AiChatBox from "@/components/AiChatBox";
import { translations, Lang } from "@/lib/data";
import { addGuestbookEntry, getGuestbookEntries } from "@/lib/actions";
import { formatDateStable } from "@/lib/format";
import {
  GUESTBOOK_MAX_COLS,
  GUESTBOOK_MAX_ROWS,
  HACKER_GUESTBOOK_ICONS,
  MAX_GUESTBOOK_MSG_LEN,
  MAX_GUESTBOOK_NAME_LEN,
  SAKURA_GUESTBOOK_ICONS,
  isValidLang,
} from "@/lib/validation";

export type GuestbookEntry = {
  id: string;
  name: string;
  message: string;
  icon: string;
  row: number;
  col: number;
  createdAt: string;
};

const COPY: Record<
  Lang,
  {
    title: string;
    subtitle: string;
    syncNote: string;
    selectedSlot: string;
    nameLabel: string;
    namePh: string;
    msgLabel: string;
    msgPh: string;
    iconLabel: string;
    submit: string;
    submitting: string;
    success: string;
    recentTitle: string;
    emptyFeed: string;
    slotEntries: string;
    emptySlot: string;
    close: string;
  }
> = {
  vi: {
    title: "GUESTBOOK // NODE_WALL_7x10",
    subtitle: "> Chọn bất kỳ ô nào trên lưới 7×10 để đọc hoặc gắn lời nhắn của bạn.",
    syncNote: "Đồng bộ thời gian thực với bảng Ema bên Sakura Mode.",
    selectedSlot: "TỌA ĐỘ ĐÃ CHỌN",
    nameLabel: "BIỆT DANH / TÊN",
    namePh: "Ví dụ: Hacker_01...",
    msgLabel: "LỜI NHẮN",
    msgPh: "Để lại lời chúc hoặc nhận xét...",
    iconLabel: "CHỌN ICON",
    submit: "[ GHI_VÀO_LƯỚI ]",
    submitting: "[ ĐANG_LƯU... ]",
    success: "[OK]: ĐÃ GẮN LỜI NHẮN THÀNH CÔNG!",
    recentTitle: "LỜI NHẮN GẦN ĐÂY",
    emptyFeed: "Chưa có lời nhắn nào. Hãy là người đầu tiên!",
    slotEntries: "LỜI NHẮN TẠI Ô NÀY",
    emptySlot: "Ô này đang trống — điền form bên dưới để gắn thẻ!",
    close: "ĐÓNG",
  },
  en: {
    title: "GUESTBOOK // NODE_WALL_7x10",
    subtitle: "> Select any node on the 7×10 matrix to read or pin a signed message.",
    syncNote: "Synced live with the Ema Wishing Board on Sakura Mode.",
    selectedSlot: "SELECTED NODE",
    nameLabel: "HANDLE / NAME",
    namePh: "e.g. CyberGuest...",
    msgLabel: "MESSAGE",
    msgPh: "Leave a note or wish...",
    iconLabel: "SELECT ICON",
    submit: "[ COMMIT_NODE ]",
    submitting: "[ WRITING... ]",
    success: "[OK]: MESSAGE PINNED TO MATRIX!",
    recentTitle: "RECENT TRANSMISSIONS",
    emptyFeed: "No messages yet. Be the first to sign the matrix!",
    slotEntries: "MESSAGES AT THIS NODE",
    emptySlot: "Node is empty — sign below to claim it!",
    close: "CLOSE",
  },
  jp: {
    title: "GUESTBOOK // NODE_WALL_7x10",
    subtitle: "> 7×10グリッドの好きなノードをクリックしてメッセージを読む・書くことができます。",
    syncNote: "Sakura版の絵馬ボードとリアルタイムで共有されています。",
    selectedSlot: "選択ノード",
    nameLabel: "名前 / ハンドル",
    namePh: "例: Guest_01...",
    msgLabel: "メッセージ",
    msgPh: "応援メッセージや感想を入力...",
    iconLabel: "アイコン選択",
    submit: "[ 書き込む ]",
    submitting: "[ 送信中... ]",
    success: "[OK]: メッセージを保存しました！",
    recentTitle: "最新のメッセージ",
    emptyFeed: "まだメッセージがありません。最初の一人になりましょう！",
    slotEntries: "このノードのメッセージ",
    emptySlot: "空のノードです — 下のフォームから書き込めます！",
    close: "閉じる",
  },
};

export default function GuestbookClient({
  initialEntries,
  resumeUrl,
}: {
  initialEntries: GuestbookEntry[];
  resumeUrl: string;
}) {
  const [currentLang, setCurrentLang] = useState<Lang>("en");
  const [entries, setEntries] = useState<GuestbookEntry[]>(initialEntries);
  const [selectedSlot, setSelectedSlot] = useState<{
    row: number;
    col: number;
  }>({ row: 0, col: 0 });
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [icon, setIcon] = useState<string>(HACKER_GUESTBOOK_ICONS[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const t = translations[currentLang];
  const copy = COPY[currentLang];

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

  // Group entries by "row:col"
  const slotMap = useMemo(() => {
    const map = new Map<string, GuestbookEntry[]>();
    for (const entry of entries) {
      const r = Math.min(GUESTBOOK_MAX_ROWS - 1, Math.max(0, entry.row));
      const c = Math.min(GUESTBOOK_MAX_COLS - 1, Math.max(0, entry.col));
      const key = `${r}:${c}`;
      const list = map.get(key) ?? [];
      list.push(entry);
      map.set(key, list);
    }
    return map;
  }, [entries]);

  const activeEntries =
    slotMap.get(`${selectedSlot.row}:${selectedSlot.col}`) ?? [];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setFeedback(null);

    const fd = new FormData();
    fd.set("name", name);
    fd.set("message", message);
    fd.set("icon", icon);
    fd.set("row", String(selectedSlot.row));
    fd.set("col", String(selectedSlot.col));

    try {
      const res = await addGuestbookEntry(fd);
      if (!res.success) {
        setFeedback({
          text: `[ERROR]: ${res.error || "FAILED"}`,
          type: "error",
        });
        return;
      }
      setName("");
      setMessage("");
      setFeedback({ text: copy.success, type: "success" });
      const refreshed = await getGuestbookEntries();
      setEntries(refreshed);
    } catch {
      setFeedback({ text: "[ERROR]: NETWORK_FAILURE", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen font-mono text-[#e0e0e0] relative bg-black">
      <div className="fixed inset-0 z-0 opacity-40">
        <MatrixRain />
      </div>

      <TopNav
        t={t}
        currentLang={currentLang}
        setCurrentLang={handleSetLang}
        resumeUrl={resumeUrl}
      />

      <div className="max-w-[1200px] mx-auto pt-[130px] pb-24 px-5 relative z-10">
        <div className="text-center mb-10 border-b border-dashed border-[#008f11] pb-6">
          <h1 className="text-3xl md:text-5xl text-[#00ff41] font-bold mb-2">
            {copy.title}
          </h1>
          <p className="text-gray-300 text-base md:text-lg">{copy.subtitle}</p>
          <p className="text-[#008f11] text-sm mt-1">
            {`// ${copy.syncNote} (${entries.length} nodes)`}
          </p>
        </div>

        {/* 7x10 Interactive Matrix Rack */}
        <div className="bg-[#050a05]/95 border border-[#00ff41] p-4 md:p-6 mb-10 shadow-[0_0_24px_rgba(0,255,65,0.12)] overflow-x-auto">
          <div className="grid grid-cols-10 gap-2 min-w-[640px]">
            {Array.from({ length: GUESTBOOK_MAX_ROWS }).map((_, r) =>
              Array.from({ length: GUESTBOOK_MAX_COLS }).map((__, c) => {
                const key = `${r}:${c}`;
                const list = slotMap.get(key) ?? [];
                const top = list[0];
                const isSelected =
                  selectedSlot.row === r && selectedSlot.col === c;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedSlot({ row: r, col: c });
                      setFeedback(null);
                    }}
                    title={
                      top
                        ? `[${r + 1},${c + 1}] ${top.name}: ${top.message}`
                        : `Node [${r + 1},${c + 1}]`
                    }
                    className={`relative h-14 flex flex-col items-center justify-center rounded border text-xs transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#00ff41] bg-[#00ff41]/25 shadow-[0_0_12px_#00ff41] scale-105 z-10"
                        : top
                        ? "border-[#008f11] bg-[#001a00]/80 hover:border-[#00ff41]"
                        : "border-[#1f2e1f] bg-black/70 text-gray-600 hover:border-[#008f11] hover:text-[#00ff41]"
                    }`}
                  >
                    {top ? (
                      <>
                        <span className="text-xl leading-none">{top.icon}</span>
                        <span className="text-[10px] text-[#00ff41] truncate max-w-[90%] mt-0.5">
                          {top.name}
                        </span>
                        {list.length > 1 && (
                          <span className="absolute -top-1.5 -right-1.5 bg-[#00ff41] text-black text-[9px] font-bold px-1 rounded-full">
                            {list.length}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="opacity-45">{`${r},${c}`}</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Node Details + Sign Form */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-14">
          {/* Active Slot Reader */}
          <div className="bg-[#050a05]/95 border border-[#008f11] p-6">
            <h2 className="text-2xl text-[#00ff41] font-bold border-b border-[#008f11] pb-2 mb-4">
              {`> ${copy.slotEntries} [${selectedSlot.row + 1}, ${
                selectedSlot.col + 1
              }]`}
            </h2>
            {activeEntries.length > 0 ? (
              <div className="flex flex-col gap-4 max-h-[360px] overflow-y-auto pr-1">
                {activeEntries.map((item) => (
                  <div
                    key={item.id}
                    className="border border-[#008f11] bg-black/80 p-4 rounded"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[#00ff41] font-bold text-lg flex items-center gap-2">
                        <span>{item.icon}</span>
                        <span>{item.name}</span>
                      </span>
                      <span className="text-gray-500 text-xs">
                        {formatDateStable(item.createdAt, currentLang)}
                      </span>
                    </div>
                    <p className="text-gray-200 whitespace-pre-wrap break-words text-base">
                      {item.message}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border border-dashed border-[#333] p-8 text-center text-gray-500">
                {copy.emptySlot}
              </div>
            )}
          </div>

          {/* Pin New Message Form */}
          <div className="bg-[#050a05]/95 border border-[#00ff41] p-6">
            <h2 className="text-2xl text-[#00ff41] font-bold border-b border-[#008f11] pb-2 mb-4">
              {`> ${copy.selectedSlot}: (${selectedSlot.row + 1}, ${
                selectedSlot.col + 1
              })`}
            </h2>

            {feedback && (
              <div
                className={`p-3 mb-4 border-l-4 text-sm font-bold ${
                  feedback.type === "error"
                    ? "text-red-400 border-red-500 bg-red-950/40"
                    : "text-[#00ff41] border-[#00ff41] bg-[#00ff41]/10"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="block text-[#00ff41] text-sm font-bold mb-1">
                  {copy.nameLabel} ({name.length}/{MAX_GUESTBOOK_NAME_LEN})
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={MAX_GUESTBOOK_NAME_LEN}
                  required
                  placeholder={copy.namePh}
                  className="w-full bg-black border border-[#008f11] focus:border-[#00ff41] text-[#00ff41] p-2.5 outline-none"
                />
              </div>

              <div>
                <label className="block text-[#00ff41] text-sm font-bold mb-1">
                  {copy.msgLabel} ({message.length}/{MAX_GUESTBOOK_MSG_LEN})
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={MAX_GUESTBOOK_MSG_LEN}
                  required
                  rows={3}
                  placeholder={copy.msgPh}
                  className="w-full bg-black border border-[#008f11] focus:border-[#00ff41] text-[#00ff41] p-2.5 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-[#00ff41] text-sm font-bold mb-1.5">
                  {copy.iconLabel}
                </label>
                <div className="flex flex-wrap gap-2">
                  {[...HACKER_GUESTBOOK_ICONS, ...SAKURA_GUESTBOOK_ICONS].map(
                    (ic) => (
                      <button
                        type="button"
                        key={ic}
                        onClick={() => setIcon(ic)}
                        className={`w-10 h-10 text-xl flex items-center justify-center rounded border cursor-pointer transition-all ${
                          icon === ic
                            ? "border-[#00ff41] bg-[#00ff41]/25 scale-110"
                            : "border-[#333] bg-black hover:border-[#008f11]"
                        }`}
                      >
                        {ic}
                      </button>
                    )
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 py-3 bg-[#00ff41] text-black font-bold text-lg hover:bg-[#38ff6a] disabled:opacity-50 cursor-pointer transition-colors"
              >
                {isSubmitting ? copy.submitting : copy.submit}
              </button>
            </form>
          </div>
        </div>

        {/* Recent Transmissions Feed */}
        <section>
          <h2 className="text-2xl text-[#00ff41] font-bold border-l-4 border-[#00ff41] pl-3 mb-6">
            {`${copy.recentTitle} (${entries.length})`}
          </h2>
          {entries.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {entries.slice(0, 30).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setSelectedSlot({
                      row: Math.min(GUESTBOOK_MAX_ROWS - 1, Math.max(0, item.row)),
                      col: Math.min(GUESTBOOK_MAX_COLS - 1, Math.max(0, item.col)),
                    })
                  }
                  className="text-left bg-[#070d07]/95 border border-[#008f11] hover:border-[#00ff41] p-4 rounded transition-all cursor-pointer"
                >
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[#00ff41] font-bold flex items-center gap-2 truncate">
                      <span>{item.icon}</span>
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="text-[11px] text-gray-500 shrink-0 ml-2">
                      {`[${item.row + 1},${item.col + 1}] · ${formatDateStable(
                        item.createdAt,
                        currentLang
                      )}`}
                    </span>
                  </div>
                  <p className="text-gray-300 text-base break-words line-clamp-3">
                    {item.message}
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <div className="border border-dashed border-[#333] p-10 text-center text-gray-500">
              {copy.emptyFeed}
            </div>
          )}
        </section>
      </div>

      <AiChatBox currentLang={currentLang} />
    </main>
  );
}
