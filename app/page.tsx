import type { Folder } from "@prisma/client";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { createNote } from "@/app/actions/notes";
import { logout } from "@/app/actions/auth";
import { FolderSidebar } from "@/components/folder-sidebar";
import { QueryToast } from "@/components/query-toast";
import { NoteRow, type NoteRowModel } from "@/components/note-row";
import { MAX_TAGS_PER_NOTE } from "@/lib/note-tags";
import { inboxPath, parseListView } from "@/lib/inbox-path";

/** 常用网页版心：最宽 1366px，水平居中；小屏为可视宽度减去左右留白 */
const SHELL_GAP = "px-3 py-3 sm:px-5 sm:py-5";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ folder?: string; toast?: string; view?: string; tag?: string }>;
}) {
  const sp = await searchParams;
  const folderParam = sp.folder;
  const toast = sp.toast;
  const listView = parseListView(sp.view);

  let currentFolderId: string | null =
    !folderParam || folderParam === "inbox" ? null : folderParam;
  let badFolder = false;

  if (currentFolderId) {
    const exists = await prisma.folder.findUnique({ where: { id: currentFolderId } });
    if (!exists) {
      currentFolderId = null;
      badFolder = true;
    }
  }

  const tagParam = typeof sp.tag === "string" && sp.tag.trim() ? sp.tag.trim() : null;
  const tagCanonical = tagParam ? tagParam.toLowerCase() : null;

  const folders = await prisma.folder.findMany({ orderBy: { createdAt: "asc" } });
  const notes = await prisma.note.findMany({
    where: {
      folderId: currentFolderId,
      ...(listView === "active" ? { archivedAt: null } : { archivedAt: { not: null } }),
      ...(tagCanonical
        ? {
            tags: {
              some: {
                tag: { canonical: tagCanonical },
              },
            },
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      attachments: true,
      tags: { include: { tag: true } },
    },
  });

  const noteModels: NoteRowModel[] = notes.map((n) => ({
    id: n.id,
    content: n.content,
    createdAt: n.createdAt.toISOString(),
    folderId: n.folderId,
    attachments: n.attachments.map((a) => ({
      id: a.id,
      storageKey: a.storageKey,
      mimeType: a.mimeType,
    })),
    tags: n.tags.map((nt) => ({ label: nt.tag.label, canonical: nt.tag.canonical })),
  }));

  const redirectFolder = currentFolderId ?? "inbox";
  const currentTitle =
    currentFolderId === null ? "收件箱" : (folders.find((f: Folder) => f.id === currentFolderId)?.name ?? "");

  let tagFilterLabel: string | null = null;
  if (tagCanonical) {
    const hit = notes.flatMap((n) => n.tags).find((nt) => nt.tag.canonical === tagCanonical);
    tagFilterLabel = hit?.tag.label ?? tagCanonical;
  }

  const toastClearHref = inboxPath(currentFolderId, { view: listView, tag: tagCanonical });

  const viewTitle = listView === "archive" ? "存档视图" : "收件箱 · 当前";

  return (
    <div className="relative box-border flex h-dvh max-h-dvh min-h-0 w-full min-w-0 flex-1 flex-col bg-[var(--ui-bg)]">
      <QueryToast key={toast ?? "none"} toast={toast} clearHref={toastClearHref} />
      {/* 版心：不超 1366px、随浏览器变窄铺满可用宽度 */}
      <div className={`mx-auto box-border flex h-full min-h-0 w-full min-w-0 max-w-[min(1366px,100%)] flex-1 flex-col ${SHELL_GAP}`}>
        <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] shadow-[0_1px_3px_rgba(0,0,0,0.06),0_12px_40px_-12px_rgba(0,0,0,0.12)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4),0_12px_40px_-12px_rgba(0,0,0,0.5)]">
          <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--ui-border)] px-3 py-4 sm:px-5">
            <div className="min-w-0">
              <Link
                href={inboxPath(null, { view: listView, tag: tagCanonical ?? undefined })}
                className="block truncate text-lg font-semibold tracking-tight text-[var(--ui-fg)]"
              >
                Idea Inbox
              </Link>
              <p className="truncate text-xs text-[var(--ui-muted)]">
                {viewTitle}
                {currentFolderId === null ? " · 未分类" : ` · 文件夹：${currentTitle}`}
                {tagFilterLabel ? ` · 标签：${tagFilterLabel}` : null}
              </p>
            </div>
            <form action={logout}>
              <button
                type="submit"
                className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-elevated)] px-3 py-1.5 text-sm font-medium text-[var(--ui-fg)] hover:bg-[var(--ui-surface)]"
              >
                登出
              </button>
            </form>
          </header>

          {badFolder ? (
            <div className="shrink-0 border-b border-[var(--ui-border)] bg-[var(--ui-elevated)]/60 px-5 py-3">
              <p className="rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
                无效的文件夹参数，已回到收件箱。
              </p>
            </div>
          ) : null}

          <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden lg:flex-row">
            <FolderSidebar
              folders={folders.map((f: Folder) => ({ id: f.id, name: f.name, parentId: f.parentId }))}
              currentFolderId={currentFolderId}
              listView={listView}
              selectedTagCanonical={tagCanonical}
            />

            <main className="flex min-h-0 min-w-0 flex-1 basis-0 flex-col overflow-hidden px-4 py-5 sm:px-6">
              <section className="relative min-w-0 shrink-0 overflow-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] shadow-[0_4px_28px_-10px_rgba(0,0,0,0.15)]">
                <div
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--ui-accent)] via-teal-500 to-emerald-400 opacity-[0.85] dark:opacity-70"
                />
                <div className="border-b border-[var(--ui-border)] px-3 pb-3 pt-4 sm:px-5 sm:pb-4 sm:pt-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[color-mix(in_srgb,var(--ui-accent)_12%,var(--ui-elevated))] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ui-accent)]">
                      New
                    </span>
                    <h2 className="text-[17px] font-semibold tracking-tight text-[var(--ui-fg)]">新建笔记</h2>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[var(--ui-muted)] sm:line-clamp-none lg:mt-2">
                    写好正文后，可选图片与标签并保存。保存时系统会<strong className="font-medium text-[var(--ui-fg)]">自动记录当前日期与时间</strong>；列表中可点开笔记，在卡片里查看全文并复制文字（不含图）。
                  </p>
                </div>
                <form action={createNote} encType="multipart/form-data" className="flex min-w-0 flex-col gap-0 px-3 pb-4 pt-4 sm:px-5 sm:pb-5 sm:pt-5">
                  <input type="hidden" name="folderId" value={redirectFolder} />
                  <input type="hidden" name="redirectFolder" value={redirectFolder} />
                  <input type="hidden" name="redirectView" value={listView === "archive" ? "archive" : ""} />
                  <input type="hidden" name="redirectTag" value={tagCanonical ?? ""} />
                  <textarea
                    name="content"
                    rows={6}
                    placeholder="在这里输入想法……"
                    className="min-h-[8rem] max-h-[min(42dvh,16rem)] w-full resize-y rounded-xl border border-[var(--ui-border)] bg-[var(--ui-elevated)]/35 px-4 py-3.5 text-[15px] leading-relaxed text-[var(--ui-fg)] outline-none ring-offset-2 ring-offset-[var(--ui-surface)] transition placeholder:text-[var(--ui-muted)] focus:border-[var(--ui-accent)] focus:bg-[var(--ui-surface)] focus:ring-2 focus:ring-[var(--ui-ring)] sm:min-h-[11rem] sm:max-h-[min(48dvh,22rem)] lg:max-h-none lg:min-h-[14rem]"
                  />
                  <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,17fr)_minmax(0,17fr)_minmax(0,6fr)] sm:items-stretch">
                    <label className="group flex h-full min-h-[4rem] cursor-pointer flex-col justify-center rounded-xl border-2 border-dashed border-[var(--ui-border)] bg-[var(--ui-elevated)]/25 px-3 py-3 transition hover:border-[color-mix(in_srgb,var(--ui-accent)_45%,var(--ui-border))] hover:bg-[color-mix(in_srgb,var(--ui-accent)_5%,var(--ui-elevated))] sm:min-h-[5.75rem] sm:px-4 sm:py-3.5">
                      <span className="text-base font-semibold text-[var(--ui-fg)]">选择图片</span>
                      <span className="mt-1.5 line-clamp-2 text-[13px] leading-snug text-[var(--ui-muted)] group-hover:text-[var(--ui-fg)]/80">
                        可选多选 · JPEG / PNG / WebP
                      </span>
                      <input
                        type="file"
                        name="images"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="sr-only"
                      />
                    </label>
                    <div className="flex h-full min-h-[3.5rem] flex-col justify-center rounded-xl border border-[var(--ui-border)] bg-[var(--ui-elevated)]/25 px-3 py-2 sm:min-h-[5.75rem] sm:py-2.5">
                      <label htmlFor="note-tags" className="text-sm font-medium leading-none text-[var(--ui-fg)]">
                        标签
                      </label>
                      <input
                        id="note-tags"
                        type="text"
                        name="tags"
                        autoComplete="off"
                        placeholder={`逗号或空格分隔，最多 ${MAX_TAGS_PER_NOTE} 个`}
                        className="mt-2 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-sm text-[var(--ui-fg)] outline-none ring-0 placeholder:text-[var(--ui-muted)] focus:border-[var(--ui-accent)] focus:ring-2 focus:ring-[var(--ui-ring)]"
                      />
                      <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-[var(--ui-muted)]">
                        保存后在笔记旁显示；点击可筛选。
                      </p>
                    </div>
                    <div className="flex h-full min-h-[4rem] min-w-0 sm:min-h-[5.75rem]">
                      <button
                        type="submit"
                        className="flex min-h-[4rem] w-full flex-1 items-center justify-center gap-2 self-stretch rounded-lg bg-[var(--ui-accent)] px-2.5 py-2 text-base font-semibold leading-tight text-white shadow-sm transition hover:bg-[var(--ui-accent-hover)] hover:shadow active:translate-y-px sm:min-h-[5.75rem] sm:px-2 sm:py-2"
                      >
                        <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center">
                          <svg
                            className="h-4 w-4 shrink-0 opacity-95"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden
                          >
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                          <span className="min-w-0 max-w-full leading-tight">保存笔记</span>
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              </section>

              <section className="mt-6 flex min-h-0 flex-1 flex-col">
                <div className="flex shrink-0 flex-wrap items-baseline justify-between gap-2 pb-2">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--ui-muted)]">
                    {listView === "archive" ? "已存档笔记" : "当前笔记"}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    {tagFilterLabel ? (
                      <Link
                        href={inboxPath(currentFolderId, { view: listView })}
                        className="text-[11px] font-medium text-[var(--ui-accent)] underline-offset-2 hover:underline"
                      >
                        清除标签筛选
                      </Link>
                    ) : null}
                    <span className="text-[11px] text-[var(--ui-muted)]">仅下方列表可滚动</span>
                  </div>
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-y-contain pb-1 pr-1 [scrollbar-gutter:stable]">
                  {noteModels.length === 0 ? (
                    <div className="flex min-h-[min(12rem,calc(100%-0.5rem))] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--ui-border)] bg-[var(--ui-elevated)]/30 px-6 py-10 text-center">
                      <p className="text-sm text-[var(--ui-muted)]">当前视图下还没有笔记。</p>
                      <p className="mt-2 text-xs text-[var(--ui-muted)]">
                        {listView === "archive"
                          ? "在「收件箱 · 当前」中可将笔记存档；存档后会出现在此处。"
                          : "保存后会出现于此列表，时间由系统自动记录。"}
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 pb-1">
                      {noteModels.map((n) => (
                        <NoteRow
                          key={n.id}
                          note={n}
                          redirectFolder={redirectFolder}
                          listView={listView}
                          selectedTagCanonical={tagCanonical}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
