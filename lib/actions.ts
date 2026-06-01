"use server";

import prisma from "./prisma"; 
import { revalidatePath } from "next/cache";

// --- ADMIN AUTH ---
export async function checkAdmin(formData: FormData) {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  
  const VALID_USER = "admin"; 
  const VALID_PASS = "Dung2005";
  
  if (username?.trim() === VALID_USER && password?.trim() === VALID_PASS) {
    return { success: true };
  }
  return { success: false };
}

// --- BLOG MANAGER ---
export async function createPost(formData: FormData) {
  const data = {
    titleVi: formData.get("titleVi") as string || "",
    titleEn: formData.get("titleEn") as string || "",
    titleJp: formData.get("titleJp") as string || "",
    contentVi: formData.get("contentVi") as string || "",
    contentEn: formData.get("contentEn") as string || "",
    contentJp: formData.get("contentJp") as string || "",
    tag: formData.get("tag") as string || "general",
    images: (formData.get("images") as string) || "[]",
  };

  try {
    await prisma.post.create({ data });
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath("/admin");
  } catch (error) {
    console.error("Create error:", error);
  }
}

export async function updatePost(formData: FormData) {
  const id = formData.get("id") as string;
  const data = {
    titleVi: formData.get("titleVi") as string || "",
    titleEn: formData.get("titleEn") as string || "",
    titleJp: formData.get("titleJp") as string || "",
    contentVi: formData.get("contentVi") as string || "",
    contentEn: formData.get("contentEn") as string || "",
    contentJp: formData.get("contentJp") as string || "",
    tag: formData.get("tag") as string || "general",
    images: (formData.get("images") as string) || "[]",
  };

  try {
    await prisma.post.update({ where: { id }, data });
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath("/admin");
    return { success: true };
  } catch (error) {
    console.error("Update error:", error);
    return { success: false, error };
  }
}

export async function deletePost(id: string) {
    try {
        await prisma.post.delete({ where: { id } });
        revalidatePath("/");
        revalidatePath("/blog");
        revalidatePath("/admin");
    } catch (error) {
        console.error("Delete error:", error);
    }
}

export async function getAllPosts() {
  try { return await prisma.post.findMany({ orderBy: { createdAt: "desc" } }); } catch { return []; }
}

export async function getPostsByTag(tag: string) {
  try { return await prisma.post.findMany({ where: { tag }, orderBy: { createdAt: "desc" } }); } catch { return []; }
}

export async function getPostById(id: string) {
  try { return await prisma.post.findUnique({ where: { id } }); } catch { return null; }
}

// --- SECTION CONTENT MANAGER ---
export async function getSectionContent(key: string) {
  try {
    return await prisma.pageSection.findUnique({ where: { sectionKey: key } });
  } catch (error) {
    console.error("Fetch section error:", error);
    return null;
  }
}

export async function saveSectionContent(formData: FormData) {
  const sectionKey = formData.get("sectionKey") as string;
  const contentEn = formData.get("contentEn") as string;
  const contentVi = formData.get("contentVi") as string;
  const contentJp = formData.get("contentJp") as string;

  try {
    await prisma.pageSection.upsert({
      where: { sectionKey: sectionKey },
      update: { contentEn, contentVi, contentJp },
      create: { sectionKey, contentEn, contentVi, contentJp },
    });

    revalidatePath("/"); 
    revalidatePath("/admin"); 
    return { success: true };
  } catch (error) {
    console.error("Save section error:", error);
    return { success: false };
  }
}