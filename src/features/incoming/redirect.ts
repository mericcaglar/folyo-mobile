import { useSession } from '@/features/session/store';

/** Paylaş menüsünden gelen adresi ekranına çevirir. İlk kez gelen karşılamayı görmez, doğrudan sticker'ını yapar. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (new URL(path).hostname !== 'expo-sharing') return path;
    useSession.getState().finishOnboarding();
    return '/incoming';
  } catch {
    // Düz yol da gelebilir ("/p/123"); URL değildir ama geçerlidir.
    return path.startsWith('/') ? path : '/';
  }
}
