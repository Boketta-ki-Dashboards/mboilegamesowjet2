import type { Line } from './lines';

/** Zeilen der drei Staedte seit 0.17: Aufgabe und Leute auf der Strasse. Ohne Aufnahme, bis Niklas sie freigibt. */
const L = (id: string, voice: string, ru: string, de: string, en: string, cs?: string): Line => ({
  id,
  voice,
  ru,
  de,
  en,
  ...(cs ? { cs } : {}),
});
export const CITIES17: Line[] = [
  // ------------------------------------------------ 16 Prag
  L(
    'PRA_01',
    'zeuge',
    'Не входите. Знак на ящике. Больше я ничего не знаю.',
    'Kommen Sie nicht herein. Das Zeichen am Kasten. Mehr weiß ich nicht.',
    'Do not come in. The sign on the box. I know nothing more.',
    'Nechoďte dovnitř. Znamení na schránce. Víc nevím.',
  ),
  L(
    'PRA_02',
    'frau',
    'Быстро. Я вас не видела.',
    'Schnell. Ich habe Sie nicht gesehen.',
    'Quickly. I have not seen you.',
    'Rychle. Já vás neviděla.',
  ),
  L(
    'PRA_04',
    'zeuge',
    'Опять свёрток? Ну, это запомнят.',
    'Schon wieder ein Päckchen? Das wird man sich merken.',
    'Another parcel? They will remember that.',
    'Zase balíček? To si budou pamatovat.',
  ),
  L(
    'PRA_11',
    'frau',
    'Трамвай ещё ходит. Слышите?',
    'Die Bahn fährt noch. Hören Sie?',
    'The tram is still running. Can you hear it?',
    'Tramvaj ještě jezdí. Slyšíte?',
  ),
  L(
    'PRA_12',
    'zeuge',
    'Встаньте за трамваем. Там вас не видно.',
    'Stellen Sie sich hinter die Bahn. Dort sieht Sie keiner.',
    'Get behind the tram. Nobody sees you there.',
    'Stoupněte si za tramvaj. Tam vás nikdo neuvidí.',
  ),
  L(
    'PRA_13',
    'frau',
    'К реке ночью не ходят.',
    'Nachts geht man nicht zum Fluss.',
    'One does not go to the river at night.',
    'V noci se k řece nechodí.',
  ),
  // ------------------------------------------------ 17 Ordschonikidse
  L(
    'ORD_01',
    'zeuge',
    'Рация цела. Но на этой волне кто-то дышит.',
    'Das Gerät ist heil. Aber auf dieser Welle atmet jemand.',
    'The set is sound. But someone is breathing on this frequency.',
  ),
  L(
    'ORD_02',
    'zeuge',
    'Слышу вас. Повторите. Кто с вами рядом?',
    'Ich höre Sie. Wiederholen Sie. Wer ist da bei Ihnen?',
    'I hear you. Say again. Who is that with you?',
  ),
  L(
    'ORD_11',
    'frau',
    'В приёмнике весь вечер один шум.',
    'Im Radio ist den ganzen Abend nur Rauschen.',
    'Nothing but static on the radio all evening.',
  ),
  L(
    'ORD_12',
    'zeuge',
    'Он ходит с наушниками. Ищет, кто говорит.',
    'Er geht mit Kopfhörern herum. Er sucht den, der spricht.',
    'He walks about with headphones. He is looking for whoever is talking.',
  ),
  L(
    'ORD_13',
    'frau',
    'Сверху всё видно. И вас тоже.',
    'Von oben sieht man alles. Sie auch.',
    'You can see everything from up there. They can see you too.',
  ),
  // ------------------------------------------------ 18 Grosny
  L(
    'GRO_01',
    'zeuge',
    'Третий блок. Двадцать первого. В журнале вырвано, но не всё.',
    'Block drei. Am Einundzwanzigsten. Im Schichtbuch fehlt eine Seite, aber nicht alles.',
    'Unit three. On the twenty-first. A page is torn from the log, but not everything.',
  ),
  L(
    'GRO_02',
    'frau',
    'Давайте сюда. И забудьте мой голос.',
    'Geben Sie her. Und vergessen Sie meine Stimme.',
    'Give it here. And forget my voice.',
  ),
  L(
    'GRO_11',
    'zeuge',
    'Когда компрессор гудит, себя не слышно.',
    'Wenn der Kompressor läuft, hört man sich selbst nicht.',
    'When the compressor runs you cannot hear yourself.',
  ),
  L(
    'GRO_12',
    'zeuge',
    'Там пар. Не ходите, пока не закроют.',
    'Da tritt Dampf aus. Gehen Sie nicht, bevor jemand zudreht.',
    'There is steam over there. Do not go until someone shuts it off.',
  ),
  L(
    'GRO_13',
    'frau',
    'Не смотрите на факел. Он смотрит в ответ.',
    'Sehen Sie nicht in die Fackel. Sie sieht zurück.',
    'Do not look into the flare. It looks back.',
  ),
];
