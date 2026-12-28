import { useQuery } from '@tanstack/react-query';
import { File } from 'expo-file-system';

import { api } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';

export const STYLES = ['pelus', 'oyuncak', 'parlak', 'yumusak'] as const;
export type Style = (typeof STYLES)[number];

export type JobSticker = { position: number; caption: string; emoji: string; url: string };
export type Job = {
  id: string; kind: 'text' | 'photo'; prompt: string | null; style: Style; status: 'queued' | 'running' | 'done' | 'failed';
  errorCode: string | null; title: string | null; stickerCount: number; notify: boolean; createdAt: string; stickers: JobSticker[];
  /** Bu pakete hak harcamadan daha kaç sticker çizdirilebilir. */
  moreLeft?: number;
};
type Quota = {
  /** Sıradaki çizimin hakkı; bittiyse null. */
  next: { source: 'subscription' | 'credit' | 'free' | 'reward'; stickers: number } | null;
  subscription: { limit: number; used: number; remaining: number; renewsAt: string } | null;
  credits: number;
  rewardAvailable?: boolean;
};

const QUOTA = ['ai', 'quota'];
const JOBS = ['ai', 'jobs'];
const jobKey = (id: string) => ['ai', 'job', id];
const POLL = 2500;
/** Fotoğraf yüklenir ve metin denetlenir; olağan istekten uzun sürebilir. */
const CREATE_TIMEOUT = 60_000;

export const isDrawing = (job: Pick<Job, 'status'>) => job.status === 'queued' || job.status === 'running';

export const useQuota = () => useQuery({ queryKey: QUOTA, queryFn: ({ signal }) => api<Quota>('/ai/quota', { signal }) });
export const useJobs = () =>
  useQuery({
    queryKey: JOBS, queryFn: ({ signal }) => api<Job[]>('/ai/jobs', { signal }),
    refetchInterval: (query) => (query.state.data?.some(isDrawing) ? POLL * 2 : false),
  });
export const useJob = (id: string) =>
  useQuery({
    queryKey: jobKey(id), queryFn: ({ signal }) => api<Job>(`/ai/jobs/${id}`, { signal }),
    refetchInterval: (query) => (!query.state.data || isDrawing(query.state.data) ? POLL : false),
  });

export type Order = { kind: 'text'; prompt: string; style: Style } | { kind: 'photo'; photo: string; style: Style };

export async function createJob(order: Order) {
  const form = new FormData();
  form.append('kind', order.kind);
  form.append('style', order.style);
  if (order.kind === 'text') form.append('prompt', order.prompt);
  else form.append('photo', new File(order.photo) as unknown as Blob, 'photo.jpg');
  try {
    const job = await api<Job>('/ai/jobs', { method: 'POST', body: form, timeout: CREATE_TIMEOUT });
    queryClient.setQueryData(jobKey(job.id), job);
    return job;
  } finally {
    // Cevap yolda kaybolduysa bile başlayan çizim listede görünsün.
    queryClient.invalidateQueries({ queryKey: QUOTA });
    queryClient.invalidateQueries({ queryKey: JOBS });
  }
}

/** Aynı karakterle bir sticker daha. İş yeniden sıraya girer, eski sticker'lar durur. */
export async function drawOneMore(id: string) {
  queryClient.setQueryData(jobKey(id), await api<Job>(`/ai/jobs/${id}/more`, { method: 'POST' }));
}

export async function notifyWhenDone(id: string) {
  queryClient.setQueryData(jobKey(id), await api<Job>(`/ai/jobs/${id}/notify`, { method: 'POST' }));
}

export async function allowPhoto() {
  await api('/me/ai-photo-consent', { method: 'POST' });
  await queryClient.invalidateQueries({ queryKey: ['me'] });
}
