"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const TOAST_COPY = {
  saved: { text: "已保存笔记与图片", tone: "ok" as const },
  archived: { text: "已存档（Archive），已从当前列表隐藏", tone: "ok" as const },
  deleted: { text: "笔记已永久删除", tone: "ok" as const },
  empty: { text: "请填写文字或选择至少一张图片", tone: "err" as const },
  save: { text: "保存失败，请检查图片类型与大小", tone: "err" as const },
  delete_failed: { text: "删除失败，请稍后再试", tone: "err" as const },
  folder_nonempty: { text: "文件夹非空，无法删除", tone: "err" as const },
} satisfies Record<string, { text: string; tone: "ok" | "err" }>;

type ToastCode = keyof typeof TOAST_COPY;

function isToastCode(t: string | undefined): t is ToastCode {
  return t !== undefined && t in TOAST_COPY;
}

/**
 * 读取 URL `?toast=` 显示提示（约 2s 后淡出并 `router.replace` 清掉查询参数）。
 * `empty`（空内容保存）固定在视口上方，其余仍在底部。
 */
export function QueryToast({
  toast,
  clearHref,
}: {
  toast: string | undefined;
  clearHref: string;
}) {
  const router = useRouter();
  const valid = isToastCode(toast);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    if (!valid) return;
    const fade = window.setTimeout(() => setFadeOut(true), 1800);
    const replace = window.setTimeout(() => {
      router.replace(clearHref);
    }, 2000);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(replace);
    };
  }, [valid, clearHref, router]);

  if (!valid) return null;

  const { text, tone } = TOAST_COPY[toast];
  const ok = tone === "ok";
  /** 空内容校验：置顶，贴近「整页顶部」但留出安全区与顶栏空隙，更易第一眼看到 */
  const topAligned = toast === "empty";

  const positionY = topAligned
    ? fadeOut
      ? "-translate-y-2 opacity-0"
      : "translate-y-0 opacity-100"
    : fadeOut
      ? "translate-y-2 opacity-0"
      : "translate-y-0 opacity-100";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed left-1/2 z-[200] max-w-[min(92vw,26rem)] w-full min-w-0 -translate-x-1/2 px-4 transition duration-300 ease-out ${
        topAligned
          ? "top-[max(4.5rem,env(safe-area-inset-top,0px)+0.75rem)] sm:top-[max(5rem,env(safe-area-inset-top,0px)+1rem)]"
          : "bottom-6"
      } ${positionY}`}
    >
      <div
        className={`pointer-events-auto mx-auto text-center shadow-xl ring-1 ring-black/5 backdrop-blur-sm dark:ring-white/10 ${
          topAligned ? "rounded-2xl px-5 py-3.5 text-[15px] leading-snug" : "rounded-xl px-4 py-3 text-sm"
        } font-medium ${
          ok
            ? "border border-emerald-200/80 bg-emerald-50/95 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/90 dark:text-emerald-50"
            : topAligned
              ? "border border-rose-200/90 bg-rose-50/95 text-rose-950 dark:border-rose-900/55 dark:bg-rose-950/90 dark:text-rose-50"
              : "border border-red-200/80 bg-red-50 text-red-950 dark:border-red-900/50 dark:bg-red-950/90 dark:text-red-50"
        }`}
      >
        {text}
      </div>
    </div>
  );
}
