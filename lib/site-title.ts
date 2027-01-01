export const DEFAULT_SITE_TITLE = '珍藏回忆';

/**
 * Derive browser tab title from coupleNames:
 * - ['峰', '欣'] -> '珍藏回忆 · 峰 & 欣'
 * - ['峰'] -> '珍藏回忆 · 峰'
 * - [] / ['', ''] -> '珍藏回忆'
 */
export function formatSiteTitle(coupleNames?: string[]): string {
  const names = (coupleNames || []).map(n => n.trim()).filter(Boolean);
  if (names.length === 0) return DEFAULT_SITE_TITLE;
  return `${DEFAULT_SITE_TITLE} · ${names.join(' & ')}`;
}
