/** Modül adları ve sahipleri. Klasör, API yolu, i18n dosyası ve branch adlarında bu adlar kullanılır. */
export const MODULE_OWNERS = {
  links: 'Üye 1',
  announcements: 'Üye 1',
  search: 'Üye 1',
  auth: 'Üye 2',
  users: 'Üye 2',
  roles: 'Üye 2',
  profile: 'Üye 2',
  communities: 'Üye 3',
  events: 'Üye 3',
  notifications: 'Üye 3',
  places: 'Üye 4',
  tours: 'Üye 4',
  menu: 'Üye 5',
  campaigns: 'Üye 5',
  listings: 'Üye 5',
  dorms: 'Üye 6',
  comments: 'Üye 6',
  reports: 'Üye 6',
  media: 'Üye 6',
} as const;

export type ModuleKey = keyof typeof MODULE_OWNERS;
