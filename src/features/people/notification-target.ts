import type { Href } from 'expo-router';

/** Bildirime dokununca açılacak yer; gidecek yeri yoksa null. */
export function notificationTarget({ type, packId, username, jobId }: { type: string; packId?: string | null; username?: string | null; jobId?: string | null }): Href | null {
  switch (type) {
    case 'pack_rejected':
      return '/packs';
    case 'billing_issue':
    case 'trial_ending':
      return '/plus/manage';
    case 'follow':
      return username ? { pathname: '/u/[username]', params: { username } } : null;
    case 'new_character':
      return '/characters';
    case 'ai_done':
    case 'ai_failed':
      return jobId ? { pathname: '/ai/[id]', params: { id: jobId } } : '/ai';
    default:
      return packId ? { pathname: '/p/[id]', params: { id: packId } } : null;
  }
}
