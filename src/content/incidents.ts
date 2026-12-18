import type { IncidentId } from '../incidentTypes'

export type Decision = {
  prompt: string
  options: string[]
  correct: number
  why: string
}

export type Incident = {
  id: IncidentId
  lesson: string
  title: string
  intro: string
  task: string
  columns: [string, string, string, string]
  rows: { cells: [string, string, string, string]; relevant: boolean; why: string }[]
  hint: string
  initial: Decision
  update: string
  revised: Decision
  model: string
  terms: [string, string, string]
}

export const incidents: Incident[] = [
  {
    id: 'buchung',
    lesson: 'azure-15',
    title: 'Sieben Sekunden bis zum Sitzplatz',
    intro: 'Beim Vorverkauf für ein Gastspiel laufen zwei Buchungen gleichzeitig. Der Kundendienst fragt nach dem Vorgang T18. Im Auszug aus Application Insights sind die Kennungen gekürzt. Die Dauer eines Aufrufs schließt die Wartezeit auf seine untergeordneten Aufrufe ein.',
    task: 'Markiere für T18 den Aufruf „Plätze laden“ und alle ihm übergeordneten Aufrufe bis zur Buchung. Wo lohnt es sich, genauer hinzusehen?',
    columns: ['OperationId', 'Id', 'ParentId', 'Aufruf · Dauer'],
    rows: [
      {
        cells: ['T18', 'c1', '–', 'Buchung · 7,2 s'],
        relevant: true,
        why: 'Die Buchung c1 steht am Anfang der gesuchten Kette. Die 7,2 Sekunden umfassen auch die untergeordneten Aufrufe.',
      },
      {
        cells: ['R42', 'e1', '–', 'Buchung · 6,5 s'],
        relevant: false,
        why: 'Die zweite Buchung läuft zur selben Zeit, trägt aber die Vorgangskennung R42.',
      },
      {
        cells: ['T18', 'c2', 'c1', 'Tarif prüfen · 0,1 s'],
        relevant: false,
        why: 'Die Tarifprüfung gehört zu T18, liegt aber auf einem anderen Zweig der Buchung.',
      },
      {
        cells: ['T18', 'c3', 'c1', 'Sitzplan · 6,8 s'],
        relevant: true,
        why: 'Der Sitzplan c3 ruft „Plätze laden“ auf. Seine eigene ParentId führt zurück zur Buchung c1.',
      },
      {
        cells: ['R42', 'e2', 'e1', 'Sitzplan · 6,3 s'],
        relevant: false,
        why: 'Dieser Sitzplan gehört zur Buchung e1 im Vorgang R42. Der gleiche Name genügt für die Zuordnung nicht.',
      },
      {
        cells: ['T18', 'c4', 'c3', 'Plätze laden · 6,4 s'],
        relevant: true,
        why: 'Das ist der gesuchte Aufruf in T18. Seine ParentId c3 verweist auf den unmittelbar übergeordneten Sitzplanaufruf.',
      },
      {
        cells: ['R42', 'e3', 'e2', 'Plätze laden · 6,2 s'],
        relevant: false,
        why: 'Auch hier dauert das Laden lange. Dieser Messwert gehört jedoch zur anderen Buchung.',
      },
      {
        cells: ['T18', 'c5', 'c3', 'Gebühren · 0,2 s'],
        relevant: false,
        why: 'Die Gebührenberechnung hat denselben übergeordneten Aufruf wie „Plätze laden“. Sie ist ihm selbst nicht übergeordnet.',
      },
    ],
    hint: 'Grenze den Vorgang über die OperationId ein. Suche dann zu jeder ParentId die passende Id und gehe so Schritt für Schritt zurück.',
    initial: {
      prompt: 'Welche Vermutung kannst du mit diesen Messungen am besten begründen?',
      options: [
        'Vermutlich wartet die Buchung auf zwei Sitzpläne, weil beide gleichzeitig abgerufen werden.',
        'Beim Laden der Plätze könnte viel Zeit verloren gehen. Welcher Schritt dabei lange dauert, ist noch offen.',
        'Sitzplan und Laden der Plätze dürften zusammen über dreizehn Sekunden dauern. Die Gesamtmessung erscheint zu kurz.',
      ],
      correct: 1,
      why: 'Von 7,2 Sekunden entfallen 6,4 auf „Plätze laden“. Diese Zeit steckt bereits in den 6,8 Sekunden für den Sitzplan. Der zweite Sitzplan gehört zu R42.',
    },
    update: 'Ich habe jetzt für dieselbe Buchung die Messwerte direkt aus dem Sitzplandienst. Die Abfrage der Plätze selbst dauerte nur vier Zehntelsekunden. Vorher musste der Auftrag sechs Sekunden lang auf eine freie Datenbankverbindung warten.',
    revised: {
      prompt: 'Welcher nächste Schritt passt am besten zu Svens Messung?',
      options: [
        'Wir prüfen, wie viele Verbindungen damals belegt waren und wie lange die einzelnen Aufträge sie festhielten.',
        'Wir untersuchen zuerst die Abfrage der Plätze, weil ihre Ausführung mehr als sechs Sekunden beanspruchte.',
        'Wir planen mehr Verbindungen ein, weil die Messung eine dauerhaft zu niedrige Obergrenze belegt.',
      ],
      correct: 0,
      why: 'Die Wartezeit vor der Abfrage erklärt sechs der 6,4 Sekunden. Ob zu wenige Verbindungen zur Verfügung standen oder einzelne Aufträge sie zu lange belegten, müssen wir erst klären.',
    },
    model: 'Bei der Buchung T18 entfielen 6,4 von 7,2 Sekunden auf das Laden der Plätze. Davon vergingen sechs Sekunden, bis eine Datenbankverbindung frei wurde. Die Abfrage selbst dauerte nur 0,4 Sekunden. Noch ist offen, warum wir so lange warten mussten. Das Betriebsteam prüft, wie lange andere Aufträge die Verbindungen belegten.',
    terms: ['auf einen Aufruf entfallen', 'bis eine Verbindung frei wird', 'noch ist offen, warum …'],
  },
  {
    id: 'quote',
    lesson: 'azure-14',
    title: 'Die ersten Anrufe nach neun',
    intro: 'Um neun Uhr verschickt ein Onlineshop Gutscheine. Kurz darauf häufen sich die Beschwerden über den Bezahlvorgang. Jede Zeile erfasst eine Viertelstunde ab der angegebenen Uhrzeit. Die Gesamtzahl enthält auch die fehlgeschlagenen Anfragen.',
    task: 'Wähle die beiden Viertelstunden an der Kasse unmittelbar vor und nach dem Versand aus. Vergleiche für diesen Bereich die Zahl und den Anteil der Fehler.',
    columns: ['Beginn', 'Bereich', 'Anfragen gesamt', 'Fehler'],
    rows: [
      {
        cells: ['08:45', 'Suche', '2400', '24'],
        relevant: false,
        why: 'Das Zeitfenster stimmt, doch die Suche hat eine eigene Gesamtzahl. Sie gehört nicht zur Kasse.',
      },
      {
        cells: ['08:45', 'Kasse', '400', '12'],
        relevant: true,
        why: 'Vor dem Versand scheiterten an der Kasse 12 von 400 Anfragen. Das entspricht drei Prozent.',
      },
      {
        cells: ['08:45', 'Gutschein', '75', '6'],
        relevant: false,
        why: 'Die Prüfung eines Gutscheins ist hier ein eigener Bereich. Ihre sechs Fehler dürfen wir der Kasse nicht zuschlagen.',
      },
      {
        cells: ['09:00', 'Kasse', '1800', '27'],
        relevant: true,
        why: 'Nach dem Versand scheiterten an der Kasse 27 von 1800 Anfragen. Das sind anderthalb Prozent.',
      },
      {
        cells: ['09:00', 'Suche', '9600', '48'],
        relevant: false,
        why: 'Die Suche meldet die meisten Fehler. Gefragt ist aber, wie sich der Anteil an der Kasse verändert hat.',
      },
      {
        cells: ['09:00', 'Gutschein', '1500', '45'],
        relevant: false,
        why: 'Der Gutscheinversand bestimmt den Zeitpunkt des Vergleichs. Die Fehler bei der Gutscheinprüfung bilden eine eigene Gruppe.',
      },
    ],
    hint: 'Vergleiche denselben Bereich über beide Zeiträume. Teile die Fehler jeweils durch die Gesamtzahl aus derselben Zeile.',
    initial: {
      prompt: 'Was lässt sich vor der genaueren Auswertung über die Kasse sagen?',
      options: [
        'Die Fehlerquote dürfte sich mehr als verdoppelt haben, denn statt zwölf Anfragen scheiterten nun siebenundzwanzig.',
        'Da die Fehlerquote gesunken ist, dürften in der zweiten Viertelstunde nur halb so viele Personen betroffen gewesen sein.',
        'Die Fehlerquote hat sich halbiert. Die höhere Zahl fehlgeschlagener Anfragen könnte trotzdem zu mehr Beschwerden geführt haben.',
      ],
      correct: 2,
      why: 'Der Anteil sank von drei auf anderthalb Prozent, obwohl die Zahl der Fehler stieg. Mehrere Anfragen können von derselben Person stammen. Wie sich die Fehler zeitlich verteilen, wissen wir noch nicht.',
    },
    update: 'Ich habe mir die erste Minute nach neun an der Kasse einzeln angesehen. Von hundert Anfragen sind da zwölf fehlgeschlagen. In den restlichen vierzehn Minuten kamen insgesamt nur noch fünfzehn Fehler dazu. Die ersten Anrufe gingen schon kurz nach neun ein.',
    revised: {
      prompt: 'Was solltest du nach dieser Rückmeldung in der Übergabe hervorheben?',
      options: [
        'Die Quote der gesamten Viertelstunde steigt auf zwölf Prozent, sobald wir die erste Minute mit einrechnen.',
        'Die niedrige Gesamtquote verdeckt eine kurze Spitze. Wir sollten die betroffenen Anfragen mit den Zeiten der Beschwerden abgleichen.',
        'Zwölf Fehler gab es auch vor neun. Deshalb spricht die erste Minute für eine unveränderte Belastung der Kasse.',
      ],
      correct: 1,
      why: 'In der ersten Minute scheiterten zwölf Prozent der Anfragen. Die zwölf Fehler sind in den 27 bereits enthalten. Vor neun beziehen sich zwölf Fehler auf eine ganze Viertelstunde. Ihre genaue Verteilung kennen wir nicht.',
    },
    model: 'An der Kasse sank die Fehlerquote von drei auf anderthalb Prozent. In der ersten Minute nach neun scheiterten allerdings zwölf von hundert Anfragen. Ob die Beschwerden mit dieser kurzen Spitze zusammenhängen, ist noch unklar. Das Kassenteam prüft die Fehlermeldungen dieser Minute. Der Kundendienst gleicht die Uhrzeiten mit den Anrufen ab.',
    terms: ['von … auf … sinken', 'eine kurze Spitze verdecken', 'die Uhrzeiten miteinander abgleichen'],
  },
  {
    id: 'wiederholung',
    lesson: 'code-05',
    title: 'Warum steht Kiew wieder oben?',
    intro: 'Auf Gerät A tippt eine Testerin erst „Kie“ und dann „Kiel“. Plötzlich steht Kiew wieder ganz oben. Beim ersten Versuch für „Kie“ hat das Team auf diesem Gerät eine Zeitüberschreitung simuliert. Die App wiederholt die Anfrage dann automatisch. Die Zeit läuft ab Testbeginn.',
    task: 'Markiere auf Gerät A die Antwort auf „Kiel“ sowie den Start und die Antwort des zweiten Versuchs für „Kie“. In welcher Reihenfolge trafen die Antworten ein?',
    columns: ['Zeit', 'Gerät', 'Suche', 'Ereignis'],
    rows: [
      {
        cells: ['0 s', 'A', 'Kie', 'Versuch 1 gestartet'],
        relevant: false,
        why: 'Hier beginnt der erste Versuch für die kurze Eingabe. Gesucht sind die beiden Ereignisse des zweiten Versuchs.',
      },
      {
        cells: ['1 s', 'B', 'Kie', 'Versuch 1 gestartet'],
        relevant: false,
        why: 'Auf Gerät B läuft ein eigener Test mit denselben Anfangsbuchstaben.',
      },
      {
        cells: ['2 s', 'A', 'Kie', 'Zeitlimit erreicht'],
        relevant: false,
        why: 'Die Zeitüberschreitung erklärt, warum die App es später erneut versucht. Sie markiert noch nicht den Beginn dieses Versuchs.',
      },
      {
        cells: ['3 s', 'A', 'Kiel', 'Versuch 1 gestartet'],
        relevant: false,
        why: 'Das ist der Start der neuen Suche. Für „Kiel“ brauchen wir den Zeitpunkt, zu dem die Antwort eintrifft.',
      },
      {
        cells: ['4 s', 'A', 'Kiel', 'Antwort auf Versuch 1'],
        relevant: true,
        why: 'Die Antwort auf „Kiel“ liegt vier Sekunden nach Testbeginn vor, also eine Sekunde nach dem Absenden.',
      },
      {
        cells: ['5 s', 'A', 'Kie', 'Versuch 2 gestartet'],
        relevant: true,
        why: 'Die App startet die alte Suche erneut, obwohl die Antwort für „Kiel“ schon da ist.',
      },
      {
        cells: ['6 s', 'B', 'Kie', 'Antwort auf Versuch 1'],
        relevant: false,
        why: 'Diese Antwort gehört zu Gerät B. Sie erklärt die Anzeige auf dem Gerät der Testerin nicht.',
      },
      {
        cells: ['7 s', 'A', 'Kie', 'Antwort auf Versuch 2'],
        relevant: true,
        why: 'Die Antwort auf den zweiten Versuch für „Kie“ trifft drei Sekunden nach der Antwort für „Kiel“ ein.',
      },
    ],
    hint: 'Bleib bei einem Gerät. Unterscheide bei der kürzeren Eingabe den Ablauf der Wartefrist vom tatsächlichen Neustart.',
    initial: {
      prompt: 'Welche vorläufige Erklärung passt zu den protokollierten Zeiten?',
      options: [
        'Die verspätete Antwort für „Kie“ könnte die Treffer für „Kiel“ überschrieben haben. Wann die Anzeige wechselte, fehlt im Protokoll.',
        'Die Antwort für „Kiel“ dürfte noch unterwegs gewesen sein, als der zweite Versuch für „Kie“ begann.',
        'Die App könnte „Kiel“ erst nach beiden Antworten für „Kie“ abgeschickt haben. Dafür spricht der spätere Start der längeren Suche.',
      ],
      correct: 0,
      why: 'Vier Sekunden nach Testbeginn lag die Antwort für „Kiel“ vor. Die alte Suche lieferte erst nach sieben Sekunden Treffer. Ob die App diese Treffer tatsächlich anzeigte, geht aus der Tabelle nicht hervor.',
    },
    update: 'Ich habe die Bildschirmaufnahme mit dem Protokoll verglichen. Schon fünf Sekunden nach Testbeginn stand Kiew wieder oben. Da hatte die App beim erneuten Start die alten Treffer aus dem Zwischenspeicher eingeblendet. Die Antwort kam erst zwei Sekunden später und wurde verworfen.',
    revised: {
      prompt: 'Wie sollte das Team den Fehler jetzt eingrenzen?',
      options: [
        'Es sollte nur eingehende Antworten filtern und gespeicherte Treffer wie bisher sofort einblenden.',
        'Es sollte die Wartefrist vor dem zweiten Versuch verlängern, damit die Antwort für „Kiel“ rechtzeitig eintrifft.',
        'Es sollte beim erneuten Start prüfen, ob die gespeicherten Treffer noch zur aktuellen Eingabe passen.',
      ],
      correct: 2,
      why: 'Der Wechsel fällt mit dem erneuten Start zusammen. Die spätere Antwort wurde bereits verworfen. Auch gespeicherte Treffer dürfen die Anzeige nur ändern, wenn sie noch zur aktuellen Suche gehören.',
    },
    model: 'Zuerst haben wir die verspätete Antwort für „Kie“ verdächtigt. Kiew erschien aber schon nach fünf Sekunden, zwei Sekunden vor dieser Antwort. Beim zweiten Versuch zeigte die App gespeicherte Treffer an. Das Entwicklungsteam prüft die Eingabe vor dem Anzeigen. Die Testerin hält die Antwort erneut zurück und kontrolliert, ob Kiel oben bleibt.',
    terms: ['einen Versuch wiederholen', 'gespeicherte Treffer einblenden', 'eine verspätete Antwort verwerfen'],
  },
]
