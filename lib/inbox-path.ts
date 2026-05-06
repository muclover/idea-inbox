/** 列表区域：未归档「收件箱 · 当前」为默认；`view=archive` 为存档 */
export type ListView = "active" | "archive";

/** 列表页路径（`folder` / `view` / `tag` 与 `searchParams` 对齐；缺省 `view` 为当前区） */
export function inboxPath(
  folderId: string | null,
  opts?: { view?: ListView; tag?: string | null },
): string {
  const params = new URLSearchParams();
  if (folderId && folderId !== "inbox") {
    params.set("folder", folderId);
  } else {
    params.set("folder", "inbox");
  }
  const view = opts?.view ?? "active";
  if (view === "archive") {
    params.set("view", "archive");
  }
  const tag = opts?.tag?.trim();
  if (tag) params.set("tag", tag);
  return `/?${params.toString()}`;
}

/** URL `view` 与表单 `redirectView`：仅 `archive` 表示存档，其余为当前区 */
export function parseListView(searchView: string | undefined): ListView {
  return searchView === "archive" ? "archive" : "active";
}

/** 服务端从表单恢复列表 URL（与 hidden 字段配对：`redirectView` 仅在为存档时填 `archive`） */
export function listPathFromForm(formData: FormData): string {
  const folder = folderFromRedirectField(formData.get("redirectFolder"));
  const view = parseListView(String(formData.get("redirectView") ?? ""));
  const tagRaw = String(formData.get("redirectTag") ?? "").trim();
  return inboxPath(folder, { view, tag: tagRaw || null });
}

/** 表单 hidden `redirectFolder`：`inbox` 或文件夹 id */
export function folderFromRedirectField(raw: FormDataEntryValue | null): string | null {
  if (raw === null || raw === "") return null;
  const s = String(raw);
  if (s === "inbox") return null;
  return s;
}

/** 跳转后由底部 Toast 读取 `toast`，约 2s 后客户端会清除该参数 */
export function withToast(path: string, code: string): string {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}toast=${encodeURIComponent(code)}`;
}
