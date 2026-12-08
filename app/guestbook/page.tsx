import type { Metadata } from "next";
import { getGuestbookEntries, getSectionContent } from "@/lib/actions";
import { parseJsonObject } from "@/lib/validation";
import GuestbookClient from "./GuestbookClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Guestbook Node Wall - Vu Tri Dung (Terminal)",
  description:
    "Sổ lưu bút 7×10 dùng chung giữa Hacker & Sakura Portfolio — để lại lời nhắn của bạn!",
};

export default async function GuestbookPage() {
  const [entries, configData] = await Promise.all([
    getGuestbookEntries(),
    getSectionContent("global_config"),
  ]);

  const parsedConfig = parseJsonObject<{ resumeUrl?: string }>(
    configData?.contentEn
  );

  return (
    <GuestbookClient
      initialEntries={entries}
      resumeUrl={parsedConfig?.resumeUrl || ""}
    />
  );
}
