import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { api } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';
import { useLanguage, useStrings } from '@/shared/i18n';
import { isUsername } from './username';
import { usernameIdeas } from './username-ideas';

type Answer = 'free' | 'taken' | 'rude';
export type UsernameState = Answer | 'short' | 'checking' | 'offline';

const WAIT = 500;
const key = (name: string) => ['username', name];

async function ask(name: string, signal?: AbortSignal): Promise<Answer> {
  const { available } = await api<{ available: boolean }>(`/users/${encodeURIComponent(name)}/available`, { signal });
  return available ? 'free' : 'taken';
}

/** Yazma durunca sunucuya sorar. Cevap adın kendisine yazıldığı için geç gelen eski cevap yenisini ezemez. */
export function useUsernameState(name: string): UsernameState {
  const [settled, setSettled] = useState(name);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(name), WAIT);
    return () => clearTimeout(timer);
  }, [name]);
  const valid = isUsername(name);
  const { data, isError } = useQuery({
    queryKey: key(settled), enabled: valid && settled === name, staleTime: 30_000, retry: 1,
    queryFn: ({ signal }) => ask(settled, signal),
  });
  if (!valid) return 'short';
  if (settled !== name) return 'checking';
  return data ?? (isError ? 'offline' : 'checking');
}

/** Ad kontrolden sonra kapılmış ya da uygunsuz bulunmuş olabilir; ekran bunu hemen göstersin. */
export const setUsernameAnswer = (name: string, answer: Answer) => queryClient.setQueryData(key(name), answer);

/** Müsait olduğu sorulmuş en fazla üç öneri. */
export function useUsernameIdeas(taken: string | null) {
  const { usernameWords } = useStrings();
  const language = useLanguage();
  return useQuery({
    queryKey: ['username-ideas', language, taken], staleTime: Infinity, retry: false,
    queryFn: async () => {
      const ideas = usernameIdeas(taken, usernameWords);
      const answers = await Promise.all(ideas.map((idea) => ask(idea)));
      return ideas.filter((_, i) => answers[i] === 'free').slice(0, 3);
    },
  }).data ?? [];
}
