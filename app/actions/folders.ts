"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import {
  folderFromRedirectField,
  inboxPath,
  listPathFromForm,
  parseListView,
  withToast,
} from "@/lib/inbox-path";

export async function createFolder(formData: FormData): Promise<void> {
  const name = String(formData.get("name") ?? "").trim();
  const parentRaw = formData.get("parentId");
  const parentId =
    parentRaw === null || parentRaw === "" ? null : String(parentRaw);
  const back = listPathFromForm(formData);

  if (!name) {
    redirect(back);
  }

  if (parentId) {
    const parent = await prisma.folder.findUnique({ where: { id: parentId } });
    if (!parent) {
      redirect(back);
    }
  }

  await prisma.folder.create({
    data: { name, parentId },
  });
  redirect(back);
}

export async function deleteFolderForm(formData: FormData): Promise<void> {
  const folderId = String(formData.get("folderId") ?? "");
  const back = listPathFromForm(formData);

  if (!folderId) {
    redirect(back);
  }

  const [childCount, noteCount] = await Promise.all([
    prisma.folder.count({ where: { parentId: folderId } }),
    prisma.note.count({ where: { folderId } }),
  ]);

  if (childCount > 0 || noteCount > 0) {
    redirect(withToast(back, "folder_nonempty"));
  }

  await prisma.folder.delete({ where: { id: folderId } });

  const currentFolder = folderFromRedirectField(formData.get("redirectFolder"));
  if (currentFolder === folderId) {
    const view = parseListView(String(formData.get("redirectView") ?? ""));
    const tagRaw = String(formData.get("redirectTag") ?? "").trim() || null;
    redirect(inboxPath(null, { view, tag: tagRaw }));
  }
  redirect(back);
}
