import type { Href } from 'expo-router';

/** Bildirime dokununca açılacak yer; gidecek yeri yoksa null. */
export function notificationTarget({ type, packId, username }: { type: string; packId?: string | null; username?: string | null }): Href | null {
  switch (type) {
    case 'pack_rejected':
      return '/packs';
    case 'follow':
      return username ? { pathname: '/u/[username]', params: { username } } : null;
    case 'new_character':
    case 'ai_done':
    case 'ai_failed':
      return '/create';
    default:
      return packId ? { pathname: '/p/[id]', params: { id: packId } } : null;
  }
}
