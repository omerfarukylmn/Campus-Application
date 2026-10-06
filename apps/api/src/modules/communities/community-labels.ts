import type { CommunityCategory } from '../../generated/prisma/enums.js';

/** Arama sonucunun alt satırında kullanılan Türkçe adlar (mobil kendi i18n dosyasını kullanır) */
export const COMMUNITY_CATEGORY_LABELS: Record<CommunityCategory, string> = {
  TECHNOLOGY: 'Teknoloji',
  ARTS: 'Sanat',
  SPORTS: 'Spor',
  NATURE: 'Doğa',
  CULTURE: 'Kültür',
  ACADEMIC: 'Akademik',
  SOCIAL: 'Sosyal',
  GAMES: 'Zekâ oyunları',
};
