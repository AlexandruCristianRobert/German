import test from 'node:test'
import assert from 'node:assert/strict'
import { incidents, type Incident } from '../src/content/incidents'
import { incidentLimits, type IncidentDraft } from '../src/incidentTypes'
import { draftFor } from '../src/incidentLogic'
import { incidentOriginal, incidentPrompt, tutorIncident } from '../src/incidentPrompt'
import { initial } from '../src/learning'

function entered(task:Incident):IncidentDraft {
  return {
    selected:task.rows.flatMap((row,i)=>row.relevant?[i]:[]),
    initial:task.initial.correct, revised:task.revised.correct, stage:4,
    observation:'Zwei Ereignisse liegen zeitlich dicht beieinander.',
    hypothesis:'Vielleicht haben sie dieselbe Ursache.',
    note:'Wir prüfen das morgen gemeinsam mit dem Kundendienst.',
  }
}

test('only the exact case, lesson and tutor mode resolve an incident',()=>{
  for(const [mode, lesson, id] of [
    ['azure','azure-15','buchung'], ['code','code-05','wiederholung'], ['azure','azure-14','quote'],
  ]){
    const context='einsatz-'+id
    assert.equal(tutorIncident(mode,lesson,context)?.id,id)
    for(const wrong of ['writing','role','mission','conversation',mode==='code'?'azure':'code',undefined]) {
      assert.equal(tutorIncident(wrong,lesson,context),undefined)
    }
    for(const wrong of ['code-01','azure-01','__proto__',...incidents.filter(i=>i.id!==id).map(i=>i.lesson),undefined]) {
      assert.equal(tutorIncident(mode,wrong,context),undefined)
    }
    for(const wrong of [id,'einsatz-','einsatz-constructor',context+'-copy',undefined]) {
      assert.equal(tutorIncident(mode,lesson,wrong),undefined)
    }
  }
})

test('a stale saved stage is repaired before the incident can be shared',()=>{
  for(const task of incidents) {
    const valid=entered(task)
    for(const stage of [0,1,2] as const) {
      assert.equal(incidentPrompt(task,{...valid,stage}),undefined)
    }
    for(const patch of [{selected:[]},{initial:-1},{observation:'Zu kurz.'},{hypothesis:''}]) {
      const state={...initial(),incidents:{[task.id]:{...valid,...patch}}}
      const repaired=draftFor(state,task)
      assert.ok(repaired.stage<3)
      assert.equal(incidentPrompt(task,repaired),undefined)
    }
    const outdated={...initial(),incidents:{[task.id]:{...valid,revised:-1}}}
    const earlier=draftFor(outdated,task)
    assert.equal(earlier.stage,3)
    assert.ok(!incidentPrompt(task,earlier)!.includes(valid.note))
  }
})

test('draft contains the new evidence and visible learner fields only, never the answer key',()=>{
  for(const task of incidents) {
    const data={...entered(task),privateText:'Mein privater Merkzettel'}
    const snapshot=structuredClone(data)
    for(const stage of [3,4] as const) {
      const message=incidentPrompt(task,{...data,stage})
      assert.ok(message)
      assert.match(message,/B2/)
      for(const field of [task.intro,task.update,data.observation,data.hypothesis]) assert.ok(message.includes(field))
      assert.equal(message.includes(data.note),stage===4)
      for(const hidden of [
        task.model, task.task, task.hint, data.privateText,
        ...task.rows.map(r=>r.why), ...task.terms,
        ...[task.initial,task.revised].flatMap(d=>[d.prompt,d.why,...d.options]),
        ...incidents.filter(i=>i!==task).flatMap(i=>[i.intro,i.update]),
      ])assert.ok(!message.includes(hidden),hidden)
    }
    assert.deepEqual(data,snapshot)
  }
})

test('full-length drafts fit the editor and notebook originals follow the edited message',()=>{
  for(const task of incidents) {
    const draft={
      ...entered(task),observation:'ü'.repeat(incidentLimits.observation),
      hypothesis:'ä'.repeat(incidentLimits.hypothesis),note:'ß'.repeat(incidentLimits.note),
    }
    const message=incidentPrompt(task,draft)!
    assert.ok(message.length<=8000)
    assert.ok(message.includes(draft.note))
    const edited=message.replace(draft.note,'Zusammen prüfen wir das.')
    assert.equal(incidentOriginal(edited,'Gemeinsam prüfen wir das.'),'Zusammen prüfen wir das.')
    assert.equal(incidentOriginal(incidentPrompt(task,{...draft,note:' '})!,draft.hypothesis),draft.hypothesis)
    assert.equal(incidentOriginal('Was bedeutet „vermutlich“?','Was heißt „vermutlich“?'),'Was bedeutet „vermutlich“?')
  }
})

test('notebook compares only the corrected sentence, field or complete learner contribution',()=>{
  const task=incidents[0]
  const draft={
    ...entered(task),
    note:'Die Abfrage dauerte nur 0,4 Sekunden. Wir prüfen die Verbindung mit der Datenbank.',
  }
  const message=incidentPrompt(task,draft)!
  const last='Wir prüfen die Verbindung mit der Datenbank.'
  const assessment=draft.observation+'\n'+draft.hypothesis
  const whole=assessment+'\n\n'+draft.note
  assert.equal(incidentOriginal(message,'Wir prüfen die Verbindung zur Datenbank.'),last)
  assert.equal(incidentOriginal(message,'Völlig anders formuliert.'),last)
  assert.equal(incidentOriginal(message,'Beide Ereignisse liegen zeitlich dicht beieinander.'),draft.observation)
  assert.equal(incidentOriginal(message,'Vielleicht haben beide dieselbe Ursache.'),draft.hypothesis)
  assert.equal(incidentOriginal(message,draft.note.replace('mit der','zur')),draft.note)
  assert.equal(incidentOriginal(message,assessment.replace('Vielleicht','Möglicherweise')),assessment)
  assert.equal(incidentOriginal(message,whole.replace('mit der','zur')),whole)
})
