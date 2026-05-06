import path from "node:path";

const ALLOWED = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

export function maxUploadBytes(): number {
  const mb = Number(process.env.MAX_UPLOAD_MB ?? "8");
  if (!Number.isFinite(mb) || mb <= 0) return 8 * 1024 * 1024;
  return Math.floor(mb * 1024 * 1024);
}

export function uploadDir(): string {
  const raw = process.env.UPLOAD_DIR ?? "uploads";
  return path.isAbsolute(raw) ? raw : path.join(process.cwd(), raw);
}

export function extensionForMime(mime: string): string | undefined {
  return ALLOWED.get(mime);
}

export function isAllowedMime(mime: string): boolean {
  return ALLOWED.has(mime);
}

/** 部分客户端上传时 `file.type` 为空，用文件名推断 MIME */
export function inferImageMimeFromFilename(filename: string): string | undefined {
  const base = filename.trim().toLowerCase().split(/[/\\]/).pop() ?? "";
  if (base.endsWith(".jpg") || base.endsWith(".jpeg")) return "image/jpeg";
  if (base.endsWith(".png")) return "image/png";
  if (base.endsWith(".webp")) return "image/webp";
  return undefined;
}
