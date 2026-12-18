import type { Mission } from '../missionTypes'

export const missionAlltag:Mission[]=[
  {
    id:'alltag-abschied',
    track:'alltag',
    title:'Ein Abschiedsgeschenk für unterwegs',
    role:'Lea, Freundin aus dem Wanderverein',
    address:'du',
    situation:'Du suchst mit Lea ein Abschiedsgeschenk für euren Wanderfreund Juri. Ihr habt zusammen vierzig Euro. Juri reist mit einem kleinen Rucksack weiter und soll etwas mitnehmen können, das ihn an eure gemeinsamen Touren erinnert.',
    opening:'Ich hab im Buchladen einen richtig schönen Bildband über unsere Berge gesehen. Sollen wir den für Juri nehmen?',
    turn:'Erwähne erst nach dem ersten Austausch, dass Juri überraschend schon morgen früh abreist. Greif die bisherige Idee auf und frag, was ihr heute noch schaffen könnt. Du selbst hast ab fünf Uhr Zeit.',
    goals:[
      'Sag, was dir an Leas Idee gefällt, und äußere ein praktisches Bedenken.',
      'Schlag eine persönliche Alternative vor und schätze die Kosten.',
      'Vereinbare mit Lea, wer bis wann welche Aufgabe übernimmt.',
    ],
    starters:[
      'An deiner Idee gefällt mir besonders, dass …',
      'Mit unserem Geld könnten wir zum Beispiel …',
      'Wenn du dich um die Besorgung kümmerst, übernehme ich …',
    ],
  },
  {
    id:'alltag-leihjacke',
    track:'alltag',
    title:'Die geliehene Jacke',
    role:'Frau Voss, Schneiderin',
    address:'Sie',
    situation:'Du lässt eine geliehene Jacke für deinen ersten Auftritt mit einer Zaubernummer ändern. Du brauchst sie spätestens am Freitag um fünfzehn Uhr. Alle Änderungen müssen sich später rückgängig machen lassen.',
    opening:'Am Rücken sitzt die Jacke etwas locker und die Ärmel sind ziemlich lang. Was darf ich denn für Sie ändern?',
    turn:'Sag erst nach einem Austausch, dass du bis Freitag nur eine der beiden Änderungen schaffst. Frag, was beim Auftritt wichtiger ist. Du kannst den Stoff ohne Abschneiden umnähen und die Jacke am Freitag ab Mittag zur Abholung bereitlegen.',
    goals:[
      'Nenne den Anlass und den spätesten Zeitpunkt für die Abholung.',
      'Erkläre, warum die Jacke nach dem Auftritt wieder so aussehen muss wie vorher.',
      'Begründe deine Priorität beim Auftritt und vereinbare eine genaue Abholzeit.',
    ],
    starters:[
      'Ich brauche die Jacke für …',
      'Da ich die Jacke nur ausgeliehen habe, wäre mir wichtig, dass …',
      'Beim Zaubern kommt es vor allem darauf an, dass …',
    ],
  },
  {
    id:'alltag-katzenbesuch',
    track:'alltag',
    title:'Drei Wochen mit Katze',
    role:'Nora, deine Mitbewohnerin',
    address:'du',
    situation:'Deine Mitbewohnerin möchte für drei Wochen eine Katze aufnehmen. Weil du zu Hause arbeitest, soll dein Zimmer für die Katze tabu sein. Kläre mit Nora, wie ihr die Betreuung aufteilen könnt, obwohl du am Wochenende unterwegs bist.',
    opening:'Du, Kai findet für seinen Urlaub niemanden, der sich um seine Katze kümmert. Könnte sie für drei Wochen zu uns kommen?',
    turn:'Lass dein Gegenüber zuerst Stellung nehmen. Erzähl erst danach, dass du an zwei Wochenenden selbst verreist bist und auf seine Hilfe gehofft hattest. Geh auf seine Grenze ein und überlegt, wen ihr vor einer Zusage noch fragen könnt.',
    goals:[
      'Formuliere eine Regel für dein Zimmer und begründe sie.',
      'Biete eine konkrete Aufgabe an und sag, wann du sie übernehmen kannst.',
      'Kläre, wer sich um eine Vertretung kümmert und wann ihr Kai Bescheid gebt.',
    ],
    starters:[
      'Für mich wäre das in Ordnung, solange …',
      'Unter der Woche könnte ich zum Beispiel …',
      'Bevor wir Kai etwas versprechen, sollten wir …',
    ],
  },
  {
    id:'alltag-kochabend',
    track:'alltag',
    title:'Zwei Absagen beim Kochabend',
    role:'Herr Kern, Leiter der Kochschule',
    address:'Sie',
    situation:'Du hast für eure sechsköpfige Gruppe einen privaten Kochabend gebucht, aber zwei haben kurzfristig abgesagt. Zu viert könnt ihr höchstens hundertzwanzig Euro ausgeben. Du rufst in der Kochschule an, um den Abend zu retten.',
    opening:'Für Ihren Kochabend sind sechs Plätze zu je fünfundzwanzig Euro eingetragen. Ist es bei der Teilnehmerzahl geblieben?',
    turn:'Nenne erst nach dem ersten Austausch den Mindestpreis von hundertvierzig Euro für einen privaten Abend. Lass dein Gegenüber verhandeln. Übernimmt die Gruppe das Aufräumen, kannst du den Gesamtpreis um zwanzig Euro senken.',
    goals:[
      'Erkläre die Änderung der Teilnehmerzahl und nenne euer Preislimit.',
      'Bitte höflich um einen Nachlass und biete eine Gegenleistung an.',
      'Fasse den Gesamtpreis und die vereinbarten Leistungen zur Bestätigung zusammen.',
    ],
    starters:[
      'Leider haben wir kurzfristig erfahren, dass …',
      'Könnten Sie uns beim Preis entgegenkommen, wenn …',
      'Habe ich Sie richtig verstanden, dass wir für den gesamten Abend …',
    ],
  },
]
