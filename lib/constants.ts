export type HeroSlide = { mobile: string; web: string };

export const HERO_SLIDES: HeroSlide[] = [1, 2, 3, 4, 5, 6].map(n => ({
  mobile: `/hero/hero${n}-mobile.jpg`,
  web: `/hero/hero${n}-web.jpg`
}));

/* 事件类别图标 —— 精选 12 个高频生活场景（无重复、无怪异项，picker 6+6 两排齐整）。
   通过 ICON_MAP 兼容全部历史 id，老数据零迁移。 */
export const ICONS = [
  { id: 'star', emoji: '✨', label: '日常' },
  { id: 'food', emoji: '🍲', label: '大餐' },
  { id: 'cooking', emoji: '🍳', label: '下厨' },
  { id: 'drink', emoji: '🧋', label: '吃喝' },
  { id: 'camera', emoji: '📷', label: '合照' },
  { id: 'airplane', emoji: '✈️', label: '旅行' },
  { id: 'outdoor', emoji: '🌿', label: '户外' },
  { id: 'house', emoji: '🏡', label: '居家' },
  { id: 'heart', emoji: '💕', label: '纪念' },
  { id: 'cake', emoji: '🎂', label: '生日' },
  { id: 'gift', emoji: '🎁', label: '礼物' },
  { id: 'movie', emoji: '🎬', label: '约会' },
];

export const ICON_MAP: Record<string, string> = {
  'ph-heart': 'heart',
  'ph-airplane-tilt': 'airplane',
  'ph-house': 'house',
  'ph-ring': 'heart',
  'ring': 'heart',
  'anniversary': 'heart',
  'ph-camera': 'camera',
  'photo': 'camera',
  'ph-star': 'star',
  'restaurant': 'food',
  'camping': 'airplane',
  'fireworks': 'cake',
  'music': 'movie',
  'flower': 'gift',
};

/* 心情 —— 2026-11-09 精简到 5 个（删从未用过的 peaceful/grateful），
   保证移动端一排放得下不折行；怀旧 🥺 换 🥲（🥺 是恳求脸，语义不贴）。 */
export const MOODS = [
  { id: 'happy', emoji: '😊', label: '开心' },
  { id: 'excited', emoji: '🤩', label: '兴奋' },
  { id: 'romantic', emoji: '🥰', label: '浪漫' },
  { id: 'nostalgic', emoji: '🥲', label: '怀旧' },
  { id: 'loved', emoji: '😍', label: '被爱' },
];

export const EXPENSE_CATEGORIES = [
  { id: 'food', emoji: '🍽️', label: '餐饮' },
  { id: 'transport', emoji: '🚗', label: '交通' },
  { id: 'accommodation', emoji: '🏨', label: '住宿' },
  { id: 'tickets', emoji: '🎫', label: '门票' },
  { id: 'shopping', emoji: '🛍️', label: '购物' },
  { id: 'gift', emoji: '🎁', label: '礼物' },
  { id: 'other', emoji: '📝', label: '其他' },
];
