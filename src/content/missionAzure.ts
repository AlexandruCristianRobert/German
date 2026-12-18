import type { Mission } from '../missionTypes'

export const missionAzure: Mission[] = [
  {
    id: 'azure-einladung',
    track: 'azure',
    title: 'Eine Vorführung, zwei Teams',
    role: 'Nils, Vertriebsleiter',
    address: 'du',
    situation: 'Du verwaltest die gemeinsame Testumgebung eines Kursportals in Azure. Um zehn führt der Vertrieb das Portal vor. Gleichzeitig will dein Team den Versand von Einladungen prüfen. Vereinbart einen Ablauf, bei dem keine Mail nach außen geht.',
    opening: 'Ich habe die Vorführung für zehn bestätigt. Ihr testet doch bloß die Einladungen. Was spricht denn dagegen, dass wir gleichzeitig arbeiten?',
    turn: 'Erwähne erst nach dem ersten Austausch, dass der Gast selbst eine Einladung verschicken und das Ergebnis sehen möchte. Frag passend zum bisherigen Vorschlag nach, wie das ohne Zustellung an eine externe Adresse gelingen kann.',
    goals: [
      'Erkläre an einem Beispiel, wie sich die beiden Teams in die Quere kommen könnten.',
      'Schlage vor, wie ihr den Versand gefahrlos vorführen könnt.',
      'Vereinbare mit Nils, wer vor dem Termin welche Kontrolle übernimmt.',
    ],
    starters: [
      'Stell dir vor, du zeigst gerade das Portal und wir …',
      'Wie wäre es, wenn wir für die Vorführung …',
      'Könntest du vor dem Termin noch …',
    ],
  },
  {
    id: 'azure-sicherung',
    track: 'azure',
    title: 'Was heißt hier „in einer Stunde“?',
    role: 'Frau Wendt, Leiterin der Disposition',
    address: 'Sie',
    situation: 'Du betreust die Tourenplanung eines Lieferdienstes in Azure. Ihr sichert die Daten stündlich. Bei einem Ausfall darf die Planung höchstens eine Stunde stillstehen. Kläre mit Frau Wendt, was ihr beim nächsten Notfalltest messen sollt.',
    opening: 'Sie sichern doch jede Stunde. Kann ich den Fahrern also zusagen, dass sie nach spätestens einer Stunde wieder ihre Touren sehen?',
    turn: 'Erkläre nach dem ersten Austausch, sobald es um die Aktualität der Daten geht, dass höchstens die Änderungen der letzten zehn Minuten fehlen dürfen. Frag nach den Folgen dieser Vorgabe für den vorgeschlagenen Test.',
    goals: [
      'Erkläre an einem Beispiel den Unterschied zwischen Datenverlust und Ausfallzeit.',
      'Erkundige dich höflich, wie alt der letzte nutzbare Datenstand höchstens sein darf.',
      'Einige dich mit Frau Wendt auf zwei messbare Kriterien für einen erfolgreichen Test.',
    ],
    starters: [
      'Angenommen, die Planung fällt kurz vor der nächsten Sicherung aus, dann …',
      'Wie viele Minuten Arbeit könnten Sie im Ernstfall …',
      'Ich würde den Test als bestanden werten, wenn …',
    ],
  },
  {
    id: 'azure-montag',
    track: 'azure',
    title: 'Montags fällt ein Test durch',
    role: 'Lea, Entwicklerin im Abrechnungsteam',
    address: 'du',
    situation: 'Du betreust die Pipeline für die Monatsabrechnung. Seit drei Wochen schlägt montags derselbe Test fehl. Beim zweiten Versuch läuft er jedes Mal durch. Die Abrechnung soll heute raus. Verhandle mit Lea eine Übergangslösung.',
    opening: 'Wenn wir den Test bei einem Fehler automatisch wiederholen, ist die Pipeline grün. Du willst doch deswegen nicht die ganze Abrechnung aufhalten, oder?',
    turn: 'Berichte nach dem ersten Austausch, was dir im letzten Protokoll aufgefallen ist. Die Uhr im simulierten Kundenkonto zeigte noch Sonntag, die des Prüfservers schon Montag. Lass dir einen gezielten Versuch vorschlagen, ohne die Ursache als geklärt darzustellen.',
    goals: [
      'Zeige Verständnis für den Zeitdruck und benenne ein Risiko der automatischen Wiederholung.',
      'Äußere eine Vermutung und beschreibe, wie ihr sie überprüfen könnt.',
      'Vereinbare eine zusätzliche Kontrolle für heute und einen Termin zur Klärung.',
    ],
    starters: [
      'Ich verstehe, dass es eilt. Was mir dabei Sorgen macht, ist …',
      'Falls meine Vermutung stimmt, müsste …',
      'Bis wir das geklärt haben, könnten wir …',
    ],
  },
  {
    id: 'azure-ausfall',
    track: 'azure',
    title: 'Was sagen wir den Kunden?',
    role: 'Herr Brandt, kaufmännischer Leiter',
    address: 'Sie',
    situation: 'Du leitest die Nachbesprechung eines Ausfalls. Kurz nach einer Bereitstellung in Azure war das Kundenportal zwölf Minuten lang nicht erreichbar. Die Ursache ist offen. Stimme mit der Leitung eine Kundenmeldung und die weitere Fehlersuche ab.',
    opening: 'Die neue Version ging doch fünf Minuten vor dem Ausfall in Betrieb. Warum steht in Ihrem Entwurf eigentlich nichts von einem Fehler in der neuen Version?',
    turn: 'Erwähne nach dem ersten Austausch, dass der Netzbetreiber für denselben Zeitraum eine Störung gemeldet hat. Welche Standorte betroffen waren, ist offen. Greife den bisherigen Vorschlag auf und dränge auf eine Kundenmeldung bis Mittag.',
    goals: [
      'Widersprich der vorschnellen Schlussfolgerung höflich und nenne zwei gesicherte Fakten.',
      'Schlage einen Vergleich vor, mit dem ihr die möglichen Ursachen eingrenzen könnt.',
      'Formuliere eine kurze Kundenmeldung und kündige an, wann ihr wieder informiert.',
    ],
    starters: [
      'Ihre Vermutung liegt nahe. Belegen können wir bislang …',
      'Um das zu klären, würde ich zunächst …',
      'Es tut uns leid, dass Sie unser Portal …',
    ],
  },
]
