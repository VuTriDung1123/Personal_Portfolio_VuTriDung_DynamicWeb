import type { Metadata } from "next";
import { getSectionContent } from "@/lib/actions";
import { parseJsonArray, parseJsonObject } from "@/lib/validation";
import FaqClient, { type FaqItem } from "./FaqClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FAQ & Contact - Vu Tri Dung (Terminal)",
  description:
    "Câu hỏi thường gặp và form liên hệ trực tiếp với Vũ Trí Dũng (Hacker Portfolio).",
};

function parseFaqList(raw: string | undefined | null): FaqItem[] {
  return parseJsonArray<unknown>(raw).filter(
    (item): item is FaqItem =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof (item as FaqItem).q === "string" &&
      typeof (item as FaqItem).a === "string"
  );
}

export default async function HackerFaqPage() {
  const [data, configData] = await Promise.all([
    getSectionContent("faq_data"),
    getSectionContent("global_config"),
  ]);

  const initialFaq = {
    en: parseFaqList(data?.contentEn),
    vi: parseFaqList(data?.contentVi),
    jp: parseFaqList(data?.contentJp),
  };

  const parsedConfig = parseJsonObject<{ resumeUrl?: string }>(
    configData?.contentEn
  );

  return (
    <FaqClient
      initialFaq={initialFaq}
      resumeUrl={parsedConfig?.resumeUrl || ""}
    />
  );
}
