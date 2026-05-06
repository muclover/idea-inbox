"use client";

import Link from "next/link";
import type { SyntheticEvent } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { archiveNote, deleteNote } from "@/app/actions/notes";
import { NoteImageZoom } from "@/components/note-image-zoom";
import type { ListView } from "@/lib/inbox-path";
import { inboxPath } from "@/lib/inbox-path";
import { tagChipPalette } from "@/lib/tag-chip-palette";

function isFromTagsSlot(e: SyntheticEvent): boolean {
  const t = e.target;
  return t instanceof Element && Boolean(t.closest("[data-tags-slot]"));
}

/** 列表区标签网格高度（两行紧凑标签） */
const ROW_TAG_GRID_H = "2.875rem";

export type NoteRowAttachment = {
  id: string;
  storageKey: string;
  mimeType: string;
};

export type NoteRowTag = {
  label: string;
  canonical: string;
};

export type NoteRowModel = {
  id: string;
  content: string;
  createdAt: string;
  folderId: string | null;
  attachments: NoteRowAttachment[];
  tags: NoteRowTag[];
};

function previewLine(content: string, max = 72) {
  const oneLine = content.replace(/\s+/g, " ").trim();
  if (!oneLine) return null;
  return oneLine.length > max ? `${oneLine.slice(0, max)}…` : oneLine;
}

function formatRecordedAt(iso: string) {
  return new Date(iso).toLocaleString("zh-CN", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function NoteTagPill({
  tag,
  filteredHref,
  clearTagHref,
  selectedTagCanonical,
  router,
  density,
}: {
  tag: NoteRowTag;
  filteredHref: string;
  clearTagHref: string;
  selectedTagCanonical: string | null;
  router: ReturnType<typeof useRouter>;
  density: "compact" | "dialog";
}) {
  const p = tagChipPalette(tag.canonical);
  const selected = selectedTagCanonical === tag.canonical;

  const size =
    density === "compact"
      ? `max-w-full min-w-0 truncate rounded-md border px-2 py-0.5 text-[10px] font-semibold leading-tight tracking-tight shadow-sm ring-offset-1 transition hover:brightness-[1.04] active:scale-[0.98] ${
          selected ? "ring-1 ring-[color-mix(in_srgb,var(--ui-accent)_70%,transparent)] ring-offset-1 ring-offset-[var(--ui-surface)] dark:ring-offset-[var(--ui-surface)]" : ""
        }`
      : `max-w-[10rem] min-w-0 truncate rounded-lg border px-2.5 py-1 text-[10px] font-semibold leading-tight tracking-tight shadow-sm ring-offset-1 transition hover:brightness-[1.04] active:scale-[0.98] ${
          selected ? "ring-1 ring-[color-mix(in_srgb,var(--ui-accent)_70%,transparent)] ring-offset-1 ring-offset-[var(--ui-surface)] dark:ring-offset-[var(--ui-surface)]" : ""
        }`;

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
    if (selected) {
      e.preventDefault();
      router.push(clearTagHref);
    }
  };

  return (
    <>
      <Link
        href={filteredHref}
        onClick={onClick}
        className={`${size} dark:hidden`}
        style={p.light}
        title="点击筛选此标签；当前已按该标签筛选时，再点一次将清除筛选"
      >
        {tag.label}
      </Link>
      <Link
        href={filteredHref}
        onClick={onClick}
        className={`${size} hidden dark:inline-flex`}
        style={p.dark}
        title="点击筛选此标签；当前已按该标签筛选时，再点一次将清除筛选"
      >
        {tag.label}
      </Link>
    </>
  );
}

function RowTagZone({
  tags,
  filteredHrefFor,
  clearTagHref,
  selectedTagCanonical,
  router,
}: {
  tags: NoteRowTag[];
  filteredHrefFor: (c: string) => string;
  clearTagHref: string;
  selectedTagCanonical: string | null;
  router: ReturnType<typeof useRouter>;
}) {
  if (tags.length === 0) return null;

  return (
    <div
      data-tags-slot
      className="pointer-events-auto w-full max-w-[9.75rem] shrink-0 overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:thin]"
    >
      <div
        className="grid h-[var(--row-tag-h)] grid-flow-col grid-rows-2 content-start gap-x-1 gap-y-0.5"
        style={{ ["--row-tag-h" as string]: ROW_TAG_GRID_H, gridAutoColumns: "max-content" }}
      >
        {tags.map((t) => (
          <NoteTagPill
            key={t.canonical}
            tag={t}
            filteredHref={filteredHrefFor(t.canonical)}
            clearTagHref={clearTagHref}
            selectedTagCanonical={selectedTagCanonical}
            router={router}
            density="compact"
          />
        ))}
      </div>
    </div>
  );
}

/** 列表行点击查看小卡片全文；标签在日期左侧、Archive / 删除 */
export function NoteRow({
  note,
  redirectFolder,
  listView,
  selectedTagCanonical,
}: {
  note: NoteRowModel;
  redirectFolder: string;
  listView: ListView;
  selectedTagCanonical: string | null;
}) {
  const router = useRouter();
  const dialogId = useId();
  const deleteFormRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [copiedHint, setCopiedHint] = useState(false);

  const recorded = formatRecordedAt(note.createdAt);
  const hasText = note.content.trim().length > 0;
  const imgCount = note.attachments.length;
  const firstImg = note.attachments[0];

  let summaryMain: string;
  if (hasText) {
    summaryMain = previewLine(note.content) ?? "笔记";
  } else if (imgCount > 0) {
    summaryMain = `图片 · ${imgCount} 张`;
  } else {
    summaryMain = "（空）";
  }

  const folderIdForLinks = redirectFolder === "inbox" ? null : redirectFolder;

  function tagHref(canonical: string) {
    return inboxPath(folderIdForLinks, { view: listView, tag: canonical });
  }

  const clearTagHref = inboxPath(folderIdForLinks, { view: listView });

  const redirectHidden = (
    <>
      <input type="hidden" name="redirectFolder" value={redirectFolder} />
      <input type="hidden" name="redirectView" value={listView === "archive" ? "archive" : ""} />
      <input type="hidden" name="redirectTag" value={selectedTagCanonical ?? ""} />
    </>
  );

  const tagsBlockOpen = (e: SyntheticEvent) => isFromTagsSlot(e);

  useEffect(() => {
    const lock = open || confirmDeleteOpen;
    if (!lock) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, confirmDeleteOpen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!confirmDeleteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfirmDeleteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmDeleteOpen]);

  const copyTextOnly = async () => {
    const text = note.content;
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedHint(true);
      window.setTimeout(() => setCopiedHint(false), 2000);
    } catch {
      /* 忽略 */
    }
  };

  const runSubmitDelete = () => {
    setConfirmDeleteOpen(false);
    setOpen(false);
    requestAnimationFrame(() => deleteFormRef.current?.requestSubmit());
  };

  return (
    <>
      <article className="flex min-w-0 overflow-hidden rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] shadow-sm">
        <div className="flex min-w-0 flex-1">
          {/* 不可嵌套交互链接：整行点击打开详情，标签区排除 */}
          <div
            role="button"
            tabIndex={0}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={dialogId}
            onClick={(e) => {
              if (tagsBlockOpen(e)) return;
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (tagsBlockOpen(e)) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setOpen(true);
              }
            }}
            className="group flex min-w-0 flex-1 cursor-pointer items-center gap-2 overflow-hidden px-4 py-3 text-left outline-none ring-offset-2 ring-offset-[var(--ui-surface)] transition hover:bg-[var(--ui-elevated)]/35 focus-visible:ring-2 focus-visible:ring-[var(--ui-ring)] sm:gap-x-3 sm:px-5"
          >
            <div className="min-w-0 flex-1 basis-[min(100%,11rem)] sm:basis-[min(100%,14rem)]">
              <p className="truncate text-sm font-medium text-[var(--ui-fg)]">{summaryMain}</p>
              <p className="mt-0.5 text-xs text-[var(--ui-muted)]">点击查看全文 · 可复制文字</p>
            </div>

            {firstImg ? (
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-[var(--ui-border)] bg-[var(--ui-elevated)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/file/${encodeURIComponent(firstImg.storageKey)}`}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
            ) : null}

            <RowTagZone
              tags={note.tags}
              filteredHrefFor={tagHref}
              clearTagHref={clearTagHref}
              selectedTagCanonical={selectedTagCanonical}
              router={router}
            />

            <div className="ml-auto flex shrink-0 items-center gap-2">
              <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                <span className="text-[10px] font-medium uppercase tracking-wide text-[var(--ui-muted)]">
                  记录时间
                </span>
                <time
                  dateTime={note.createdAt}
                  title={`保存时由服务器自动写入：${note.createdAt}`}
                  className="select-none text-xs tabular-nums text-[var(--ui-fg)]"
                >
                  {recorded}
                </time>
              </div>
              <span className="shrink-0 text-[var(--ui-muted)]" aria-hidden>
                →
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col justify-center gap-1.5 border-l border-[var(--ui-border)] bg-[var(--ui-elevated)]/35 px-2 py-2 sm:px-3">
          <form action={archiveNote}>
            <input type="hidden" name="noteId" value={note.id} />
            {redirectHidden}
            <button
              type="submit"
              title="存档后本条不再出现在「当前」视图"
              className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--ui-accent)] shadow-sm transition hover:border-[color-mix(in_srgb,var(--ui-accent)_40%,var(--ui-border))] hover:bg-[color-mix(in_srgb,var(--ui-accent)_8%,var(--ui-surface))] active:scale-[0.98] sm:text-xs"
            >
              Archive
            </button>
          </form>
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="w-full rounded-lg border border-red-200/90 bg-red-50 px-2.5 py-2 text-[11px] font-semibold text-red-900 shadow-sm transition hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-100 dark:hover:bg-red-950/80 sm:text-xs"
          >
            删除
          </button>
        </div>
      </article>

      <form ref={deleteFormRef} action={deleteNote} hidden>
        <input type="hidden" name="noteId" value={note.id} />
        {redirectHidden}
      </form>

      {confirmDeleteOpen ? (
        <div
          className="fixed inset-0 z-[280] flex items-center justify-center p-4 sm:p-6"
          role="presentation"
        >
          <button
            type="button"
            aria-label="取消删除"
            className="absolute inset-0 bg-zinc-950/55 backdrop-blur-[3px]"
            onClick={() => setConfirmDeleteOpen(false)}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`${dialogId}-delete-title`}
            aria-describedby={`${dialogId}-delete-desc`}
            className="relative z-10 w-full max-w-[min(92vw,22rem)] overflow-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] shadow-[0_24px_64px_-20px_rgba(0,0,0,0.45)]"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col gap-4 px-6 pb-6 pt-6">
              <div className="flex items-start gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/65 dark:text-red-200"
                  aria-hidden
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="M19 6l-1 14H6L5 6" />
                    <path d="M10 11v6M14 11v6" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h3 id={`${dialogId}-delete-title`} className="text-base font-semibold text-[var(--ui-fg)]">
                    确认删除笔记？
                  </h3>
                  <p id={`${dialogId}-delete-desc`} className="mt-1 text-sm leading-relaxed text-[var(--ui-muted)]">
                    正文、图片与标签将一并永久删除且不可恢复。
                  </p>
                </div>
              </div>
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-elevated)]/35 px-4 py-2.5 text-sm font-semibold text-[var(--ui-fg)] transition hover:bg-[var(--ui-elevated)]"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={runSubmitDelete}
                  className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.99] dark:bg-red-700 dark:hover:bg-red-600"
                >
                  删除笔记
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {open ? (
        <div
          className="fixed inset-0 z-[200] flex items-end justify-center p-3 sm:items-center sm:p-6"
          role="presentation"
        >
          <button
            type="button"
            aria-label="关闭"
            className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          />
          <div
            id={dialogId}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${dialogId}-title`}
            className="relative z-10 flex h-[min(calc(78dvh_*_2_/_3),calc((100dvh_-_3rem)_*_2_/_3))] w-[92vw] max-w-none flex-col overflow-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] shadow-[0_20px_50px_-18px_rgba(0,0,0,0.35)] sm:h-[min(calc(68vh_*_2_/_3),calc((100dvh_-_4rem)_*_2_/_3))] sm:w-[25vw] sm:min-w-[17.5rem] sm:max-w-[min(25vw,42rem)]"
          >
            {/* 上：标题 + 复制 / 删除 / 关闭 */}
            <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-[var(--ui-border)] px-4 py-3 sm:px-5">
              <h2 id={`${dialogId}-title`} className="text-sm font-semibold text-[var(--ui-fg)]">
                笔记
              </h2>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={!hasText}
                  onClick={() => void copyTextOnly()}
                  title="仅复制正文，不包含图片"
                  className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs font-semibold text-[var(--ui-fg)] shadow-sm transition enabled:hover:border-[color-mix(in_srgb,var(--ui-accent)_40%,var(--ui-border))] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {copiedHint ? "已复制文字" : "复制文字"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="rounded-xl border border-red-200/90 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900 shadow-sm transition hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-100 dark:hover:bg-red-950/80"
                >
                  删除
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-2 py-1 text-sm text-[var(--ui-muted)] transition hover:bg-[var(--ui-elevated)] hover:text-[var(--ui-fg)]"
                >
                  关闭
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-5">
              {hasText ? (
                <div className="select-text whitespace-pre-wrap text-sm leading-relaxed text-[var(--ui-fg)]">
                  {note.content}
                </div>
              ) : imgCount > 0 ? (
                <p className="text-xs text-[var(--ui-muted)]">（本条无文字）</p>
              ) : (
                <p className="text-xs text-[var(--ui-muted)]">（空笔记）</p>
              )}

              {imgCount > 0 ? (
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {note.attachments.map((a) => (
                    <NoteImageZoom key={a.id} src={`/api/file/${encodeURIComponent(a.storageKey)}`} />
                  ))}
                </div>
              ) : null}
            </div>

            {/* 下：左时间 / 右标签 */}
            <div className="flex shrink-0 flex-wrap items-end justify-between gap-3 border-t border-[var(--ui-border)] bg-[var(--ui-elevated)]/35 px-4 py-3 sm:px-5">
              <p className="min-w-0 flex-1 text-left text-[11px] leading-relaxed text-[var(--ui-muted)]">
                系统自动记录：
                <time dateTime={note.createdAt} className="font-medium text-[var(--ui-fg)]">
                  {recorded}
                </time>
              </p>
              {note.tags.length > 0 ? (
                <div className="flex max-w-[min(52%,15rem)] flex-shrink-0 flex-wrap content-end justify-end gap-1">
                  {note.tags.map((t) => (
                    <NoteTagPill
                      key={`df-${t.canonical}`}
                      tag={t}
                      filteredHref={tagHref(t.canonical)}
                      clearTagHref={clearTagHref}
                      selectedTagCanonical={selectedTagCanonical}
                      router={router}
                      density="dialog"
                    />
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
