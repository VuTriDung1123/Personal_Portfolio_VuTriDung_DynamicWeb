import { z } from "zod";

export const ALLOWED_LANGS = ["en", "vi", "jp"] as const;
export type ValidLang = (typeof ALLOWED_LANGS)[number];

export const ALLOWED_MODES = ["hacker", "sakura"] as const;
export type ValidMode = (typeof ALLOWED_MODES)[number];

export const ALLOWED_TAGS = [
  "my_confessions",
  "uni_projects",
  "personal_projects",
  "achievements",
  "it_events",
  "other_events",
  "lang_certs",
  "tech_certs",
  "other_certs",
  "general",
] as const;

export const PUBLIC_SECTION_KEYS = [
  "about",
  "career",
  "skills",
  "profile",
  "experience",
  "contact",
  "hero",
  "global_config",
  "faq_data",
] as const;

export const ADMIN_ONLY_SECTION_KEYS = ["ai_config"] as const;

export const ALL_SECTION_KEYS = [
  ...PUBLIC_SECTION_KEYS,
  ...ADMIN_ONLY_SECTION_KEYS,
] as const;

export const JSON_SECTION_KEYS = new Set<string>([
  "profile",
  "contact",
  "skills",
  "experience",
  "hero",
  "global_config",
  "faq_data",
  "ai_config",
]);

// Synced with sakura-portfolio
export const DEFAULT_ALLOWED_IMAGE_HOSTS = [
  "i.imgur.com",
  "res.cloudinary.com",
  "images.unsplash.com",
  "avatars.githubusercontent.com",
  "raw.githubusercontent.com",
  "lh3.googleusercontent.com",
  "placehold.co",
] as const;

export const ALLOWED_NEXT_IMAGE_HOSTS = new Set<string>(
  DEFAULT_ALLOWED_IMAGE_HOSTS
);

// Shared icon superset across Hacker & Sakura guestbook (same PostgreSQL table)
export const HACKER_GUESTBOOK_ICONS = [
  "👾",
  "💀",
  "⚡",
  "🔐",
  "🖥️",
  "🤖",
  "🛰️",
  "📡",
  "🟢",
  "🔥",
] as const;

export const SAKURA_GUESTBOOK_ICONS = [
  "🌸",
  "🍡",
  "🦊",
  "⛩️",
  "🍵",
  "🎐",
  "🎋",
  "🎎",
  "🎏",
  "🍣",
] as const;

export const ALLOWED_GUESTBOOK_ICONS = [
  ...HACKER_GUESTBOOK_ICONS,
  ...SAKURA_GUESTBOOK_ICONS,
] as const;

export const GUESTBOOK_MAX_ROWS = 7;
export const GUESTBOOK_MAX_COLS = 10;
export const MAX_GUESTBOOK_NAME_LEN = 25;
export const MAX_GUESTBOOK_MSG_LEN = 150;

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;
const HEADER_INJECTION_RE = /[\r\n]/;

export function isValidLang(value: unknown): value is ValidLang {
  return (
    typeof value === "string" &&
    (ALLOWED_LANGS as readonly string[]).includes(value)
  );
}

export function isPublicSectionKey(key: string): boolean {
  return (PUBLIC_SECTION_KEYS as readonly string[]).includes(key);
}

export function isAdminOnlySectionKey(key: string): boolean {
  return (ADMIN_ONLY_SECTION_KEYS as readonly string[]).includes(key);
}

export function isSingleValidEmail(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  if (/[\r\n\0,;<>()[\]\\"\s]/.test(trimmed)) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(
    trimmed
  );
}

export function sanitizeUrl(
  raw: string | undefined | null,
  options: { allowRelative?: boolean; allowMailto?: boolean; allowTel?: boolean } = {}
): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || CONTROL_CHARS_RE.test(trimmed)) {
    return null;
  }

  if (options.allowRelative && trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const allowedProtocols = new Set(["http:", "https:"]);
    if (options.allowMailto) allowedProtocols.add("mailto:");
    if (options.allowTel) allowedProtocols.add("tel:");
    if (!allowedProtocols.has(parsed.protocol)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isNextImageOptimizable(src: string): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const parsed = new URL(src);
    return (
      parsed.protocol === "https:" &&
      ALLOWED_NEXT_IMAGE_HOSTS.has(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export function parseJsonArray<T = unknown>(raw: string | undefined | null): T[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function parseJsonObject<T extends Record<string, unknown>>(
  raw: string | undefined | null
): T | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as T;
    }
    return null;
  } catch {
    return null;
  }
}

export function parseSafeImageList(raw: unknown, maxItems = 30): string[] {
  let items: unknown[] = [];
  if (Array.isArray(raw)) {
    items = raw;
  } else if (typeof raw === "string") {
    items = parseJsonArray<unknown>(raw);
  }
  const safe: string[] = [];
  for (const item of items) {
    if (safe.length >= maxItems) break;
    if (typeof item !== "string") continue;
    const url = sanitizeUrl(item, { allowRelative: true });
    if (url) safe.push(url);
  }
  return safe;
}

export function getCorsHeaders(
  req: Request,
  methods: string,
  allowPublicOrigin = false
): Record<string, string> {
  const origin = req.headers.get("origin");
  const allowedOrigins = (process.env.ALLOWED_CORS_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": methods,
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };

  if (origin && allowedOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  } else if (allowPublicOrigin) {
    headers["Access-Control-Allow-Origin"] = "*";
  }

  return headers;
}

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required").max(100),
  password: z.string().min(1, "Password is required").max(200),
});

export const postIdSchema = z
  .string()
  .trim()
  .min(1, "Invalid ID")
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid ID format");

const imagesJsonSchema = z.string().max(50_000).refine(
  (val) => {
    try {
      const parsed: unknown = JSON.parse(val);
      if (!Array.isArray(parsed) || parsed.length > 30) return false;
      return parsed.every(
        (item) =>
          typeof item === "string" &&
          sanitizeUrl(item, { allowRelative: true }) !== null
      );
    } catch {
      return false;
    }
  },
  {
    message:
      "Images must be a JSON array of up to 30 valid http(s) or relative URLs",
  }
);

// Aligned with sakura-portfolio: require at least ONE language title.
export const postInputSchema = z
  .object({
    titleVi: z.string().trim().max(300),
    titleEn: z.string().trim().max(300),
    titleJp: z.string().trim().max(300),
    contentVi: z.string().max(200_000),
    contentEn: z.string().max(200_000),
    contentJp: z.string().max(200_000),
    tag: z.enum(ALLOWED_TAGS),
    images: imagesJsonSchema,
  })
  .refine((d) => Boolean(d.titleVi || d.titleEn || d.titleJp), {
    message: "At least one title (VI, EN, or JP) is required",
  });

export const sectionSaveSchema = z.object({
  sectionKey: z.enum(ALL_SECTION_KEYS),
  contentEn: z.string().max(200_000),
  contentVi: z.string().max(200_000),
  contentJp: z.string().max(200_000),
});

export const trackVisitSchema = z.object({
  lang: z.enum(ALLOWED_LANGS),
});

export const guestbookEntrySchema = z.object({
  name: z
    .string()
    .transform((v) => v.replace(/\0/g, "").trim())
    .pipe(
      z
        .string()
        .min(1, `Name must be 1-${MAX_GUESTBOOK_NAME_LEN} chars`)
        .max(MAX_GUESTBOOK_NAME_LEN, `Name max ${MAX_GUESTBOOK_NAME_LEN} chars`)
    ),
  message: z
    .string()
    .transform((v) => v.replace(/\0/g, "").trim())
    .pipe(
      z
        .string()
        .min(1, `Message must be 1-${MAX_GUESTBOOK_MSG_LEN} chars`)
        .max(
          MAX_GUESTBOOK_MSG_LEN,
          `Message max ${MAX_GUESTBOOK_MSG_LEN} chars`
        )
    ),
  icon: z.enum(ALLOWED_GUESTBOOK_ICONS),
  row: z.coerce
    .number()
    .int()
    .min(0)
    .max(GUESTBOOK_MAX_ROWS - 1),
  col: z.coerce
    .number()
    .int()
    .min(0)
    .max(GUESTBOOK_MAX_COLS - 1),
});

export const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "ai"]),
        content: z.string().trim().min(1).max(2000),
      })
    )
    .min(1, "At least one message is required")
    .max(40, "Too many messages"),
  language: z.enum(ALLOWED_LANGS).default("en"),
  theme: z.enum(ALLOWED_MODES).default("hacker"),
});

export const contactRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .refine(isSingleValidEmail, "Invalid email address"),
  subject: z
    .string()
    .trim()
    .min(1, "Subject is required")
    .max(200, "Subject is too long")
    .refine((v) => !HEADER_INJECTION_RE.test(v), "Invalid subject format"),
  message: z
    .string()
    .trim()
    .min(1, "Message is required")
    .max(5000, "Message is too long"),
  recaptchaToken: z
    .string()
    .trim()
    .min(1, "Missing human verification")
    .max(4096),
});

export function validateSectionPayload(
  sectionKey: string,
  contentEn: string,
  contentVi: string,
  contentJp: string
): string | null {
  if (!JSON_SECTION_KEYS.has(sectionKey)) return null;

  const isSingleLang =
    sectionKey === "global_config" || sectionKey === "ai_config";
  const fields: Array<[string, string]> = isSingleLang
    ? [["contentEn", contentEn]]
    : [
        ["contentEn", contentEn],
        ["contentVi", contentVi],
        ["contentJp", contentJp],
      ];

  for (const [label, raw] of fields) {
    if (!raw.trim()) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return `Invalid JSON in ${label}`;
    }

    if (sectionKey === "global_config") {
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return "global_config must be a JSON object";
      }
      const cfg = parsed as { resumeUrl?: unknown };
      if (typeof cfg.resumeUrl === "string" && cfg.resumeUrl.trim() !== "") {
        if (!sanitizeUrl(cfg.resumeUrl, { allowRelative: true })) {
          return "Invalid Resume URL (must be http(s):// or relative /path)";
        }
      }
    } else if (sectionKey === "hero") {
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return `Hero (${label}) must be a JSON object`;
      }
      const hero = parsed as { avatarUrl?: unknown; typewriter?: unknown };
      if (typeof hero.avatarUrl === "string" && hero.avatarUrl.trim() !== "") {
        if (!sanitizeUrl(hero.avatarUrl, { allowRelative: true })) {
          return `Invalid Avatar URL in ${label}`;
        }
      }
      if (typeof hero.typewriter === "string" && hero.typewriter.trim() !== "") {
        try {
          const tw: unknown = JSON.parse(hero.typewriter);
          if (!Array.isArray(tw) || !tw.every((w) => typeof w === "string")) {
            return `Typewriter in ${label} must be a JSON array of strings`;
          }
        } catch {
          return `Typewriter in ${label} must be valid JSON`;
        }
      }
    } else if (sectionKey === "ai_config") {
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return "ai_config must be a JSON object";
      }
    } else if (!Array.isArray(parsed)) {
      return `${sectionKey} (${label}) must be a JSON array`;
    }
  }

  return null;
}
