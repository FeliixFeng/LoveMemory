import { ICONS, ICON_MAP, MOODS } from './constants';
import type { Expense } from './types';

export function getEmoji(icon: string): string {
  return ICONS.find(i => i.id === (ICON_MAP[icon] || icon))?.emoji || '✨';
}

/* 按标题关键词自动匹配图标 id（零手动选择，避免重复撞餐盘） */
export function suggestIconId(title: string): string | null {
  const t = (title || '').trim();
  if (!t) return null;
  if (/火锅|串串|麻辣烫|烧烤|烤肉|聚餐|大餐|牛排|日料|烤鱼/.test(t)) return 'food';
  if (/做菜|下厨|煮|炒|煎|炖|蒸|糖醋|红烧|烘焙|炒饭|面条|饺子/.test(t)) return 'cooking';
  if (/吃吃喝喝|奶茶|咖啡|喝|甜点|冰淇淋|零食|下午茶|果茶|饮料|甜品/.test(t)) return 'drink';
  if (/合照|自拍|拍照|拍立得|照片|抓拍|合影/.test(t)) return 'camera';
  if (/旅行|旅游|飞|高铁|露营|海边|古镇|自驾/.test(t)) return 'airplane';
  if (/散步|公园|骑行|跑步|户外|野餐|爬山|徒步|逛/.test(t)) return 'outdoor';
  if (/搬家|客厅|打扫|宅家|家里|小窝/.test(t)) return 'house';
  if (/周年|表白|纪念|领证|求婚|七夕|情人节|恋爱/.test(t)) return 'heart';
  if (/生日|跨年|庆祝|派对|烟花/.test(t)) return 'cake';
  if (/礼物|惊喜|花|玫瑰|快递|花束/.test(t)) return 'gift';
  if (/电影|看展|音乐|演唱会|追剧|剧场|约会/.test(t)) return 'movie';
  return null;
}

/* 展示层统一解析事件图标 id（兼容老数据 id + 标题关键词防撞脸，不改数据库） */
export function resolveEventIconId(icon: string, title?: string): string {
  const normalized = ICON_MAP[icon] || icon;
  if (title) {
    const suggested = suggestIconId(title);
    if (suggested && (normalized === 'food' || normalized === 'camera' || normalized === 'star' || !normalized)) {
      return suggested;
    }
  }
  return ICONS.some(i => i.id === normalized) ? normalized : 'star';
}

export function getIcon3dUrl(iconId: string): string {
  const safe = ICONS.some(i => i.id === iconId) ? iconId : 'star';
  return `/icons-3d/${safe}.png`;
}

/* 展示层智能防撞脸：老数据若使用泛用 food/camera/photo 且标题有明确场景，自动细化显示，不改数据库 */
export function resolveEventEmoji(icon: string, title?: string): string {
  return getEmoji(resolveEventIconId(icon, title));
}

export function fmt(d: string): string {
  if (!d) return '--';
  return new Date(`${d}T00:00:00`).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

export function calcTripDays(date: string, endDate?: string): number {
  if (!date || !endDate || endDate <= date) return 1;
  const start = new Date(`${date}T00:00:00`).getTime();
  const end = new Date(`${endDate}T00:00:00`).getTime();
  return Math.max(1, Math.round((end - start) / 86400000) + 1);
}

export function fmtRange(date: string, endDate?: string): string {
  if (!date) return '--';
  if (!endDate || endDate <= date) return fmt(date);
  const s = new Date(`${date}T00:00:00`);
  const e = new Date(`${endDate}T00:00:00`);
  const sameYear = s.getFullYear() === e.getFullYear();
  const endStr = sameYear
    ? e.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })
    : fmt(endDate);
  return `${fmt(date)} - ${endStr}`;
}

export function formatCurrency(amount: number): string {
  return `¥${amount.toFixed(2)}`;
}

export function getMoodEmoji(mood: string): string {
  return MOODS.find(m => m.id === mood)?.emoji || '';
}

export function calcTotalExpenses(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}
