/** 新建笔记时标签数量上限 */
export const MAX_TAGS_PER_NOTE = 5;

/**
 * 从表单原始字符串解析标签：逗号、中英文空白分隔，去重（按规范化 key），最多 5 个。
 * 返回用于展示的 label（保留用户首次输入形态，已 trim）。
 */
export function parseTagsFromField(raw: string): string[] {
  const tokens = raw
    .split(/[\s,，]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tokens) {
    const key = tagCanonical(t);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t.length > 64 ? t.slice(0, 64) : t);
    if (out.length >= MAX_TAGS_PER_NOTE) break;
  }
  return out;
}

/** 用作唯一键（小写裁剪），中日文等不受影响 */
export function tagCanonical(label: string): string {
  return label.trim().toLowerCase();
}
