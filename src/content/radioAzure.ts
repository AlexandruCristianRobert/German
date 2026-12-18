import type { Broadcast } from '../radioTypes'

export const radioAzure: Broadcast[] = [
  {
    id: 'prueflauf',
    title: 'Bloß nichts mehr anfassen',
    intro: 'Ben und Nora erzählen von einem Versuch hinter den Kulissen ihrer Lernplattform.',
    speakers: ['Ben, Entwickler', 'Nora, Testleiterin'],
    turns: [
      'Nora, gestern um neun hast du mir aus der Küche zugerufen, ich soll bloß nichts mehr anfassen. Ich wollte doch nur einen Tippfehler auf der Startseite beheben. Was war denn los?',
      'Ich brauchte endlich zwei vergleichbare Prüfläufe. Sobald du den Text änderst, testen wir eine andere Fassung. Am Montag ist der Vergleich schon mal an so einer Kleinigkeit gescheitert.',
      'Und ich dachte, du wolltest eine der beiden Prüfungen streichen. Wenn wir die Rechtschreibung und die Berechnung der Punkte gleichzeitig prüfen, müsste es doch auch schneller gehen, oder?',
      'Schon, wenn die Rechner frei sind. Beim ersten Lauf hat die Prüfung der Punkte zwölf Minuten auf einen freien Rechner gewartet. Die Prüfung selbst dauerte vier Minuten. Beim zweiten Lauf hatte ich zwei Rechner für mich.',
      'Jetzt hätte ich beinahe schon einen zweiten Rechner für den ganzen Tag bestellt. Mir reicht aber ein einziger guter Vormittag ehrlich gesagt noch nicht, um mich gleich für ein Jahr festzulegen.',
      'Dann sind wir uns ja einig. Wir lassen beide Prüfungen drin und reservieren den zweiten Rechner versuchsweise nur vormittags. Nach zwei Wochen rechnen wir nach, wie viel Wartezeit wir damit tatsächlich sparen.',
    ],
    questions: [
      {
        prompt: 'Was vereinbart das Team für die nächsten beiden Wochen?',
        options: [
          'Es lässt die Prüfung der Rechtschreibung vorübergehend weg.',
          'Es behält beide Prüfungen und reserviert vormittags einen weiteren Rechner.',
          'Es bucht für die Dauer des Versuchs einen zweiten Rechner für den ganzen Tag.',
        ],
        correct: 1,
        turn: 5,
        why: 'Nora begrenzt die Reservierung auf den Vormittag. Der ganze Tag war eine Idee von Ben, die er selbst noch einmal überdacht hat.',
      },
      {
        prompt: 'Wie lange lief die eigentliche Prüfung der Punkte beim ersten Versuch?',
        options: ['Vier Minuten.', 'Zwölf Minuten.', 'Sechzehn Minuten.'],
        correct: 0,
        turn: 3,
        why: 'Die Prüfung dauerte vier Minuten. Zwölf Minuten vergingen vor dem Start, mit der Wartezeit waren es also sechzehn.',
      },
      {
        prompt: 'Warum zögert Ben, sich für ein ganzes Jahr zu entscheiden?',
        options: [
          'Er bezweifelt, dass Nora gestern zweimal dieselbe Fassung geprüft hat.',
          'Er möchte lieber die Zahl der Prüfungen verringern.',
          'Er hält den bisherigen Beobachtungszeitraum für zu kurz.',
        ],
        correct: 2,
        turn: 4,
        why: 'Ben betont, dass er erst einen guten Vormittag erlebt hat. Eine Prüfung zu streichen, hatte er lediglich für Noras Absicht gehalten.',
      },
    ],
    task: 'Würdest du einen zweiten Rechner fest buchen oder erst weitere Messungen abwarten? Begründe deine Entscheidung auf Deutsch in 25 bis 50 Wörtern mit einem konkreten Vorteil oder Risiko.',
    model: 'Ich würde zunächst abwarten, bis wir auch einen besonders arbeitsreichen Montag erfasst haben. Falls die langen Wartezeiten nur an einzelnen Tagen auftreten, wäre eine feste Buchung für das ganze Jahr vermutlich zu teuer.',
  },
  {
    id: 'dienstplan',
    title: 'Nur ein Klick?',
    intro: 'Paul und Tina blicken auf einen hektischen Abend bei einer Sonntagszeitung zurück.',
    speakers: ['Paul, Softwareentwickler', 'Tina, Leiterin des Systembetriebs'],
    turns: [
      'Tina, in der Sonntagsausgabe ist gestern ein ganzer Absatz doppelt erschienen. Wir hatten doch schon mittags eine Korrektur für das Redaktionssystem. Warum konnten wir sie vor dem Druck nicht mehr einspielen?',
      'Mittags? Da hatten wir erst den Verdacht, dass es am Programm lag. Die geprüfte Fassung kam um fünf vor sechs. Um sechs war Schichtwechsel und um zehn nach sechs ging die Seite in Druck.',
      'Ich war doch den ganzen Abend da und hätte die Freigabe mit einem Klick erledigt. Gut, ich hatte die Änderung selbst angestoßen. Aber hätte man da nicht einmal ein Auge zudrücken können?',
      'Gerade wenn uns die Zeit davonläuft, fällt uns der eigene Fehler am wenigsten auf. Ich möchte mich darauf verlassen können, dass jemand aus dem Betrieb noch einmal unabhängig draufschaut.',
      'Verstehe. Der Kollege aus der Tagschicht war bis sechs am Telefon und musste danach mit seiner Nachfolgerin erst mal die offenen Fälle durchgehen. Wie wollt ihr diese Lücke schließen?',
      'Ab nächster Woche beginnt der Spätdienst zwanzig Minuten früher. Damit ist auch während der Übergabe jemand für die Prüfung frei. Wer die Änderung anstößt, darf sie nach wie vor nicht selbst genehmigen.',
    ],
    questions: [
      {
        prompt: 'Wie will die Zeitung ähnliche Engpässe vor dem Druck vermeiden?',
        options: [
          'Der Spätdienst soll sich länger mit der Tagschicht überschneiden.',
          'Der Druckbeginn soll um zwanzig Minuten verschoben werden.',
          'Während der Übergabe darf der Entwickler seine eigene Änderung freigeben.',
        ],
        correct: 0,
        turn: 5,
        why: 'Der Spätdienst beginnt früher, sodass eine weitere Person prüfen kann. Die zwanzig Minuten beziehen sich auf den Dienstbeginn. Der Drucktermin bleibt außen vor.',
      },
      {
        prompt: 'Wann lag die geprüfte Fassung des Programms vor?',
        options: ['Schon am Mittag.', 'Zehn Minuten nach sechs.', 'Kurz vor dem Schichtwechsel.'],
        correct: 2,
        turn: 1,
        why: 'Tina nennt fünf vor sechs, fünf Minuten vor dem Schichtwechsel. Am Mittag hatte das Team erst einen Verdacht zur Ursache.',
      },
      {
        prompt: 'Warum ist Tina selbst in diesem dringenden Fall gegen Pauls Vorschlag?',
        options: [
          'Sie glaubt, dass Paul die Freigabe zeitlich nicht mehr geschafft hätte.',
          'Sie hält einen unabhängigen Blick unter Zeitdruck für besonders wichtig.',
          'Sie zweifelt daran, dass die Ursache im Programm lag.',
        ],
        correct: 1,
        turn: 3,
        why: 'Tina befürchtet, dass man in Eile eigene Fehler übersieht. Wie schnell Paul die Freigabe erledigen könnte, ist für sie dabei nicht entscheidend.',
      },
    ],
    task: 'Sollte Paul in einer solchen Lage ausnahmsweise selbst freigeben dürfen? Beziehe auf Deutsch in 25 bis 50 Wörtern Stellung und begründe sie mit einer möglichen Folge für die Redaktion.',
    model: 'Auch wenn ein doppelter Absatz peinlich ist, würde ich an der zweiten Prüfung festhalten. Eine übereilte Korrektur könnte sämtliche Seiten betreffen, sodass im schlimmsten Fall die ganze Ausgabe verspätet erscheint.',
  },
  {
    id: 'fehlalarm',
    title: 'Drei Anrufe in einer Nacht',
    intro: 'Nach einer Werbeaktion besprechen Jan und Jule die Nachtschicht für ihren Onlineshop.',
    speakers: ['Jan, Bereitschaftstechniker', 'Jule, Betriebsleiterin'],
    turns: [
      'Jule, letzte Nacht hat mich das Diensthandy dreimal wegen unseres Onlineshops geweckt. Dreimal dieselbe Meldung. Und als ich nachgesehen habe, lief die Kasse jedes Mal einwandfrei. Waren das wirklich alles Fehlalarme?',
      'Beim ersten Mal lag es am Andrang. Wir hatten doppelt so viele fehlgeschlagene Anfragen wie sonst, aber insgesamt viermal so viele Anfragen. Der Anteil der Fehler war also sogar kleiner als üblich.',
      'Das erklärt die erste Meldung. Bei der zweiten habe ich allerdings gelesen, dass zwei Kundinnen an der Kasse festhingen. Oder war das erst beim dritten Anruf? Ich bringe die Zeiten schon durcheinander.',
      'Beim dritten. Beim zweiten war es wieder der große Andrang. Später haben uns zwei Kundinnen unabhängig voneinander gemeldet, dass die Zahlung hängen blieb. Bis du die Kasse aufgerufen hast, war die Störung schon wieder vorbei.',
      'Dann wäre es mir zu riskant, einfach die Grenze für die Zahl der Fehler anzuheben. Bei wenigen Bestellungen kann die Kasse für alle ausfallen, ohne dass wir diese Zahl je erreichen.',
      'Deshalb probieren wir ab heute zwei Wege aus. Die Zahl der Fehler steht im Morgenbericht. Die Bereitschaft rufen wir nachts an, wenn zwei Testkäufe hintereinander an der Zahlung scheitern.',
    ],
    questions: [
      {
        prompt: 'Was soll künftig nachts einen Anruf bei der Bereitschaft auslösen?',
        options: [
          'Zwei Kundinnen melden unabhängig voneinander dieselbe Störung.',
          'Die Zahl der fehlgeschlagenen Anfragen verdoppelt sich.',
          'Bei zwei Testkäufen in Folge klappt die Zahlung nicht.',
        ],
        correct: 2,
        turn: 5,
        why: 'Jule nennt zwei aufeinanderfolgende Testkäufe mit Zahlungsproblemen. Die Zahl der fehlgeschlagenen Anfragen kommt künftig in den Morgenbericht.',
      },
      {
        prompt: 'Was fiel Jule beim ersten Alarm im Vergleich zum üblichen Betrieb auf?',
        options: [
          'Es gab trotz des Andrangs weniger fehlgeschlagene Anfragen.',
          'Die Zahl der Fehler stieg, ihr Anteil an allen Anfragen sank.',
          'Die Zahl der Fehler und die Gesamtzahl der Anfragen stiegen im selben Verhältnis.',
        ],
        correct: 1,
        turn: 1,
        why: 'Es gab doppelt so viele Fehler bei viermal so vielen Anfragen. Die Gesamtzahl wuchs also stärker als die Zahl der Fehler.',
      },
      {
        prompt: 'Welche Gefahr sieht Jan bei einer höheren Alarmgrenze?',
        options: [
          'In einer ruhigen Nacht könnte sogar ein vollständiger Ausfall unbemerkt bleiben.',
          'Die Störung könnte behoben sein, bevor er die Kasse aufruft.',
          'Bei großem Andrang wären die Meldungen der Kundinnen schwerer zuzuordnen.',
        ],
        correct: 0,
        turn: 4,
        why: 'Jan erklärt, dass wenige Bestellungen selbst bei einem Totalausfall zu wenige Fehler für einen Alarm erzeugen könnten. Die kurze Störung erklärt dagegen, warum er zuletzt nichts mehr sah.',
      },
    ],
    task: 'Würdest du nachts allein auf fehlgeschlagene Testkäufe reagieren oder auch Meldungen von Kunden berücksichtigen? Begründe deine Wahl auf Deutsch in 25 bis 50 Wörtern mit einem konkreten Beispiel.',
    model: 'Ich würde zusätzlich auf Kundenmeldungen achten. Selbst wenn unsere Testkäufe gelingen, könnte eine einzelne Zahlungsart ausgefallen sein. Melden mehrere Menschen dasselbe Problem mit ihrer Bankkarte, sollte die Bereitschaft das sofort prüfen.',
  },
]
