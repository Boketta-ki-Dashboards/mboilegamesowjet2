/** Aufschriften der gemeinsamen Bausteine auf Tschechisch. Ein Test sorgt dafuer, dass in Prag kein kyrillisches Schild haengt. */
const CZ: Record<string, string> = {
  ПОЧТА: 'POŠTA',
  '220 В': '220 V',
  ТЕЛЕФОН: 'TELEFON',
  ПРАВДА: 'PRÁCE',
  ходики: 'kukačky',
  дек: 'říj',
  ЭЛЕКТРОЩИТ: 'ROZVADĚČ',
  ВЫХОД: 'VÝCHOD',
  ОСТАНОВКА: 'ZASTÁVKA',
  РАСПИСАНИЕ: 'JÍZDNÍ ŘÁD',
  КОМПОСТЕР: 'ZNAČKOVAČ',
  КАССА: 'POKLADNA',
  '5 КОП.': '1 Kčs',
  '380 В': '380 V',
  ПЕСОК: 'PÍSEK',
  ФОТО: 'FOTO',
  'ЧАЙ · ХЛЕБ': 'ČAJ · CHLÉB',
  'СТАРАЯ КНИГА': 'STARÁ KNIHA',
  Букинист: 'Antikvariát',
  Фотолаборатория: 'Fotokomora',
};
const PART: [RegExp, string][] = [
  [/^ПОДЪЕЗД (\d+)$/i, 'VCHOD $1'],
  [/^(\d+) ЭТАЖ$/i, '$1. PATRO'],
  [/^ПРОВЕРЕНО № (\d+)$/i, 'KONTROLA Č. $1'],
  [/^НАКЛАДНАЯ № (\d+)$/i, 'DODACÍ LIST Č. $1'],
  [/^Кв\. (\d+)$/i, 'Byt $1'],
];
export const czech = (t: string): string => {
  if (CZ[t]) return CZ[t];
  for (const [r, v] of PART) if (r.test(t)) return t.replace(r, v);
  return t;
};
