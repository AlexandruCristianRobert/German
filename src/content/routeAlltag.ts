import type { Chapter } from "../routeTypes"

export const routeAlltag:Chapter[]=[
  {
    id:'alltag-1',
    title:'Im Viertel Anschluss finden',
    goal:'Du entnimmst einer Einladung die wichtigsten Angaben und kommst mit einer offenen Frage ins Gespräch.',
    phrase:'Ich kenne mich hier noch kaum aus. Wo geht ihr hin, wenn ihr eine Pause braucht?',
    steps:[
      {
        path:'drill/alltag-01/reading',
        title:'Die Einladung zum Rundgang verstehen',
        tip:'Lies den Aushang einmal als Neuling und einmal als jemand, der das Viertel gut kennt. Was wird jeweils von dir erwartet?',
      },
      {
        path:'drill/alltag-01/words',
        title:'Wörter für den ersten Spaziergang sammeln',
        tip:'Stell dir vor, du suchst die Gruppe am Treffpunkt. Bilde mit zwei der neuen Ausdrücke je einen Satz, den du dort sagen könntest.',
      },
      {
        path:'radio/markt',
        title:'Am Frühstückstisch auf Zwischentöne achten',
        tip:'Hör darauf, warum Jens zögert. Überlege für deine Stellungnahme, was es neuen Gästen auf dem Markt leichter machen würde.',
      },
      {
        path:'drill/alltag-01/speaking',
        title:'Beim Rundgang jemanden ansprechen',
        tip:'Knüpfe an etwas an, das dir unterwegs aufgefallen ist. Stell dann eine Frage, auf die dein Gegenüber mehr als nur „ja“ sagen kann.',
      },
    ],
  },
  {
    id:'alltag-2',
    title:'Eine Reklamation zu Ende bringen',
    goal:'Du hakst beim Händler schriftlich nach und vereinbarst am Telefon eine Lösung für die Abholung.',
    phrase:'Wäre es möglich, die Übergabe anders zu organisieren? Ich muss an dem Tag früh los.',
    steps:[
      {
        path:'drill/alltag-02/reading',
        title:'Die Zusagen des Händlers prüfen',
        tip:'Verfolge den Weg der bestellten Möbel und den der falsch gelieferten Ware getrennt. Was sollst du selbst noch klären?',
      },
      {
        path:'grammatik/alltag-praep-2',
        title:'Eine Beschwerde richtig formulieren',
        tip:'Unterscheide, an wen sich die Kundin wendet und was sie stört. Prüfe, welche Präposition das Verb für jede Angabe verlangt.',
      },
      {
        path:'drill/alltag-02/writing',
        title:'Dem Händler förmlich antworten',
        tip:'Nenne zuerst deine möglichen Termine. Mach dann deutlich, worüber du Auskunft brauchst und was du gern schriftlich hättest.',
      },
      {
        path:'dialog/alltag-02/a',
        title:'Mit der Spedition die Übergabe klären',
        tip:'Du rufst als Kunde an. Erkläre knapp, warum die Uhrzeit nicht passt, und frag nach, was bei einer Übergabe durch Dritte nötig ist.',
      },
    ],
  },
  {
    id:'alltag-3',
    title:'Von einer Reise mit Hindernissen erzählen',
    goal:'Du ordnest Reiseerlebnisse zeitlich ein, erklärst eine überraschende Wendung und leitest daraus einen praktischen Tipp ab.',
    phrase:'Als sich herausstellte, dass unser Plan nicht aufging, mussten wir uns etwas einfallen lassen.',
    steps:[
      {
        path:'lesen/nachtzug',
        title:'Leos Nacht im Zug für die Gruppe zusammenfassen',
        tip:'Achte darauf, was Leo vor der Fahrt erwartet hat und was er tatsächlich erlebt. Welche Einzelheiten helfen der Gruppe bei der Planung?',
      },
      {
        path:'drill/alltag-04/reading',
        title:'Den Weg der Hochzeitsgäste nachzeichnen',
        tip:'Geh die Strecke vom Bahnsteig bis zum Standesamt im Kopf ab. An welcher Stelle mussten die Gäste ihre Pläne ändern und weshalb?',
      },
      {
        path:'drill/alltag-04/grammar',
        title:'Zwei Ereignisse zeitlich verknüpfen',
        tip:'Überlege, was schon geschehen war, als die Gäste nach einem Taxi fragten. Lies den ganzen Satz mit „nachdem“ laut vor.',
      },
      {
        path:'drill/alltag-04/writing',
        title:'Die Anreise für den Reiseblog aufschreiben',
        tip:'Lass deine Leser erst das Hindernis erleben, bevor du die Lösung verrätst. Beende den Beitrag mit einem Tipp für eine ähnliche Reise.',
      },
    ],
  },
  {
    id:'alltag-4',
    title:'Im Haus zwischen zwei Seiten vermitteln',
    goal:'Du gehst auf eine Beschwerde ein und schlägst der Hausgemeinschaft eine Vereinbarung auf Probe vor.',
    phrase:'Wenn beide Seiten damit einverstanden sind, könnten wir das zwei Wochen lang ausprobieren.',
    steps:[
      {
        path:'drill/alltag-03/listening',
        title:'Der Nachbarin nach der Chorprobe zuhören',
        tip:'Hör genau hin, wann das Kind wach wird. Unterscheide die Bitte der Nachbarin von dem, was sie selbst beitragen möchte.',
      },
      {
        path:'dialog/alltag-03/b',
        title:'Als Chorleiterin auf die Beschwerde reagieren',
        tip:'Prüfe zuerst, ob du den Vater richtig verstanden hast. Wenn er einen Einwand hat, passe deinen Vorschlag an und vereinbare eine Rückmeldung.',
      },
      {
        path:'lesen/hof',
        title:'Im Hauschat über die Bank im Hof berichten',
        tip:'Lies aus Sicht der abwesenden Nachbarin. Was kann sie im Hof schon jetzt tun und worüber wird erst später entschieden?',
      },
      {
        path:'vortrag/ruhe',
        title:'Übungszeiten für das Klavier vorschlagen',
        tip:'Zeige an einem konkreten Wochentag, wie deine Regel für beide Seiten funktioniert. Rechne mit einer Rückfrage zu Ausnahmen.',
      },
    ],
  },
  {
    id:'alltag-5',
    title:'Öffentlichen Raum gemeinsam gestalten',
    goal:'Du trennst Beobachtungen von Vermutungen und begründest vor Publikum, wie sich eine knappe Fläche nutzen lässt.',
    phrase:'Ob der Umbau tatsächlich den Ausschlag gegeben hat, lässt sich bisher schwer beurteilen.',
    steps:[
      {
        path:'radio/nachtbus',
        title:'Die Folgen des neuen Fahrplans abwägen',
        tip:'Versetze dich erst in Tims Lage und dann in die der anderen Fahrgäste. Für wen macht eine kleine Änderung einen großen Unterschied?',
      },
      {
        path:'drill/alltag-07/reading',
        title:'Die erste Bilanz der Geschäfte hinterfragen',
        tip:'Trenne die Beobachtungen der beiden Geschäfte von möglichen Erklärungen. Welche Veränderungen fallen zeitlich zusammen?',
      },
      {
        path:'grammatik/alltag-satz-2',
        title:'Die Folgen einer Umleitung in Worte fassen',
        tip:'Bestimme, welche beiden Größen sich verändern. Achte beim Vergleich mit „je“ auf die Stellung des Verbs in beiden Satzteilen.',
      },
      {
        path:'vortrag/platz',
        title:'Eine Idee für den Platz vor der Bücherei vorstellen',
        tip:'Vergleiche zwei Nutzungen der Fläche. Erkläre an einem Beispiel, wie die Geschäfte weiter beliefert werden und woran du den Erfolg misst.',
      },
    ],
  },
  {
    id:'alltag-6',
    title:'Eine faire Tauschregel verteidigen',
    goal:'Du vergleichst verschiedene Vorstellungen von Fairness, handelst Bedingungen aus und verteidigst deine Regel gegen Einwände.',
    phrase:'Ich verstehe den Einwand. Trotzdem spricht für diese Regel, dass alle sie nachvollziehen können.',
    steps:[
      {
        path:'radio/leihraum',
        title:'Die Vergabe der Vereinsabende beurteilen',
        tip:'Achte darauf, was eine feste Zusage für die bisherigen Gruppen bedeutet. Welche Chance würdest du neuen Gruppen einräumen?',
      },
      {
        path:'drill/alltag-12/reading',
        title:'Zwei Sichtweisen auf den Zeitaufwand vergleichen',
        tip:'Vergleiche die Beispiele aus dem Klavierunterricht und der Umzugshilfe. Was ist im Tauschring schon geregelt und was steht zur Debatte?',
      },
      {
        path:'dialog/alltag-12/b',
        title:'Als Klavierlehrerin den Aufwand aushandeln',
        tip:'Erkläre, was der Musikwunsch für dich bedeutet. Biete eine Alternative an und fasse die Einigung am Ende in eigenen Worten zusammen.',
      },
      {
        path:'vortrag/tausch',
        title:'Den Verein für dein Tauschmodell gewinnen',
        tip:'Spiele einen Tausch mit mehreren Personen durch. Greife einen Einwand gegen deine Regel auf und begründe, was du zunächst erproben willst.',
      },
    ],
  },
]
