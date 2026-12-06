/**
 * Çeviri altyapısı — Sahibi: Üye 1
 * Bütün modüllerin metin dosyaları burada ÖNCEDEN KAYITLIDIR; bu dosyayı değiştirmeyin,
 * kendi src/i18n/tr/<modul>.json dosyanıza anahtar ekleyin. Kullanım: t('events.title')
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import common from './tr/common.json';
import links from './tr/links.json';
import announcements from './tr/announcements.json';
import search from './tr/search.json';
import auth from './tr/auth.json';
import users from './tr/users.json';
import roles from './tr/roles.json';
import profile from './tr/profile.json';
import communities from './tr/communities.json';
import events from './tr/events.json';
import notifications from './tr/notifications.json';
import places from './tr/places.json';
import tours from './tr/tours.json';
import menu from './tr/menu.json';
import campaigns from './tr/campaigns.json';
import dorms from './tr/dorms.json';
import comments from './tr/comments.json';
import reports from './tr/reports.json';
import listings from './tr/listings.json';
import media from './tr/media.json';
import calendar from './tr/calendar.json';

void i18n.use(initReactI18next).init({
  lng: 'tr',
  fallbackLng: 'tr',
  resources: {
    tr: {
      translation: {
        common,
        links,
        announcements,
        search,
        auth,
        users,
        roles,
        profile,
        communities,
        events,
        notifications,
        places,
        tours,
        menu,
        campaigns,
        dorms,
        comments,
        reports,
        listings,
        media,
        calendar,
      },
    },
  },
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
