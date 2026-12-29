import { create } from 'zustand';

/** Açılış animasyonu ekranı örterken true; altındaki ekran girişini onun kalkmasına saklar. */
export const useCurtain = create<{ closed: boolean }>(() => ({ closed: true }));
