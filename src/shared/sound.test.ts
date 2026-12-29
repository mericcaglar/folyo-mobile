import { type AudioPlayer, setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';
import { Platform } from 'react-native';

import { playSound, releaseSound } from './sound';

const mockCalls: string[] = [];

jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(async () => void mockCalls.push('mode')),
  setIsAudioActiveAsync: jest.fn(async (on: boolean) => void mockCalls.push(on ? 'open' : 'close')),
  useAudioPlayer: jest.fn(),
}));

const player = {
  seekTo: async () => void mockCalls.push('seek'),
  play: () => void mockCalls.push('play'),
} as unknown as AudioPlayer;

beforeEach(() => {
  mockCalls.length = 0;
  jest.clearAllMocks();
  jest.replaceProperty(Platform, 'OS', 'ios');
});
afterEach(() => jest.restoreAllMocks());

test('her çalıştan önce sessiz tuşunu aşan ve müziği durdurmayan ayar yapılır', async () => {
  await playSound(player);
  await playSound(player);
  expect(mockCalls).toEqual(['mode', 'seek', 'play', 'mode', 'seek', 'play']);
  expect(setAudioModeAsync).toHaveBeenLastCalledWith({ playsInSilentMode: true, interruptionMode: 'duckOthers' });
});

test('ekrandan çıkıldıysa çalmaz', async () => {
  await playSound(player, () => false);
  expect(mockCalls).not.toContain('play');
});

test('ayar tutmasa da ses çalınır', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.mocked(setAudioModeAsync).mockRejectedValueOnce(new Error('meşgul'));
  await playSound(player);
  expect(mockCalls).toEqual(['seek', 'play']);
});

test('video ekranından sonra oturum yeniden açılır, bir kez', async () => {
  await releaseSound();
  await playSound(player);
  await playSound(player);
  expect(mockCalls).toEqual(['close', 'mode', 'open', 'seek', 'play', 'mode', 'seek', 'play']);
});

test('Android’de oturuma dokunulmaz', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await releaseSound();
  expect(setIsAudioActiveAsync).not.toHaveBeenCalled();
});
