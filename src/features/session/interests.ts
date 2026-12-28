import type { InterestId } from './store';

const SERVER: Record<InterestId, string> = {
  cats: 'deli_kediler', office: 'ofis_drami', love: 'ask_acisi', family: 'aile_grubu',
  sleepy: 'uykusuzlar', hungry: 'ac_olanlar', cool: 'asiri_havali', romantic: 'romantikler',
};
export const toServerInterests = (ids: InterestId[]) => ids.map((id) => SERVER[id]);
