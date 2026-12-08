import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { isAuthorizedAdminApiRequest } from "@/lib/auth";
import {
  getCorsHeaders,
  isAdminOnlySectionKey,
  isPublicSectionKey,
  sectionSaveSchema,
  validateSectionPayload,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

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
      options?.methods ?? "GET, POST, OPTIONS",
      options?.allowPublicCors ?? false
    ),
  });
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req, "GET, POST, OPTIONS", false),
  });
}

// Public read for allowlisted sections; ai_config requires admin auth.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key")?.trim();

  if (!key) {
    return jsonResponse(req, { error: "Missing section key" }, 400, {
      allowPublicCors: true,
      methods: "GET, OPTIONS",
    });
  }

  if (isAdminOnlySectionKey(key)) {
    if (!(await isAuthorizedAdminApiRequest(req))) {
      return jsonResponse(req, { error: "Forbidden" }, 403);
    }
  } else if (!isPublicSectionKey(key)) {
    return jsonResponse(req, { error: "Unknown section key" }, 404, {
      allowPublicCors: true,
      methods: "GET, OPTIONS",
    });
  }

  try {
    const section = await prisma.pageSection.findUnique({
      where: { sectionKey: key },
    });
    return jsonResponse(req, section || {}, 200, {
      allowPublicCors: isPublicSectionKey(key),
      methods: "GET, OPTIONS",
    });
  } catch (error) {
    console.error("API GET /api/sections error:", error);
    return jsonResponse(req, { error: "Failed to load section" }, 500);
  }
}

// Admin-only: Upsert page section
export async function POST(req: Request) {
  if (!(await isAuthorizedAdminApiRequest(req))) {
    return jsonResponse(req, { error: "Unauthorized" }, 401);
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const parsed = sectionSaveSchema.safeParse({
      sectionKey: typeof body?.sectionKey === "string" ? body.sectionKey.trim() : "",
      contentEn: typeof body?.contentEn === "string" ? body.contentEn : "",
      contentVi: typeof body?.contentVi === "string" ? body.contentVi : "",
      contentJp: typeof body?.contentJp === "string" ? body.contentJp : "",
    });

    if (!parsed.success) {
      return jsonResponse(
        req,
        { error: parsed.error.issues[0]?.message || "Invalid section payload" },
        400
      );
    }

    const { sectionKey, contentEn, contentVi, contentJp } = parsed.data;
    const payloadErr = validateSectionPayload(
      sectionKey,
      contentEn,
      contentVi,
      contentJp
    );
    if (payloadErr) {
      return jsonResponse(req, { error: payloadErr }, 400);
    }

    const updated = await prisma.pageSection.upsert({
      where: { sectionKey },
      update: { contentEn, contentVi, contentJp },
      create: { sectionKey, contentEn, contentVi, contentJp },
    });

    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath("/faq");
    revalidatePath("/admin");
    return jsonResponse(req, updated, 200);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return jsonResponse(req, { error: "Malformed JSON body" }, 400);
    }
    console.error("API POST /api/sections error:", error);
    return jsonResponse(req, { error: "Failed to save section" }, 500);
  }
}
