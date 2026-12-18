import type { Broadcast } from '../radioTypes'

export const radioAlltag: Broadcast[] = [
  {
    id: 'markt',
    title: 'Die gelbe Kanne',
    intro: 'Für das Stadtteilradio besucht Jens den Wochenmarkt am Mühlplatz.',
    speakers: ['Jens Wolf, Reporter', 'Eva Berger, Gemüsehändlerin'],
    turns: [
      'Frau Berger, bei meinem letzten Besuch stand hier noch Ihr Lieferwagen. Heute sitzen an derselben Stelle sechs Leute beim Kaffee. Machen Sie jetzt dem Bäcker nebenan Konkurrenz?',
      'Ach was, der Kaffee kommt ja von ihm. Eine Kundin hat mir erzählt, seit ihrem Umzug ins Viertel rede sie samstags nur mit mir. Da haben wir kurzerhand einen Frühstückstisch aufgestellt.',
      'Ich weiß nicht, ob ich mich da so einfach hinsetzen würde. Die beiden da drüben zum Beispiel stecken gerade die Köpfe zusammen. Da käme ich mir vor wie ein Eindringling.',
      'Sehen Sie die gelbe Kanne in der Tischmitte? Das heißt, Sie dürfen sich gern dazusetzen. Möchte die Runde unter sich bleiben, stellt jemand die Kanne auf die Bank daneben.',
      'Dann hole ich mir gleich eine Tasse. Der Bäcker hat mir übrigens verraten, dass er letzten Samstag doppelt so viele Brötchen verkauft hat wie sonst. Damit wäre der Tisch doch eigentlich beschlossene Sache, oder?',
      'Na ja, bis Ende Mai lassen wir ihn noch jeden Samstag hier stehen. Erst dann entscheiden wir, ob wir weitermachen. Mich interessiert vor allem, ob sich die Leute beim nächsten Einkauf wiedererkennen und grüßen.',
    ],
    questions: [
      {
        prompt: 'Wie geht es mit dem Frühstückstisch weiter?',
        options: [
          'Der Bäcker übernimmt die Organisation ab Ende Mai.',
          'Der Tisch gehört ab sofort dauerhaft zum Wochenmarkt.',
          'Die Beteiligten warten mit der endgültigen Entscheidung noch ab.',
        ],
        correct: 2,
        turn: 5,
        why: 'Bis Ende Mai läuft der Versuch weiter. Der gute Brötchenverkauf hat also noch nicht zu einer dauerhaften Zusage geführt.',
      },
      {
        prompt: 'Woran können Marktbesucher erkennen, dass am Tisch weitere Gäste willkommen sind?',
        options: [
          'Die Kanne steht in der Mitte des Tisches.',
          'Die Kanne steht auf der Bank neben dem Tisch.',
          'Jemand aus der Runde bietet ihnen eine Tasse an.',
        ],
        correct: 0,
        turn: 3,
        why: 'Der Standort der Kanne ist das Signal. Auf der Bank bedeutet sie genau das Gegenteil, nämlich dass die Gäste unter sich bleiben möchten.',
      },
      {
        prompt: 'Weshalb zögert Jens zunächst, am Tisch Platz zu nehmen?',
        options: [
          'Er fürchtet, jemandem den Platz wegzunehmen.',
          'Er möchte sich nicht in ein vertrauliches Gespräch drängen.',
          'Er weiß nicht, ob er beim Bäcker etwas kaufen muss.',
        ],
        correct: 1,
        turn: 2,
        why: 'Die beiden Gäste stecken die Köpfe zusammen. Jens fürchtet, sie zu stören. Von einem Platzmangel ist keine Rede.',
      },
    ],
    task: 'Sollte der Tisch auch bleiben, wenn die Händler dadurch kaum mehr verkaufen? Nimm auf Deutsch in fünfundzwanzig bis fünfzig Wörtern Stellung und begründe deine Meinung mit einem Beispiel aus dem Viertel.',
    model: 'Ich würde den Tisch behalten, selbst wenn der Umsatz gleich bliebe. Wer gerade erst ins Viertel gezogen ist, könnte beim Frühstück zum Beispiel erfahren, dass der Chor um die Ecke noch Sänger sucht.',
  },
  {
    id: 'nachtbus',
    title: 'Drei Minuten am Bahnhof',
    intro: 'In der Bürgersprechstunde im Radio geht es um Tims Heimweg nach der Spätschicht.',
    speakers: ['Tim Reuter, Krankenpfleger', 'Lara Busch, Verkehrsplanerin'],
    turns: [
      'Gestern habe ich den Nachtbus mal wieder von hinten gesehen. Dabei war die Straßenbahn ausgerechnet diesmal pünktlich. Die drei Minuten zum Umsteigen reichen einfach nicht, wenn man erst durch die Unterführung muss.',
      'Wir haben den Weg mit der Stoppuhr ausprobiert. Drei Minuten schafft man, wenn man sich beeilt. Da hatte ich aber weder eine Tasche dabei noch musste ich auf den Aufzug warten.',
      'Eben. Und seit sie die Treppe an der Post gesperrt haben, ist der Weg noch länger. Warum hält der Bus nicht einfach an der Ecke vor der Klinik? Dann könnte ich mir die Straßenbahn sparen.',
      'Dort stehen nachts die Krankenwagen. Aber ab Montag fährt der letzte Nachtbus am Bahnhof fünf Minuten später ab. Der Umweg durch die Unterführung bleibt Ihnen also vorerst nicht erspart.',
      'An der Dorfkirche steigen einige meiner Kollegen noch in den Rufbus um. Wenn der dann schon weg ist, haben wir das Problem doch bloß ein paar Haltestellen weitergeschoben.',
      'Deshalb ändern wir auch die Reihenfolge der Haltestellen. Oder genauer gesagt, wir tauschen zwei davon. Dadurch erreichen wir die Kirche zur gewohnten Zeit. Wer zum Sportplatz will, sitzt allerdings länger im Bus.',
    ],
    questions: [
      {
        prompt: 'Welche Änderung soll Tim ab Montag den Heimweg erleichtern?',
        options: [
          'Der Nachtbus hält künftig direkt vor der Klinik.',
          'Die Straßenbahn kommt früher am Bahnhof an.',
          'Der letzte Nachtbus verlässt den Bahnhof später.',
        ],
        correct: 2,
        turn: 3,
        why: 'Die Abfahrt am Bahnhof verschiebt sich um fünf Minuten. Gegen die Haltestelle vor der Klinik spricht der Platzbedarf der Krankenwagen.',
      },
      {
        prompt: 'Wer muss wegen der neuen Reihenfolge der Haltestellen länger im Bus sitzen?',
        options: [
          'Fahrgäste mit dem Ziel Dorfkirche.',
          'Fahrgäste mit dem Ziel Sportplatz.',
          'Fahrgäste mit dem Ziel Bahnhof.',
        ],
        correct: 1,
        turn: 5,
        why: 'Lara nennt den Sportplatz als Ziel mit längerer Fahrzeit. Die Dorfkirche erreicht der Bus weiterhin zur gewohnten Uhrzeit.',
      },
      {
        prompt: 'Welches Bedenken äußert Tim, als er von der späteren Abfahrt erfährt?',
        options: [
          'Andere könnten dadurch ihren Anschluss verlieren.',
          'Auch die zusätzliche Zeit könnte für den Fußweg zu knapp sein.',
          'Seine Kollegen könnten die neue Abfahrtszeit am Bahnhof übersehen.',
        ],
        correct: 0,
        turn: 4,
        why: 'Mit „weitergeschoben“ meint Tim, dass nun seine Kollegen beim Umsteigen Schwierigkeiten bekommen könnten. Seinen eigenen Fußweg spricht er an dieser Stelle nicht mehr an.',
      },
    ],
    task: 'Würdest du für einen zuverlässigeren Anschluss anderer Fahrgäste selbst länger im Bus sitzen? Antworte auf Deutsch in fünfundzwanzig bis fünfzig Wörtern und begründe deine Entscheidung mit einer konkreten Folge für den Heimweg.',
    model: 'Solange ich nur ein paar Minuten später zu Hause wäre, fände ich die längere Fahrt vertretbar. Wer nach der Spätschicht den letzten Anschluss verpasst, müsste womöglich den ganzen Weg von der Kirche aus zu Fuß gehen.',
  },
  {
    id: 'leihraum',
    title: 'Donnerstag im Vereinshaus',
    intro: 'Im Vereinsradio sprechen Paul und Aylin über einen ungewöhnlichen Probenabend.',
    speakers: ['Paul, Leiter der Theatergruppe', 'Aylin, Sprecherin des Vereins'],
    turns: [
      'Als ich gestern die Tür zum Vereinsraum aufgemacht habe, standen da lauter Nähmaschinen. Auf unserem Plan stand aber eindeutig Theaterprobe. Wie konnten denn zwei Gruppen denselben Raum für denselben Abend buchen?',
      'Ihr hattet eure Termine schon im Januar eingetragen. Die Nähgruppe hat sich auf meinen Zettel an der Tür verlassen. Ich dachte, in den Ferien würdet ihr grundsätzlich nicht proben. Das war mein Fehler.',
      'Wir haben dann im Flur geprobt. Bei einer Szene sollte ich mich auf den Boden werfen. Da ging prompt die Haustür auf und der Paketbote wollte den Rettungsdienst rufen.',
      'Ach du meine Güte! Der Vorstand hat heute beschlossen, dass künftig nur noch die Einträge im Buch neben dem Schlüsselbrett gelten. Ich trage eure festen Termine heute Nachmittag nach. Der Zettel kommt weg.',
      'Dann bekommen neue Gruppen ja weiterhin keinen Fuß in die Tür. Ich will ungern jede Woche um unseren Termin bangen. Aber könnten wir nicht einen Donnerstag im Monat freihalten?',
      'Den ersten Donnerstag könntet ihr der Nähgruppe überlassen und dafür im Keller proben. Ach, Moment, da wird ja noch gestrichen. Ich frage morgen die Bücherei, ob ihr dort den Lesesaal nutzen dürft.',
    ],
    questions: [
      {
        prompt: 'Was hat der Vereinsvorstand für künftige Buchungen festgelegt?',
        options: [
          'Der Aushang an der Tür hat bei Überschneidungen Vorrang.',
          'Verbindlich ist allein der Eintrag in einem gemeinsamen Buch.',
          'Der erste Donnerstag im Monat gehört fest der Nähgruppe.',
        ],
        correct: 1,
        turn: 3,
        why: 'Der Beschluss betrifft die gemeinsame Buchungsliste. Der erste Donnerstag ist später ein Vorschlag von Aylin, noch keine feste Zusage.',
      },
      {
        prompt: 'Wieso ging Aylin davon aus, dass der Raum am Probenabend frei wäre?',
        options: [
          'Sie nahm an, die Theatergruppe pausiere in den Ferien.',
          'Sie glaubte, die Theatergruppe habe den Lesesaal gebucht.',
          'Sie hatte im Januar noch keine Probentermine erhalten.',
        ],
        correct: 0,
        turn: 1,
        why: 'Die Probentermine waren bereits im Januar eingetragen. Aylin hatte irrtümlich mit einer Ferienpause gerechnet.',
      },
      {
        prompt: 'Was ist Paul bei der Verteilung der Abende wichtig?',
        options: [
          'Er möchte die Termine jede Woche neu aushandeln.',
          'Er will alle gebuchten Abende für die Theatergruppe behalten.',
          'Er möchte verlässlich planen und trotzdem Platz für andere schaffen.',
        ],
        correct: 2,
        turn: 4,
        why: 'Paul möchte nicht jede Woche um seine Probe bangen. Mit einem freien Donnerstag pro Monat wäre er aber bereit, einen Teil der Termine abzugeben.',
      },
    ],
    task: 'Sollten langjährige Gruppen regelmäßig einen gebuchten Abend für neue Angebote abgeben? Schreib auf Deutsch in fünfundzwanzig bis fünfzig Wörtern, wie du entscheiden würdest und weshalb deine Regel fair wäre.',
    model: 'Ich würde einen Abend im Monat für wechselnde Gruppen reservieren. Je früher die Termine feststehen, desto leichter kann die Theatergruppe ausweichen. Gleichzeitig hätten auch kleine Initiativen die Chance, ihr Angebot einmal auszuprobieren.',
  },
]
