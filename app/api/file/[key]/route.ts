import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { uploadDir } from "@/lib/upload-config";

// storageKey = `${randomUUID()}${ext}` e.g. 8b7e...-....jpg
const SAFE_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string }> },
) {
  const { key } = await context.params;
  if (!SAFE_KEY.test(key)) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }

  const row = await prisma.attachment.findUnique({ where: { storageKey: key } });
  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const abs = path.join(uploadDir(), key);
  try {
    const s = await stat(abs);
    if (!s.isFile()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const stream = createReadStream(abs);
  const web = Readable.toWeb(stream) as unknown as ReadableStream;

  return new NextResponse(web, {
    headers: {
      "Content-Type": row.mimeType,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
