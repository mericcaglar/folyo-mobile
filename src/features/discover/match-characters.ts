const plain = (text: string) =>
  text.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');

/** "cay" yazınca "Çay" da bulunur. Boş aramada hepsi gelir. */
export function matchCharacters<T extends { id: string; name: string }>(term: string, list: readonly T[]): T[] {
  const wanted = plain(term);
  return list.filter((c) => plain(c.name).includes(wanted) || c.id.includes(wanted));
}
