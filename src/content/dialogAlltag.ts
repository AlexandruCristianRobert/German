import type { Dialog } from '../dialogLogic'

export const alltagDialogs: Dialog[] = [
  {
    lesson: 'alltag-02',
    title: 'Abholung bei der Nachbarin',
    scene: 'Statt der bestellten Klappstühle sind zwei Hocker angekommen. Die Spedition will sie am Donnerstag gegen halb zwölf abholen.',
    roles: ['Kunde', 'Disponentin'],
    lines: [
      {
        text: 'Ich rufe wegen der beiden Hocker an. Am Donnerstag muss ich leider schon um elf aus dem Haus.',
        goal: 'Nenne den Grund für deinen Anruf und erkläre, dass du am Donnerstag um elf losmusst.',
        hint: 'Ich rufe wegen …',
        tip: 'Mit „schon um elf“ betonst du, dass du früher wegmusst, als es für die Abholung günstig wäre.',
      },
      {
        text: 'Früher schafft es unser Fahrer leider nicht. Wäre denn jemand im Haus, der die Hocker übergeben könnte?',
        goal: 'Schließe eine frühere Abholung aus und erkundige dich nach einer Vertretung im Haus.',
        hint: 'Früher schafft es …',
        tip: 'Mit „Wäre denn jemand …?“ fragst du vorsichtig nach einer Möglichkeit, ohne Hilfe vorauszusetzen.',
      },
      {
        text: 'Meine Nachbarin im Erdgeschoss wäre da. Reicht es, wenn ich ihr den Abholschein gebe?',
        goal: 'Schlage deine Nachbarin im Erdgeschoss vor und frag, ob sie außer dem Abholschein noch etwas braucht.',
        hint: 'Meine Nachbarin im Erdgeschoss …',
        tip: '„Reicht es, wenn …?“ ist eine kurze Art, eine Bedingung abzuklären. Das Verb „gebe“ steht am Ende.',
      },
      {
        text: 'Ja, der genügt. Könnten Sie mir noch sagen, bei wem der Fahrer klingeln soll?',
        goal: 'Bestätige, dass der Schein ausreicht, und frag nach dem Namen auf der Klingel.',
        hint: 'Ja, der genügt. Könnten Sie …',
        tip: 'In der indirekten Frage „bei wem der Fahrer klingeln soll“ rückt das Modalverb ans Ende.',
      },
      {
        text: 'Der Fahrer müsste bei Frau Winter klingeln. Ich hätte nur gern noch einen Beleg für die Übergabe.',
        goal: 'Nenne Frau Winter als Ansprechpartnerin und bitte höflich um einen Nachweis für die Übergabe.',
        hint: 'Der Fahrer müsste …',
        tip: 'Mit „ich hätte gern“ formulierst du einen Wunsch. „Noch“ kündigt ein zusätzliches Anliegen an.',
      },
      {
        text: 'Den lässt der Fahrer bei Frau Winter. Ich bestätige Ihnen die Vereinbarung gleich noch schriftlich.',
        goal: 'Erkläre, wer den Beleg bekommt, und kündige eine sofortige schriftliche Bestätigung der Absprache an.',
        hint: 'Den lässt der Fahrer …',
        tip: '„Den“ greift den Beleg auf. Das Pronomen steht als Akkusativobjekt hier gleich am Satzanfang.',
      },
    ],
  },
  {
    lesson: 'alltag-03',
    title: 'Das Klappern nach der Probe',
    scene: 'Der Chor probt zurzeit mittwochs im Innenhof. Nach der Probe spricht ein Vater aus dem Haus die Chorleiterin an.',
    roles: ['Nachbar', 'Chorleiterin'],
    lines: [
      {
        text: 'Du, kann ich kurz was ansprechen? Mein Sohn wird jedes Mal wach, wenn ihr die Stühle stapelt.',
        goal: 'Leite ein heikles Thema ein und erkläre, dass dein Sohn jedes Mal vom Stapeln der Stühle aufwacht.',
        hint: 'Du, kann ich kurz …',
        tip: 'Mit „Du, kann ich kurz …?“ bittest du um Aufmerksamkeit. Danach beschreibst du die Wirkung des Lärms, ohne jemandem Absicht zu unterstellen.',
      },
      {
        text: 'Ach, ich dachte, ihn stört der Gesang. Würde es helfen, wenn wir die Stühle erst morgens wegräumen?',
        goal: 'Sag, dass du bisher den Gesang für das Problem gehalten hast, und schlage das Aufräumen am Morgen vor.',
        hint: 'Ach, ich dachte, …',
        tip: 'In „ihn stört der Gesang“ steht die betroffene Person vorn. Das Subjekt ist „der Gesang“.',
      },
      {
        text: 'Das wäre mir am liebsten. Allerdings käme dann der Bäcker früh mit seinem Lieferwagen nicht mehr durch.',
        goal: 'Begrüße den Vorschlag, weise aber darauf hin, dass die Stühle morgens dem Lieferwagen der Bäckerei im Weg wären.',
        hint: 'Das wäre mir …',
        tip: '„Allerdings“ leitet einen Einwand ein. Mit „käme … nicht mehr durch“ beschreibst du eine mögliche Folge.',
      },
      {
        text: 'Wie wäre es, wenn wir die Stühle einzeln in den Keller tragen und erst dort stapeln?',
        goal: 'Schlage vor, jeden Stuhl einzeln nach unten zu bringen und den Stapel im Keller zu bilden.',
        hint: 'Wie wäre es, wenn …',
        tip: 'Betone „erst dort“, um klarzumachen, an welcher Stelle das laute Stapeln stattfinden soll.',
      },
      {
        text: 'Das könnte klappen. Wenn ihr die Stühle runtertragt, nehme ich sie euch unten an der Treppe ab.',
        goal: 'Zeig Zuversicht und biete an, die Stühle am Fuß der Treppe entgegenzunehmen.',
        hint: 'Das könnte klappen. Wenn ihr …',
        tip: 'Bei „jemandem etwas abnehmen“ steht die Person im Dativ. Das Akkusativpronomen „sie“ kommt hier vor „euch“.',
      },
      {
        text: 'Abgemacht, dann probieren wir das nächsten Mittwoch aus. Sag mir hinterher ruhig, ob dein Sohn diesmal durchgeschlafen hat.',
        goal: 'Vereinbare einen Versuch für nächsten Mittwoch und bitte um Rückmeldung, wie der Sohn deines Nachbarn geschlafen hat.',
        hint: 'Abgemacht, dann probieren wir …',
        tip: '„Sag mir ruhig“ ermuntert dein Gegenüber, ehrlich zu antworten. „Ruhig“ bezieht sich hier nicht auf die Lautstärke.',
      },
    ],
  },
  {
    lesson: 'alltag-05',
    title: 'Erreichbar beim Spieleabend',
    scene: 'Beim letzten Spieleabend waren alle ständig am Handy. Heute möchte der Gastgeber vor der ersten Runde eine Regel vereinbaren.',
    roles: ['Gastgeber', 'Mitspielerin'],
    lines: [
      {
        text: 'Letztes Mal wusste irgendwann keiner mehr, wer am Zug war. Legen wir die Handys heute in den Flur?',
        goal: 'Erinnere an das Durcheinander bei der Spielreihenfolge und schlage den Flur als Ablage für alle Handys vor.',
        hint: 'Letztes Mal wusste …',
        tip: 'Mit der Frage „Legen wir …?“ schließt du dich selbst ein und lädst die anderen zur Entscheidung ein.',
      },
      {
        text: 'Eigentlich gern, aber mein Vater kommt heute aus dem Krankenhaus. Ich möchte für ihn erreichbar sein.',
        goal: 'Stimme grundsätzlich zu und erkläre, warum dein Vater dich nach seiner Entlassung heute anrufen können soll.',
        hint: 'Eigentlich gern, aber …',
        tip: '„Eigentlich gern“ zeigt deine Bereitschaft und kündigt zugleich an, dass es einen Vorbehalt gibt.',
      },
      {
        text: 'Klar, dann behältst du deins. Mir geht es vor allem darum, dass wir nicht dauernd auf den Bildschirm schauen.',
        goal: 'Mach für sie eine Ausnahme und erkläre, dass dich vor allem die ständigen Blicke aufs Handy stören.',
        hint: 'Klar, dann behältst du …',
        tip: '„Deins“ ersetzt „dein Handy“. Mit „mir geht es darum, dass …“ erklärst du das Ziel hinter der Regel.',
      },
      {
        text: 'Ich kann es so einstellen, dass nur seine Anrufe durchkommen. Aber wie schlagen wir dann die Spielregeln nach?',
        goal: 'Biete an, nur Anrufe deines Vaters zuzulassen, und frag, wie ihr ohne Handy die Regeln nachlesen könnt.',
        hint: 'Ich kann es so einstellen, dass …',
        tip: '„So …, dass …“ verbindet die Einstellung mit ihrer Wirkung. „Durchkommen“ bleibt im Nebensatz zusammen.',
      },
      {
        text: 'Die habe ich diesmal ausgedruckt. Sollen wir das mit dem Flur einfach eine Runde lang ausprobieren?',
        goal: 'Erwähne die ausgedruckten Regeln und schlage vor, die neue Abmachung für eine Spielrunde zu testen.',
        hint: 'Die habe ich diesmal …',
        tip: '„Eine Runde lang“ begrenzt den Versuch zeitlich. So lässt sich ein Vorschlag leichter annehmen.',
      },
      {
        text: 'Gern, ich stecke meins in die Tasche und lasse den Ton an. Danach schauen wir, wie es gelaufen ist.',
        goal: 'Nimm den Vorschlag an, lass dein Handy hörbar in der Tasche und reg eine gemeinsame Auswertung nach der Runde an.',
        hint: 'Gern, ich stecke meins …',
        tip: '„Wie es gelaufen ist“ fragt im Gespräch nach dem Verlauf. Die Formulierung lässt auch kritische Rückmeldungen zu.',
      },
    ],
  },
  {
    lesson: 'alltag-09',
    title: 'Zwei Objektive, ein Preis',
    scene: 'Eine gebrauchte Kamera mit zwei Objektiven steht für fünfundneunzig Euro zum Verkauf. Auf einigen Probefotos ist am Rand ein heller Streifen zu sehen.',
    roles: ['Käufer', 'Verkäuferin'],
    lines: [
      {
        text: 'Darf ich wegen des hellen Streifens noch mal nachhaken? Wissen Sie schon, was eine Reparatur kosten würde?',
        goal: 'Komm höflich auf den Bildfehler zurück und frag nach den voraussichtlichen Reparaturkosten.',
        hint: 'Darf ich wegen …',
        tip: '„Noch mal nachhaken“ signalisiert, dass ein bereits angesprochener Punkt für dich noch offen ist.',
      },
      {
        text: 'Einen Kostenvoranschlag habe ich leider noch nicht. Wenn Sie die Kamera gleich mitnehmen, könnte ich auf achtzig Euro runtergehen.',
        goal: 'Gib zu, dass dir noch kein Kostenvoranschlag vorliegt, und biete bei sofortiger Mitnahme achtzig Euro an.',
        hint: 'Einen Kostenvoranschlag habe ich …',
        tip: '„Auf achtzig Euro runtergehen“ nennt den neuen Preis. „Um achtzig Euro“ würde den Betrag des Nachlasses nennen.',
      },
      {
        text: 'Da ich das zweite Objektiv noch nicht ausprobieren konnte, würde ich Ihnen für alles zusammen fünfundsechzig Euro bieten.',
        goal: 'Begründe dein Gegenangebot von fünfundsechzig Euro für das ganze Paket mit dem ungeprüften zweiten Objektiv.',
        hint: 'Da ich das zweite Objektiv …',
        tip: 'Der Nebensatz mit „da“ stellt den Grund voran. Gleich nach dem Komma folgt das gebeugte Verb „würde“.',
      },
      {
        text: 'Für fünfundsechzig Euro würde ich das zweite Objektiv behalten. Mit beiden hätte ich schon gern fünfundsiebzig.',
        goal: 'Biete die Kamera mit einem Objektiv für fünfundsechzig Euro an. Verlange für das Gesamtpaket zehn Euro mehr.',
        hint: 'Für fünfundsechzig Euro würde ich …',
        tip: '„Schon gern“ verleiht deiner Preisvorstellung etwas Nachdruck, ohne wie eine harte Forderung zu klingen.',
      },
      {
        text: 'Wenn ich das zweite Objektiv hier in Ruhe testen darf, kann ich mich auf die fünfundsiebzig Euro einlassen.',
        goal: 'Akzeptiere den höheren Preis unter der Bedingung, dass du das zweite Objektiv vorher in Ruhe prüfen darfst.',
        hint: 'Wenn ich das zweite Objektiv …',
        tip: 'Mit „sich auf etwas einlassen“ stimmst du trotz gewisser Bedenken zu. Nach „auf“ steht hier der Akkusativ.',
      },
      {
        text: 'Natürlich, am Fenster ist das Licht besser. Wenn alles passt, bekommen Sie für fünfundsiebzig Euro die Kamera und beide Objektive.',
        goal: 'Erlaube den Test am helleren Fenster und bestätige Preis und Lieferumfang für den Fall, dass alles passt.',
        hint: 'Natürlich, am Fenster …',
        tip: 'Indem du „die Kamera und beide Objektive“ ausdrücklich nennst, beugst du einem Missverständnis über den Preis vor.',
      },
    ],
  },
  {
    lesson: 'alltag-12',
    title: 'Zählt die Vorbereitung mit?',
    scene: 'Im Tauschring des Viertels wird jede Leistung in Stunden abgerechnet. Ein Klavierschüler hat für die nächste Stunde einen besonderen Musikwunsch.',
    roles: ['Klavierschüler', 'Klavierlehrerin'],
    lines: [
      {
        text: 'Ich hätte da einen Wunsch für die nächste Stunde. Könnten wir das Lied von der letzten Chorprobe spielen?',
        goal: 'Leite deinen Wunsch behutsam ein und bitte darum, im nächsten Unterricht das Lied der letzten Chorprobe zu spielen.',
        hint: 'Ich hätte da …',
        tip: 'Das kleine Wort „da“ macht „ich hätte da einen Wunsch“ zu einem ungezwungenen Gesprächseinstieg.',
      },
      {
        text: 'Gerne, für eine einfache Fassung müsste ich allerdings die Begleitung umschreiben. Darf ich mir die Vorbereitung anrechnen?',
        goal: 'Sag zu, erkläre den Aufwand für eine leichtere Begleitung und frag, ob die Vorbereitungszeit mitzählen darf.',
        hint: 'Gerne, für eine einfache Fassung …',
        tip: 'Bei „sich etwas anrechnen“ steht das Reflexivpronomen im Dativ. Du fragst also „Darf ich mir …?“',
      },
      {
        text: 'Grundsätzlich bin ich damit einverstanden. Wie viel Zeit käme denn zu der Stunde noch dazu?',
        goal: 'Signalisiere grundsätzliche Zustimmung und erkundige dich, wie viel Zeit zusätzlich zum Unterricht anfällt.',
        hint: 'Grundsätzlich bin ich …',
        tip: '„Grundsätzlich“ lässt Raum für die Klärung von Einzelheiten. „Damit“ verweist auf den Vorschlag deiner Gesprächspartnerin.',
      },
      {
        text: 'Mit einer halben Stunde müsste ich hinkommen. Wir könnten aber auch ein Stück nehmen, das ich schon vorbereitet habe.',
        goal: 'Schätze den Aufwand auf eine halbe Stunde und biete als Alternative ein bereits vorbereitetes Stück an.',
        hint: 'Mit einer halben Stunde …',
        tip: '„Mit einer halben Stunde hinkommen“ heißt, dass die Zeit ausreicht. „Müsste“ kennzeichnet eine Schätzung.',
      },
      {
        text: 'Auf meinem Zeitkonto ist nur noch eine Stunde übrig. Könnten wir den Unterricht diesmal auf eine halbe Stunde kürzen?',
        goal: 'Nenne dein Restguthaben von einer Stunde und schlage vor, diesmal nur dreißig Minuten Unterricht zu nehmen.',
        hint: 'Auf meinem Zeitkonto …',
        tip: '„Auf eine halbe Stunde kürzen“ nennt die neue Dauer. „Diesmal“ begrenzt die Änderung auf einen Termin.',
      },
      {
        text: 'Abgemacht, dann bleibt es bei deinem Wunschlied. Ich rechne je eine halbe Stunde für die Vorbereitung und den Unterricht ab.',
        goal: 'Bestätige die Wahl des Liedes und fasse zusammen, wie ihr die verfügbare Stunde aufteilt.',
        hint: 'Abgemacht, dann bleibt es …',
        tip: '„Je eine halbe Stunde“ verteilt dieselbe Zeit auf beide Tätigkeiten. Zusammen ergibt das eine Stunde.',
      },
    ],
  },
]
