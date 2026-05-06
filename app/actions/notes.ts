"use server";

import { unlink } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { listPathFromForm, inboxPath, withToast } from "@/lib/inbox-path";
import { parseTagsFromField, tagCanonical } from "@/lib/note-tags";
import { getImagesFromForm, saveAttachmentsForNote } from "@/lib/save-attachments";
import { uploadDir } from "@/lib/upload-config";

export async function createNote(formData: FormData): Promise<void> {
  const back = listPathFromForm(formData);
  const content = String(formData.get("content") ?? "").trim();
  const folderRaw = formData.get("folderId");
  const folderId =
    folderRaw === null || folderRaw === "" || folderRaw === "inbox"
      ? null
      : String(folderRaw);

  const images = getImagesFromForm(formData);
  const labels = parseTagsFromField(String(formData.get("tags") ?? ""));

  if (!content && images.length === 0) {
    redirect(withToast(back, "empty"));
  }

  if (folderId) {
    const exists = await prisma.folder.findUnique({ where: { id: folderId } });
    if (!exists) {
      redirect(inboxPath(null));
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      const note = await tx.note.create({
        data: {
          content,
          folderId,
        },
      });

      if (images.length > 0) {
        const saved = await saveAttachmentsForNote(tx, note.id, images);
        if (!saved.ok) {
          throw new Error(saved.reason);
        }
      }

      for (const label of labels) {
        const canonical = tagCanonical(label);
        const tagRow = await tx.tag.upsert({
          where: { canonical },
          create: { canonical, label },
          update: {},
        });
        await tx.noteTag.create({
          data: { noteId: note.id, tagId: tagRow.id },
        });
      }
    });
  } catch {
    redirect(withToast(back, "save"));
  }

  redirect(withToast(back, "saved"));
}

export async function archiveNote(formData: FormData): Promise<void> {
  const noteId = String(formData.get("noteId") ?? "");
  const back = listPathFromForm(formData);

  if (!noteId) {
    redirect(back);
  }

  const result = await prisma.note.updateMany({
    where: { id: noteId, archivedAt: null },
    data: { archivedAt: new Date() },
  });

  if (result.count === 0) {
    redirect(back);
  }

  redirect(withToast(back, "archived"));
}

export async function deleteNote(formData: FormData): Promise<void> {
  const noteId = String(formData.get("noteId") ?? "");
  const back = listPathFromForm(formData);

  if (!noteId) {
    redirect(back);
  }

  const note = await prisma.note.findUnique({
    where: { id: noteId },
    select: { id: true, attachments: { select: { storageKey: true } } },
  });

  if (!note) {
    redirect(back);
  }

  const dir = uploadDir();

  try {
    for (const { storageKey } of note.attachments) {
      try {
        await unlink(path.join(dir, storageKey));
      } catch {
        /* 文件缺失不阻塞删除 */
      }
    }
    await prisma.note.delete({ where: { id: noteId } });
  } catch {
    redirect(withToast(back, "delete_failed"));
  }

  redirect(withToast(back, "deleted"));
}