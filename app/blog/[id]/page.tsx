import type { Metadata } from "next";
import { getPostById, getSectionContent } from "@/lib/actions";
import { parseJsonObject } from "@/lib/validation";
import BlogPostClient from "./BlogPostClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await getPostById(id);

  if (!post) {
    return {
      title: "404: Log Not Found - Terminal Portfolio",
    };
  }

  const title = post.titleEn || post.titleVi || post.titleJp || "System Log";
  const rawBody = post.contentEn || post.contentVi || post.contentJp || "";
  const description = rawBody
    .replace(/[#*_`>\[\]()]/g, "")
    .slice(0, 160)
    .trim();

  return {
    title: `${title} - Vu Tri Dung`,
    description:
      description || `Bài viết ${title} trên Hacker Terminal Portfolio.`,
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [post, configData] = await Promise.all([
    getPostById(id),
    getSectionContent("global_config"),
  ]);

  const parsedConfig = parseJsonObject<{ resumeUrl?: string }>(
    configData?.contentEn
  );

  const serializedPost = post
    ? {
        ...post,
        createdAt: post.createdAt.toISOString(),
      }
    : null;

  return (
    <BlogPostClient
      post={serializedPost}
      resumeUrl={parsedConfig?.resumeUrl || ""}
    />
  );
}
