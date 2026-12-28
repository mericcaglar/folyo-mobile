import { create } from 'zustand';

/** "folyo ile yapıldı" yazısını tek videoluk kaldırma hakkı; uygulama kapanınca biter. */
const usePass = create<{ free: boolean }>(() => ({ free: false }));

export const grantMarkPass = () => usePass.setState({ free: true });
export const useMarkPass = () => ({ free: usePass((s) => s.free), spend: () => usePass.setState({ free: false }) });
