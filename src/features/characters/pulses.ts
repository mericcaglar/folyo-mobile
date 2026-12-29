/** `at` anlarında (ms) sırayla çalıştırır. Dönen işlev kalanları iptal eder. */
export function pulses(at: readonly number[], play: (index: number) => void) {
  const timers = at.map((ms, i) => setTimeout(() => play(i), ms));
  return () => timers.forEach(clearTimeout);
}
