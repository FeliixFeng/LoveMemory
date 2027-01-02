export type MoodPalette = {
  id: 'warm' | 'blush' | 'sky' | 'sage' | 'cream';
  ambient: string;
  accent: string;
  tint: string;
};

/* 5 组低饱和奶油水彩情绪色板（三点径向光斑叠加，色彩丰富通透不发灰） */
const PALETTES: Record<MoodPalette['id'], MoodPalette> = {
  warm: {
    id: 'warm',
    ambient:
      'radial-gradient(ellipse 72% 58% at 14% 12%, rgba(247,168,128,0.56), transparent 64%), radial-gradient(ellipse 68% 54% at 88% 22%, rgba(250,214,170,0.48), transparent 64%), radial-gradient(ellipse 78% 56% at 62% 92%, rgba(242,158,150,0.38), transparent 66%)',
    accent: '#D98562',
    tint: 'linear-gradient(155deg, #FFFDFB 0%, #FCEFE6 100%)',
  },
  blush: {
    id: 'blush',
    ambient:
      'radial-gradient(ellipse 74% 58% at 16% 14%, rgba(247,178,196,0.58), transparent 64%), radial-gradient(ellipse 68% 54% at 86% 24%, rgba(252,216,196,0.46), transparent 64%), radial-gradient(ellipse 76% 56% at 72% 90%, rgba(226,166,204,0.38), transparent 66%)',
    accent: '#E08297',
    tint: 'linear-gradient(155deg, #FFFDFB 0%, #FCEFF3 100%)',
  },
  sky: {
    id: 'sky',
    ambient:
      'radial-gradient(ellipse 74% 58% at 18% 12%, rgba(162,208,242,0.54), transparent 64%), radial-gradient(ellipse 66% 52% at 88% 20%, rgba(202,226,248,0.46), transparent 64%), radial-gradient(ellipse 76% 56% at 70% 90%, rgba(246,190,206,0.36), transparent 66%)',
    accent: '#749FC7',
    tint: 'linear-gradient(155deg, #FFFDFB 0%, #EEF5FB 100%)',
  },
  sage: {
    id: 'sage',
    ambient:
      'radial-gradient(ellipse 74% 58% at 16% 14%, rgba(158,208,184,0.52), transparent 64%), radial-gradient(ellipse 68% 52% at 88% 22%, rgba(248,224,186,0.46), transparent 64%), radial-gradient(ellipse 76% 56% at 64% 92%, rgba(188,218,228,0.36), transparent 66%)',
    accent: '#6E9F80',
    tint: 'linear-gradient(155deg, #FFFDFB 0%, #EEF6F1 100%)',
  },
  cream: {
    id: 'cream',
    ambient:
      'radial-gradient(ellipse 74% 58% at 16% 14%, rgba(246,204,158,0.54), transparent 64%), radial-gradient(ellipse 66% 54% at 88% 18%, rgba(248,196,204,0.44), transparent 64%), radial-gradient(ellipse 78% 56% at 64% 90%, rgba(232,202,232,0.30), transparent 66%)',
    accent: '#C9955E',
    tint: 'linear-gradient(155deg, #FFFDFB 0%, #FBF3E8 100%)',
  },
};

/* 12 个精选图标归并到 5 组温柔情绪色系 */
const ICON_TO_MOOD: Record<string, MoodPalette['id']> = {
  food: 'warm',
  cooking: 'warm',
  cake: 'warm',
  heart: 'blush',
  gift: 'blush',
  movie: 'blush',
  camera: 'sky',
  airplane: 'sky',
  outdoor: 'sage',
  star: 'cream',
  drink: 'cream',
  house: 'cream',
};

export function getMoodPalette(iconId: string): MoodPalette {
  const moodId = ICON_TO_MOOD[iconId] || 'cream';
  return PALETTES[moodId];
}
