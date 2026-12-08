import type { Metadata } from "next";
import { getAllPostSummaries, getSectionContent } from "@/lib/actions";
import { parseJsonObject } from "@/lib/validation";
import BlogListClient from "./BlogListClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "System Logs & Archive - Vu Tri Dung (Terminal)",
  description:
    "Bài viết, dự án, chứng chỉ và sự kiện của Vũ Trí Dũng (Hacker Portfolio).",
};

export default async function BlogPage() {
  const [posts, configData] = await Promise.all([
    getAllPostSummaries(),
    getSectionContent("global_config"),
  ]);

  const parsedConfig = parseJsonObject<{ resumeUrl?: string }>(
    configData?.contentEn
  );
  const serialized = posts.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
  }));

  return (
    <BlogListClient
      initialPosts={serialized}
      resumeUrl={parsedConfig?.resumeUrl || ""}
    />
  );
}
