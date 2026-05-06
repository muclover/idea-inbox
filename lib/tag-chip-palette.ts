import type { CSSProperties } from "react";

/**
 * 由标签 canonical 稳定映射色相，保证同一标签颜色一致、不同标签尽量区分。
 */
export function tagChipHue(canonical: string): number {
  let h = 2166136261;
  for (let i = 0; i < canonical.length; i++) {
    h ^= canonical.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 360;
}

export type TagChipPalette = {
  light: CSSProperties;
  dark: CSSProperties;
};

export function tagChipPalette(canonical: string): TagChipPalette {
  const hue = tagChipHue(canonical);
  return {
    light: {
      background: `linear-gradient(165deg, hsl(${hue} 78% 93%), hsl(${hue} 70% 86%))`,
      color: `hsl(${hue} 48% 22%)`,
      borderColor: `hsl(${hue} 44% 72%)`,
      boxShadow: `inset 0 1px 0 hsl(${hue} 90% 98% / 0.75)`,
    },
    dark: {
      background: `linear-gradient(165deg, hsl(${hue} 42% 28%), hsl(${hue} 38% 22%))`,
      color: `hsl(${hue} 32% 96%)`,
      borderColor: `hsl(${hue} 36% 42%)`,
      boxShadow: `inset 0 1px 0 hsl(${hue} 50% 40% / 0.25)`,
    },
  };
}
