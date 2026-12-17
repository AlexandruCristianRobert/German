import type { Dialog } from '../dialogLogic'

export const azureDialogs: Dialog[] = [
  {
    lesson: 'azure-01',
    title: 'Kein Test in Sicht',
    scene: 'Auf dem Hauptzweig sollen Änderungen an der Preisberechnung automatisch Tests auslösen. Die Anleitung liegt in einem eigenen Ordner und ist von der Prüfung ausgenommen.',
    roles: ['Entwickler', 'Testerin'],
    lines: [
      {
        text: 'Ich habe gestern die Rundung geändert, aber die Tests sind gar nicht angelaufen. Ist da noch was in der Warteschlange?',
        goal: 'Berichte von der gestrigen Änderung an der Rundung und den ausgebliebenen Tests. Frag nach wartenden Aufträgen.',
        hint: 'Ich habe gestern …',
        tip: '„Gar nicht angelaufen“ macht deutlich, dass die Tests noch nicht einmal begonnen haben.',
      },
      {
        text: 'Die Warteschlange ist leer. Ist deine Änderung denn schon auf dem Hauptzweig angekommen?',
        goal: 'Melde, dass kein Auftrag wartet, und erkundige dich, ob der Hauptzweig die Änderung schon enthält.',
        hint: 'Die Warteschlange ist …',
        tip: 'Das kleine Wort „denn“ lässt die Rückfrage im Gespräch weniger streng klingen.',
      },
      {
        text: 'Ja, seit gestern Mittag. Mir fällt gerade ein, dass wir letzte Woche den Ordner für die Preisberechnung umbenannt haben.',
        goal: 'Bestätige den Zeitpunkt gestern Mittag. Erwähne, dass der Ordner für die Preisberechnung seit letzter Woche anders heißt.',
        hint: 'Ja, seit …',
        tip: 'Mit „Mir fällt gerade ein“ bringst du eine Erinnerung ins Gespräch. Die Person steht im Dativ.',
      },
      {
        text: 'Das erklärt es. Im Pfadfilter steht noch der alte Name, deshalb hat die Änderung keine Prüfung ausgelöst.',
        goal: 'Erkläre, weshalb der veraltete Ordnername im Pfadfilter den automatischen Start verhindert hat.',
        hint: 'Das erklärt es. Im Pfadfilter …',
        tip: '„Deshalb“ leitet die Folge ein. Direkt danach steht das gebeugte Verb „hat“.',
      },
      {
        text: 'Ich passe den Filter gleich an. Könntest du anschließend prüfen, ob er auch wirklich greift?',
        goal: 'Übernimm die Korrektur des Filters und bitte deine Kollegin höflich, danach die Wirkung zu überprüfen.',
        hint: 'Ich passe …',
        tip: 'Wenn eine Regel „greift“, hat sie die beabsichtigte Wirkung. „Ob“ leitet hier eine indirekte Frage ein.',
      },
      {
        text: 'Ich ändere erst einen Kommentar im neuen Ordner und später die Anleitung. Nur beim ersten Mal sollten die Tests anlaufen.',
        goal: 'Kündige zwei getrennte Änderungen an, zuerst an einem Kommentar im neuen Ordner, dann an der Anleitung. Sag, wann du Tests erwartest.',
        hint: 'Ich ändere erst …',
        tip: 'Mit „sollten“ formulierst du hier das erwartete Ergebnis eines Versuchs.',
      },
    ],
  },
  {
    lesson: 'azure-04',
    title: 'Die doppelte Erstattung',
    scene: 'Eine Änderung im Onlineshop betrifft die Erstattung von Versandkosten. Seitdem hat ein anderes Team einen Fehler auf den Rechnungen behoben.',
    roles: ['Kundenberater', 'Entwicklerin'],
    lines: [
      {
        text: 'Seit heute Morgen bekommen manche Kunden das Porto doppelt erstattet. Können wir auf die Version von gestern zurückgehen?',
        goal: 'Melde doppelte Erstattungen der Versandkosten seit heute Morgen. Frag, ob die gestrige Version eine Lösung wäre.',
        hint: 'Seit heute Morgen …',
        tip: '„Etwas erstattet bekommen“ stellt die Person in den Mittelpunkt, die das Geld zurückerhält.',
      },
      {
        text: 'Das ginge, allerdings wäre dann auch die Korrektur an den Rechnungen weg. Ich würde lieber nur die Änderung am Porto zurücknehmen.',
        goal: 'Räume die Möglichkeit ein. Begründe mit der Rechnungskorrektur, warum du nur die Änderung am Porto rückgängig machen möchtest.',
        hint: 'Das ginge, allerdings …',
        tip: '„Das ginge“ erkennt den Vorschlag an. Mit „allerdings“ schließt du einen Einwand an.',
      },
      {
        text: 'Klingt vernünftig. Wie stellst du sicher, dass die Arbeit des anderen Teams dabei erhalten bleibt?',
        goal: 'Zeig Zustimmung und frag nach, wie deine Kollegin die Änderungen des anderen Teams schützt.',
        hint: 'Klingt vernünftig. Wie …',
        tip: 'Bei „sicherstellen“ steht „sicher“ in der direkten Frage vor dem anschließenden dass-Satz.',
      },
      {
        text: 'Ich lege vom aktuellen Stand aus einen neuen Zweig an. Dort mache ich gezielt die Änderung an der Portoberechnung rückgängig.',
        goal: 'Beschreibe dein Vorgehen auf einem neuen Zweig. Nenne den aktuellen Stand als Ausgangspunkt und die Portoberechnung als einziges Ziel.',
        hint: 'Ich lege vom aktuellen Stand …',
        tip: '„Vom aktuellen Stand aus“ nennt die Grundlage. „Vom“ ist die Kurzform von „von dem“.',
      },
      {
        text: 'Und was passiert mit den Gutschriften, die schon raus sind? Die verschwinden dadurch ja nicht.',
        goal: 'Lenke das Gespräch auf die bereits ausgestellten Gutschriften. Weise darauf hin, dass die Korrektur sie nicht beseitigt.',
        hint: 'Und was passiert mit …',
        tip: '„Die schon raus sind“ klingt unter Kollegen natürlich. Im Bericht wäre „die bereits ausgestellt wurden“ präziser.',
      },
      {
        text: 'Genau, die muss die Buchhaltung prüfen. Schick ihr bitte die betroffenen Vorgangsnummern, während ich die Korrektur teste.',
        goal: 'Bestätige den offenen Punkt. Bitte um die Weitergabe der Vorgangsnummern an die Buchhaltung und übernimm parallel den Test.',
        hint: 'Genau, die muss …',
        tip: '„Ihr“ verweist auf die Buchhaltung. Die Empfängerin steht bei „schicken“ im Dativ.',
      },
    ],
  },
  {
    lesson: 'azure-08',
    title: 'Kurz vor Redaktionsschluss',
    scene: 'Der Versand der Abendausgabe stockt. Eine Korrektur hat alle Tests bestanden und wartet jetzt auf die Freigabe für den laufenden Betrieb.',
    roles: ['Redakteur', 'Administratorin'],
    lines: [
      {
        text: 'Die Ausgabe muss in einer halben Stunde raus. Kannst du die Korrektur noch vor Redaktionsschluss freigeben?',
        goal: 'Nenne den Versandtermin in dreißig Minuten und bitte um Freigabe vor Redaktionsschluss.',
        hint: 'Die Ausgabe muss …',
        tip: '„In einer halben Stunde“ nennt den Zeitpunkt. „Für eine halbe Stunde“ würde eine Dauer angeben.',
      },
      {
        text: 'Ich habe den Lauf selbst gestartet. Auch wenn es eilt, darf ich ihn nicht selbst genehmigen.',
        goal: 'Erkläre, dass du den Lauf selbst gestartet hast und ihn deshalb auch unter Zeitdruck nicht freigeben darfst.',
        hint: 'Ich habe den Lauf …',
        tip: '„Auch wenn“ räumt den Zeitdruck ein. „Darf nicht“ bezeichnet ein Verbot, „muss nicht“ lässt die Wahl.',
      },
      {
        text: 'Aber die Tests sind doch alle durch. Wo genau ist denn festgelegt, dass noch jemand zustimmen muss?',
        goal: 'Verweise auf die erfolgreichen Tests und frag nach, wo die zusätzliche Zustimmung vorgeschrieben ist.',
        hint: 'Aber die Tests …',
        tip: 'Mit „doch“ erinnerst du an eine gemeinsame Information. Stark betont kann es wie ein Vorwurf klingen.',
      },
      {
        text: 'Die Freigabe ist direkt an der Produktionsumgebung eingerichtet. Erst wenn eine andere Person aus dem Betrieb zustimmt, kann die Bereitstellung beginnen.',
        goal: 'Sag, dass die Regel direkt für die Produktionsumgebung gilt. Erkläre, dass eine andere Person aus dem Betrieb zustimmen muss.',
        hint: 'Die Freigabe ist direkt …',
        tip: '„Erst wenn“ markiert eine notwendige Voraussetzung. Im anschließenden Hauptsatz steht „kann“ vor dem Subjekt.',
      },
      {
        text: 'Wer könnte das jetzt übernehmen? Mir würde es schon helfen, wenn ich der Redaktion eine Uhrzeit nennen könnte.',
        goal: 'Frag nach einer Vertretung und erkläre, dass dir für die Redaktion schon eine Zeitangabe weiterhelfen würde.',
        hint: 'Wer könnte das …',
        tip: '„Mir würde es schon helfen“ senkt den Druck, weil du einen kleineren ersten Schritt anbietest.',
      },
      {
        text: 'Ich rufe gleich meine Kollegin vom Spätdienst an. In zehn Minuten melde ich mich bei dir, auch wenn die Entscheidung noch aussteht.',
        goal: 'Kündige einen Anruf beim Spätdienst an. Versprich in zehn Minuten eine Rückmeldung, selbst bei noch offener Entscheidung.',
        hint: 'Ich rufe gleich …',
        tip: '„Sich bei jemandem melden“ verspricht eine Rückmeldung. Damit lässt du den Ausgang der Prüfung offen.',
      },
    ],
  },
  {
    lesson: 'azure-12',
    title: 'Der zweite Versanddienst',
    scene: 'Ihr testet einen zweiten Dienst für den Versand von Bestellbestätigungen. Die Variablengruppe für die automatischen Testläufe ist mit einem Schlüsseltresor verknüpft.',
    roles: ['Administrator', 'Entwicklerin'],
    lines: [
      {
        text: 'Von meiner Seite ist der neue Versanddienst eingerichtet. Wie ist denn der erste Test bei dir gelaufen?',
        goal: 'Bestätige die Einrichtung des neuen Dienstes und erkundige dich nach dem Ergebnis des ersten Tests.',
        hint: 'Von meiner Seite …',
        tip: 'Mit „von meiner Seite“ grenzt du deine Aussage auf den eigenen Aufgabenbereich ein.',
      },
      {
        text: 'Der ist leider abgebrochen, weil eine Variable fehlt. Hast du im Schlüsseltresor nur den Wert geändert oder auch den Namen?',
        goal: 'Melde den Abbruch wegen einer fehlenden Variable. Frag, ob sich außer dem Wert auch der Name im Tresor geändert hat.',
        hint: 'Der ist leider …',
        tip: 'Mit „nur … oder auch“ fragst du gezielt nach dem Umfang einer Änderung.',
      },
      {
        text: 'Ich habe einen weiteren Eintrag angelegt, damit beide Dienste parallel laufen können. Wird der denn nicht automatisch übernommen?',
        goal: 'Erkläre den zusätzlichen Eintrag mit dem geplanten Parallelbetrieb. Frag, ob die Übernahme automatisch erfolgt.',
        hint: 'Ich habe einen weiteren …',
        tip: '„Damit“ nennt hier den Zweck. Im Nebensatz steht das Modalverb „können“ ganz am Ende.',
      },
      {
        text: 'Bei jedem Lauf werden nur die Werte für die ausgewählten Namen abgerufen. Ich ergänze den neuen Namen gleich in der Variablengruppe.',
        goal: 'Erkläre den Unterschied zwischen dem automatischen Abruf der Werte und der manuellen Auswahl der Namen. Übernimm die Ergänzung.',
        hint: 'Bei jedem Lauf …',
        tip: 'Das Passiv „werden … abgerufen“ beschreibt den Ablauf. Mit „ich ergänze“ übernimmst du anschließend Verantwortung.',
      },
      {
        text: 'Gut, dann teste bitte noch einmal beide Versandwege. Als Nachweis reichen mir die Nummern der beiden Testläufe.',
        goal: 'Bitte um einen erneuten Test beider Dienste. Nenne die beiden Laufnummern als ausreichenden Nachweis.',
        hint: 'Gut, dann teste …',
        tip: 'In „mir reichen die Nummern“ steht „reichen“ im Plural, weil „die Nummern“ das Subjekt ist.',
      },
      {
        text: 'Mach ich. Ich trage die Nummern ins Übergabeprotokoll ein und achte darauf, dass keine Zugangsdaten darin stehen.',
        goal: 'Sag zu und erkläre, welche Angaben du im Übergabeprotokoll festhältst und welche vertraulich bleiben.',
        hint: 'Mach ich. Ich trage …',
        tip: '„Darauf“ kündigt den Inhalt des folgenden dass-Satzes an. Die feste Verbindung lautet „auf etwas achten“.',
      },
    ],
  },
  {
    lesson: 'azure-14',
    title: 'Doppelt so viele Fehler',
    scene: 'Ihr besprecht die ersten beiden Stunden des Kartenvorverkaufs. Beim Kundendienst häufen sich die Beschwerden über abgebrochene Bestellungen.',
    roles: ['Teamleiter', 'Analystin'],
    lines: [
      {
        text: 'In der ersten Stunde hatten wir zehn fehlerhafte Anfragen, in der zweiten zwanzig. Hat sich unsere Fehlerquote tatsächlich verdoppelt?',
        goal: 'Vergleiche zehn Fehler in der ersten Stunde mit zwanzig in der zweiten. Frag, ob sich damit auch die Quote verdoppelt hat.',
        hint: 'In der ersten Stunde …',
        tip: 'Bei „in der zweiten“ kannst du „Stunde“ weglassen, weil die Einheit schon feststeht.',
      },
      {
        text: 'Dazu brauche ich die Gesamtzahl der Anfragen pro Stunde. Hast du die Zahlen zufällig vor dir?',
        goal: 'Sag, welche Gesamtzahlen für den Vergleich fehlen. Frag nach den Anfragen je Stunde.',
        hint: 'Dazu brauche ich …',
        tip: '„Zufällig“ macht die Bitte unverbindlicher. Du setzt nicht voraus, dass die Zahlen schon bereitliegen.',
      },
      {
        text: 'Ja, in der ersten Stunde waren es fünfhundert Anfragen und in der zweiten zweitausend. Was heißt das für die Quote?',
        goal: 'Nenne für die erste Stunde fünfhundert Anfragen und für die zweite zweitausend. Bitte um eine Einordnung der Fehlerquote.',
        hint: 'Ja, in der ersten Stunde …',
        tip: 'Mit „Was heißt das für …“ bittest du um die Bedeutung der Zahlen für eine konkrete Frage.',
      },
      {
        text: 'Die Fehlerquote ist von zwei auf ein Prozent gesunken, obwohl wir doppelt so viele Fehler gezählt haben.',
        goal: 'Erkläre den Rückgang der Quote von zwei auf ein Prozent trotz der doppelten Fehlerzahl.',
        hint: 'Die Fehlerquote ist …',
        tip: '„Von … auf“ nennt Anfangs- und Endwert. Der Unterschied beträgt hier einen Prozentpunkt.',
      },
      {
        text: 'Bei so vielen Beschwerden würde ich trotzdem noch keine Entwarnung geben. Könnte uns im Stundenvergleich eine kurze Spitze entgangen sein?',
        goal: 'Bleib wegen der Beschwerden vorsichtig und frag, ob die Stundenwerte eine kurzzeitige Spitze verdecken könnten.',
        hint: 'Bei so vielen Beschwerden …',
        tip: '„Könnte uns … entgangen sein“ äußert eine Vermutung über die Vergangenheit, ohne jemandem die Schuld zu geben.',
      },
      {
        text: 'Gut möglich. Ich berechne die Quote für jeweils fünf Minuten und prüfe, ob die Spitzen zeitlich zu den Beschwerden passen.',
        goal: 'Halte eine kurze Spitze für möglich. Schlage eine Auswertung in Fünfminutenabschnitten und einen Abgleich mit den Beschwerdezeiten vor.',
        hint: 'Gut möglich. Ich berechne …',
        tip: '„Jeweils“ macht deutlich, dass du für jeden einzelnen Zeitabschnitt eine eigene Quote berechnest.',
      },
    ],
  },
]
