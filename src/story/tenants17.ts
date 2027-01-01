import type { L10n } from '../levels/types';
import type { Opt } from './ask';
import type { TenantKind } from './homes';
import type { Line } from './lines';

/**
 * Gespraeche in fremden Wohnungen (0.17): zwei bis vier Stufen. Jede Antwort verschiebt das Vertrauen, und was sie bewirkt, haengt vom
 * Wesen des Bewohners ab. Was er am Ende tut, folgt aus Vertrauen und Wesen; gezeigt wird beides nie.
 */
export const HOME17: Line[] = [];
const L = (id: string, sex: 'm' | 'f', t: string): string => {
    const [ru, de, en, cs] = t.split('|');
    HOME17.push({ id, voice: sex === 'm' ? 'pendler' : 'frau', ru, de, en, ...(cs ? { cs } : {}) });
    return id;
  },
  T = (t: string): L10n => {
    const [de, en, ru] = t.split('|');
    return { de, en, ru };
  };
/** Worum der Fremde bittet */
export type Want = 'cell' | 'food' | 'exit' | 'hide' | null;
export type StageId = 'door' | 'name' | 'flat' | 'whom' | 'deed' | 'need' | 'trust' | 'mess';
export interface TAnswer {
  t: L10n;
  /** Vertrauen: fuer alle gleich oder nach Wesen */ v: number | Partial<Record<TenantKind, number>>;
  say?: Opt['say'];
  then?: StageId;
  want?: Want;
  /** Streitet ab, was der Bewohner gesehen haben kann */ deny?: 'search';
  /** Geht freiwillig */ go?: true;
}
export interface Stage {
  /** Saetze: [maennlich, weiblich], je mehrere Fassungen */ m: string[];
  f: string[];
  o: TAnswer[];
}
const A = (t: string, v: TAnswer['v'], x: Partial<TAnswer> = {}): TAnswer => ({ t: T(t), v, ...x });
/** Erste Anrede je Wesen; dazu kommen die Saetze aus homes.ts */
export const GREET: Partial<Record<TenantKind, string[]>> = {
  pensioner: [
    L(
      'WG_01',
      'm',
      'Что вы делаете в моей квартире?|Was machen Sie in meiner Wohnung?|What are you doing in my flat?|Co děláte v mém bytě?',
    ),
  ],
  worker: [
    L(
      'WG_02',
      'm',
      'Вы… вы кто? Я сейчас… Вы кто?|Sie … wer sind Sie? Ich … Wer sind Sie?|You… who are you? I… Who are you?|Vy… kdo jste? Já… Kdo jste?',
    ),
  ],
  idle: [
    L('WG_03', 'm', 'Дверь закройте. Дует.|Machen Sie die Tür zu. Es zieht.|Shut the door. There is a draught.|Zavřete dveře. Táhne.'),
  ],
  loyal: [
    L(
      'WG_04',
      'm',
      'Гражданин. Предъявите пропуск в этот дом.|Bürger. Zeigen Sie die Genehmigung für dieses Haus.|Citizen. Show your permit for this building.|Občane. Ukažte povolení ke vstupu do domu.',
    ),
  ],
  nervous: [
    L(
      'WG_05',
      'f',
      'Не трогайте меня! Что вам нужно?|Fassen Sie mich nicht an! Was wollen Sie?|Do not touch me! What do you want?|Nesahejte na mě! Co chcete?',
    ),
  ],
  helper: [
    L('WG_06', 'm', 'Тихо. За вами кто-то шёл?|Leise. Ist Ihnen jemand gefolgt?|Quiet. Were you followed?|Ticho. Šel za vámi někdo?'),
  ],
  babuschka: [
    L(
      'WG_07',
      'f',
      'Что вы здесь делаете, сынок?|Was machen Sie denn hier, mein Junge?|What are you doing here, son?|Copak tu děláte, chlapče?',
    ),
  ],
};
export const STAGES17: Record<StageId, Stage> = {
  door: {
    m: [],
    f: [],
    o: [
      A('Ich suche jemanden.|I am looking for someone.|Я ищу одного человека.', { helper: 0, loyal: 0, pensioner: 0 }, { then: 'name' }),
      A('Entschuldigung, falsche Wohnung.|Sorry, wrong flat.|Простите, ошибся квартирой.', 1, { then: 'flat' }),
      A(
        'Ich verstecke mich vor der Miliz.|I am hiding from the militia.|Прячусь от милиции.',
        { helper: 3, babuschka: 1, idle: 0, worker: -1, nervous: -1, pensioner: -1, janitor: 0, informant: 0, loyal: -4, offduty: -4 },
        { then: 'deed', want: 'hide' },
      ),
      A(
        'Ich brauche dringend Hilfe.|I need help, urgently.|Мне срочно нужна помощь.',
        { babuschka: 2, helper: 1, nervous: 0, loyal: 0, offduty: 0, pensioner: 0 },
        { then: 'need' },
      ),
    ],
  },
  name: {
    m: [L('WG_11', 'm', 'И как его зовут?|Und wie heißt er?|And what is his name?|A jak se jmenuje?')],
    f: [L('WG_12', 'f', 'Кого же? Я тут всех знаю.|Wen denn? Ich kenne hier alle.|Who? I know everyone here.|Koho? Já tu znám všechny.')],
    o: [
      A(
        'Mischa. Er wohnt noch nicht lange hier.|Misha. He has not lived here long.|Миша. Он тут недавно.',
        { babuschka: 1, pensioner: 0, loyal: -1, helper: 2 },
        { say: { person: 'friend' }, then: 'trust' },
      ),
      A('Kowaljow, den Schlosser.|Kovalyov, the fitter.|Ковалёва, слесаря.', 1, { say: { person: 'colleague' } }),
      A('Das habe ich vergessen.|I have forgotten.|Забыл.', -2, { then: 'trust' }),
    ],
  },
  flat: {
    m: [
      L(
        'WG_13',
        'm',
        'Какую квартиру вы искали?|Welche Wohnung haben Sie gesucht?|Which flat were you looking for?|Který byt jste hledal?',
      ),
    ],
    f: [L('WG_14', 'f', 'А какая вам нужна?|Und welche brauchen Sie?|And which one do you want?|A který potřebujete?')],
    o: [
      A('Zwölf. Ich habe mich im Stockwerk geirrt.|Twelve. I got the floor wrong.|Двенадцатую. Этаж перепутал.', 1, {
        say: { reason: 'friend' },
      }),
      A(
        'Die Tür stand offen. Ich dachte, es ist etwas passiert.|The door was open. I thought something had happened.|Дверь была открыта. Думал, что-то случилось.',
        { babuschka: 2, pensioner: -1, loyal: -1, nervous: 1, idle: 1 },
        { then: 'trust' },
      ),
      A('Irgendeine.|Any of them.|Любую.', -2, { then: 'trust' }),
    ],
  },
  whom: {
    m: [L('WG_15', 'm', 'От кого вы прячетесь?|Vor wem verstecken Sie sich?|Who are you hiding from?|Před kým se schováváte?')],
    f: [L('WG_16', 'f', 'От кого вы бежите?|Vor wem laufen Sie weg?|Who are you running from?|Před kým utíkáte?')],
    o: [
      A(
        'Vor der Miliz.|The militia.|От милиции.',
        { helper: 3, babuschka: 1, idle: 0, loyal: -4, offduty: -4, nervous: -1, pensioner: -1, worker: 0, informant: 0 },
        { then: 'deed', want: 'hide' },
      ),
      A('Vor einem Betrunkenen.|A drunk.|От пьяного.', 1, { want: 'hide' }),
      A('Vor der Kälte.|The cold.|От холода.', { babuschka: 1, idle: 0, pensioner: -1 }),
    ],
  },
  deed: {
    m: [L('WG_17', 'm', 'И что же вы натворили?|Und was haben Sie angestellt?|And what have you done?|A co jste provedl?')],
    f: [L('WG_18', 'f', 'Господи. Что вы сделали?|Mein Gott. Was haben Sie getan?|Good Lord. What did you do?|Proboha. Co jste udělal?')],
    o: [
      A(
        'Nichts. Ich war zur falschen Zeit am falschen Ort.|Nothing. Wrong place, wrong time.|Ничего. Не то место, не то время.',
        { helper: 1, babuschka: 1, worker: 1, pensioner: 0, loyal: -1, offduty: -1 },
        { then: 'trust' },
      ),
      A(
        'Ich habe Plakate abgenommen.|I took down posters.|Снимал плакаты.',
        { helper: 3, babuschka: 1, idle: 0, worker: -1, pensioner: -2, nervous: -2, loyal: -3, offduty: -3, informant: 0 },
        { then: 'trust' },
      ),
      A('Das wollen Sie nicht wissen.|You do not want to know.|Лучше вам не знать.', {
        idle: 1,
        helper: 0,
        nervous: -2,
        pensioner: -1,
        babuschka: 0,
      }),
    ],
  },
  need: {
    m: [L('WG_19', 'm', 'Что вам нужно?|Was brauchen Sie?|What do you need?|Co potřebujete?')],
    f: [L('WG_20', 'f', 'Чем же вам помочь?|Womit kann ich Ihnen denn helfen?|How can I help you?|Jak vám mám pomoct?')],
    o: [
      A(
        'Licht. Meine Batterie ist fast leer.|Light. My battery is nearly flat.|Свет. Батарейка садится.',
        { worker: 1, janitor: 1, helper: 1, pensioner: 0 },
        { want: 'cell' },
      ),
      A(
        'Etwas zu essen, wenn es geht.|Something to eat, if you can spare it.|Поесть, если можно.',
        { babuschka: 2, idle: 0, pensioner: 0, nervous: 1 },
        { want: 'food' },
      ),
      A(
        'Einen Weg hinaus, den keiner kennt.|A way out that nobody knows.|Выход, о котором не знают.',
        { helper: 2, janitor: 1, pensioner: -1, nervous: -1, loyal: -3, offduty: -3 },
        { then: 'whom', want: 'exit' },
      ),
    ],
  },
  trust: {
    m: [
      L(
        'WG_21',
        'm',
        'И почему я должен вам верить?|Und warum soll ich Ihnen glauben?|And why should I believe you?|A proč bych vám měl věřit?',
      ),
    ],
    f: [L('WG_22', 'f', 'Вы правду говорите?|Sagen Sie mir die Wahrheit?|Are you telling me the truth?|Říkáte mi pravdu?')],
    o: [
      A('Weil Sie mich noch nicht verraten haben.|Because you have not given me away yet.|Потому что вы меня ещё не выдали.', {
        helper: 2,
        babuschka: 1,
        worker: 1,
        loyal: -2,
        offduty: -2,
        pensioner: 0,
        nervous: 0,
      }),
      A(
        'Müssen Sie nicht. Ich gehe gleich.|You do not have to. I am leaving.|Не верьте. Я сейчас уйду.',
        { pensioner: 2, nervous: 2, worker: 1, loyal: 1, offduty: 1, idle: 1, babuschka: 1 },
        { go: true },
      ),
      A('Weil es für Sie sonst unangenehm wird.|Because otherwise this gets unpleasant for you.|Потому что иначе вам будет плохо.', -4),
    ],
  },
  mess: {
    m: [
      L(
        'WG_23',
        'm',
        'Вы рылись в моих вещах?|Haben Sie in meinen Sachen gewühlt?|Have you been through my things?|Hrabal jste se mi ve věcech?',
      ),
    ],
    f: [
      L(
        'WG_24',
        'f',
        'Это вы ящики открыли?|Haben Sie die Schubladen aufgemacht?|Did you open those drawers?|To vy jste otevřel ty šuplíky?',
      ),
    ],
    o: [
      A(
        'Ich habe nur eine Batterie gesucht.|I was only looking for a battery.|Искал только батарейку.',
        { babuschka: 0, helper: 0, idle: 0, pensioner: -1, nervous: -1 },
        { then: 'trust', want: 'cell' },
      ),
      A('Ich habe nichts angerührt.|I have not touched a thing.|Я ничего не трогал.', -1, { deny: 'search' }),
      A('Es tut mir leid. Ich bringe es in Ordnung.|I am sorry. I will put it right.|Простите. Я всё положу на место.', 1),
    ],
  },
};
/** Womit ein Gespraech endet. Die alten acht aus homes.ts, dazu fuenf neue */
export type Fate17 = 'watch' | 'warn' | 'exit' | 'false' | 'shout';
export const SAYS17: Record<Fate17 | 'again' | 'back' | 'coming' | 'line' | 'mine' | 'next', [string, string]> = {
  watch: [
    L('WG_31', 'f', 'Я за вами смотрю.|Ich behalte Sie im Auge.|I am watching you.|Dívám se na vás.'),
    L('WG_32', 'm', 'Стойте там, где я вас вижу.|Bleiben Sie, wo ich Sie sehe.|Stay where I can see you.|Zůstaňte, kde na vás vidím.'),
  ],
  warn: [
    L(
      'WG_33',
      'f',
      'Я у окна постою. Если что — скажу.|Ich stelle mich ans Fenster. Ich sage Bescheid.|I will stand at the window. I will warn you.|Postavím se k oknu. Řeknu vám.',
    ),
    L('WG_34', 'm', 'Я послежу за двором.|Ich behalte den Hof im Auge.|I will watch the yard.|Pohlídám dvůr.'),
  ],
  exit: [
    L(
      'WG_35',
      'f',
      'Вон туда. Так вас никто не увидит.|Dort entlang. Da sieht Sie niemand.|Over there. No one will see you.|Tudy. Tam vás nikdo neuvidí.',
    ),
    L(
      'WG_36',
      'm',
      'Есть другой выход. Вон там.|Es gibt einen anderen Ausgang. Dort.|There is another way out. Over there.|Je tu jiný východ. Támhle.',
    ),
  ],
  false: [
    L(
      'WG_37',
      'f',
      'Идите через двор. Там никого.|Gehen Sie über den Hof. Da ist niemand.|Go through the yard. There is no one there.|Jděte přes dvůr. Nikdo tam není.',
    ),
    L(
      'WG_38',
      'm',
      'Через двор идите. Там чисто.|Gehen Sie über den Hof. Da ist die Luft rein.|Go through the yard. It is clear.|Jděte přes dvůr. Tam je čisto.',
    ),
  ],
  shout: [
    L(
      'WG_39',
      'f',
      'Помогите! Чужой в квартире!|Hilfe! Ein Fremder in der Wohnung!|Help! A stranger in the flat!|Pomoc! Cizí člověk v bytě!',
    ),
    L('WG_40', 'm', 'Сюда! Здесь чужой!|Hierher! Hier ist ein Fremder!|Over here! There is a stranger!|Sem! Je tu cizí!'),
  ],
  again: [
    L('WG_41', 'f', 'Опять вы! Я звоню.|Sie schon wieder! Ich rufe an.|You again! I am calling.|Zase vy! Volám.'),
    L('WG_42', 'm', 'Снова вы. Ну, хватит.|Schon wieder Sie. Jetzt reicht es.|You again. That is enough.|Zase vy. Tak to stačí.'),
  ],
  back: [
    L(
      'WG_43',
      'f',
      'А, это вы. Заходите, быстро.|Ach, Sie sind es. Schnell, herein.|Oh, it is you. Quick, come in.|Á, to jste vy. Rychle, pojďte.',
    ),
    L('WG_44', 'm', 'Вы? Заходите. Дверь закройте.|Sie? Herein. Und Tür zu.|You? Come in. Shut the door.|Vy? Pojďte. Zavřete dveře.'),
  ],
  coming: [
    L('WG_45', 'f', 'Идут! Прячьтесь!|Sie kommen! Verstecken Sie sich!|They are coming! Hide!|Jdou! Schovejte se!'),
    L('WG_46', 'm', 'Он у подъезда. Тихо.|Er ist am Aufgang. Still.|He is at the entrance. Quiet.|Je u vchodu. Ticho.'),
  ],
  line: [
    L(
      'WG_47',
      'f',
      'Алло, милиция? У меня чужой в квартире.|Hallo, Miliz? Bei mir ist ein Fremder in der Wohnung.|Hello, militia? There is a stranger in my flat.|Haló, bezpečnost? Mám v bytě cizího člověka.',
    ),
    L(
      'WG_48',
      'm',
      'Дежурный? Записывайте адрес.|Wachhabender? Notieren Sie die Adresse.|Duty officer? Write down the address.|Dozorčí? Pište si adresu.',
    ),
  ],
  mine: [
    L(
      'WG_49',
      'f',
      'Мой телефон! Вы с ума сошли?|Mein Telefon! Sind Sie verrückt?|My telephone! Are you mad?|Můj telefon! Zbláznil jste se?',
    ),
    L(
      'WG_50',
      'm',
      'Ах ты! Телефон-то зачем?|He! Was hat Ihnen das Telefon getan?|Hey! What did the telephone do to you?|Hej! Co vám udělal ten telefon?',
    ),
  ],
  next: [
    L('WG_51', 'f', 'Я к соседям!|Ich gehe zu den Nachbarn!|I am going to the neighbours!|Jdu k sousedům!'),
    L('WG_52', 'm', 'У соседей телефон есть.|Die Nachbarn haben auch ein Telefon.|The neighbours have a phone.|Sousedi mají telefon.'),
  ],
};
/** Grundhaltung: so viel Vertrauen bringt er mit */
export const BASE: Record<TenantKind, number> = {
  babuschka: 1,
  worker: 0,
  pensioner: -1,
  janitor: 0,
  offduty: -2,
  informant: 1,
  nervous: 0,
  helper: 1,
  idle: 0,
  loyal: -2,
};
/** Wahrscheinlichkeit, dass er noch einmal nachfragt, auch wenn die Antwort genuegt haette */
export const PROBE: Record<TenantKind, number> = {
  babuschka: 0.3,
  worker: 0.45,
  pensioner: 0.85,
  janitor: 0.4,
  offduty: 0.7,
  informant: 0.7,
  nervous: 0.5,
  helper: 0.25,
  idle: 0,
  loyal: 0.75,
};
type F = Fate17 | 'let' | 'hide' | 'gift' | 'tea' | 'leave' | 'call' | 'open' | 'hint';
/** Ausgang nach Vertrauen: [genug, unentschieden, zu wenig] */
export const OUTCOME: Record<TenantKind, [F[], F[], F[]]> = {
  babuschka: [['tea', 'hint', 'hide', 'gift', 'warn'], ['tea', 'let'], ['leave']],
  worker: [
    ['gift', 'exit', 'let'],
    ['let', 'leave'],
    ['shout', 'call'],
  ],
  pensioner: [['let', 'hint'], ['watch', 'leave'], ['call']],
  janitor: [['open', 'exit', 'let'], ['let', 'leave'], ['call']],
  offduty: [['leave', 'watch'], ['call'], ['call', 'shout']],
  // Bleibt hoeflich. Telefoniert wird trotzdem, sobald der Fremde aus dem Zimmer ist
  informant: [['false', 'let', 'hint'], ['false', 'let'], ['let']],
  nervous: [['hide', 'let', 'warn'], ['leave'], ['shout', 'call']],
  helper: [['exit', 'gift', 'hide', 'warn'], ['hide', 'hint', 'let'], ['leave']],
  idle: [['let'], ['let'], ['leave']],
  loyal: [['leave'], ['watch', 'call'], ['call', 'shout']],
};
export const tier = (v: number): 0 | 1 | 2 => (v >= 2 ? 0 : v >= -1 ? 1 : 2);
