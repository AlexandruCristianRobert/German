import assert from 'node:assert/strict'
import test from 'node:test'
import { notebookGap, sameWording } from '../src/notebookGap'

function gap(original: string, before: string, answer: string, after: string) {
  const found = notebookGap(original, before + answer + after)
  assert.deepEqual(found, { before, answer, after }, original)
}

test('wording normalizes canonical accents and whitespace, retaining case, punctuation, ß and umlauts', () => {
  assert.equal(sameWording(' \tSchön,  dass\r\ndu da bist! ', 'Scho\u0308n,\u00a0dass du da bist!'), true)
  assert.equal(sameWording('im park', 'im Park'), false)
  assert.equal(sameWording('Sie', 'sie'), false)
  assert.equal(sameWording('Fuß', 'Fuss'), false)
  assert.equal(sameWording('schon', 'schön'), false)
  assert.equal(sameWording('Wirklich', 'Wirklich?'), false)
})

test('a short preposition is a whole word, even if its letters appear in surrounding words', () => {
  gap('Ich bin im Berlin.', 'Ich bin ', 'in', ' Berlin.')
  gap('Zu Berlin fahre ich morgen.', '', 'Nach', ' Berlin fahre ich morgen.')
})

test('insertions and substitutions include one to five words at any position', () => {
  gap('Ich freue, Sie zu sehen.', 'Ich freue ', 'mich', ', Sie zu sehen.')
  gap('Bitte warten Sie.', 'Bitte warten Sie ', 'auf mich', '.')
  gap('Sie ist mit das Ergebnis zufrieden.', 'Sie ist mit ', 'dem', ' Ergebnis zufrieden.')
  gap('Sofort bin ich da.', '', 'In einer knappen halben Stunde', ' bin ich da.')
  gap('Darf ich Ihnen helfen?', '', 'Wie darf', ' ich Ihnen helfen?')
})

test('retains the exact corrected slices, including decomposed letters, German quotes and nonbreaking spaces', () => {
  gap('„Ich wurde sofort kommen!“', '  „Ich ', 'wu\u0308rde', ' sofort kommen!“  ')
  gap('Stattdessen schreibe ich dir eine Mail.', 'Stattdessen schreibe ich dir eine ', 'E‑Mail', '.')
  gap('Er fragt mich: „Warum jetzt?“', 'Er fragt mich: „', 'Wieso\u00a0denn', ' jetzt?“')
  gap('Ich lese im park.', 'Ich lese im ', 'Park', '.')
  gap('Die Bücher liegen auf die Bank…', 'Die Bu\u0308cher liegen auf ', 'der', ' Bank…')
  gap('Wir gehen bei Regen spazieren!', 'Wir gehen ', 'trotz des Regens', ' spazieren.')
  gap('„Wie geht dir denn?“', '„Wie ', 'geht’s', ' dir denn?“')
})

test('declines punctuation, whitespace, cosmetic punctuation inside words, unchanged text and deletions', () => {
  for (const [source, target] of [
    ['Hallo Anna! Wie geht es?', 'Hallo, Anna! Wie geht es?'],
    ['Wie geht’s dir?', "Wie geht's dir?"],
    ['Die E-Mail kommt an.', 'Die E‑Mail kommt an.'],
    ['Ich bin schon da.', 'Ich bin schon da.'],
    ['Es geht\tmir gut.', 'Es  geht mir gut.'],
    ['Die Bu\u0308cher sind da.', 'Die Bücher sind da.'],
    ['Ich bin jetzt da.', 'Ich bin da.'],
    ['', 'Das ist neu.'],
    ['Danke!', ''],
  ]) assert.equal(notebookGap(source, target), undefined, source)
})

test('declines repeated answers, word moves, disconnected changes and gaps without sufficient anchors', () => {
  for (const [source, target] of [
    ['Ich bleibe in Bonn und arbeite im Berlin.', 'Ich bleibe in Bonn und arbeite in Berlin.'],
    ['In Köln und im Berlin regnet es.', 'In Köln und in Berlin regnet es.'],
    ['Wir warten auf dich und hoffen dich.', 'Wir warten auf dich und hoffen auf dich.'],
    ['Heute ich komme zur Arbeit.', 'Heute komme ich zur Arbeit.'],
    ['Ich fahre im Berlin mit die Bahn.', 'Ich fahre nach Berlin mit der Bahn.'],
    ['Gut so!', 'Sehr gut!'],
    ['Komm bitte.', 'Geh bitte.'],
    ['Wir warten auf dich.', 'Eine Lösung wird sich finden.'],
    ['Nein danke. Wir gehen nach Hause.', 'Gern geschehen. Wir gehen nach Hause.'],
    ['Das klingt gut.', 'Das klingt, ehrlich gesagt, hervorragend.'],
    ['Im Raum arbeiten drei Kollegen.', 'Im Raum arbeiten 4 Kollegen.'],
  ]) assert.equal(notebookGap(source, target), undefined, source)
})

test('skips code, URLs, contact details, multiple lines and nonprose markers on either side', () => {
  for (const fragment of [
    'https://beispiel.de', 'www.beispiel.de', 'beispiel.de', 'test@beispiel.de',
    '\x60return x\x60', 'const ergebnis = 3', 'SELECT name FROM kunden', 'select name from kunden', 'laden()', 'a_b',
    '<button>', '[Link]', '\nWeitere Angaben', '\u200b',
  ]) {
    const source = 'Das ist im Berlin.'
    const target = 'Das ist in Berlin.'
    assert.equal(notebookGap(source + ' ' + fragment, target), undefined, fragment)
    assert.equal(notebookGap(source, target + ' ' + fragment), undefined, fragment)
    assert.equal(notebookGap(source + ' ' + fragment, target + ' ' + fragment), undefined, fragment)
  }
})

test('long drafts, rewrites and oversized targets fall back to full rewriting', () => {
  const huge = 'Wort '.repeat(4000)
  assert.equal(notebookGap(huge, 'Ich bin in Berlin.'), undefined)
  assert.equal(notebookGap('Ich bin im Berlin.', huge), undefined)
  assert.equal(notebookGap('Ich komme sofort.', 'Ich komme erst in einer knappen halben Stunde.'), undefined)
  assert.equal(notebookGap('Ich komme erst in einer knappen halben Stunde.', 'Ich komme sofort.'), undefined)
  assert.equal(notebookGap('Ich komme morgen.', 'Ich komme ' + 'a'.repeat(81) + '.'), undefined)
})
