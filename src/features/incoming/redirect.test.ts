import { redirectSystemPath } from './redirect';

const mockFinish = jest.fn();
jest.mock('@/features/session/store', () => ({ useSession: { getState: () => ({ finishOnboarding: mockFinish }) } }));

test('yalnız paylaşım adresi gelen ekranına döner', () => {
  expect(redirectSystemPath({ path: 'folyo://p/12', initial: true })).toBe('folyo://p/12');
  expect(redirectSystemPath({ path: '/p/12', initial: false })).toBe('/p/12');
  expect(redirectSystemPath({ path: '', initial: true })).toBe('/');
  expect(mockFinish).not.toHaveBeenCalled();
  expect(redirectSystemPath({ path: 'folyo://expo-sharing', initial: true })).toBe('/incoming');
  expect(mockFinish).toHaveBeenCalledTimes(1);
});
