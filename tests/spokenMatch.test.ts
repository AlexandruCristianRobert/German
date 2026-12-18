import assert from 'node:assert/strict'
import test from 'node:test'
import { shadow } from '../src/content/shadow'
import { spokenMatch } from '../src/spokenMatch'

function equivalent(a: string, b: string) {
  assert.deepEqual(spokenMatch(a, b, true), [], a + ' / ' + b)
  assert.deepEqual(spokenMatch(b, a, true), [], b + ' / ' + a)
}

test('a hidden or absent target never yields a comparison, including for a match', () => {
  assert.equal(spokenMatch('Geheimer Satz', 'Was für ein Satz?', false), undefined)
  assert.equal(spokenMatch('Geheimer Satz', 'Geheimer Satz', false), undefined)
  assert.equal(spokenMatch(undefined, 'Meine freie Antwort', true), undefined)
  assert.equal(spokenMatch('   ', 'Hallo', true), undefined)
  assert.equal(spokenMatch('Hallo', '', true), undefined)
  assert.equal(spokenMatch('Hallo', '…', true), undefined)
})

test('all shadowing lines tolerate differences in case, whitespace, punctuation and Unicode composition', () => {
  for (const { lines } of Object.values(shadow)) {
    for (const line of lines) {
      equivalent(line, line.normalize('NFD').toUpperCase().replace(/[.,!?]/g, '').replaceAll(' ', '  '))
    }
  }
})

test('recognizes amounts and counts from dialogues even when Whisper uses digits', () => {
  equivalent('Für fünfundsiebzig Euro würde ich sie nehmen.', 'Für 75 € würde ich sie nehmen!')
  equivalent('Von zwei auf ein Prozent.', 'von 2 auf 1%')
  equivalent('Fünfhundert Anfragen und dann zweitausend.', '500 Anfragen und dann 2.000')
  equivalent('Saal vier steht bei null.', 'Saal 4 steht bei 0')
  equivalent('Einmal statt zweimal.', '1-mal statt 2 mal')
  equivalent('Einhundert und tausend', '100 und 1000')
  equivalent('Um elf muss ich los.', 'Um 11 muss ich los.')
  equivalent('Dreißig oder sechzehn?', '30 oder 16')
})

test('treats common contractions and separations as spelling variants', () => {
  equivalent('Ich hab’s schon gehört.', 'Ich habe es schon gehört.')
  equivalent('Wie geht’s dir beim Üben?', 'Wie geht es dir bei dem Üben?')
  equivalent('Komm gern noch mal vorbei.', 'Komm gerne nochmal vorbei!')
  equivalent('Danke fürs Mitmachen.', 'Danke für das Mitmachen.')
  equivalent('Das steht im Übergabeprotokoll.', 'Das steht in dem Übergabe-Protokoll.')
  equivalent('Die Versandkosten stehen im Wochenbericht.', 'Die Versand Kosten stehen im Wochen Bericht.')
  equivalent('Unser Sitzplandienst läuft.', 'Unser Sitz Plan Dienst läuft.')
})

test('keeps consequential differences including negatives, inflection, umlauts and incorrect numbers', () => {
  assert.deepEqual(spokenMatch('Sie hätte keine fünf Minuten.', 'Sie hatte keine 4 Minuten.', true), [
    { expected: 'hätte', heard: 'hatte', before: 'Sie', after: 'keine' },
    { expected: 'fünf', heard: '4', before: 'keine', after: 'Minuten' },
  ])
  assert.deepEqual(spokenMatch('Heute gibt es keinen Termin.', 'Heute gibt’s einen Termin.', true), [
    { expected: 'keinen', heard: 'einen', before: 'es', after: 'Termin' },
  ])
  assert.deepEqual(spokenMatch('Ist das wichtig?', 'Ist das richtig?', true), [
    { expected: 'wichtig', heard: 'richtig', before: 'das', after: '' },
  ])
})

test('aligns around consecutive gaps, repetitions and additional words without assuming who was wrong', () => {
  assert.deepEqual(spokenMatch('Heute kann ich leider nicht kommen.', 'Ja, heute kann ich kommen.', true), [
    { expected: '', heard: 'Ja', before: '', after: 'Heute' },
    { expected: 'leider nicht', heard: '', before: 'ich', after: 'kommen' },
  ])
  assert.deepEqual(spokenMatch('Das geht.', 'Das das geht schon.', true), [
    { expected: '', heard: 'das', before: 'Das', after: 'geht' },
    { expected: '', heard: 'schon', before: 'geht', after: '' },
  ])
  assert.deepEqual(spokenMatch('Auf jeden Fall', 'Nein', true), [
    { expected: 'Auf jeden Fall', heard: 'Nein', before: '', after: '' },
  ])
})

test('does not allocate oversized comparisons for unexpected input', () => {
  assert.equal(spokenMatch('a '.repeat(1000), 'b '.repeat(1000), true), undefined)
})
