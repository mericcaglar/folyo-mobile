/** Sunucudaki kuralla aynı: 3-24 karakter; harf, rakam, nokta, alt çizgi; uçlarda noktalama yok. */
const VALID = /^[a-z0-9][a-z0-9._]{1,22}[a-z0-9]$/;
const LATIN: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };

/** Yazarken düzeltir: "Şöför Ali" -> "soforali". */
export const cleanUsername = (text: string) =>
  text.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (letter) => LATIN[letter]).replace(/[^a-z0-9._]/g, '').slice(0, 24);

export const isUsername = (text: string) => VALID.test(text);
