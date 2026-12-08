"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import prisma from "./prisma";
import {
  clearAdminSession,
  createAdminSession,
  isAdminAuthenticated,
  requireAdmin,
  verifyAdminCredentials,
} from "./auth";
import { checkRateLimit, getClientIp } from "./rate-limit";
import {
  ALLOWED_TAGS,
  PUBLIC_SECTION_KEYS,
  guestbookEntrySchema,
  isAdminOnlySectionKey,
  isPublicSectionKey,
  loginSchema,
  postIdSchema,
  postInputSchema,
  sectionSaveSchema,
  trackVisitSchema,
  validateSectionPayload,
} from "./validation";

function getFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function revalidateContentPaths(postId?: string) {
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/faq");
  revalidatePath("/admin");
  if (postId) {
    revalidatePath(`/blog/${postId}`);
  }
}

// --- 1. ADMIN AUTH (HMAC cookie + scrypt + IP & username rate limits) ---
export async function checkAdmin(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const reqHeaders = await headers();
  const ip = getClientIp(reqHeaders);

  const parsed = loginSchema.safeParse({
    username: getFormString(formData, "username"),
    password: getFormString(formData, "password"),
  });

  const ipRl = checkRateLimit(`admin-login:ip:${ip}`, 15, 15 * 60 * 1000);
  if (!ipRl.allowed) {
    return {
      success: false,
      error: `Too many login attempts. Retry in ${ipRl.retryAfterSec}s.`,
    };
  }

  if (!parsed.success) {
    return { success: false, error: "Invalid username or password." };
  }

  const userRl = checkRateLimit(
    `admin-login:user:${parsed.data.username.toLowerCase()}`,
    8,
    15 * 60 * 1000
  );
  if (!userRl.allowed) {
    return {
      success: false,
      error: `Too many login attempts for this user. Retry in ${userRl.retryAfterSec}s.`,
    };
  }

  const verified = verifyAdminCredentials(
    parsed.data.username,
    parsed.data.password
  );
  if (verified.misconfigured) {
    console.error(
      "Admin authentication is not configured. Set ADMIN_USERNAME, ADMIN_PASSWORD_HASH (or ADMIN_PASSWORD), and ADMIN_SESSION_SECRET (>= 32 chars)."
    );
    return {
      success: false,
      error: "Admin authentication is not configured on the server.",
    };
  }

  if (!verified.ok) {
    return { success: false, error: "Invalid username or password." };
  }

  const created = await createAdminSession(parsed.data.username);
  if (!created) {
    return { success: false, error: "Failed to initialize session." };
  }

  return { success: true };
}

export async function logoutAdmin(): Promise<{ success: boolean }> {
  await clearAdminSession();
  return { success: true };
}

export async function getAdminSession(): Promise<{ authenticated: boolean }> {
  return { authenticated: await isAdminAuthenticated() };
}

// --- 2. BLOG MANAGER ---
export async function createPost(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { success: false, error: "Unauthorized." };
  }

  const parsed = postInputSchema.safeParse({
    titleVi: getFormString(formData, "titleVi"),
    titleEn: getFormString(formData, "titleEn"),
    titleJp: getFormString(formData, "titleJp"),
    contentVi: getFormString(formData, "contentVi"),
    contentEn: getFormString(formData, "contentEn"),
    contentJp: getFormString(formData, "contentJp"),
    tag: getFormString(formData, "tag") || "general",
    images: getFormString(formData, "images") || "[]",
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid post data.",
    };
  }

  try {
    await prisma.post.create({ data: parsed.data });
    revalidateContentPaths();
    return { success: true };
  } catch (error) {
    console.error("Create post error:", error);
    return { success: false, error: "Database error while creating post." };
  }
}

export async function updatePost(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { success: false, error: "Unauthorized." };
  }

  const idResult = postIdSchema.safeParse(getFormString(formData, "id"));
  if (!idResult.success) {
    return { success: false, error: "Invalid post ID." };
  }

  const parsed = postInputSchema.safeParse({
    titleVi: getFormString(formData, "titleVi"),
    titleEn: getFormString(formData, "titleEn"),
    titleJp: getFormString(formData, "titleJp"),
    contentVi: getFormString(formData, "contentVi"),
    contentEn: getFormString(formData, "contentEn"),
    contentJp: getFormString(formData, "contentJp"),
    tag: getFormString(formData, "tag") || "general",
    images: getFormString(formData, "images") || "[]",
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid post data.",
    };
  }

  try {
    await prisma.post.update({
      where: { id: idResult.data },
      data: parsed.data,
    });
    revalidateContentPaths(idResult.data);
    return { success: true };
  } catch (error) {
    console.error("Update post error:", error);
    return { success: false, error: "Database error while updating post." };
  }
}

export async function deletePost(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { success: false, error: "Unauthorized." };
  }

  const idResult = postIdSchema.safeParse(id);
  if (!idResult.success) {
    return { success: false, error: "Invalid post ID." };
  }

  try {
    await prisma.post.delete({ where: { id: idResult.data } });
    revalidateContentPaths(idResult.data);
    return { success: true };
  } catch (error) {
    console.error("Delete post error:", error);
    return { success: false, error: "Database error while deleting post." };
  }
}

export async function getAllPosts() {
  try {
    return await prisma.post.findMany({ orderBy: { createdAt: "desc" } });
  } catch (error) {
    console.error("Fetch all posts error:", error);
    return [];
  }
}

export async function getAllPostSummaries() {
  try {
    return await prisma.post.findMany({
      select: {
        id: true,
        titleVi: true,
        titleEn: true,
        titleJp: true,
        tag: true,
        images: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Fetch post summaries error:", error);
    return [];
  }
}

export async function getPostsByTag(tag: string) {
  if (!(ALLOWED_TAGS as readonly string[]).includes(tag)) return [];
  try {
    return await prisma.post.findMany({
      where: { tag },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Fetch posts by tag error:", error);
    return [];
  }
}

export async function getPostById(id: string) {
  const idResult = postIdSchema.safeParse(id);
  if (!idResult.success) return null;
  try {
    return await prisma.post.findUnique({ where: { id: idResult.data } });
  } catch (error) {
    console.error("Fetch post by id error:", error);
    return null;
  }
}

// Batched public loader for SSR Home page (2 lightweight queries, skips Markdown bodies).
export async function getHomePageData() {
  try {
    const [posts, sectionRows] = await Promise.all([
      prisma.post.findMany({
        select: {
          id: true,
          titleVi: true,
          titleEn: true,
          titleJp: true,
          tag: true,
          images: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.pageSection.findMany({
        where: {
          sectionKey: {
            in: PUBLIC_SECTION_KEYS.filter((k) => k !== "faq_data"),
          },
        },
        select: {
          sectionKey: true,
          contentEn: true,
          contentVi: true,
          contentJp: true,
        },
      }),
    ]);

    const sections: Record<
      string,
      { contentEn: string; contentVi: string; contentJp: string }
    > = {};
    for (const row of sectionRows) {
      sections[row.sectionKey] = {
        contentEn: row.contentEn,
        contentVi: row.contentVi,
        contentJp: row.contentJp,
      };
    }

    return {
      posts: posts.map((p) => ({
        ...p,
        createdAt: p.createdAt.toISOString(),
      })),
      sections,
    };
  } catch (error) {
    console.error("Fetch home page data error:", error);
    return { posts: [], sections: {} };
  }
}

// --- 3. SECTION CONTENT MANAGER ---
export async function getSectionContent(key: string) {
  if (typeof key !== "string" || !key.trim()) return null;
  const cleanKey = key.trim();

  if (isAdminOnlySectionKey(cleanKey)) {
    const authed = await isAdminAuthenticated();
    if (!authed) return null;
  } else if (!isPublicSectionKey(cleanKey)) {
    return null;
  }

  try {
    return await prisma.pageSection.findUnique({
      where: { sectionKey: cleanKey },
    });
  } catch (error) {
    console.error("Fetch section error:", error);
    return null;
  }
}

export async function saveSectionContent(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { success: false, error: "Unauthorized." };
  }

  const parsed = sectionSaveSchema.safeParse({
    sectionKey: getFormString(formData, "sectionKey"),
    contentEn: getFormString(formData, "contentEn"),
    contentVi: getFormString(formData, "contentVi"),
    contentJp: getFormString(formData, "contentJp"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid section data.",
    };
  }

  const { sectionKey, contentEn, contentVi, contentJp } = parsed.data;
  const payloadErr = validateSectionPayload(
    sectionKey,
    contentEn,
    contentVi,
    contentJp
  );
  if (payloadErr) {
    return { success: false, error: payloadErr };
  }

  try {
    await prisma.pageSection.upsert({
      where: { sectionKey },
      update: { contentEn, contentVi, contentJp },
      create: { sectionKey, contentEn, contentVi, contentJp },
    });

    revalidateContentPaths();
    return { success: true };
  } catch (error) {
    console.error("Save section error:", error);
    return { success: false, error: "Database error while saving section." };
  }
}

// --- 4. ANALYTICS (TRACKING) ---
export async function trackVisit(lang: string): Promise<void> {
  const parsed = trackVisitSchema.safeParse({ lang });
  if (!parsed.success) return;

  const reqHeaders = await headers();
  const ip = getClientIp(reqHeaders);
  const rl = checkRateLimit(`track-visit:${ip}`, 30, 60 * 60 * 1000);
  if (!rl.allowed) return;

  const userAgent = (reqHeaders.get("user-agent") || "unknown")
    .replace(/\0/g, "")
    .slice(0, 300);

  try {
    await prisma.visit.create({
      data: {
        lang: parsed.data.lang,
        userAgent,
      },
    });
  } catch (error) {
    console.error("Tracking error:", error);
  }
}

export async function getAnalyticsData(): Promise<{
  success: boolean;
  totalVisits: number;
  langCount: Record<string, number>;
  chatLogs: Array<{
    id: string;
    mode: string;
    message: string;
    response: string;
    createdAt: Date;
  }>;
  error?: string;
}> {
  try {
    await requireAdmin();
  } catch {
    return {
      success: false,
      totalVisits: 0,
      langCount: {},
      chatLogs: [],
      error: "Unauthorized.",
    };
  }

  try {
    const [totalVisits, groupedLangs, chatLogs] = await Promise.all([
      prisma.visit.count(),
      prisma.visit.groupBy({
        by: ["lang"],
        _count: { lang: true },
      }),
      prisma.chatLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    const langCount: Record<string, number> = { vi: 0, en: 0, jp: 0 };
    for (const row of groupedLangs) {
      langCount[row.lang] = row._count.lang;
    }

    return { success: true, totalVisits, langCount, chatLogs };
  } catch (error) {
    console.error("Fetch analytics error:", error);
    return {
      success: false,
      totalVisits: 0,
      langCount: { vi: 0, en: 0, jp: 0 },
      chatLogs: [],
      error: "Database error while fetching analytics.",
    };
  }
}

// --- 5. GUESTBOOK (Shared 7x10 Board with sakura-portfolio) ---
export async function getGuestbookEntries() {
  try {
    const rows = await prisma.guestbook.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error("Guestbook fetch error:", error);
    return [];
  }
}

export async function addGuestbookEntry(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const reqHeaders = await headers();
  const ip = getClientIp(reqHeaders);
  const rl = checkRateLimit(`guestbook:${ip}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return {
      success: false,
      error: `Rate limit exceeded. Please retry in ${rl.retryAfterSec}s.`,
    };
  }

  const parsed = guestbookEntrySchema.safeParse({
    name: getFormString(formData, "name"),
    message: getFormString(formData, "message"),
    icon: getFormString(formData, "icon"),
    row: getFormString(formData, "row") || "0",
    col: getFormString(formData, "col") || "0",
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid guestbook entry.",
    };
  }

  try {
    await prisma.guestbook.create({
      data: parsed.data,
    });
    revalidatePath("/");
    revalidatePath("/guestbook");
    revalidatePath("/admin");
    return { success: true };
  } catch (error) {
    console.error("Guestbook add error:", error);
    return { success: false, error: "Failed to save guestbook node." };
  }
}

export async function deleteGuestbookEntry(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { success: false, error: "Unauthorized." };
  }

  const idResult = postIdSchema.safeParse(id);
  if (!idResult.success) {
    return { success: false, error: "Invalid entry ID." };
  }

  try {
    await prisma.guestbook.delete({ where: { id: idResult.data } });
    revalidatePath("/");
    revalidatePath("/guestbook");
    revalidatePath("/admin");
    return { success: true };
  } catch (error) {
    console.error("Guestbook delete error:", error);
    return { success: false, error: "Failed to delete guestbook entry." };
  }
}
