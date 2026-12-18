import type { Mission } from '../missionTypes'

export const missionCode: Mission[] = [
  {
    id: 'code-spielplan',
    track: 'code',
    title: 'Wessen Änderung gewinnt?',
    role: 'Rieke, Entwicklerin im Webteam',
    address: 'du',
    situation: 'Du entwickelst mit Rieke den Spielplan für ein Theater. Oft bearbeiten zwei Leute gleichzeitig denselben Eintrag. Findet eine Regel fürs Speichern, die ihre Arbeit schützt, ohne die Redaktion ständig zu unterbrechen.',
    opening: 'Ich würde einfach die Fassung übernehmen, die zuletzt gespeichert wurde. Dann kann jeder ungestört arbeiten. Was meinst du?',
    turn: 'Greif nach dem ersten Austausch den Vorschlag deines Gegenübers auf. Nun haben beide den Beginn derselben Vorstellung geändert, einmal auf 19 Uhr und einmal auf 20 Uhr. Frag nach, wie die Redaktion diesen Fall lösen kann.',
    goals: [
      'Widersprich höflich und zeige an einem Beispiel, wie eine Änderung verloren gehen kann.',
      'Schlage vor, wie das Programm beim Speichern eine zwischenzeitliche Änderung erkennt.',
      'Vereinbare, wann die Redaktion selbst entscheiden muss und was sie dann sieht.',
    ],
    starters: [
      'Ich verstehe, warum du das so lösen möchtest. Allerdings …',
      'Beim Speichern könnten wir prüfen, ob …',
      'Wie wäre es, wenn wir nur dann nachfragen, wenn …',
    ],
  },
  {
    id: 'code-speisekarte',
    track: 'code',
    title: 'Wie frisch ist die Speisekarte?',
    role: 'Herr Tran, Leiter der Mensa',
    address: 'Sie',
    situation: 'Du betreust die Anzeigen in einer Mensa. Vier Bildschirme rufen jede Sekunde die gesamte Speisekarte ab. Überzeuge die Mensaleitung, dass ihr die Datenleitung entlasten und die Gäste trotzdem rechtzeitig informieren könnt.',
    opening: 'Wenn die Suppe aus ist, möchte ich das sofort am Eingang sehen. Warum wollen Sie die Speisekarte seltener abrufen?',
    turn: 'Geh zunächst auf die Begründung ein. Erwähne erst nach einem Austausch, dass am Eingang mittags manchmal für fünf Minuten die Verbindung ausfällt. Frag, was die Gäste dann zu sehen bekommen. Eine leere Anzeige wäre dir zu wenig.',
    goals: [
      'Erkläre Herrn Tran ohne Fachbegriffe, wie sich unnötige Datenübertragungen vermeiden lassen.',
      'Kläre, wie viel Verzögerung für die Gäste noch vertretbar ist.',
      'Vereinbare für einen Ausfall eine Anzeige, die keine falschen Erwartungen weckt.',
    ],
    starters: [
      'Stellen Sie sich vor, jeder Bildschirm …',
      'Wäre es für Sie noch vertretbar, wenn …',
      'Damit die Gäste auf einen Blick erkennen, wie aktuell die Angaben sind, …',
    ],
  },
  {
    id: 'code-fotoauftrag',
    track: 'code',
    title: 'Ein Foto, zwei Aufträge',
    role: 'Malik, Entwickler der Foto-App',
    address: 'du',
    situation: 'Du programmierst die Auftragsannahme eines Fotolabors. Manchmal kommt die Bestätigung auf dem Handy nie an. Kläre mit Malik, wie die App einen neuen Versuch starten kann, ohne dass das Labor versehentlich zweimal druckt.',
    opening: 'Unsere Kunden warten vor dem Drucker und wissen nicht, was los ist. Könnte die App den Auftrag nach fünf Sekunden einfach noch mal schicken?',
    turn: 'Prüfe nach dem ersten Austausch die vorgeschlagene Regel an einem Gegenbeispiel. Eine Kundin bestellt bewusst zweimal hintereinander dasselbe Foto für zwei Freunde. Frag, wie beide Aufträge durchkommen, und bitte um einen gemeinsamen Test.',
    goals: [
      'Erkläre, was im Labor schon passiert sein könnte, obwohl die Bestätigung fehlt.',
      'Lege mit Malik fest, woran das Labor einen erneuten Sendeversuch erkennt.',
      'Beschreibe zwei Testfälle und nenne jeweils die erwartete Zahl der Druckaufträge.',
    ],
    starters: [
      'Dass auf dem Handy nichts ankommt, kann auch heißen, dass …',
      'Damit wir die beiden Fälle auseinanderhalten können, müsste deine App …',
      'Im ersten Durchlauf würde ich absichtlich …',
    ],
  },
  {
    id: 'code-gewicht',
    track: 'code',
    title: 'Ab Montag in Gramm?',
    role: 'Frau Hoffmann, IT-Leiterin beim Versandpartner',
    address: 'Sie',
    situation: 'Du entwickelst die Schnittstelle eines Lagers. Sie meldet dem Versandpartner Paketgewichte in ganzen Kilogramm. Künftig soll auch ein Paket mit 350 Gramm korrekt erfasst werden. Verhandle eine Umstellung bei laufendem Betrieb.',
    opening: 'Für unseren neuen Tarif brauchen wir das Gewicht auf ein Gramm genau. Können Sie uns den Wert ab Montag im selben Feld in Gramm übermitteln?',
    turn: 'Greif nach dem ersten Austausch einen Vorschlag auf. Erkläre, dass ein zweites Verteilzentrum dieselben Daten abruft und seine Software erst in sechs Wochen ändern kann. Frag, wie ihr den neuen Tarif trotzdem am Montag einführen könnt.',
    goals: [
      'Veranschauliche mit einer Zahl, wie die bisherige Software den neuen Wert deuten würde.',
      'Biete zwei Wege für den Übergang an und begründe, welchen du bevorzugst.',
      'Vereinbare mit Frau Hoffmann, wer vor dem Abschalten des alten Formats was prüft.',
    ],
    starters: [
      'Nehmen wir an, bei Ihnen käme morgen der Wert …',
      'Wir könnten entweder …',
      'Bevor wir das bisherige Format aufgeben, sollten wir gemeinsam …',
    ],
  },
]
