/** menu modülüne özgü hata kodları. */
export const MenuErrorCode = {
  MENU_INVALID_DATE: 'MENU_INVALID_DATE',
  MENU_DISH_NOT_FOUND: 'MENU_DISH_NOT_FOUND',
  MENU_DISH_NAME_TAKEN: 'MENU_DISH_NAME_TAKEN',
  MENU_DISH_IN_USE: 'MENU_DISH_IN_USE',
  MENU_IMPORT_INVALID: 'MENU_IMPORT_INVALID',
  /** Üniversite Evi sitesi açılmadı ya da menü kutusu okunamadı */
  MENU_SYNC_FAILED: 'MENU_SYNC_FAILED',
} as const;
