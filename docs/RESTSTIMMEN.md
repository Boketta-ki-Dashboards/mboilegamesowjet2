# Noch fehlende russische Aufnahmen

Erzeugt mit `node tools/voice/rest.mjs --tabelle` aus `tools/voice/reststimmen.json`. **Nichts davon ist gesendet, nichts davon hat etwas gekostet.** Erst nach einer eigenen Freigabe wird erzeugt.

**147 Zeilen, 4.759 Zeichen.** Mit dem eingestellten Modell `eleven_multilingual_v2` rechnet ElevenLabs einen Credit je Zeichen, also voraussichtlich **4.759 Credits**. Aufschläge einzelner Stimmen prüft der Exporter vor dem Versand.

| Vorrang | Bedeutung | Zeilen | Zeichen |
| --- | --- | --- | --- |
| 1 | im Spiel ständig zu hören | 86 | 1.933 |
| 2 | regelmäßig | 50 | 2.606 |
| 3 | selten | 11 | 220 |

Bis dahin läuft jede dieser Zeilen als Untertitel, teils mit einem Geräusch oder einer computererzeugten Stimme aus 0.9.

| ID | Russisch | Deutsch | Rolle | Stimmung | Situation | Zeichen | Jetzt im Spiel | Vorrang |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FNK_01 | Он здесь. | Er ist hier. | miliz | in das Funkgeraet, knapp | Funk: Miliz hat Sicht (rad_on_zdes) | 9 | computererzeugt | 1 |
| FNK_02 | Проверь подъезд. | Sieh im Hauseingang nach. | miliz | in das Funkgeraet, knapp | Funk: Verdacht auf Gebaeude (rad_podezd) | 16 | computererzeugt | 1 |
| FNK_03 | Вижу его. | Ich sehe ihn. | miliz | in das Funkgeraet, leise | Funk: Sichtkontakt (rad_vizhu) | 9 | computererzeugt | 1 |
| FNK_04 | Не упусти его. | Lass ihn nicht entwischen. | miliz | in das Funkgeraet, scharf | Funk: Verfolgung (rad_ne_upusti) | 14 | computererzeugt | 1 |
| FNK_05 | Осмотри двор. | Durchsuch den Hof. | miliz | in das Funkgeraet, knapp | Funk: Suche (rad_dvor) | 13 | computererzeugt | 1 |
| RUF_01 | Стоять! | Stehen bleiben! | miliz | lauter Ruf | Ruf bei Jagdbeginn (say_stoyat) | 7 | computererzeugt | 1 |
| RUF_02 | Стой! | Halt! | miliz | lauter Ruf | Ruf waehrend der Jagd (say_stoy) | 5 | computererzeugt | 1 |
| NEU_01 | Вы на смену или домой? | Zur Schicht oder nach Hause? | frau | freundlich, beilaeufig | Ansprache am Hang (bureau.ts) | 22 | nur Untertitel | 1 |
| NEU_02 | Вы же сказали, что идёте домой. | Sie sagten doch, Sie gehen nach Hause. | kgb | leise, langsam | belegter Widerspruch | 31 | nur Untertitel | 1 |
| NEU_03 | Он там, в шкафу! | Er ist da drin, im Schrank! | zeuge | lauter Ruf, Arm ausgestreckt | Zeuge sah den Einstieg | 16 | nur Untertitel | 1 |
| NEU_04 | Здесь никого нет. | Hier ist niemand. | miliz | zu sich, enttaeuscht | Suche am leeren Schrank endet | 17 | nur Untertitel | 1 |
| NEU_05 | Я за тобой. | Ich komme mit. | mischa | ruhig | Befehl Komm mit | 11 | nur Untertitel | 1 |
| NEU_06 | Подожду здесь. | Ich warte hier. | mischa | ruhig | Befehl Bleib hier | 14 | nur Untertitel | 1 |
| NEU_07 | Спрячусь во дворе. | Ich verstecke mich im Hof. | mischa | leise | Befehl Versteck dich, nur bei passender Deckung | 18 | nur Untertitel | 1 |
| NEU_08 | Я сам доберусь. | Ich schaffe es allein. | mischa | fest | Befehl Pass auf dich auf | 15 | nur Untertitel | 1 |
| NEU_09 | Он меня видит! Помоги! | Er sieht mich! Hilf mir! | mischa | panisch, laut | Mischa wird bedraengt | 22 | nur Untertitel | 1 |
| NEU_10 | Здесь человека убили. Вы что-нибудь видели? | Hier wurde jemand umgebracht. Haben Sie etwas gesehen? | frau | erschuettert, leise | nach Mischas Tod, nur wer davon weiss | 43 | nur Untertitel | 2 |
| DUR_01 | Внимание. Говорит Воркута. Московское время — двадцать три часа двенадцать минут. Ночная смена не вышла на поверхность. Девять плакатов исчезли. Просьба к гражданам: не открывать двери. | Achtung. Hier spricht Workuta. Moskauer Zeit: dreiundzwanzig Uhr zwölf. Die Nachtschicht ist nicht an die Oberfläche gekommen. Neun Plakate sind verschwunden. Die Bürger werden gebeten, die Türen nicht zu öffnen. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: intro01 | 185 | computererzeugt | 2 |
| DUR_02 | Внимание. Говорит Норильск. Трубы сегодня не дымят. Девять плакатов исчезли. Свет подаётся по расписанию. Не смотрите на свет. | Achtung. Hier spricht Norilsk. Die Schornsteine rauchen heute nicht. Neun Plakate sind verschwunden. Das Licht wird nach Plan geliefert. Sehen Sie nicht ins Licht. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: intro02 | 126 | computererzeugt | 2 |
| DUR_03 | Внимание всем судам. Говорит Мурманск. Маяк отвечает не нашим голосом. Девять плакатов исчезли. | Achtung, an alle Schiffe. Hier spricht Murmansk. Der Leuchtturm antwortet nicht mit unserer Stimme. Neun Plakate sind verschwunden. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: intro03 | 95 | computererzeugt | 2 |
| DUR_04 | Говорит Ленинград. Во дворах слышны шаги. Это ваши шаги. Девять плакатов исчезли. Повторяю. Это ваши шаги. | Hier spricht Leningrad. In den Höfen hört man Schritte. Es sind Ihre Schritte. Neun Plakate sind verschwunden. Ich wiederhole. Es sind Ihre Schritte. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: intro04 | 106 | computererzeugt | 2 |
| DUR_05 | Говорит Волгоград. На площади горит один фонарь. Под фонарём никого нет. Девять плакатов исчезли. | Hier spricht Wolgograd. Auf dem Platz brennt eine Laterne. Unter der Laterne ist niemand. Neun Plakate sind verschwunden. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: intro05 | 97 | computererzeugt | 2 |
| DUR_06 | Говорит Свердловск. Вторая смена, займите рабочие места. Первая смена не вернулась. Девять плакатов исчезли. | Hier spricht Swerdlowsk. Zweite Schicht, nehmen Sie Ihre Plätze ein. Die erste Schicht ist nicht zurückgekehrt. Neun Plakate sind verschwunden. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: intro06 | 108 | computererzeugt | 2 |
| DUR_07 | Говорит Новосибирск. Представление отменяется. Зрителей просят оставаться на местах. Девять плакатов исчезли. | Hier spricht Nowosibirsk. Die Vorstellung entfällt. Die Zuschauer werden gebeten, auf ihren Plätzen zu bleiben. Neun Plakate sind verschwunden. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: intro07 | 109 | computererzeugt | 2 |
| DUR_08 | Говорит Магадан. Дальше дороги нет. Девять плакатов исчезли. Держитесь ближе к фонарям. | Hier spricht Magadan. Weiter gibt es keine Straße. Neun Plakate sind verschwunden. Bleiben Sie nah bei den Laternen. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: intro08 | 87 | computererzeugt | 2 |
| DUR_09 | Говорит Владивосток. Туман поднимается по лестнице. Девять плакатов исчезли. Не спускайтесь один. | Hier spricht Wladiwostok. Der Nebel steigt die Treppe hinauf. Neun Plakate sind verschwunden. Gehen Sie nicht allein hinunter. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: intro09 | 97 | computererzeugt | 2 |
| DUR_10 | Говорит Москва. Говорит Москва. Восемьдесят один плакат возвращён. Осталось девять. Архив открыт. Вас ждут. | Hier spricht Moskau. Hier spricht Moskau. Einundachtzig Plakate wurden zurückgegeben. Es bleiben neun. Das Archiv ist geöffnet. Man erwartet Sie. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: intro10 | 107 | computererzeugt | 2 |
| DUR_11 | Все девять. Выход открыт. Идите к выходу. Не оборачивайтесь. | Alle neun. Der Ausgang ist offen. Gehen Sie zum Ausgang. Drehen Sie sich nicht um. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: exit | 60 | computererzeugt | 2 |
| DUR_12 | Шесть. Он знает ваше имя. Продолжайте. | Sechs. Er kennt Ihren Namen. Machen Sie weiter. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: mid6 | 38 | computererzeugt | 2 |
| DUR_13 | Девяносто. Расследование закончено. Гражданин, посмотрите на последний плакат. На нём — вы. | Neunzig. Die Untersuchung ist beendet. Bürger, sehen Sie auf das letzte Plakat. Darauf sind Sie. | ansager (Stimme noch offen) | ruhig, amtlich; Lautsprecherklang entsteht im Spiel | Durchsage: finale | 91 | computererzeugt | 2 |
| FLU_01 | Стой | Bleib stehen | frau | gefluestert, sehr nah am Mikrofon | Geist: wh_stop | 4 | computererzeugt | 3 |
| FLU_02 | Ваши документы | Ihre Papiere | frau | gefluestert, sehr nah am Mikrofon | Geist: wh_docs | 14 | computererzeugt | 3 |
| FLU_03 | Я тебя вижу | Ich sehe dich | frau | gefluestert, sehr nah am Mikrofon | Geist: wh_see | 11 | computererzeugt | 3 |
| FLU_04 | Девять | Neun | frau | gefluestert, sehr nah am Mikrofon | Geist: wh_nine | 6 | computererzeugt | 3 |
| FLU_05 | Сзади | Hinter dir | frau | gefluestert, sehr nah am Mikrofon | Geist: wh_behind | 5 | computererzeugt | 3 |
| FLU_06 | Иди домой | Geh nach Hause | frau | gefluestert, sehr nah am Mikrofon | Geist: wh_home | 9 | computererzeugt | 3 |
| HEIM_01 | Молодой человек, что вы здесь делаете? | Junger Mann, was machen Sie hier? | frau | ruhig, misstrauisch, aus dem Sessel | Wohnung: Bewohner stellt den Fremden zur Rede | 38 | nur Untertitel | 1 |
| HEIM_02 | Эй! Это моя квартира. | He! Das ist meine Wohnung. | pendler | erschrocken, laut | Wohnung: Bewohner stellt den Fremden zur Rede | 21 | nur Untertitel | 1 |
| HEIM_03 | Кто вас впустил? | Wer hat Sie hereingelassen? | zeuge | scharf | Wohnung: Bewohner stellt den Fremden zur Rede | 16 | nur Untertitel | 1 |
| HEIM_04 | Мы знакомы? | Kennen wir uns? | informant | zu freundlich, leise | Wohnung: Bewohner stellt den Fremden zur Rede | 11 | nur Untertitel | 1 |
| HEIM_05 | Стоять. Вы к кому? | Halt. Zu wem wollen Sie? | zeuge | dienstlich, kurz | Wohnung: Milizionär außer Dienst | 18 | nur Untertitel | 1 |
| HEIM_06 | Витя? Это ты? | Witja? Bist du das? | frau | hoffnungsvoll, fast geflüstert | Wohnung: Bewohner stellt den Fremden zur Rede | 13 | nur Untertitel | 1 |
| HEIM_10 | Идите, милый. Дверь за собой закройте. | Gehen Sie, mein Lieber. Und machen Sie die Tür zu. | frau | müde, mild | Wohnung: lässt ihn gehen | 38 | nur Untertitel | 2 |
| HEIM_11 | Бывает. Дверь там. | Kommt vor. Die Tür ist da. | pendler | trocken | Wohnung: lässt ihn gehen | 18 | nur Untertitel | 2 |
| HEIM_12 | В шкаф. Быстро. Я ничего не видела. | In den Schrank. Schnell. Ich habe nichts gesehen. | frau | flüsternd, entschlossen | Wohnung: versteckt ihn | 35 | nur Untertitel | 1 |
| HEIM_13 | Прячьтесь в шкаф. Скажу, что я один. | Verstecken Sie sich im Schrank. Ich sage, ich bin allein. | pendler | hastig, leise | Wohnung: versteckt ihn | 36 | nur Untertitel | 1 |
| HEIM_14 | Возьмите батарейку. Мне она уже ни к чему. | Nehmen Sie die Batterie. Ich brauche sie nicht mehr. | frau | freundlich | Wohnung: schenkt eine Batterie | 42 | nur Untertitel | 2 |
| HEIM_15 | Держите. На улице темно. | Hier, nehmen Sie. Draußen ist es dunkel. | pendler | knapp, hilfsbereit | Wohnung: schenkt eine Batterie | 24 | nur Untertitel | 2 |
| HEIM_16 | Вы замёрзли. Выпейте чаю. | Sie sind ja durchgefroren. Trinken Sie einen Tee. | frau | warm | Wohnung: bietet Tee an | 25 | nur Untertitel | 2 |
| HEIM_17 | Чай горячий. Пейте и уходите. | Der Tee ist heiß. Trinken Sie und gehen Sie. | pendler | nüchtern | Wohnung: bietet Tee an | 29 | nur Untertitel | 2 |
| HEIM_18 | Уходите. Сейчас же. | Gehen Sie. Sofort. | frau | ängstlich, bestimmt | Wohnung: verlangt, dass er geht | 19 | nur Untertitel | 1 |
| HEIM_19 | Вон отсюда! | Raus hier! | zeuge | laut | Wohnung: verlangt, dass er geht | 11 | nur Untertitel | 1 |
| HEIM_20 | Алло? Милиция? У меня чужой в квартире. | Hallo? Miliz? Bei mir ist ein Fremder in der Wohnung. | frau | zitternd ins Telefon | Wohnung: ruft die Miliz | 39 | nur Untertitel | 1 |
| HEIM_21 | Алло. Он здесь. Да, тот самый. | Hallo. Er ist hier. Ja, genau der. | informant | sachlich, leise ins Telefon | Wohnung: ruft die Miliz | 30 | nur Untertitel | 1 |
| HEIM_22 | За книжным шкафом есть проход. Вы его не видели. | Hinter dem Bücherregal ist ein Durchgang. Sie haben ihn nie gesehen. | pendler | verschwörerisch | Wohnung: verrät den Durchgang | 48 | nur Untertitel | 2 |
| HEIM_23 | Под замком кое-что лежит. Не спрашивайте чьё. | Da ist etwas versteckt. Fragen Sie nicht, wem es gehört. | frau | flüsternd | Wohnung: Hinweis auf ein Geheimnis | 45 | nur Untertitel | 2 |
| HEIM_24 | Положите на место! | Legen Sie das zurück! | frau | empört | Wohnung: ertappt ihn beim Durchsuchen | 18 | nur Untertitel | 1 |
| HEIM_25 | Вы что, воруете?! | Was, Sie stehlen?! | zeuge | wütend | Wohnung: ertappt ihn beim Durchsuchen | 17 | nur Untertitel | 1 |
| HEIM_26 | Кого-нибудь видели? | Haben Sie jemanden gesehen? | miliz | knapp, drohend | Wohnung: Milizionär befragt den Bewohner | 19 | nur Untertitel | 1 |
| HEIM_27 | Нет, сынок. Я одна. | Nein, mein Junge. Ich bin allein. | frau | unschuldig | Wohnung: deckt den Spieler | 19 | nur Untertitel | 1 |
| HEIM_28 | Никого не было. | Hier war niemand. | pendler | zu schnell | Wohnung: deckt den Spieler | 15 | nur Untertitel | 1 |
| HEIM_29 | Он в шкафу. | Er ist im Schrank. | informant | ruhig | Wohnung: verrät das Versteck | 11 | nur Untertitel | 1 |
| HEIM_30 | Там! В комнате! | Da! Im Zimmer! | frau | panisch | Wohnung: verrät den Spieler | 15 | nur Untertitel | 1 |
| HEIM_31 | За книжным шкафом есть проход. Идите. | Hinter dem Bücherregal ist ein Durchgang. Gehen Sie. | frau | leise, drängend | Wohnung: verrät den Durchgang | 37 | nur Untertitel | 2 |
| HEIM_32 | Прежний жилец что-то спрятал. Я не искал. | Der Vormieter hat hier etwas versteckt. Ich habe nicht gesucht. | pendler | leise | Wohnung: Hinweis auf ein Geheimnis | 41 | nur Untertitel | 2 |
| JGD_01 | Я тебя достану! | Ich kriege dich! | miliz | gepresst, außer Atem, wütend | Wut nach einer vollen Blendung | 15 | nur Untertitel | 1 |
| JGD_02 | Никуда ты не уйдёшь! | Du entkommst mir nicht! | miliz | laut, im Losrennen, wütend | Wut nach einer vollen Blendung | 20 | nur Untertitel | 1 |
| JGD_03 | Попался! | Hab ich dich! | miliz | kurz, triumphierend, sehr nah | Schrank aufgerissen, Spieler gefunden | 8 | nur Untertitel | 1 |
| JGD_04 | Есть тут кто? | Ist da jemand? | miliz | leise, misstrauisch | Vor einem Schrank, bevor er greift | 13 | nur Untertitel | 2 |
| JGD_05 | Показалось. | Hab mich getäuscht. | miliz | murmelnd, zu sich selbst | Leerer Schrank nach einer Kontrolle | 11 | nur Untertitel | 2 |
| JGD_06 | Врёшь, старик. | Du lügst doch. | miliz | abschätzig, müde | Er glaubt dem Zeugen den Schrank nicht | 14 | nur Untertitel | 3 |
| LEB_01 | Что вы здесь делаете так поздно? | Was machen Sie hier so spät? | informant | mustert ihn von oben bis unten | Straße: misstrauischer Arbeiter | 32 | nur Untertitel | 1 |
| LEB_02 | Да ну? И на каком же заводе вы работаете? | Ach wirklich? In welcher Fabrik arbeiten Sie denn? | informant | lauernd | Straße: misstrauischer Arbeiter, Nachfrage | 41 | nur Untertitel | 1 |
| LEB_03 | Вокзал в другой стороне. Вы нездешний? | Der Bahnhof liegt in der anderen Richtung. Sind Sie nicht von hier? | informant | kühl | Straße: misstrauischer Arbeiter, Nachfrage | 38 | nur Untertitel | 1 |
| LEB_04 | Покажи руки. Рабочий, говоришь? | Zeig mal die Hände. Ein Arbeiter, sagst du? | informant | rau, sehr nah | Straße: misstrauischer Arbeiter | 31 | nur Untertitel | 2 |
| LEB_05 | Сынок, ты без шапки? Замёрзнешь ведь. | Junge, ohne Mütze? Du erfrierst doch. | frau | warm, besorgt | Straße: freundliche ältere Frau | 37 | nur Untertitel | 1 |
| LEB_06 | Ты чей будешь? Я тут всех знаю. | Zu wem gehörst du? Ich kenne hier alle. | frau | neugierig, freundlich | Straße: freundliche ältere Frau, Nachfrage | 31 | nur Untertitel | 1 |
| LEB_07 | Помоги донести сумку до подъезда, милый. | Hilf mir mit der Tasche bis zum Eingang, mein Lieber. | frau | müde, freundlich | Straße: freundliche ältere Frau | 40 | nur Untertitel | 2 |
| LEB_08 | Кто разрешил ходить по чистому снегу? | Wer hat erlaubt, über den frisch geräumten Schnee zu laufen? | informant | mürrisch | Straße: aufmerksamer Hausmeister | 37 | nur Untertitel | 2 |
| LEB_09 | Вы из какой квартиры? | Aus welcher Wohnung sind Sie? | informant | amtlich | Straße: aufmerksamer Hausmeister | 21 | nur Untertitel | 1 |
| LEB_10 | Второй этаж? К кому именно? | Zweiter Stock? Zu wem genau? | informant | misstrauisch | Straße: aufmerksamer Hausmeister, Nachfrage | 27 | nur Untertitel | 1 |
| LEB_11 | У меня лампочки пропадают. Это не ваш фонарь? | Mir fehlen Glühbirnen. Ist das da Ihre Lampe? | informant | vorwurfsvoll | Straße: aufmerksamer Hausmeister, Lampe an | 45 | nur Untertitel | 2 |
| LEB_12 | Билетик предъявите. | Den Fahrschein, bitte. | informant | knapp, dienstlich | Straße: Fahrkartenkontrolleur | 19 | nur Untertitel | 1 |
| LEB_13 | Кому сдали? На какой остановке? | Abgegeben? Wem? An welcher Haltestelle? | informant | bohrend | Straße: Fahrkartenkontrolleur, Nachfrage | 31 | nur Untertitel | 2 |
| LEB_14 | Последний рейс отменили. Чего вы ждёте? | Die letzte Fahrt ist gestrichen. Worauf warten Sie? | informant | gleichgültig, dann aufmerksam | Straße: Fahrkartenkontrolleur | 39 | nur Untertitel | 2 |
| LEB_15 | О! Колька! Сколько лет! | He! Kolja! Wie lange ist das her! | pendler | laut, lallend, herzlich | Straße: betrunkener Bürger | 23 | nur Untertitel | 1 |
| LEB_16 | А помнишь, как мы в шахте… в какой же? | Weißt du noch, im Schacht … in welchem war das? | pendler | lallend, grübelnd | Straße: betrunkener Bürger, Nachfrage | 38 | nur Untertitel | 2 |
| LEB_17 | Тс-с! Они слушают. Ты один? | Pst! Die hören zu. Bist du allein? | pendler | geflüstert, plötzlich nüchtern | Straße: betrunkener Bürger | 27 | nur Untertitel | 1 |
| LEB_18 | Товарищ, вы были сегодня на собрании? | Genosse, waren Sie heute auf der Versammlung? | informant | freundlich, von oben herab | Straße: Parteifunktionär | 37 | nur Untertitel | 1 |
| LEB_19 | Как фамилия вашего бригадира? | Wie heißt Ihr Brigadier? | informant | ruhig, Notizblock | Straße: Parteifunktionär, Nachfrage | 29 | nur Untertitel | 1 |
| LEB_20 | Как вы относитесь к тем, кто срывает плакаты? | Was halten Sie von Leuten, die Plakate abreißen? | informant | beiläufig, beobachtend | Straße: Parteifunktionär | 45 | nur Untertitel | 1 |
| LEB_21 | Не подскажете, библиотека ещё открыта? | Wissen Sie, ob die Bibliothek noch offen ist? | pendler | höflich, eilig | Straße: Student | 38 | nur Untertitel | 2 |
| LEB_22 | Серьёзно? Ночью? И как вы вошли? | Im Ernst? Nachts? Wie sind Sie denn hineingekommen? | pendler | verblüfft | Straße: Student, Nachfrage | 32 | nur Untertitel | 3 |
| LEB_23 | Вы сегодня «Правду» читали? Что пишут? | Haben Sie heute die Prawda gelesen? Was steht drin? | pendler | neugierig | Straße: Student | 38 | nur Untertitel | 2 |
| LEB_24 | Слышь, смена уже началась? | Sag mal, hat die Schicht schon angefangen? | pendler | außer Atem | Straße: Fabrikarbeiter | 26 | nur Untertitel | 2 |
| LEB_25 | Угольку не найдётся? Дома холод собачий. | Hast du etwas Kohle übrig? Zu Hause ist es hundekalt. | pendler | verlegen | Straße: Fabrikarbeiter | 40 | nur Untertitel | 3 |
| LEB_26 | Вы вчера у меня хлеб брали. Помните? | Sie haben gestern bei mir Brot gekauft. Wissen Sie noch? | informantin | lächelnd | Straße: Verkäuferin | 36 | nur Untertitel | 1 |
| LEB_27 | А вчера мы были закрыты… | Gestern hatten wir aber geschlossen … | informantin | leise, plötzlich kalt | Straße: Verkäuferin, Nachfrage | 24 | nur Untertitel | 1 |
| LEB_28 | Сапоги завезли. Вам какой размер? | Es gibt Stiefel. Welche Größe brauchen Sie? | informantin | vertraulich | Straße: Verkäuferin | 33 | nur Untertitel | 3 |
| LEB_29 | Вы слышали? Там кто-то кричал. | Haben Sie das gehört? Da hat jemand geschrien. | pendler | zitternd | Straße: nervöser Zeuge | 30 | nur Untertitel | 1 |
| LEB_30 | За мной кто-то идёт. Посмотрите назад. | Jemand geht hinter mir her. Sehen Sie sich um. | pendler | flüsternd, starr | Straße: nervöser Zeuge, Nachfrage | 38 | nur Untertitel | 1 |
| LEB_31 | Не смотрите туда. В окне… он не двигается. | Sehen Sie nicht hin. Im Fenster … er bewegt sich nicht. | frau | flüsternd, starr | Straße: nervöse Zeugin | 42 | nur Untertitel | 1 |
| LEB_32 | Молодой человек, в сорок втором вы бы так не гуляли. | Junger Mann, 1942 wären Sie nicht so spazieren gegangen. | pendler | bitter, langsam | Straße: Rentner | 52 | nur Untertitel | 2 |
| LEB_33 | Который раз сегодня мимо проходите? | Zum wievielten Mal gehen Sie heute hier vorbei? | pendler | aufmerksam | Straße: Rentner | 35 | nur Untertitel | 1 |
| LEB_34 | Поезд ждёте? Какой номер? | Warten Sie auf einen Zug? Welche Nummer? | pendler | dienstlich, freundlich | Straße: Eisenbahner | 25 | nur Untertitel | 2 |
| LEB_35 | А каким он приедет? | Und mit welchem Zug kommt er? | pendler | prüfend | Straße: Eisenbahner, Nachfrage | 19 | nur Untertitel | 2 |
| LEB_36 | Служил? Где? | Gedient? Wo? | informant | knapp | Straße: Soldat außer Dienst | 12 | nur Untertitel | 2 |
| LEB_37 | Стой-ка. Ты чего так дёргаешься? | Bleib mal stehen. Warum zuckst du so zusammen? | informant | ruhig, bedrohlich | Straße: Soldat außer Dienst, Hand auf der Schulter | 32 | nur Untertitel | 1 |
| LEB_38 | Вам плохо? Присядьте, я помогу. | Geht es Ihnen nicht gut? Setzen Sie sich, ich helfe. | pendler | ehrlich besorgt | Straße: hilfsbereiter Bürger | 31 | nur Untertitel | 1 |
| LEB_39 | Заблудились? Я тут каждую дверь знаю. | Verlaufen? Ich kenne hier jede Tür. | frau | leise, freundlich | Straße: hilfsbereite Bürgerin | 37 | nur Untertitel | 1 |
| LEB_50 | Вон там открыто. Если что — туда. | Da drüben ist offen. Falls etwas ist, dort hinein. | pendler | leise, im Vorbeigehen | Straße: Hinweis auf ein echtes Versteck | 33 | nur Untertitel | 1 |
| LEB_51 | Там вас никто не увидит. | Dort sieht Sie niemand. | frau | geflüstert | Straße: Hinweis auf ein echtes Versteck | 24 | nur Untertitel | 1 |
| LEB_52 | Идите туда, там тихо. Честное слово. | Gehen Sie da lang, da ist es ruhig. Ehrenwort. | informant | zu freundlich | Straße: Informant schickt ihn zur Miliz | 36 | nur Untertitel | 1 |
| LEB_53 | Туда идите, там никого. | Gehen Sie dort entlang, da ist niemand. | informantin | zu freundlich | Straße: Informantin schickt ihn zur Miliz | 23 | nur Untertitel | 1 |
| LEB_54 | Эй, ты! …Тихо. Они рядом. Уходи. | He, du! … Leise. Sie sind nah. Verschwinde. | pendler | laut, dann Flüstern | Straße: erst bedrohlich, dann eine echte Warnung | 32 | nur Untertitel | 1 |
| LEB_55 | Я вас сегодня уже видел. Дважды. | Ich habe Sie heute schon gesehen. Zweimal. | pendler | trocken | Straße: Passant erkennt ihn wieder | 32 | nur Untertitel | 2 |
| LEB_56 | Проходите, проходите. Не стойте под окнами. | Gehen Sie weiter. Stehen Sie nicht unter den Fenstern. | frau | gehetzt | Straße: ängstliche Anwohnerin | 43 | nur Untertitel | 2 |
| LEB_57 | Что это у вас из-под пальто торчит? | Was steht da unter Ihrem Mantel hervor? | informant | leise, scharf | Straße: blickt auf die Taschen, nachdem Plakate fehlen | 35 | nur Untertitel | 1 |
| LEB_58 | Я вас помню. Не подходите! | Ich kenne Sie. Kommen Sie nicht näher! | frau | erschrocken | Straße: erkennt ihn nach einem Vorfall | 26 | nur Untertitel | 2 |
| JGD_10 | Держи его! | Haltet ihn! | pendler | laut, aufgeregt | Verfolgung: Bürger ruft während der Verfolgung | 10 | nur Untertitel | 1 |
| JGD_11 | Вон он побежал! | Da läuft er! | frau | schrill | Verfolgung: Bürgerin zeigt der Miliz die Richtung | 15 | nur Untertitel | 1 |
| JGD_12 | Стоять! Не пущу! | Halt! Hier kommst du nicht durch! | informant | breit, laut | Verfolgung: Bürger versperrt den Weg | 16 | nur Untertitel | 1 |
| JGD_13 | Не пущу! | Ich lasse Sie nicht durch! | informantin | atemlos | Verfolgung: Bürgerin versperrt den Weg | 8 | nur Untertitel | 1 |
| JGD_14 | Стойте! Куда бежите? | Halt! Wohin rennen Sie? | pendler | überrascht, laut | Verfolgung: kurze Frage auf der Flucht | 20 | nur Untertitel | 1 |
| JGD_15 | Что случилось? За вами гонятся? | Was ist passiert? Werden Sie verfolgt? | frau | erschrocken | Verfolgung: kurze Frage auf der Flucht | 31 | nur Untertitel | 1 |
| JGD_16 | Ах ты гад! | Du Mistkerl! | pendler | wütend, taumelnd | Verfolgung: weggestoßen | 10 | nur Untertitel | 1 |
| JGD_17 | Помогите! Он толкается! | Hilfe! Er stößt mich! | frau | empört | Verfolgung: weggestoßen | 23 | nur Untertitel | 1 |
| JGD_18 | Сюда! Быстро! | Hierher! Schnell! | pendler | gepresst, leise | Verfolgung: heimlicher Helfer | 13 | nur Untertitel | 1 |
| JGD_19 | Он туда побежал! Туда! | Er ist da lang gelaufen! Dort! | frau | laut, überzeugend | Verfolgung: heimliche Helferin führt die Miliz irre | 22 | nur Untertitel | 1 |
| JGD_20 | Вот так-то! | So, das war es! | informant | hämisch | Verfolgung: Bein gestellt, Spieler liegt | 11 | nur Untertitel | 2 |
| JGD_21 | Попался, голубчик! | Hab ich dich, Freundchen! | informant | triumphierend | Verfolgung: Bürger packt ihn am Mantel | 18 | nur Untertitel | 1 |
| JGD_22 | Я его держу! Сюда! | Ich halte ihn fest! Hierher! | informantin | schrill | Verfolgung: Bürgerin packt ihn am Mantel | 18 | nur Untertitel | 1 |
| HOR_01 | Он стоит. Он слушает. | Er steht still. Er hört zu. | miliz | sachlich, verrauscht, wie ein Funkprotokoll | Radio beschreibt den Spieler, während er steht | 21 | nur Untertitel | 1 |
| HOR_02 | Он идёт на север. | Er geht nach Norden. | miliz | sachlich, verrauscht | Radio beschreibt die wirkliche Laufrichtung | 17 | nur Untertitel | 1 |
| HOR_03 | Он идёт на юг. | Er geht nach Süden. | miliz | sachlich, verrauscht | Radio beschreibt die wirkliche Laufrichtung | 14 | nur Untertitel | 1 |
| HOR_04 | Он идёт на запад. | Er geht nach Westen. | miliz | sachlich, verrauscht | Radio beschreibt die wirkliche Laufrichtung | 17 | nur Untertitel | 1 |
| HOR_05 | Он идёт на восток. | Er geht nach Osten. | miliz | sachlich, verrauscht | Radio beschreibt die wirkliche Laufrichtung | 18 | nur Untertitel | 1 |
| HOR_06 | Он в доме. Он не один. | Er ist im Haus. Er ist nicht allein. | miliz | sachlich, verrauscht, kurze Pause vor dem zweiten Satz | Radio, wenn der Spieler in einem Gebäude ist | 22 | nur Untertitel | 1 |
| HOR_07 | Гражданин. Вы опаздываете. | Bürger. Sie kommen zu spät. | frau | freundliche Durchsage, zu nah am Mikrofon | Lautsprecher spricht den Spieler an | 26 | nur Untertitel | 1 |
| HOR_08 | Раз… два… три… | Eins … zwei … drei … | frau | geflüstert, langsam, kindlich gezählt | Flüstern hinter dem Spieler | 14 | nur Untertitel | 2 |
| HOR_09 | Ты где? Я здесь. | Wo bist du? Ich bin hier. | mischa | gerufen, etwas zu ruhig, ohne Atem | Mischas Stimme aus der falschen Richtung | 16 | nur Untertitel | 1 |
| ANS_01 | Прибывает ночной поезд на Львов. Отойдите от края платформы. | Der Nachtzug nach Lwiw fährt ein. Treten Sie von der Bahnsteigkante zurück. | frau | Bahnhofsdurchsage, gleichmaessig, mit Trichterhall | Kiew, Betriebszustand Zug | 60 | nur Untertitel | 2 |
| ANS_02 | Ночной поезд на Львов, стоянка полминуты. Занимайте места. | Nachtzug nach Lwiw, eine halbe Minute Aufenthalt. Bitte zusteigen. | frau | Bahnhofsdurchsage, etwas eiliger | Kiew, Umstieg | 58 | nur Untertitel | 2 |
| ANS_03 | Несколько поездов опаздывают. Справки только в кассе. | Mehrere Züge haben Verspätung. Auskunft nur am Schalter. | frau | muede, abgelesen | Kiew, Verspaetung | 53 | nur Untertitel | 2 |
| ANS_04 | Проверка документов на выходе к поездам и у моста. Приготовьте паспорта. | Ausweiskontrolle an der Hallensperre und an der Brücke. Halten Sie die Papiere bereit. | frau | streng, deutlich | Kiew, Kontrolle | 72 | nur Untertitel | 2 |
| ANS_05 | Вокзал закрыт. Пассажиров в здании больше нет. | Der Bahnhof ist geschlossen. Es befinden sich keine Reisenden mehr im Gebäude. | frau | ruhig, zu nah am Mikrofon, unheimlich | Kiew, leerer Bahnhof | 46 | nur Untertitel | 2 |
| ANS_06 | Поезд отправляется. Провожающие, выйдите из вагонов. | Der Zug fährt ab. Begleitpersonen verlassen bitte die Wagen. | frau | Bahnhofsdurchsage | Kiew, Abfahrt des Nachtzugs | 52 | nur Untertitel | 3 |
