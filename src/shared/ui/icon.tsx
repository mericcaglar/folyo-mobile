import Svg, { Path } from 'react-native-svg';

import { colors } from '@/shared/theme';

const PATHS = {
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  undo: 'M8 5L4 9l4 4M4.5 9H14a5.5 5.5 0 0 1 0 11h-3',
  redo: 'M16 5l4 4-4 4M19.5 9H10a5.5 5.5 0 0 0 0 11h3',
  lasso: 'M12 4c4.7 0 8.5 2.6 8.5 6s-3.8 6-8.5 6-8.5-2.6-8.5-6S7.3 4 12 4zM8 15.5c-2 1-2 3.5 0 3.5s2 2 .5 2.5',
  auto: 'M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9zM19 16.5v4M17 18.5h4',
  eraser: 'M4.5 14.5L13.5 5.5l6 6L12 19H8zM9 10l6 6M12 19h8',
  brush: 'M20 4L10.5 13.5M9 13c-3 0-3.5 2.5-3.5 4.5C5.5 19 4 19.5 4 19.5c5 1.5 8-.5 8-3.5z',
  resize: 'M19 5v5h-5M5 19v-5h5M18.5 10A7 7 0 0 0 6 8.5M5.5 14A7 7 0 0 0 18 15.5',
  trash: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13',
  duplicate: 'M9 9h11v11H9zM5.5 15H4V4h11v1.5',
  forward: 'M12 20V7M6.5 12L12 6.5 17.5 12M5 3.5h14',
  mirror: 'M12 4v16M9 7L3.5 17H9zM15 7l5.5 10H15z',
  text: 'M5 7V5h14v2M12 5v14M9 19h6',
  face: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM9 10h.01M15 10h.01M8.5 14.2c1.8 2.4 5.2 2.4 7 0',
  photo: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9h.01',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 21h4',
  plus: 'M12 5v14M5 12h14',
  play: 'M8 5l11 7-11 7z',
  chat: 'M12 4c5 0 8.5 3 8.5 7s-3.5 7-8.5 7c-1 0-2-.1-2.9-.4L4.5 20l1.2-3.7C4.3 15 3.5 13.2 3.5 11c0-4 3.5-7 8.5-7z',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name, size = 22, color = colors.text, weight = 2.2,
}: { name: IconName; size?: number; color?: string; weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={PATHS[name]} stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
