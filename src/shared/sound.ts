import { type AudioPlayer, setAudioModeAsync, setIsAudioActiveAsync, useAudioPlayer } from 'expo-audio';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/** `releaseSound` oturumu kapattı mı; kapalıyken expo-audio hiçbir şey çalmaz. */
let closed = false;

/**
 * Sıradaki ses, telefon sessizdeyken de duyulsun; arkada çalan müzik durmasın, yalnız kısılsın.
 * Bir kez açılışta ayarlamak yetmez: reklam SDK'sı ve expo-video aynı iOS oturumunu değiştiriyor.
 */
async function openSound() {
  await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' });
  if (!closed) return;
  await setIsAudioActiveAsync(true);
  closed = false;
}

/** Baştan çalar. Oturum ayarlanırken ekrandan çıkıldıysa (`wanted` false) çalmaz. */
export async function playSound(player: AudioPlayer, wanted: () => boolean = () => true) {
  // Ayar tutmasa da sesi çalmayı dene; en kötü ihtimalle sessiz tuşuna uyar.
  await openSound().catch((error) => console.warn('Ses oturumu ayarlanamadı', error));
  if (!wanted()) return;
  await player.seekTo(0);
  if (wanted()) player.play();
}

/** expo-video susunca iOS oturumunu açık bırakıyor; kapatınca kısılan müzik eski sesine döner. */
export async function releaseSound() {
  if (Platform.OS !== 'ios') return;
  closed = true;
  await setIsAudioActiveAsync(false).catch((error) => console.warn('Ses oturumu kapatılamadı', error));
}

/** Kısa bir sesi çalan işlev. Ses değişince ya da ekran kapanınca susar. */
export function useSound(source: string | null, autoplay: boolean) {
  const player = useAudioPlayer(source);
  const current = useRef<AudioPlayer | null>(null);

  const play = () => {
    playSound(player, () => current.current === player).catch((error) => console.warn('Ses çalınamadı', error));
  };

  useEffect(() => {
    current.current = player;
    return () => {
      current.current = null;
      // Duraklatmadan bırakılan oynatıcı oturumu kapatmıyor, müzik kısık kalıyor.
      player.pause();
    };
  }, [player]);

  useEffect(() => {
    if (source && autoplay) {
      playSound(player, () => current.current === player).catch((error) => console.warn('Ses çalınamadı', error));
    }
  }, [player, source, autoplay]);

  return play;
}
