/** Albanian decimal comma. */
export const formatNumber = (value: number) => String(value).replace('.', ',');

/** Lower case without ë and ç marks, so "terheqje" finds "Tërheqje". */
export const plain = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
