import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ChangeView } from '../src/ChangeView'
import { textDiff } from '../src/textDiff'

function compare(before: string, after: string) {
  const { parts, changes } = textDiff(before, after)
  const draft = (skip: 'remove' | 'add') => parts.filter(p => p.kind !== skip).map(p => p.text).join('')
  assert.equal(draft('add'), before)
  assert.equal(draft('remove'), after)
  assert.equal(changes, parts.filter((p, i) => p.kind !== 'keep' && (!i || parts[i-1].kind === 'keep')).length)
  assert.ok(parts.every((part, i) => part.text && part.kind !== parts[i-1]?.kind))
  return parts
}

test('identical and empty drafts are handled without empty edits', () => {
  assert.deepEqual(compare('', ''), [])
  assert.deepEqual(compare('Schön!', 'Schön!'), [{ kind: 'keep', text: 'Schön!' }])
  assert.deepEqual(compare('', 'Heute'), [{ kind: 'add', text: 'Heute' }])
  assert.deepEqual(compare('Heute', ''), [{ kind: 'remove', text: 'Heute' }])
})

test('word changes include capitalization, umlauts and ß without splitting letters', () => {
  assert.deepEqual(compare('der arzt grüßt die Strasse.', 'Der Arzt grüßt die Straße.'), [
    { kind: 'remove', text: 'der arzt' }, { kind: 'add', text: 'Der Arzt' },
    { kind: 'keep', text: ' grüßt die ' },
    { kind: 'remove', text: 'Strasse' }, { kind: 'add', text: 'Straße' },
    { kind: 'keep', text: '.' },
  ])
  assert.equal(compare('Schon da?', 'Schön da?')[1].text, 'Schön')
  assert.equal(compare('Schon da?', 'Scho\u0308n da?')[1].text, 'Scho\u0308n')
})

test('replacing a phrase counts as one change and leaves surrounding punctuation intact', () => {
  assert.deepEqual(compare('„Ich schick’s per E-Mail.“', '„Ich sende es per E-Post.“'), [
    { kind: 'keep', text: '„Ich ' },
    { kind: 'remove', text: 'schick’s' }, { kind: 'add', text: 'sende es' },
    { kind: 'keep', text: ' per ' },
    { kind: 'remove', text: 'E-Mail' }, { kind: 'add', text: 'E-Post' },
    { kind: 'keep', text: '.“' },
  ])
})

test('added words, removed words and punctuation stay separate around retained text', () => {
  assert.deepEqual(compare('Das ist gut.', 'Das ist sehr gut!'), [
    { kind: 'keep', text: 'Das ist ' }, { kind: 'add', text: 'sehr ' },
    { kind: 'keep', text: 'gut' }, { kind: 'remove', text: '.' }, { kind: 'add', text: '!' },
  ])
  assert.deepEqual(compare('Ich bin jetzt da.', 'Ich bin da.').filter(p => p.kind === 'remove'), [
    { kind: 'remove', text: 'jetzt ' },
  ])
  assert.deepEqual(compare('Hallo Anna!', 'Hallo, Anna!')[1], { kind: 'add', text: ',' })
})

test('blank lines, German punctuation, tabs and supplementary code points round-trip exactly', () => {
  compare('Liebe Anna,\r\n\r\nwie geht’s?\n\t🤔', 'Liebe Anna!\nWie geht’s dir?\n\t🙂')
  compare('Guten  Tag.\t', 'Guten Tag.\n')
  compare('\r\n\r\n', '\n')
  assert.equal(compare('a😊b', 'a🙃b')[1].text, '😊')
})

test('moving and repeating words retains a shared sentence fragment', () => {
  const parts = compare('Ich habe gestern das Buch gelesen.', 'Gestern habe ich das Buch gelesen.')
  assert.deepEqual(parts.at(-1), { kind: 'keep', text: ' das Buch gelesen.' })
  compare('Gehen wir und gehen wir jetzt?', 'Gehen wir jetzt oder gehen wir später?')
  compare('Ich ich bin hier.', 'Ich bin hier.')
})

test('long, highly repetitive and unrelated drafts all stay lossless', () => {
  const text = 'a '.repeat(4000)
  assert.equal(compare(text, text.slice(0, -2) + 'b ').length, 4)
  assert.equal(compare('!'.repeat(8000), '?'.repeat(8000)).length, 2)
  compare('wäre '.repeat(1600), 'werde '.repeat(1333))
  compare('A!'.repeat(4000), '!A'.repeat(4000))
})

test('the comparison renders escaped text with an accessible key, edit boundaries and whitespace labels', () => {
  const render = (before: string, after: string) => renderToStaticMarkup(createElement(ChangeView, { before, after }))
  const html = render('Ich <bin> hier.', 'Ich <war> hier.')
  assert.ok(html.includes('Eine Änderung'))
  assert.ok(html.includes('&lt;') && html.includes('&gt;'))
  assert.ok(html.includes('<del') && html.includes('<ins'))
  assert.ok(html.includes('Entfernt.') && html.includes('Ergänzt.') && html.includes('Ende der Änderung.'))
  assert.ok(render('Guten Tag', 'Guten\nTag').includes('Zeilenumbruch'))
  assert.ok(render('Hallo', 'Hallo').includes('Beide Fassungen sind gleich.'))
})
