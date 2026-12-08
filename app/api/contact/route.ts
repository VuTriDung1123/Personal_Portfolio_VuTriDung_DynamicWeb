import path from "node:path";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { contactRequestSchema } from "@/lib/validation";

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_REQUEST_BYTES = 6 * 1024 * 1024; // 6 MB cap including multipart overhead

// Unified safer allowlist with sakura-portfolio (adds .md, excludes .zip executables)
const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".txt",
  ".md",
  ".csv",
  ".doc",
  ".docx",
]);

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "", // Some browsers omit MIME for .md/.txt
]);

function sanitizeFilename(original: string): string {
  const base = path.basename(original).replace(/[^a-zA-Z0-9._-]/g, "_");
  const trimmed = base.replace(/^\.+/, "") || "attachment";
  return trimmed.slice(0, 100);
}

function matchesMagicBytes(ext: string, buf: Buffer): boolean {
  if (ext === ".txt" || ext === ".md" || ext === ".csv") {
    return !buf.includes(0x00);
  }
  if (buf.length < 4) return false;
  switch (ext) {
    case ".pdf":
      return buf.subarray(0, 5).toString("ascii") === "%PDF-";
    case ".png":
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47
      );
    case ".jpg":
    case ".jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case ".gif": {
      const hdr = buf.subarray(0, 6).toString("ascii");
      return hdr === "GIF87a" || hdr === "GIF89a";
    }
    case ".webp":
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case ".docx":
      return buf[0] === 0x50 && buf[1] === 0x4b;
    case ".doc":
      return (
        buf[0] === 0xd0 &&
        buf[1] === 0xcf &&
        buf[2] === 0x11 &&
        buf[3] === 0xe0
      );
    default:
      return false;
  }
}

async function verifyRecaptcha(
  token: string,
  secret: string,
  remoteIp: string
): Promise<{ success: boolean; hostname?: string }> {
  const body = new URLSearchParams({
    secret,
    response: token,
  });
  if (remoteIp && remoteIp !== "unknown") {
    body.set("remoteip", remoteIp);
  }

  const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) return { success: false };
  const data = (await res.json()) as { success?: boolean; hostname?: string };
  return { success: data.success === true, hostname: data.hostname };
}

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`api-contact:${ip}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: `[ERROR]: RATE_LIMIT_EXCEEDED. Retry in ${rl.retryAfterSec}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSec) },
      }
    );
  }

  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { error: "[ERROR]: PAYLOAD_TOO_LARGE (Max 4MB attachment)" },
      { status: 413 }
    );
  }

  const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY?.trim();
  const emailUser = process.env.EMAIL_USER?.trim();
  const emailPass = process.env.EMAIL_PASS?.trim();
  const emailTo = process.env.EMAIL_TO?.trim() || emailUser;

  if (!recaptchaSecret || !emailUser || !emailPass || !emailTo) {
    console.error(
      "Contact API misconfigured: missing RECAPTCHA_SECRET_KEY, EMAIL_USER, or EMAIL_PASS."
    );
    return NextResponse.json(
      { error: "[ERROR]: CONTACT_SERVICE_UNAVAILABLE" },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "[ERROR]: INVALID_FORM_DATA" },
      { status: 400 }
    );
  }

  const getStr = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v : "";
  };

  const parsed = contactRequestSchema.safeParse({
    email: getStr("email"),
    subject: getStr("subject"),
    message: getStr("message").replace(/\0/g, ""),
    recaptchaToken: getStr("recaptchaToken"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: `[ERROR]: ${parsed.error.issues[0]?.message || "INVALID_INPUT"}`,
      },
      { status: 400 }
    );
  }

  try {
    const captcha = await verifyRecaptcha(
      parsed.data.recaptchaToken,
      recaptchaSecret,
      ip
    );
    if (!captcha.success) {
      return NextResponse.json(
        { error: "[ERROR]: RECAPTCHA_VERIFICATION_FAILED" },
        { status: 400 }
      );
    }

    // Prevent cross-domain reCAPTCHA token reuse in production (parity with sakura-portfolio)
    if (process.env.NODE_ENV === "production" && captcha.hostname) {
      const reqHost = (req.headers.get("host") || "")
        .split(":")[0]
        ?.toLowerCase();
      if (
        reqHost &&
        reqHost !== "localhost" &&
        reqHost !== "127.0.0.1" &&
        captcha.hostname.toLowerCase() !== reqHost
      ) {
        console.warn(
          `[CONTACT] reCAPTCHA hostname mismatch: got "${captcha.hostname}", expected "${reqHost}"`
        );
        return NextResponse.json(
          { error: "[ERROR]: RECAPTCHA_DOMAIN_MISMATCH" },
          { status: 400 }
        );
      }
    }
  } catch (err) {
    console.error("reCAPTCHA verification error:", err);
    return NextResponse.json(
      { error: "[ERROR]: CAPTCHA_SERVICE_ERROR" },
      { status: 502 }
    );
  }

  const attachments: Array<{
    filename: string;
    content: Buffer;
    contentType?: string;
  }> = [];

  const maybeFile = formData.get("file");
  if (maybeFile instanceof File && maybeFile.size > 0) {
    if (maybeFile.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "[ERROR]: FILE_TOO_LARGE (Max 4MB)" },
        { status: 413 }
      );
    }

    const safeName = sanitizeFilename(maybeFile.name || "attachment");
    const ext = path.extname(safeName).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { error: "[ERROR]: UNSUPPORTED_FILE_EXTENSION" },
        { status: 400 }
      );
    }

    const mime = (maybeFile.type || "").toLowerCase().trim();
    if (!ALLOWED_MIME_TYPES.has(mime)) {
      return NextResponse.json(
        { error: "[ERROR]: UNSUPPORTED_FILE_TYPE" },
        { status: 400 }
      );
    }

    const fileBuffer = Buffer.from(await maybeFile.arrayBuffer());
    if (!matchesMagicBytes(ext, fileBuffer)) {
      return NextResponse.json(
        { error: "[ERROR]: FILE_SIGNATURE_MISMATCH" },
        { status: 400 }
      );
    }

    attachments.push({
      filename: safeName,
      content: fileBuffer,
      contentType: mime || "application/octet-stream",
    });
  }

  let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;
  try {
    const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const smtpPort = Number(process.env.SMTP_PORT || "465");

    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number.isFinite(smtpPort) ? smtpPort : 465,
      secure: smtpPort === 465,
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    await transporter.sendMail({
      from: `"Portfolio Contact" <${emailUser}>`,
      to: emailTo,
      replyTo: parsed.data.email,
      subject: `[Portfolio Contact] ${parsed.data.subject}`,
      text: [
        `From: ${parsed.data.email}`,
        `IP: ${ip}`,
        `Subject: ${parsed.data.subject}`,
        "",
        "Message:",
        parsed.data.message,
      ].join("\n"),
      attachments,
    });

    // Generic auto-reply without echoing untrusted input (parity with sakura-portfolio)
    let autoReplySent = true;
    try {
      await transporter.sendMail({
        from: `"Vũ Trí Dũng (Terminal)" <${emailUser}>`,
        to: parsed.data.email,
        subject: "[Auto-Reply] Message received // Vu Tri Dung Portfolio",
        text:
          "Hello / Xin chào,\n\n" +
          "Thank you for contacting Vu Tri Dung via the Terminal Portfolio.\n" +
          "Your message has been logged and I will get back to you as soon as possible.\n\n" +
          "If you did not submit this message, please ignore this email.\n\n" +
          "Best regards,\nVu Tri Dung.",
      });
    } catch (autoReplyErr) {
      autoReplySent = false;
      console.warn(
        "[CONTACT] Auto-reply failed (admin email already delivered):",
        autoReplyErr instanceof Error ? autoReplyErr.message : autoReplyErr
      );
    }

    return NextResponse.json({ success: true, autoReplySent });
  } catch (error) {
    console.error("Contact email send error:", error);
    return NextResponse.json(
      { error: "[ERROR]: TRANSMISSION_FAILED" },
      { status: 500 }
    );
  } finally {
    transporter?.close();
  }
}
