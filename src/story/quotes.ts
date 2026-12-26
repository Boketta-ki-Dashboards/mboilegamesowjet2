/**
 * Gemeinfreie russische Literaturzitate (alle Autoren vor 1930 gestorben). Die ersten acht stammen aus dem Originalspiel von
 * Niklas Boketta; zwei davon sind auf den gedruckten Wortlaut korrigiert (Tschechow, Dostojewski). Quellen: docs/ZITATE.md
 */
export interface Quote {
  ru: string;
  author: string;
  work: string;
  year: string;
  de: string;
  en: string;
}
export const QUOTES: Quote[] = [
  {
    ru: 'Умом Россию не понять…',
    author: 'Ф. И. Тютчев',
    work: '«Умом Россию не понять»',
    year: '1866',
    de: 'Mit dem Verstand ist Russland nicht zu begreifen …',
    en: 'Russia cannot be understood with the mind …',
  },
  {
    ru: 'Мысль изречённая есть ложь.',
    author: 'Ф. И. Тютчев',
    work: 'Silentium!',
    year: '1830',
    de: 'Ein ausgesprochener Gedanke ist eine Lüge.',
    en: 'A thought once uttered is a lie.',
  },
  {
    ru: 'Русь, куда ж несёшься ты? дай ответ. Не даёт ответа.',
    author: 'Н. В. Гоголь',
    work: '«Мёртвые души»',
    year: '1842',
    de: 'Russland, wohin jagst du? Gib Antwort. Es gibt keine Antwort.',
    en: 'Rus, whither are you speeding? Give an answer. It gives no answer.',
  },
  {
    ru: 'И скучно и грустно, и некому руку подать…',
    author: 'М. Ю. Лермонтов',
    work: '«И скучно и грустно»',
    year: '1840',
    de: 'So öde, so traurig, und niemand, dem man die Hand reicht …',
    en: 'So dreary, so sad, and no one to give my hand to …',
  },
  {
    ru: 'Буря мглою небо кроет, вихри снежные крутя…',
    author: 'А. С. Пушкин',
    work: '«Зимний вечер»',
    year: '1825',
    de: 'Sturm verhüllt den Himmel mit Dunkel und wirbelt den Schnee …',
    en: 'The storm covers the sky in darkness, whirling the snow …',
  },
  {
    ru: 'В человеке должно быть всё прекрасно: и лицо, и одежда, и душа, и мысли.',
    author: 'А. П. Чехов',
    work: '«Дядя Ваня»',
    year: '1897',
    de: 'Am Menschen muss alles schön sein: Gesicht, Kleidung, Seele und Gedanken.',
    en: 'Everything about a person should be beautiful: face, clothes, soul and thoughts.',
  },
  {
    ru: 'Тут дьявол с Богом борется, а поле битвы — сердца людей.',
    author: 'Ф. М. Достоевский',
    work: '«Братья Карамазовы»',
    year: '1880',
    de: 'Hier ringt der Teufel mit Gott, und das Schlachtfeld sind die Herzen der Menschen.',
    en: 'Here the devil struggles with God, and the battlefield is the hearts of men.',
  },
  {
    ru: 'Не жалею, не зову, не плачу…',
    author: 'С. А. Есенин',
    work: '«Не жалею, не зову, не плачу»',
    year: '1921',
    de: 'Ich bedaure nicht, ich rufe nicht, ich weine nicht …',
    en: 'I do not regret, I do not call, I do not weep …',
  },
  {
    ru: 'Мчатся тучи, вьются тучи; невидимкою луна освещает снег летучий; мутно небо, ночь мутна.',
    author: 'А. С. Пушкин',
    work: '«Бесы»',
    year: '1830',
    de: 'Wolken jagen, Wolken wirbeln; unsichtbar beleuchtet der Mond den fliegenden Schnee; trüb der Himmel, trüb die Nacht.',
    en: 'Clouds race, clouds whirl; the unseen moon lights the flying snow; the sky is murky, murky is the night.',
  },
  {
    ru: 'Не дай мне Бог сойти с ума.',
    author: 'А. С. Пушкин',
    work: '«Не дай мне бог сойти с ума»',
    year: '1833',
    de: 'Gott, lass mich nicht den Verstand verlieren.',
    en: 'God, let me not lose my mind.',
  },
  {
    ru: 'Выхожу один я на дорогу; сквозь туман кремнистый путь блестит…',
    author: 'М. Ю. Лермонтов',
    work: '«Выхожу один я на дорогу»',
    year: '1841',
    de: 'Einsam tret ich auf den Weg hinaus; durch den Nebel schimmert der steinige Pfad …',
    en: 'Alone I go out upon the road; through the mist the stony path gleams …',
  },
  {
    ru: 'Скучно на этом свете, господа!',
    author: 'Н. В. Гоголь',
    work: '«Повесть о том, как поссорился Иван Иванович с Иваном Никифоровичем»',
    year: '1834',
    de: 'Trübselig ist es auf dieser Welt, meine Herren!',
    en: 'It is dreary in this world, gentlemen!',
  },
  {
    ru: 'И бездна нам обнажена с своими страхами и мглами…',
    author: 'Ф. И. Тютчев',
    work: '«День и ночь»',
    year: '1839',
    de: 'Und der Abgrund liegt offen vor uns, mit seinen Schrecken und Finsternissen …',
    en: 'And the abyss lies bare before us, with its terrors and its dark …',
  },
  {
    ru: 'Страдание и боль всегда обязательны для широкого сознания и глубокого сердца.',
    author: 'Ф. М. Достоевский',
    work: '«Преступление и наказание»',
    year: '1866',
    de: 'Leiden und Schmerz sind einem weiten Bewusstsein und einem tiefen Herzen immer auferlegt.',
    en: 'Suffering and pain are always obligatory for a broad consciousness and a deep heart.',
  },
  {
    ru: 'Чёрный человек на кровать ко мне садится, чёрный человек спать не даёт мне всю ночь.',
    author: 'С. А. Есенин',
    work: '«Чёрный человек»',
    year: '1925',
    de: 'Der schwarze Mann setzt sich zu mir aufs Bett, der schwarze Mann lässt mich die ganze Nacht nicht schlafen.',
    en: 'The black man sits down on my bed, the black man gives me no sleep all night.',
  },
  {
    ru: 'Если бы знать, если бы знать!',
    author: 'А. П. Чехов',
    work: '«Три сестры»',
    year: '1901',
    de: 'Wenn wir es nur wüssten, wenn wir es nur wüssten!',
    en: 'If only we knew, if only we knew!',
  },
];
/** Zieht ohne baldige Wiederholung: erst wenn drei Viertel verbraucht sind, werden die aeltesten wieder frei. */
export class QuoteDeck {
  private used: number[] = [];
  constructor(private rng: () => number) {}
  next(): number {
    const free = QUOTES.map((_, i) => i).filter((i) => !this.used.includes(i)),
      i = free[Math.floor(this.rng() * free.length)];
    this.used.push(i);
    if (this.used.length > Math.floor(QUOTES.length * 0.75)) this.used.shift();
    return i;
  }
}
