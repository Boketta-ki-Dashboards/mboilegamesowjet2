/**
 * Tschechische Fassungen der Zeilen, die auch in Prag fallen: Oeffentliche Sicherheit (VB), Staatssicherheit, Passanten, Bewohner.
 * Mischa spricht weiter Russisch; er ist selbst fremd hier. Aufnahmen gibt es davon nicht, in Prag laufen sie stumm als Untertitel.
 */
const RAW = `
PENDLER_01|Prosím vás, poslední autobus už jel?
PENDLER_02|Aha, děkuju. Promiňte.
PENDLER_03|Promiňte, neviděl jste tu autobus?
PENDLER_04|No nic. Poběžím dál.
FRAU_01|Hledáte někoho?
FRAU_02|Jděte domů. Už je pozdě.
WARNUNG_01|Nechoďte tam. Je tam policie.
WARNUNG_02|Opatrně. Někdo vás sleduje.
ZEUGE_01|Soudruhu strážmistře! Utíkal tamtudy!
ZEUGE_02|Hej! Strhl ten plakát!
MILIZ_01|Občane, stůjte!
MILIZ_02|Zkontrolujte dvůr.
MILIZ_03|Vím, že jsi tady.
JAG_01|Zkontrolujte druhý východ.
JAG_02|Kdo je u dveří?
JAG_03|Moje oči! Nic nevidím!
JAG_04|Podívám se na schodiště.
JAG_05|Tady stopa končí.
JAG_06|Ztratil jsem ho. Hledám.
JAG_07|Jsem u brány. Kde jsi?
KGB_01|Občane, zastavte se.
KGB_02|Vaše doklady, prosím.
KGB_03|Musíme si promluvit.
KGB_04|Vy tady nebydlíte, že ne?
KGB_10|Kde bydlíte?
KGB_11|Kde pracujete?
KGB_12|Proč jste v noci venku?
KGB_13|Za kým jdete?
KGB_14|Co máte pod kabátem?
KGB_15|Na co máte baterku?
KGB_16|Znáte toho člověka?
KGB_17|Proč jste chtěl utéct?
KGB_18|Kam máte namířeno?
KGB_19|Řekli nám, že jdete ze směny. Z které?
KGB_20|Prý jste hledal přítele. Jak se jmenuje?
KGB_21|S naším člověkem už jste mluvil. Zopakujte, kde bydlíte.
KGB_22|Viděli vás u prázdné zdi. Co jste tam dělal?
KGB_23|Ukažte průkaz do továrny.
KGB_24|Máte jízdenku? Kam jedete?
KGB_30|Dobře. Můžete jít.
KGB_31|Nezdržujte se na ulici.
KGB_32|Zvláštní. Ještě jednu otázku.
KGB_33|Zapamatoval jsem si vás.
KGB_34|Lžete.
KGB_35|Pojďte se mnou.
KGB_40|Stát! Ani hnout!
KGB_41|Klid. Jinak to bude horší.
KGB_42|Soudruhu četaři! Sem!
KGB_50|To je on! Tamhle!
KGB_51|Držte ho!
KGB_52|Poznal jsem ho!
KGB_53|Běžel tamtudy!
KGB_60|Státní bezpečnost. Okamžik.
KGB_61|Pozor. Tmavý kabát, baterka v pravé ruce.
KGB_62|Auto stojí v zatáčce. Čekáme.
NEU_01|Na směnu, nebo domů?
NEU_02|Ale říkal jste, že jdete domů.
NEU_03|Je tam, ve skříni!
NEU_04|Nikdo tu není.
NEU_10|Zabili tu člověka. Viděl jste něco?
HEIM_01|Mladý muži, co tady děláte?
HEIM_02|Hej! To je můj byt.
HEIM_03|Kdo vás sem pustil?
HEIM_04|Známe se?
HEIM_05|Stát. Ke komu jdete?
HEIM_06|Vítku? Jsi to ty?
HEIM_10|Jděte, chlapče. A zavřete za sebou.
HEIM_11|Stane se. Dveře jsou tam.
HEIM_12|Do skříně. Rychle. Nic jsem neviděla.
HEIM_13|Schovejte se do skříně. Řeknu, že jsem sám.
HEIM_14|Vezměte si baterii. Mně už je k ničemu.
HEIM_15|Tady máte. Venku je tma.
HEIM_16|Jste promrzlý. Dejte si čaj.
HEIM_17|Čaj je horký. Vypijte ho a jděte.
HEIM_18|Odejděte. Hned.
HEIM_19|Ven odsud!
HEIM_20|Haló? Bezpečnost? Mám v bytě cizího člověka.
HEIM_21|Haló. Je tady. Ano, ten samý.
HEIM_22|Za knihovnou je průchod. Vy jste ho neviděl.
HEIM_23|Něco je tu zamčené. Neptejte se, čí to je.
HEIM_24|Dejte to zpátky!
HEIM_25|Vy kradete?!
HEIM_26|Viděla jste někoho?
HEIM_27|Ne, chlapče. Jsem sama.
HEIM_28|Nikdo tu nebyl.
HEIM_29|Je ve skříni.
HEIM_30|Tam! V pokoji!
HEIM_31|Za knihovnou je průchod. Běžte.
HEIM_32|Nájemník přede mnou tu něco schoval. Nehledal jsem to.
JGD_01|Já tě dostanu!
JGD_02|Neutečeš mi!
JGD_03|Mám tě!
JGD_04|Je tu někdo?
JGD_05|Asi se mi to zdálo.
JGD_06|Lžeš, starče.
LEB_01|Co tady děláte tak pozdě?
LEB_02|Vážně? A v které továrně pracujete?
LEB_03|Nádraží je na druhou stranu. Nejste odsud?
LEB_04|Ukaž ruce. Dělník, říkáš?
LEB_05|Chlapče, bez čepice? Vždyť zmrzneš.
LEB_06|Čí ty jsi? Já tu znám všechny.
LEB_07|Pomoz mi s taškou ke dveřím, zlatý.
LEB_09|Z kterého jste bytu?
LEB_10|Druhé patro? A ke komu přesně?
LEB_11|Ztrácejí se mi žárovky. Není to vaše baterka?
LEB_12|Jízdenku, prosím.
LEB_13|Komu jste ji dal? Na které zastávce?
LEB_14|Poslední spoj zrušili. Na co čekáte?
LEB_17|Pst! Poslouchají. Jsi sám?
LEB_18|Soudruhu, byl jste dnes na schůzi?
LEB_19|Jak se jmenuje váš předák?
LEB_20|Co si myslíte o lidech, co strhávají plakáty?
LEB_21|Nevíte, jestli má knihovna ještě otevřeno?
LEB_22|Vážně? V noci? A jak jste se tam dostal?
LEB_24|Hele, směna už začala?
LEB_25|Nemáš trochu uhlí? Doma je zima jak v psinci.
LEB_26|Včera jste u mě kupoval chleba. Vzpomínáte?
LEB_27|Včera jsme ale měli zavřeno…
LEB_29|Slyšel jste to? Někdo tam křičel.
LEB_30|Někdo za mnou jde. Podívejte se dozadu.
LEB_31|Nedívejte se tam. V okně… nehýbe se.
LEB_32|Mladý muži, za války byste se tak neprocházel.
LEB_33|Pokolikáté dnes jdete kolem?
LEB_36|Byl jsi na vojně? Kde?
LEB_37|Počkej. Co sebou tak škubeš?
LEB_38|Není vám dobře? Posaďte se, pomůžu vám.
LEB_39|Zabloudil jste? Znám tu každé dveře.
LEB_50|Tamhle je otevřeno. Kdyby něco, tak tam.
LEB_51|Tam vás nikdo neuvidí.
LEB_52|Jděte tudy, tam je klid. Čestné slovo.
LEB_53|Jděte tamtudy, nikdo tam není.
LEB_54|Hej, ty! …Tiše. Jsou blízko. Zmiz.
LEB_55|Dnes už jsem vás viděl. Dvakrát.
LEB_56|Jděte dál. Nestůjte pod okny.
LEB_57|Co vám to čouhá zpod kabátu?
LEB_58|Já si vás pamatuju. Nechoďte blíž!
JGD_10|Držte ho!
JGD_11|Tamhle běží!
JGD_12|Stát! Tudy neprojdeš!
JGD_13|Nepustím vás!
JGD_14|Stůjte! Kam běžíte?
JGD_15|Co se stalo? Někdo vás honí?
JGD_16|Ty mizero!
JGD_17|Pomoc! Strká do mě!
JGD_18|Sem! Rychle!
JGD_19|Běžel tamtudy! Tam!
JGD_20|Tak, a je to!
JGD_21|Mám tě, ptáčku!
JGD_22|Držím ho! Sem!
`;
export const CZECH: Readonly<Record<string, string>> = Object.fromEntries(
  RAW.trim()
    .split('\n')
    .map((l) => l.split('|') as [string, string]),
);
/** Rufe und Funk der Streife: erscheinen statt der russischen, dazu hoert man nur Pfeife und Rauschen. */
export const SHOUT_CS: Readonly<Record<string, string>> = {
  stoyat: 'Stát!',
  stoy: 'Stůj!',
  on_zdes: 'Je tady.',
  podezd: 'Zkontrolovat vchod.',
  vizhu: 'Vidím ho.',
  ne_upusti: 'Ať ti neuteče.',
  dvor: 'Třetí dvůr. Zkontrolovat.',
};
