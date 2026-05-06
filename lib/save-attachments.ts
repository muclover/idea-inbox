import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import {
  extensionForMime,
  inferImageMimeFromFilename,
  isAllowedMime,
  maxUploadBytes,
  uploadDir,
} from "@/lib/upload-config";

type Tx = Prisma.TransactionClient;

function collectImageFiles(formData: FormData, fieldName: string): File[] {
  return formData
    .getAll(fieldName)
    .filter((x): x is File => x instanceof File && x.size > 0);
}

export async function saveAttachmentsForNote(
  tx: Tx,
  noteId: string,
  files: File[],
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const maxBytes = maxUploadBytes();
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });

  for (const file of files) {
    let mime = file.type?.trim() || "";
    if (!mime || mime === "application/octet-stream") {
      mime = inferImageMimeFromFilename(file.name) ?? "";
    }
    if (!isAllowedMime(mime)) {
      return { ok: false, reason: "仅支持 JPEG / PNG / WebP（含从文件名识别的类型）" };
    }
    if (file.size > maxBytes) {
      return { ok: false, reason: "图片超过大小限制" };
    }

    const buf = Buffer.from(await file.arrayBuffer());
    if (buf.length > maxBytes) {
      return { ok: false, reason: "图片超过大小限制" };
    }

    const ext = extensionForMime(mime);
    if (!ext) {
      return { ok: false, reason: "不支持的图片类型" };
    }

    const storageKey = `${randomUUID()}${ext}`;
    await writeFile(path.join(dir, storageKey), buf);

    await tx.attachment.create({
      data: {
        noteId,
        storageKey,
        mimeType: mime,
        sizeBytes: buf.length,
      },
    });
  }

  return { ok: true };
}

export function getImagesFromForm(formData: FormData): File[] {
  return collectImageFiles(formData, "images");
}
