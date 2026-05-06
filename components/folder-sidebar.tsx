import Link from "next/link";
import { createFolder, deleteFolderForm } from "@/app/actions/folders";
import type { ListView } from "@/lib/inbox-path";
import { inboxPath } from "@/lib/inbox-path";

export type FolderNode = {
  id: string;
  name: string;
  parentId: string | null;
};

function buildChildren(folders: FolderNode[]) {
  const map = new Map<string | null, FolderNode[]>();
  for (const f of folders) {
    const key = f.parentId;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(f);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  }
  return map;
}

function Tree({
  parentId,
  depth,
  childrenMap,
  currentFolderId,
  listView,
  selectedTagCanonical,
}: {
  parentId: string | null;
  depth: number;
  childrenMap: Map<string | null, FolderNode[]>;
  currentFolderId: string | null;
  listView: ListView;
  selectedTagCanonical: string | null;
}) {
  const list = childrenMap.get(parentId) ?? [];
  const tagOpts = selectedTagCanonical ? { tag: selectedTagCanonical } : {};
  return (
    <ul className="space-y-0.5">
      {list.map((f) => (
        <li key={f.id}>
          <div className="flex items-center gap-1" style={{ paddingLeft: depth * 10 }}>
            <Link
              href={inboxPath(f.id, { view: listView, ...tagOpts })}
              className={`min-w-0 flex-1 truncate rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-[color-mix(in_srgb,var(--ui-accent)_10%,transparent)] ${
                currentFolderId === f.id
                  ? "bg-[color-mix(in_srgb,var(--ui-accent)_14%,var(--ui-surface))] font-medium text-[var(--ui-accent)]"
                  : "text-[var(--ui-fg)]"
              }`}
            >
              {f.name}
            </Link>
            <form action={deleteFolderForm} className="shrink-0">
              <input type="hidden" name="folderId" value={f.id} />
              <input type="hidden" name="redirectFolder" value={currentFolderId ?? "inbox"} />
              <input type="hidden" name="redirectView" value={listView === "archive" ? "archive" : ""} />
              <input
                type="hidden"
                name="redirectTag"
                value={selectedTagCanonical ?? ""}
              />
              <button
                type="submit"
                className="rounded px-1.5 py-1 text-xs text-[var(--ui-muted)] transition-colors hover:bg-[color-mix(in_srgb,var(--ui-danger)_12%,transparent)] hover:text-[var(--ui-danger)]"
                title="仅空文件夹可删除"
              >
                ×
              </button>
            </form>
          </div>
          <Tree
            parentId={f.id}
            depth={depth + 1}
            childrenMap={childrenMap}
            currentFolderId={currentFolderId}
            listView={listView}
            selectedTagCanonical={selectedTagCanonical}
          />
        </li>
      ))}
    </ul>
  );
}

export function FolderSidebar({
  folders,
  currentFolderId,
  listView,
  selectedTagCanonical,
}: {
  folders: FolderNode[];
  currentFolderId: string | null;
  listView: ListView;
  selectedTagCanonical: string | null;
}) {
  const childrenMap = buildChildren(folders);
  const tagOpts = selectedTagCanonical ? { tag: selectedTagCanonical } : {};
  const archiveSelected = listView === "archive";
  const activeSelected = listView === "active";

  return (
    <aside className="flex w-full min-w-0 shrink-0 flex-col gap-4 border-b border-[var(--ui-border)] bg-[var(--ui-elevated)]/50 py-3 pl-4 pr-3 sm:gap-5 sm:py-4 sm:pl-5 lg:h-full lg:w-56 lg:min-h-0 lg:overflow-hidden lg:border-b-0 lg:border-r lg:py-5">
      <div className="shrink-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-muted)]">视图</p>
        <div className="mt-2 flex flex-col gap-1">
          <Link
            href={inboxPath(currentFolderId, { ...tagOpts })}
            className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
              activeSelected
                ? "bg-[color-mix(in_srgb,var(--ui-accent)_12%,var(--ui-surface))] font-medium text-[var(--ui-accent)]"
                : "text-[var(--ui-fg)] hover:bg-[var(--ui-elevated)]"
            }`}
          >
            收件箱 · 当前
          </Link>
          <Link
            href={inboxPath(currentFolderId, { view: "archive", ...tagOpts })}
            className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
              archiveSelected
                ? "bg-[color-mix(in_srgb,var(--ui-accent)_12%,var(--ui-surface))] font-medium text-[var(--ui-accent)]"
                : "text-[var(--ui-fg)] hover:bg-[var(--ui-elevated)]"
            }`}
          >
            存档
          </Link>
        </div>
      </div>

      <div className="shrink-0 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-muted)]">文件夹</p>
        <div className="mt-2">
          <Tree
            parentId={null}
            depth={0}
            childrenMap={childrenMap}
            currentFolderId={currentFolderId}
            listView={listView}
            selectedTagCanonical={selectedTagCanonical}
          />
        </div>
      </div>

      <div className="shrink-0 border-t border-[var(--ui-border)] pt-3 sm:pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-muted)]">新建文件夹</p>
        <form action={createFolder} className="mt-2 flex flex-col gap-2">
          <input type="hidden" name="redirectFolder" value={currentFolderId ?? "inbox"} />
          <input type="hidden" name="redirectView" value={listView === "archive" ? "archive" : ""} />
          <input type="hidden" name="redirectTag" value={selectedTagCanonical ?? ""} />
          <input
            name="name"
            required
            placeholder="名称"
            className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-elevated)] px-3 py-2 text-sm text-[var(--ui-fg)] outline-none ring-0 placeholder:text-[var(--ui-muted)] focus:border-[var(--ui-accent)] focus:ring-2 focus:ring-[var(--ui-ring)]"
          />
          <label className="flex flex-col gap-1 text-xs text-[var(--ui-muted)]">
            父级
            <select
              name="parentId"
              className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-elevated)] px-3 py-2 text-sm text-[var(--ui-fg)] outline-none focus:border-[var(--ui-accent)] focus:ring-2 focus:ring-[var(--ui-ring)]"
            >
              <option value="">顶层</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="rounded-lg bg-[var(--ui-accent)] px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-[var(--ui-accent-hover)]"
          >
            创建
          </button>
        </form>
      </div>
    </aside>
  );
}
