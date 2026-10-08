import { whatsappUrl } from '@kampus/shared';
import type { ListingDetail } from './api';

/** İletişim butonunun açacağı adres: arama, WhatsApp ya da e-posta */
export function contactUrl(listing: ListingDetail, whatsappText: string): string | null {
  const contact = listing.contact;
  if (!contact) return null;
  if (contact.method === 'EMAIL') {
    return contact.email
      ? `mailto:${contact.email}?subject=${encodeURIComponent(listing.title)}`
      : null;
  }
  if (!contact.phone) return null;
  return contact.method === 'WHATSAPP'
    ? whatsappUrl(contact.phone, whatsappText)
    : `tel:${contact.phone}`;
}
