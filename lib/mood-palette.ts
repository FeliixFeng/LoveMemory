export type MoodPalette = {
  id: 'warm' | 'blush' | 'sky' | 'sage' | 'cream';
  ambient: string;
  accent: string;
  tint: string;
};

const PALETTES: Record<MoodPalette['id'], MoodPalette> = {
  warm: {
    id: 'warm',
    ambient:
      'radial-gradient(ellipse 85% 58% at 22% 14%, rgba(235,148,108,0.42), transparent 66%), radial-gradient(ellipse 80% 52% at 82% 86%, rgba(246,210,174,0.34), transparent 66%)',
    accent: '#D9926E',
    tint: 'linear-gradient(155deg, #FFFDFB 0%, #FCF2EB 100%)',
  },
  blush: {
    id: 'blush',
    ambient:
      'radial-gradient(ellipse 85% 58% at 20% 16%, rgba(243,181,193,0.46), transparent 66%), radial-gradient(ellipse 80% 52% at 82% 84%, rgba(232,162,178,0.34), transparent 66%)',
    accent: '#E18A9C',
    tint: 'linear-gradient(155deg, #FFFDFB 0%, #FDF2F5 100%)',
  },
  sky: {
    id: 'sky',
    ambient:
      'radial-gradient(ellipse 85% 58% at 24% 14%, rgba(164,202,232,0.38), transparent 66%), radial-gradient(ellipse 80% 52% at 80% 86%, rgba(243,181,193,0.28), transparent 66%)',
    accent: '#7FA5C8',
    tint: 'linear-gradient(155deg, #FFFDFB 0%, #F1F6FA 100%)',
  },
  sage: {
    id: 'sage',
    ambient:
      'radial-gradient(ellipse 85% 58% at 20% 18%, rgba(154,196,178,0.38), transparent 66%), radial-gradient(ellipse 80% 52% at 82% 84%, rgba(246,214,182,0.30), transparent 66%)',
    accent: '#7EA58B',
    tint: 'linear-gradient(155deg, #FFFDFB 0%, #F2F7F3 100%)',
  },
  cream: {
    id: 'cream',
    ambient:
      'radial-gradient(ellipse 85% 58% at 22% 18%, rgba(224,186,144,0.38), transparent 66%), radial-gradient(ellipse 80% 52% at 80% 84%, rgba(242,208,184,0.30), transparent 66%)',
    accent: '#C79C66',
    tint: 'linear-gradient(155deg, #FFFDFB 0%, #FBF5EC 100%)',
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
