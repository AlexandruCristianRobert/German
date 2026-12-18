import type { State } from './learning'
import type { Track } from './types'
import { radioIds, radioLessons, type RadioId } from './radioTypes'

// Keep the full articles, dialogue scripts, model talks and audio metadata
// out of Home. Tests check these short labels against their source activities.
const radioTitles: Record<RadioId, string> = {
  markt: 'Die gelbe Kanne',
  nachtbus: 'Drei Minuten am Bahnhof',
  leihraum: 'Donnerstag im Vereinshaus',
  paararbeit: 'Zwei Hände an der Kaffeetasse',
  wartezeit: 'Wie lang sind sechs Sekunden?',
  namen: 'Wie oft singt Jörg im Chor?',
  prueflauf: 'Bloß nichts mehr anfassen',
  dienstplan: 'Nur ein Klick?',
  fehlalarm: 'Drei Anrufe in einer Nacht',
}
type Topic = [track: Track, id: string, title: string]
const articles: Topic[] = [
  ['alltag', 'hof', 'Die Bank unter der Kastanie'],
  ['alltag', 'reparatur', 'Was auf dem Laufzettel fehlt'],
  ['alltag', 'nachtzug', 'Pünktlich und trotzdem zu früh'],
  ['code', 'suche', 'Mir fehlen die Löcher'],
  ['code', 'barrierefrei', 'Zurück zum Dienstag'],
  ['code', 'datenimport', 'Sechzehn Umschläge zu wenig'],
  ['azure', 'freigabe', 'Vierzigmal Platz sieben'],
  ['azure', 'paket', 'Post aus der Packhalle'],
  ['azure', 'messwerte', 'Die Schlange vor der Schwimmschule'],
]
const talks: Topic[] = [
  ['alltag', 'platz', 'Ein Platz für alle'],
  ['alltag', 'tausch', 'Eine Stunde gegen eine Stunde'],
  ['alltag', 'ruhe', 'Üben im hellhörigen Haus'],
  ['code', 'lesbar', 'Wer versteht die Rechnung?'],
  ['code', 'testen', 'Eine halbe Stunde zum Testen'],
  ['code', 'planung', 'Ein Termin mit Vorbehalt'],
  ['azure', 'einfuehrung', 'Die neue Suche geht an den Start'],
  ['azure', 'alarm', 'Wann lohnt sich ein Weckruf?'],
  ['azure', 'freigabe', 'Freigabe vor dem Wochenende'],
]
const dialogs: [lesson: string, title: string, roles: [string, string]][] = [
  ['alltag-02', 'Abholung bei der Nachbarin', ['Kunde', 'Disponentin']],
  ['alltag-03', 'Das Klappern nach der Probe', ['Nachbar', 'Chorleiterin']],
  ['alltag-05', 'Erreichbar beim Spieleabend', ['Gastgeber', 'Mitspielerin']],
  ['alltag-09', 'Zwei Objektive, ein Preis', ['Käufer', 'Verkäuferin']],
  ['alltag-12', 'Zählt die Vorbereitung mit?', ['Klavierschüler', 'Klavierlehrerin']],
  ['code-01', 'Gratis bis zur Kasse', ['Tester', 'Entwicklerin']],
  ['code-03', 'Wo bleibt Saal vier?', ['Kinoleiter', 'Datenanalystin']],
  ['code-05', 'Berlin oder Bern?', ['Entwickler', 'Testerin']],
  ['code-07', 'Wann läuft die Uhr?', ['Programmierer', 'Teamleiterin']],
  ['code-11', 'Ein freier Tag?', ['Entwickler', 'Disponentin']],
  ['azure-01', 'Kein Test in Sicht', ['Entwickler', 'Testerin']],
  ['azure-04', 'Die doppelte Erstattung', ['Kundenberater', 'Entwicklerin']],
  ['azure-08', 'Kurz vor Redaktionsschluss', ['Redakteur', 'Administratorin']],
  ['azure-12', 'Der zweite Versanddienst', ['Administrator', 'Entwicklerin']],
  ['azure-14', 'Doppelt so viele Fehler', ['Teamleiter', 'Analystin']],
]
const speakingActions = [
  'Den Vortrag klarer gliedern',
  'Ein Beispiel zur Begründung geben',
  'Mit Stichpunkten frei sprechen',
  'Die Rückfrage begründet beantworten',
]
const trackOf = (lesson: string) => lesson.split('-')[0] as Track

export type PracticeAgain = {
  kind: 'radio' | 'lesen' | 'vortrag' | 'dialog'
  id: string
  href: string
  track: Track
  title: string
  action: string
  evidence: string
  day: string
  score: number
  total: number
}

export function practiceAgain(state: State): PracticeAgain[] {
  const items: PracticeAgain[] = []
  for (const id of radioIds) {
    const log = state.radio?.[id]
    if (!log?.day || log.best === undefined || log.unaided === 3) continue
    // The overall best can come from either mode. Only claim an assisted
    // score if it could not have been obtained without the transcript.
    const {day, best, unaided} = log
    const evidence = unaided === undefined ? 'Bisher nur mit Transkript · ' + best + '/3' :
      best > unaided ? 'Mit Transkript ' + best + '/3 · ohne ' + unaided + '/3' :
        'Ohne Transkript · ' + unaided + '/3'
    items.push({
      kind: 'radio', id, href: '#radio/' + id + (log.checked ? '/review' : ''), track: trackOf(radioLessons[id]), title: radioTitles[id],
      day, score: unaided ?? best, total: 3, evidence,
      action: !log.checked && log.withText ? 'Erst den laufenden Versuch abschließen' : 'Ohne Transkript hören',
    })
  }
  for (const [track, id, title] of articles) {
    const log = state.reader?.[id]
    if (!log?.readDay || log.best === undefined || log.best === 6) continue
    items.push({
      kind: 'lesen', id, href: '#lesen/' + id, track, title, day: log.readDay, score: log.best, total: 6,
      evidence: 'Lesen · Bestwert ' + log.best + '/6', action: 'Antworten am Text belegen',
    })
  }
  for (const [track, id, title] of talks) {
    const last = state.talks?.[id]?.last
    if (!last || !last.marks.includes(false)) continue
    const score = last.marks.filter(Boolean).length
    items.push({
      kind: 'vortrag', id, href: '#vortrag/' + id, track, title, day: last.day, score, total: 4,
      evidence: 'Kurzvortrag · ' + score + '/4 gelungen', action: speakingActions[last.marks.indexOf(false)],
    })
  }
  for (const [id, title, roles] of dialogs) {
    for (const role of [0, 1] as const) {
      const log = state.dialogs?.[id + '/' + role]
      if (!log || log.confident === 3) continue
      items.push({
        kind: 'dialog', id, href: '#dialog/' + id + (role === 0 ? '/a' : '/b'), track: trackOf(id), title,
        day: log.day, score: log.confident, total: 3, evidence: 'Dialog · ' + log.confident + '/3 sicher',
        action: 'Als ' + roles[role] + ' antworten',
      })
    }
  }
  // Prefer the selected track, then the largest relative gap. Break ties in
  // favour of work left untouched for longer. Never manufacture a deadline.
  return items.sort((a, b) => Number(b.track === state.focus) - Number(a.track === state.focus) ||
    a.score * b.total - b.score * a.total || a.day.localeCompare(b.day) || a.href.localeCompare(b.href))
}
