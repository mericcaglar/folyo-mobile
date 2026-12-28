import Storage from 'expo-sqlite/kv-store';

import { isOwn, usePacks } from '@/features/packs/store';

const KEY = 'review-asked';
const PACKS_BEFORE = 2;

/** İkinci paketi sohbete ekleyince sistemin kendi puan penceresi bir kez istenir. */
export async function askForReview() {
  if (Storage.getItemSync(KEY) || usePacks.getState().packs.filter(isOwn).length < PACKS_BEFORE) return;
  try {
    const { isAvailableAsync, requestReview } = await import('expo-store-review');
    if (!(await isAvailableAsync())) return;
    Storage.setItemSync(KEY, '1');
    await requestReview();
  } catch (error) {
    console.warn('Puan penceresi açılamadı', error);
  }
}
