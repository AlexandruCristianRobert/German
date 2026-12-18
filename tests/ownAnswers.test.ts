import test from 'node:test'
import assert from 'node:assert/strict'
import { ownHint, ownInterval } from '../src/ownAnswers'
import { blankDraft, type OwnCard } from '../src/ownTypes'

test('only the saved spelling matches, allowing equivalent Unicode and harmless spacing',()=>{
  assert.equal(ownHint('  der   Schlüssel '.normalize('NFD'),'der Schlüssel'),'')
  assert.equal(ownHint('C++','C++'),'')
  assert.equal(ownHint('fällt aus','fällt aus'),'')
  assert.ok(ownHint('  ','der Schlüssel'))
  assert.ok(ownHint('C','C++'))
  assert.ok(ownHint('fällt aus.','fällt aus'))
  assert.match(ownHint('der schlüssel','der Schlüssel'),/Groß- und Kleinschreibung/)
  assert.match(ownHint('die Schlüssel','der Schlüssel'),/Artikel/)
  assert.match(ownHint('Schlüssel','der Schlüssel'),/Artikel/)
  assert.match(ownHint('auf geben','aufgeben'),/Leerzeichen/)
})

test('German spelling variants give targeted hints in either direction without treating them as exact',()=>{
  for(const [typed,target] of [['Waehrung','Währung'],['größer','groeßer'],['zurück','zurueck'],['schon','schön']]){
    assert.match(ownHint(typed,target),/Umlaute/)
    assert.match(ownHint(target,typed),/Umlaute/)
  }
  assert.match(ownHint('Strasse','Straße'),/ß.*ss/)
  assert.match(ownHint('Straße','Strasse'),/ß.*ss/)
})

test('single character changes, swaps and longer alternatives give different retry guidance',()=>{
  assert.match(ownHint('prüfn','prüfen'),/fehlt.*5/)
  assert.match(ownHint('prüfenx','prüfen'),/Stelle 7.*zu viel/)
  assert.match(ownHint('Wörtar','Wörter'),/anderes Zeichen.*5/)
  assert.match(ownHint('meine Riese','meine Reise'),/vertauscht.*8/)
  assert.match(ownHint('🎧 Tn','🎧 Ton'),/fehlt.*4/)
  const other=ownHint('genehmigen','eine Freigabe erteilen')
  assert.match(other,/Andere Formulierungen/)
  assert.ok(!other.includes('Freigabe'))
})

test('rating labels agree with first reviews, mature cards and previously scheduled early practice',()=>{
  const now=new Date(2028,4,3,9).getTime()
  const card:OwnCard={...blankDraft(),term:'zustimmen',meaning:'to agree',id:'a'.repeat(24)}
  assert.equal(ownInterval(card,'again',now),'in 10 Min.')
  assert.equal(ownInterval(card,'good',now),'in 1 Tag')
  assert.equal(ownInterval(card,'easy',now),'in 3 Tagen')
  const mature={...card,review:{level:7,due:now}}
  assert.equal(ownInterval(mature,'good',now),'in 120 Tagen')
  const early={...card,review:{level:2,due:now+60*60_000}}
  assert.match(ownInterval(early,'good',now),/^am .*10:00/)
  assert.equal(ownInterval(early,'good',now),ownInterval(early,'easy',now))
  assert.equal(ownInterval(early,'again',now),'in 10 Min.')
})
