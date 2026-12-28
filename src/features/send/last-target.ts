import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { storage } from '@/shared/storage';
import type { Target } from './targets';

/** Son gönderilen sohbet; ekran bir dahaki sefere onunla açılır. */
const useLast = create<{ target: Target | null }>()(persist((): { target: Target | null } => ({ target: null }), { name: 'last-target', storage }));

export const lastTarget = () => useLast.getState().target;
export const rememberTarget = (target: Target) => useLast.setState({ target });
