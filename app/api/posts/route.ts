import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { isAuthorizedAdminApiRequest } from "@/lib/auth";
import {
  ALLOWED_TAGS,
  getCorsHeaders,
  parseSafeImageList,
  postIdSchema,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

const postBodySchema = z.object({
  titleVi: z.string().trim().max(300).optional(),
  titleEn: z.string().trim().max(300).optional(),
  titleJp: z.string().trim().max(300).optional(),
  contentVi: z.string().max(200_000).optional(),
  contentEn: z.string().max(200_000).optional(),
  contentJp: z.string().max(200_000).optional(),
  tag: z.enum(ALLOWED_TAGS).optional(),
  images: z.union([z.string().max(50_000), z.array(z.string()).max(30)]).optional(),
});

function jsonResponse(
  req: Request,
  data: unknown,
  status = 200,
  options?: { allowPublicCors?: boolean; methods?: string }
) {
  return NextResponse.json(data, {
    status,
    headers: getCorsHeaders(
      req,
      options?.methods ?? "GET, POST, PUT, DELETE, OPTIONS",
      options?.allowPublicCors ?? false
    ),
  });
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req, "GET, POST, PUT, DELETE, OPTIONS", false),
  });
}

// Public read-only list of posts
export async function GET(req: Request) {
  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: "desc" },
    });
    return jsonResponse(req, posts, 200, {
      allowPublicCors: true,
      methods: "GET, OPTIONS",
    });
  } catch (error) {
    console.error("API GET /api/posts error:", error);
    return jsonResponse(req, { error: "Failed to load posts" }, 500, {
      allowPublicCors: true,
      methods: "GET, OPTIONS",
    });
  }
}

// Admin-only: Create post (explicit field allowlist)
export async function POST(req: Request) {
  if (!(await isAuthorizedAdminApiRequest(req))) {
    return jsonResponse(req, { error: "Unauthorized" }, 401);
  }

  try {
    const raw = await req.json();
    const parsed = postBodySchema.safeParse(raw);
    if (!parsed.success) {
      return jsonResponse(
        req,
        { error: parsed.error.issues[0]?.message || "Invalid payload" },
        400
      );
    }

    const d = parsed.data;
    const titleVi = d.titleVi ?? "";
    const titleEn = d.titleEn ?? "";
    const titleJp = d.titleJp ?? "";
    if (!titleVi && !titleEn && !titleJp) {
      return jsonResponse(req, { error: "At least one title is required" }, 400);
    }

    const newPost = await prisma.post.create({
      data: {
        titleVi,
        titleEn,
        titleJp,
        contentVi: d.contentVi ?? "",
        contentEn: d.contentEn ?? "",
        contentJp: d.contentJp ?? "",
        tag: d.tag ?? "general",
        images: JSON.stringify(parseSafeImageList(d.images)),
      },
    });

    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath("/admin");
    return jsonResponse(req, newPost, 201);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return jsonResponse(req, { error: "Malformed JSON body" }, 400);
    }
    console.error("API POST /api/posts error:", error);
    return jsonResponse(req, { error: "Failed to create post" }, 500);
  }
}

// Admin-only: Update post
export async function PUT(req: Request) {
  if (!(await isAuthorizedAdminApiRequest(req))) {
    return jsonResponse(req, { error: "Unauthorized" }, 401);
  }

  try {
    const raw = (await req.json()) as Record<string, unknown>;
    const idCheck = postIdSchema.safeParse(raw?.id);
    if (!idCheck.success) {
      return jsonResponse(req, { error: "Invalid or missing post ID" }, 400);
    }

    const parsed = postBodySchema.safeParse(raw);
    if (!parsed.success) {
      return jsonResponse(
        req,
        { error: parsed.error.issues[0]?.message || "Invalid payload" },
        400
      );
    }

    const d = parsed.data;
    const updateData: Record<string, string> = {};
    if (d.titleVi !== undefined) updateData.titleVi = d.titleVi;
    if (d.titleEn !== undefined) updateData.titleEn = d.titleEn;
    if (d.titleJp !== undefined) updateData.titleJp = d.titleJp;
    if (d.contentVi !== undefined) updateData.contentVi = d.contentVi;
    if (d.contentEn !== undefined) updateData.contentEn = d.contentEn;
    if (d.contentJp !== undefined) updateData.contentJp = d.contentJp;
    if (d.tag !== undefined) updateData.tag = d.tag;
    if (d.images !== undefined) {
      updateData.images = JSON.stringify(parseSafeImageList(d.images));
    }

    if (Object.keys(updateData).length === 0) {
      return jsonResponse(req, { error: "No updatable fields provided" }, 400);
    }

    const updated = await prisma.post.update({
      where: { id: idCheck.data },
      data: updateData,
    });

    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${idCheck.data}`);
    revalidatePath("/admin");
    return jsonResponse(req, updated, 200);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return jsonResponse(req, { error: "Malformed JSON body" }, 400);
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return jsonResponse(req, { error: "Post not found" }, 404);
    }
    console.error("API PUT /api/posts error:", error);
    return jsonResponse(req, { error: "Failed to update post" }, 500);
  }
}

// Admin-only: Delete post
export async function DELETE(req: Request) {
  if (!(await isAuthorizedAdminApiRequest(req))) {
    return jsonResponse(req, { error: "Unauthorized" }, 401);
  }

  try {
    const { searchParams } = new URL(req.url);
    const idCheck = postIdSchema.safeParse(searchParams.get("id"));
    if (!idCheck.success) {
      return jsonResponse(req, { error: "Missing or invalid post ID" }, 400);
    }

    await prisma.post.delete({ where: { id: idCheck.data } });

    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${idCheck.data}`);
    revalidatePath("/admin");
    return jsonResponse(req, { success: true }, 200);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return jsonResponse(req, { error: "Post not found" }, 404);
    }
    console.error("API DELETE /api/posts error:", error);
    return jsonResponse(req, { error: "Failed to delete post" }, 500);
  }
}
